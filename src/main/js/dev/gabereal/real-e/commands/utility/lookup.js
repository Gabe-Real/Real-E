const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { text, divider, section, buttons, heading, v2, notice } = require('../../utils/ui');
const src = require('../../modules/lookup/sources');

const { LookupError, clip } = src;

// Components V2 messages allow 4000 characters of text in total.
const MAX_TEXT = 4000;

const n = (v) => (v ?? 0).toLocaleString('en-GB');
const ago = (ms) => (Number.isFinite(ms) ? `<t:${Math.floor(ms / 1000)}:R>` : 'Unknown');
const date = (ms) => (Number.isFinite(ms) ? `<t:${Math.floor(ms / 1000)}:D>` : 'Unknown');

/** Puts the picture on the right when there is one. */
const withPicture = (content, image) => (image ? section(content, image) : text(content));

const PROJECT_TYPES = {
    mod: 'Mod', modpack: 'Modpack', resourcepack: 'Resource pack', shader: 'Shader',
    plugin: 'Plugin', datapack: 'Data pack', minecraft_java_server: 'Server',
};

// ─── Reply builders ─────────────────────────────────────────────────────────────────

function thesaurusReply(word, { synonyms, antonyms }) {
    const parts = [];
    if (synonyms.length) parts.push(`### Synonyms\n${synonyms.map(w => `- ${w}`).join('\n')}`);
    if (antonyms.length) parts.push(`### Antonyms\n${antonyms.map(w => `- ${w}`).join('\n')}`);
    if (!parts.length) return null;
    return v2([heading(`📚 Thesaurus: ${clip(word, 80)}`, 'Words with similar and opposite meanings'), divider(), text(parts.join('\n'))]);
}

function definitionReply(entry) {
    const title = heading(`📚 ${entry.word}`, entry.phonetic ? `/${entry.phonetic}/` : 'Definition');
    const body = entry.meanings
        .map(m => `### ${m.partOfSpeech}\n${m.definitions.slice(0, 5).map((d, i) => `${i + 1}. ${d}`).join('\n')}`)
        .join('\n');
    return v2([title, divider(), text(clip(body, MAX_TEXT - 200))]);
}

function wikipediaReply(page) {
    const top = `## 📖 ${page.title}${page.description ? `\n-# ${clip(page.description, 150)}` : ''}\n` +
        (page.disambiguation ? `**${page.title}** can mean a few different things. Open the page to pick one.` : clip(page.extract, 1200));
    return v2([
        withPicture(top, page.thumbnail),
        divider(),
        buttons({ url: page.url, label: 'Read on Wikipedia' }),
    ]);
}

function modrinthReply(p) {
    const type = PROJECT_TYPES[p.type] ?? 'Project';
    const top = `## 🧩 ${p.title}\n-# ${type}${p.author ? ` by ${p.author}` : ''}\n${clip(p.description, 400)}`;
    const stats = [
        `**Downloads:** ${n(p.downloads)} · **Followers:** ${n(p.followers)}`,
        p.latest ? `**Latest version:** ${clip(p.latest.number, 80)} (${ago(p.latest.published)})` : null,
        p.loaders.length ? `**Loaders:** ${p.loaders.join(', ')}` : null,
        `**Minecraft:** ${p.gameVersions}`,
        `**Updated:** ${ago(p.updated)}`,
    ].filter(Boolean).join('\n');
    return v2([withPicture(top, p.icon), divider(), text(stats), buttons({ url: p.url, label: 'View on Modrinth' })]);
}

function curseforgeReply(p) {
    const top = `## 🔥 ${p.title}\n-# ${p.authors.length ? `By ${p.authors.slice(0, 3).join(', ')}` : 'CurseForge project'}\n${clip(p.description, 400)}`;
    const stats = [
        `**Downloads:** ${n(p.downloads)}`,
        p.latestFile ? `**Latest file:** ${clip(p.latestFile, 80)}` : null,
        p.loaders.length ? `**Loaders:** ${p.loaders.join(', ')}` : null,
        `**Minecraft:** ${p.gameVersions}`,
        `**Updated:** ${ago(p.updated)}`,
    ].filter(Boolean).join('\n');
    return v2([withPicture(top, p.icon), divider(), text(stats), buttons({ url: p.url, label: 'View on CurseForge' })]);
}

function githubReply(g) {
    if (g.kind === 'repo') {
        const notes = [g.archived && 'Archived (read-only)', g.fork && 'Fork'].filter(Boolean).join(' · ');
        const top = `## 💻 ${g.name}\n-# ${notes || 'GitHub repository'}\n${clip(g.description, 400) || 'No description'}`;
        const stats = [
            `**Stars:** ${n(g.stars)} · **Forks:** ${n(g.forks)} · **Open issues:** ${n(g.issues)}`,
            `**Language:** ${g.language ?? 'Not set'}${g.licence ? ` · **Licence:** ${g.licence}` : ''}`,
            `**Last push:** ${ago(g.pushed)}`,
            `**Created:** ${date(g.created)}`,
            g.topics.length ? `**Topics:** ${g.topics.slice(0, 10).join(', ')}` : null,
        ].filter(Boolean).join('\n');
        return v2([withPicture(top, g.avatar), divider(), text(stats), buttons({ url: g.url, label: 'View on GitHub' })]);
    }

    const top = `## 💻 ${g.displayName ? `${g.displayName} (${g.name})` : g.name}\n-# ${g.type === 'Organization' ? 'GitHub organisation' : 'GitHub user'}` +
        (g.bio ? `\n${clip(g.bio, 300)}` : '');
    const stats = [
        `**Public repos:** ${n(g.repos)} · **Followers:** ${n(g.followers)} · **Following:** ${n(g.following)}`,
        g.company ? `**Company:** ${clip(g.company, 80)}` : null,
        g.location ? `**Location:** ${clip(g.location, 80)}` : null,
        g.blog ? `**Website:** ${clip(g.blog, 120)}` : null,
        `**Joined:** ${date(g.created)}`,
    ].filter(Boolean).join('\n');
    return v2([withPicture(top, g.avatar), divider(), text(stats), buttons({ url: g.url, label: 'View on GitHub' })]);
}

function mcwikiReply(page) {
    return v2([
        withPicture(`## ⛏️ ${page.title}\n-# Minecraft Wiki\n${clip(page.summary, 1200)}`, page.thumbnail),
        divider(),
        buttons({ url: page.url, label: 'Read on the Minecraft Wiki' }),
    ]);
}

// Each subcommand: how to fetch, how to show it, and what to say when nothing matches.
const LOOKUPS = {
    thesaurus: { fetch: src.thesaurus, reply: (r, q) => thesaurusReply(q, r), missing: (q) => `No synonyms or antonyms found for **${clip(q, 80)}**` },
    definition: { fetch: src.definition, reply: definitionReply, missing: (q) => `No definition found for **${clip(q, 80)}**. Check the spelling?` },
    wikipedia: { fetch: src.wikipedia, reply: wikipediaReply, missing: (q) => `No Wikipedia article found for **${clip(q, 80)}**` },
    modrinth: { fetch: src.modrinth, reply: modrinthReply, missing: (q) => `Nothing on Modrinth matches **${clip(q, 80)}**` },
    curseforge: { fetch: src.curseforge, reply: curseforgeReply, missing: (q) => `Nothing on CurseForge matches **${clip(q, 80)}**` },
    github: { fetch: src.github, reply: githubReply, missing: (q) => `No GitHub repo or user called **${clip(q, 80)}**. Use \`owner/repo\` for a repo, or just a username` },
    mcwiki: { fetch: src.mcwiki, reply: mcwikiReply, missing: (q) => `No Minecraft Wiki page found for **${clip(q, 80)}**` },
};

// Autocomplete suggestions: subcommand → (typed text) → [{ name, value }]
const SUGGEST = {
    wikipedia: async (q) => (await src.wikipediaSearch(q)).map(p => ({ name: clip(`${p.title}${p.description ? ` · ${p.description}` : ''}`, 100), value: clip(p.title, 100) })),
    modrinth: async (q) => (await src.modrinthSearch(q)).map(p => ({ name: clip(`${p.title} · ${PROJECT_TYPES[p.type] ?? p.type} by ${p.author}`, 100), value: clip(p.slug, 100) })),
    curseforge: async (q) => (await src.curseforgeSearch(q)).map(p => ({ name: clip(p.title, 100), value: String(p.id) })),
    mcwiki: async (q) => (await src.mcwikiSearch(q)).map(t => ({ name: clip(t, 100), value: clip(t, 100) })),
};

function buildData() {
    const data = new SlashCommandBuilder()
        .setName('lookup')
        .setDescription('Look things up: words, Wikipedia, Minecraft mods, GitHub, etc.')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM);

    const add = (name, description, queryHelp, autocomplete = false) => data.addSubcommand(sub => sub
        .setName(name)
        .setDescription(description)
        .addStringOption(o => o.setName('query').setDescription(queryHelp).setRequired(true).setMaxLength(100).setAutocomplete(autocomplete)));

    add('thesaurus', 'Get 3 synonyms and antonyms for a word', 'The word to search for');
    add('definition', 'Look up the definition of a word', 'The word you\'re looking for');
    add('wikipedia', 'A short summary of a Wikipedia article', 'What to look up (start typing for suggestions)', true);
    add('modrinth', 'A mod, modpack, plugin or resource pack on Modrinth', 'The project name (start typing for suggestions)', true);
    // CurseForge needs an API key, so the subcommand only exists when one is set in .env.
    if (src.curseforgeEnabled()) add('curseforge', 'A Minecraft mod on CurseForge', 'The mod name (start typing for suggestions)', true);
    add('github', 'A GitHub repository or user', 'owner/repo, a github.com link, or a username');
    add('mcwiki', 'Search the Minecraft Wiki', 'What to look up (start typing for suggestions)', true);
    return data;
}

module.exports = {
    data: buildData(),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const lookup = LOOKUPS[sub];
        const query = interaction.options.getString('query', true).trim();
        if (!lookup) return;

        // These all go out to other websites, which can take more than Discord's 3 seconds.
        await interaction.deferReply();

        // "Nothing found" and errors are shown only to the person who asked, so the public placeholder is removed.
        const privately = async (title, why) => {
            await interaction.deleteReply().catch(() => {});
            return interaction.followUp(notice(title, why, { ephemeral: true }));
        };

        let result;
        try {
            result = await lookup.fetch(query);
        } catch (err) {
            if (err instanceof LookupError) return privately('🔍 Lookup failed', err.message);
            console.error(`[lookup ${sub}]`, err);
            return privately('🔍 Lookup failed', 'Something went wrong. Try again in a minute');
        }

        const reply = result && lookup.reply(result, query);
        if (!reply) return privately('🔍 Nothing found', lookup.missing(query));
        return interaction.editReply(reply);
    },

    async autocomplete(interaction) {
        const sub = interaction.options.getSubcommand();
        const typed = interaction.options.getFocused().trim();
        const suggest = SUGGEST[sub];
        if (!suggest || typed.length < 2) return interaction.respond([]);
        try {
            return await interaction.respond((await suggest(typed)).slice(0, 25));
        } catch {
            return interaction.respond([]).catch(() => {});
        }
    },
};
