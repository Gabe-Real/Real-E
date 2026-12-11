// Fetches and tidies up results for /lookup. Each function returns plain data (or null when nothing
// was found) and throws LookupError with a message to show the user when the site can't be reached.

const USER_AGENT = 'Real-E Discord bot (https://github.com/Gabe-Real/Real-E)';
const TIMEOUT = 8000;

/** A problem worth telling the user about, e.g. "GitHub's rate limit was hit". */
class LookupError extends Error {}

async function getJson(url, { headers = {}, site, timeout = TIMEOUT, allow404 = true } = {}) {
    let res;
    try {
        res = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...headers },
            signal: AbortSignal.timeout(timeout),
        });
    } catch {
        throw new LookupError(`Couldn't reach ${site} right now. Try again in a minute`);
    }
    if (res.status === 404 && allow404) return null;
    if (res.status === 403 || res.status === 429) throw new LookupError(`${site} is getting too many requests right now. Try again in a few minutes`);
    if (!res.ok) throw new LookupError(`${site} had a problem (${res.status}). Try again in a minute`);
    return res.json();
}

const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s ?? '');
const stripHtml = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#0?39;/g, '\'').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// ─── Words (existing /lookup thesaurus and definition) ─────────────────────────────────

async function thesaurus(word) {
    const q = encodeURIComponent(word);
    const [syn, ant] = await Promise.all([
        getJson(`https://api.datamuse.com/words?rel_syn=${q}&max=3`, { site: 'the thesaurus' }),
        getJson(`https://api.datamuse.com/words?rel_ant=${q}&max=3`, { site: 'the thesaurus' }),
    ]);
    return { synonyms: (syn ?? []).map(w => w.word), antonyms: (ant ?? []).map(w => w.word) };
}

async function definition(word) {
    const data = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { site: 'the dictionary' });
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return null;
    const phonetic = (entry.phonetics?.find(p => p.text)?.text || entry.phonetic || '').replace(/^[/[]|[/\]]$/g, '');
    return {
        word: entry.word,
        phonetic,
        meanings: (entry.meanings ?? []).map(m => ({
            partOfSpeech: m.partOfSpeech,
            definitions: (m.definitions ?? []).map(d => d.definition),
        })),
    };
}

// ─── Wikipedia ─────────────────────────────────────────────────────────────────────

const WIKI = 'https://en.wikipedia.org';

async function wikipediaSearch(query, limit = 10) {
    const data = await getJson(`${WIKI}/w/rest.php/v1/search/title?q=${encodeURIComponent(query)}&limit=${limit}`, { site: 'Wikipedia', timeout: 2500 });
    return (data?.pages ?? []).map(p => ({ title: p.title, description: p.description ?? '' }));
}

async function wikipedia(query) {
    const summaryOf = (title) => getJson(`${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`, { site: 'Wikipedia' });
    // Try the exact title first (what autocomplete gives), then the best search match.
    let page = await summaryOf(query);
    if (!page || page.type === 'no-extract') {
        const [best] = await wikipediaSearch(query, 1).catch(() => []);
        if (best) page = await summaryOf(best.title);
    }
    if (!page?.title || !page.extract) return null;
    return {
        title: page.title,
        description: page.description ?? '',
        extract: page.extract,
        disambiguation: page.type === 'disambiguation',
        thumbnail: page.thumbnail?.source ?? null,
        url: page.content_urls?.desktop?.page ?? `${WIKI}/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    };
}

// ─── Modrinth ──────────────────────────────────────────────────────────────────────

const MODRINTH = 'https://api.modrinth.com/v2';
const LOADERS = {
    fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', liteloader: 'LiteLoader',
    paper: 'Paper', spigot: 'Spigot', bukkit: 'Bukkit', purpur: 'Purpur', folia: 'Folia', sponge: 'Sponge',
    velocity: 'Velocity', bungeecord: 'BungeeCord', waterfall: 'Waterfall', datapack: 'Data pack',
    iris: 'Iris', optifine: 'OptiFine', canvas: 'Canvas', vanilla: 'Vanilla', minecraft: 'Minecraft',
};

async function modrinthSearch(query, limit = 10) {
    const data = await getJson(`${MODRINTH}/search?query=${encodeURIComponent(query)}&limit=${limit}`, { site: 'Modrinth', timeout: 2500 });
    return (data?.hits ?? []).map(h => ({ slug: h.slug, title: h.title, type: h.project_type, author: h.author }));
}

/** "1.16.3 – 1.21.4 (42 versions)" from a list of game versions, ignoring snapshots. */
function versionRange(versions = []) {
    const releases = versions.filter(v => /^\d+\.\d+(\.\d+)?$/.test(v));
    const list = releases.length ? releases : versions;
    if (!list.length) return 'Unknown';
    const sorted = [...list].sort((a, b) => {
        const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
        for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
        return 0;
    });
    return sorted.length === 1 ? sorted[0] : `${sorted[0]} – ${sorted.at(-1)} (${sorted.length} versions)`;
}

async function modrinth(query) {
    // Autocomplete gives a slug; typed text gets searched.
    let project = /^[\w!@$()`.+,"-]{3,64}$/.test(query)
        ? await getJson(`${MODRINTH}/project/${encodeURIComponent(query)}`, { site: 'Modrinth' })
        : null;
    if (!project) {
        const [best] = await modrinthSearch(query, 1);
        if (!best) return null;
        project = await getJson(`${MODRINTH}/project/${encodeURIComponent(best.slug)}`, { site: 'Modrinth' });
        if (!project) return null;
    }

    const [versions, members] = await Promise.all([
        getJson(`${MODRINTH}/project/${project.id}/version?include_changelog=false`, { site: 'Modrinth' }).catch(() => null),
        getJson(`${MODRINTH}/project/${project.id}/members`, { site: 'Modrinth' }).catch(() => null),
    ]);
    const latest = Array.isArray(versions) && versions.length
        ? [...versions].sort((a, b) => Date.parse(b.date_published) - Date.parse(a.date_published))[0]
        : null;
    const owner = members?.find(m => m.role === 'Owner') ?? members?.[0];

    return {
        title: project.title,
        description: project.description ?? '',
        type: project.project_type,
        author: owner?.user?.username ?? null,
        downloads: project.downloads ?? 0,
        followers: project.followers ?? 0,
        icon: project.icon_url || null,
        loaders: (project.loaders ?? []).map(l => LOADERS[l] ?? l),
        gameVersions: versionRange(project.game_versions),
        latest: latest ? { number: latest.version_number, published: Date.parse(latest.date_published) } : null,
        updated: Date.parse(project.updated),
        url: `https://modrinth.com/${project.project_type}/${project.slug}`,
    };
}

// ─── CurseForge (only used when CURSEFORGE_API_KEY is set) ─────────────────────────────

const CURSEFORGE = 'https://api.curseforge.com/v1';
const CF_MINECRAFT = 432;
const CF_LOADERS = { 1: 'Forge', 4: 'Fabric', 5: 'Quilt', 6: 'NeoForge' };

const curseforgeEnabled = () => Boolean(process.env.CURSEFORGE_API_KEY);
const cfHeaders = () => ({ 'x-api-key': process.env.CURSEFORGE_API_KEY });

async function curseforgeSearch(query, limit = 10) {
    const data = await getJson(`${CURSEFORGE}/mods/search?gameId=${CF_MINECRAFT}&searchFilter=${encodeURIComponent(query)}&sortField=2&sortOrder=desc&pageSize=${limit}`,
        { site: 'CurseForge', headers: cfHeaders(), timeout: 2500 });
    return (data?.data ?? []).map(m => ({ id: m.id, title: m.name }));
}

async function curseforge(query) {
    let mod = null;
    if (/^\d+$/.test(query)) mod = (await getJson(`${CURSEFORGE}/mods/${query}`, { site: 'CurseForge', headers: cfHeaders() }))?.data ?? null;
    if (!mod) {
        const data = await getJson(`${CURSEFORGE}/mods/search?gameId=${CF_MINECRAFT}&searchFilter=${encodeURIComponent(query)}&sortField=2&sortOrder=desc&pageSize=1`,
            { site: 'CurseForge', headers: cfHeaders() });
        mod = data?.data?.[0] ?? null;
    }
    if (!mod) return null;
    const files = mod.latestFilesIndexes ?? [];
    return {
        title: mod.name,
        description: mod.summary ?? '',
        authors: (mod.authors ?? []).map(a => a.name),
        downloads: mod.downloadCount ?? 0,
        icon: mod.logo?.thumbnailUrl ?? null,
        loaders: [...new Set(files.map(f => CF_LOADERS[f.modLoader]).filter(Boolean))],
        gameVersions: versionRange([...new Set(files.map(f => f.gameVersion))]),
        latestFile: files[0]?.filename ?? null,
        updated: Date.parse(mod.dateModified),
        url: mod.links?.websiteUrl ?? `https://www.curseforge.com/minecraft/mc-mods/${mod.slug}`,
    };
}

// ─── GitHub ──────────────────────────────────────────────────────────────────────

const GITHUB = 'https://api.github.com';
const ghHeaders = () => ({
    Accept: 'application/vnd.github+json',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

/** "owner/repo", a github.com link, or a username. */
function parseGithub(input) {
    const s = input.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\.git$/i, '').replace(/^@/, '').split(/[?#]/)[0];
    const [owner, repo] = s.split('/').filter(Boolean);
    const valid = (x) => x && /^[\w.-]{1,100}$/.test(x);
    if (!valid(owner)) return null;
    return valid(repo) ? { owner, repo } : { owner };
}

async function github(input) {
    const target = parseGithub(input);
    if (!target) return null;

    if (target.repo) {
        const r = await getJson(`${GITHUB}/repos/${target.owner}/${target.repo}`, { site: 'GitHub', headers: ghHeaders() });
        if (!r) return null;
        return {
            kind: 'repo',
            name: r.full_name,
            description: r.description ?? '',
            avatar: r.owner?.avatar_url ?? null,
            stars: r.stargazers_count, forks: r.forks_count, issues: r.open_issues_count, watchers: r.subscribers_count,
            language: r.language, licence: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
            pushed: Date.parse(r.pushed_at), created: Date.parse(r.created_at),
            topics: r.topics ?? [], archived: r.archived, fork: r.fork,
            url: r.html_url,
        };
    }

    const u = await getJson(`${GITHUB}/users/${target.owner}`, { site: 'GitHub', headers: ghHeaders() });
    if (!u) return null;
    return {
        kind: 'user',
        name: u.login, displayName: u.name, bio: u.bio ?? '', type: u.type,
        avatar: u.avatar_url, repos: u.public_repos, followers: u.followers, following: u.following,
        location: u.location, company: u.company, blog: u.blog,
        created: Date.parse(u.created_at),
        url: u.html_url,
    };
}

// ─── Minecraft Wiki ────────────────────────────────────────────────────────────────

const MCWIKI = 'https://minecraft.wiki';
const mcwikiUrl = (title) => `${MCWIKI}/w/${encodeURIComponent(title.replace(/ /g, '_'))}`;

async function mcwikiSearch(query, limit = 10) {
    const data = await getJson(`${MCWIKI}/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=${limit}&namespace=0&format=json`,
        { site: 'the Minecraft Wiki', timeout: 2500 });
    return Array.isArray(data?.[1]) ? data[1] : [];
}

async function mcwiki(query) {
    // Best matching page, with its intro text and picture where the wiki provides them.
    const data = await getJson(
        `${MCWIKI}/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=1&gsrnamespace=0` +
        '&prop=extracts|pageimages&exintro=1&explaintext=1&exchars=900&piprop=thumbnail&pithumbsize=256&redirects=1&format=json',
        { site: 'the Minecraft Wiki' },
    );
    const page = Object.values(data?.query?.pages ?? {})[0];
    if (!page?.title) return null;

    let summary = (page.extract ?? '').trim();
    if (!summary) {
        // Fallback: the search snippet, in case the wiki doesn't give page extracts.
        const s = await getJson(`${MCWIKI}/api.php?action=query&list=search&srsearch=${encodeURIComponent(page.title)}&srlimit=1&format=json`, { site: 'the Minecraft Wiki' }).catch(() => null);
        summary = stripHtml(s?.query?.search?.[0]?.snippet ?? '').trim();
        if (summary) summary += '…';
    }
    return {
        title: page.title,
        summary: summary || 'Open the page to read more.',
        thumbnail: page.thumbnail?.source ?? null,
        url: mcwikiUrl(page.title),
    };
}

module.exports = {
    LookupError, clip, stripHtml, versionRange, parseGithub,
    thesaurus, definition,
    wikipedia, wikipediaSearch,
    modrinth, modrinthSearch,
    curseforge, curseforgeSearch, curseforgeEnabled,
    github,
    mcwiki, mcwikiSearch,
};
