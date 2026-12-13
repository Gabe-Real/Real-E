// Modrinth project updates: fetching new versions and the Discord card for them.
const {
    ContainerBuilder, TextDisplayBuilder, SectionBuilder, ThumbnailBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const { truncate } = require('./patchnotes');

const API = 'https://api.modrinth.com/v2';
const USER_AGENT = 'Real-E Discord bot (https://github.com/Gabe-Real/Real-E)';
const MODRINTH_GREEN = 0x1BD96A;
const LOADERS = {
    fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', paper: 'Paper', spigot: 'Spigot',
    bukkit: 'Bukkit', purpur: 'Purpur', folia: 'Folia', velocity: 'Velocity', bungeecord: 'BungeeCord',
    waterfall: 'Waterfall', datapack: 'Data pack', iris: 'Iris', optifine: 'OptiFine', minecraft: 'Minecraft',
};
const TYPES = { release: 'Release', beta: 'Beta', alpha: 'Alpha' };

async function getJson(path) {
    const res = await fetch(`${API}${path}`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Modrinth ${res.status} for ${path}`);
    return res.json();
}

const getProject = (idOrSlug) => getJson(`/project/${encodeURIComponent(idOrSlug)}`);

/** Several projects in one request (Modrinth allows lots at once). */
async function getProjects(ids) {
    if (!ids.length) return [];
    const out = [];
    for (let i = 0; i < ids.length; i += 100) {
        out.push(...(await getJson(`/projects?ids=${encodeURIComponent(JSON.stringify(ids.slice(i, i + 100)))}`) ?? []));
    }
    return out;
}

/** A project's versions, newest first. */
async function getVersions(projectId) {
    const versions = await getJson(`/project/${encodeURIComponent(projectId)}/version`) ?? [];
    return versions.sort((a, b) => Date.parse(b.date_published) - Date.parse(a.date_published));
}

/** "1.21.4, 1.21.5" or "1.20.1 – 1.21.5 (8 versions)" for long lists. */
function gameVersions(list = []) {
    if (list.length <= 4) return list.join(', ') || 'Unknown';
    return `${list[0]} – ${list.at(-1)} (${list.length} versions)`;
}

/**
 * The update card: a Modrinth-green box with the project icon, version, changelog (cut to fit),
 * loaders and Minecraft versions, and buttons to open it on Modrinth or download it.
 */
function buildVersionCard(project, version, { header = '', allowedMentions = { parse: [] } } = {}) {
    const url = `https://modrinth.com/${project.project_type ?? 'project'}/${project.slug}/version/${version.id}`;
    const published = Date.parse(version.date_published);
    const type = TYPES[version.version_type] ?? 'Release';
    const top = `### ${project.title} ${version.version_number}\n-# ${version.name && version.name !== version.version_number ? `${version.name} · ` : ''}${type}`;
    const { text, remaining } = truncate((version.changelog ?? '').trim() || 'No changelog given.', 1500 - header.length);

    const titleBlock = project.icon_url
        ? new SectionBuilder()
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(top))
            .setThumbnailAccessory(new ThumbnailBuilder().setURL(project.icon_url))
        : null;

    const container = new ContainerBuilder().setAccentColor(MODRINTH_GREEN);
    if (titleBlock) container.addSectionComponents(titleBlock);
    else container.addTextDisplayComponents(new TextDisplayBuilder().setContent(top));
    container
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`${text}${remaining ? `\n\n[... ${remaining} more lines]` : ''}`))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(
            `**Loaders:** ${(version.loaders ?? []).map(l => LOADERS[l] ?? l).join(', ') || 'Unknown'}\n` +
            `**Minecraft:** ${gameVersions(version.game_versions)}` +
            (Number.isFinite(published) ? `\n-# Released <t:${Math.floor(published / 1000)}:R>` : ''),
        ));

    const file = version.files?.find(f => f.primary) ?? version.files?.[0];
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('View on Modrinth').setURL(url));
    if (file?.url) row.addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Download').setURL(file.url));

    const components = [];
    if (header) components.push(new TextDisplayBuilder().setContent(header));
    components.push(container, row);
    return { components, flags: MessageFlags.IsComponentsV2, allowedMentions };
}

module.exports = { getProject, getProjects, getVersions, buildVersionCard, gameVersions };
