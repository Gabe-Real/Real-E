// Checks for new Minecraft patch notes (every 2 minutes) and new versions of followed Modrinth
// projects (every 15 minutes), and posts them to every server that has alerts set up.
const { ChannelType, PermissionFlagsBits } = require('discord.js');
const McAlerts = require('../../schemas/minecraft/mcAlerts');
const McState = require('../../schemas/minecraft/mcState');
const ModAlert = require('../../schemas/minecraft/modAlert');
const patchnotes = require('./patchnotes');
const modrinth = require('./modrinth');

const PATCHNOTES_EVERY = 2 * 60 * 1000;
const MODRINTH_EVERY = 15 * 60 * 1000;
const MAX_PER_CHECK = 3;        // never dump a backlog into a channel
const KEEP_SEEN = 500;

function fillTemplate(template, values) {
    return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}

/** The text above a post: the role ping and the server's custom message, plus who may be pinged. */
function header({ guildId, roleId, message }, values) {
    const everyone = roleId && roleId === guildId;
    const ping = !roleId ? '' : everyone ? '@everyone' : `<@&${roleId}>`;
    const text = message ? fillTemplate(message, values) : '';
    return {
        header: [ping, text].filter(Boolean).join(' ').slice(0, 1000),
        allowedMentions: everyone ? { parse: ['everyone'] } : { parse: [], roles: roleId ? [roleId] : [] },
    };
}

/** The alert channel, if Real-E can post there. */
async function postableChannel(client, channelId) {
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased?.() || !channel.guild) return null;
    const perms = channel.permissionsFor(channel.guild.members.me);
    return perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]) ? channel : null;
}

/** Posts one patch note to one server's channel, then publishes it and starts a thread if set up to. */
async function postPatchNote(client, config, note) {
    const channel = await postableChannel(client, config.channelId);
    if (!channel) return false;
    const values = { title: note.title, version: note.version, type: note.type === 'release' ? 'release' : 'snapshot', url: patchnotes.readMoreUrl(note.version) };
    const message = await channel.send(patchnotes.buildCard(note, header(config, values)));

    if (config.publish && channel.type === ChannelType.GuildAnnouncement) {
        await message.crosspost().catch(() => {});
    }
    if (config.thread && !channel.isThread()) {
        await message.startThread({ name: patchnotes.threadName(note.title), reason: 'Thread for a Minecraft update' }).catch(() => {});
    }
    return true;
}

async function checkPatchNotes(client) {
    const entries = await patchnotes.getEntries({ fresh: true });
    if (!entries.length) return;

    // First run ever: remember everything that's already out, so nothing old gets posted.
    let state = await McState.findOne({ key: 'patchnotes' });
    if (!state) {
        await McState.create({ key: 'patchnotes', seen: entries.map(e => e.id).slice(0, KEEP_SEEN) });
        return;
    }

    const seen = new Set(state.seen);
    const fresh = entries.filter(e => !seen.has(e.id));
    if (!fresh.length) return;

    const toPost = fresh.slice(0, MAX_PER_CHECK).reverse(); // oldest first, so they appear in order
    const configs = (await McAlerts.find()).filter(c => client.guilds.cache.has(c.guildId));

    for (const entry of toPost) {
        let note;
        try {
            note = await patchnotes.getNote(entry);
        } catch (err) {
            console.warn(`[minecraft] Couldn't load patch note ${entry.id}:`, err.message);
            continue;
        }
        for (const config of configs) {
            if (entry.type !== 'release' && !config.snapshots) continue;
            await postPatchNote(client, config, note)
                .catch(err => console.warn(`[minecraft] Couldn't post ${entry.id} in ${config.guildId}:`, err.message));
        }
        console.log(`[minecraft] Posted ${note.title} to ${configs.length} server(s)`);
    }

    // Everything new counts as seen, including anything skipped because there were too many at once.
    state.seen = [...fresh.map(e => e.id), ...state.seen].slice(0, KEEP_SEEN);
    await state.save();
}

/** Posts one Modrinth version for one follow. */
async function postModVersion(client, sub, project, version) {
    const channel = await postableChannel(client, sub.channelId);
    if (!channel) return false;
    const url = `https://modrinth.com/${project.project_type ?? 'project'}/${project.slug}/version/${version.id}`;
    const values = { project: project.title, version: version.version_number, url };
    await channel.send(modrinth.buildVersionCard(project, version, header(sub, values)));
    return true;
}

async function checkModrinth(client) {
    const subs = (await ModAlert.find()).filter(s => client.guilds.cache.has(s.guildId));
    if (!subs.length) return;

    const byProject = new Map();
    for (const s of subs) {
        if (!byProject.has(s.projectId)) byProject.set(s.projectId, []);
        byProject.get(s.projectId).push(s);
    }

    // One request for every followed project; only projects updated since we last looked get their versions fetched.
    const projects = await modrinth.getProjects([...byProject.keys()]);
    for (const project of projects) {
        const followers = byProject.get(project.id) ?? [];
        const updated = Date.parse(project.updated);
        if (!followers.some(s => updated > s.lastPublishedAt.getTime())) continue;

        let versions;
        try {
            versions = await modrinth.getVersions(project.id);
        } catch (err) {
            console.warn(`[minecraft] Couldn't load versions for ${project.slug}:`, err.message);
            continue;
        }

        for (const sub of followers) {
            const fresh = versions.filter(v => Date.parse(v.date_published) > sub.lastPublishedAt.getTime());
            if (!fresh.length) continue;
            for (const version of fresh.slice(0, MAX_PER_CHECK).reverse()) {
                await postModVersion(client, sub, project, version)
                    .catch(err => console.warn(`[minecraft] Couldn't post ${project.slug} ${version.version_number} in ${sub.guildId}:`, err.message));
            }
            sub.lastPublishedAt = new Date(Date.parse(fresh[0].date_published));
            if (sub.title !== project.title || sub.slug !== project.slug) Object.assign(sub, { title: project.title, slug: project.slug });
            await sub.save();
        }
    }
}

/** Runs `fn` every `ms`, skipping a run if the last one is still going. */
function every(ms, label, fn) {
    let running = false;
    const tick = async () => {
        if (running) return;
        running = true;
        try {
            await fn();
        } catch (err) {
            console.error(`[minecraft] ${label} check failed:`, err.message);
        } finally {
            running = false;
        }
    };
    setTimeout(tick, 10_000).unref();
    setInterval(tick, ms).unref();
}

function startMinecraftPoller(client) {
    every(PATCHNOTES_EVERY, 'Patch notes', () => checkPatchNotes(client));
    every(MODRINTH_EVERY, 'Modrinth', () => checkModrinth(client));
}

module.exports = { startMinecraftPoller, checkPatchNotes, checkModrinth, postPatchNote, header };
