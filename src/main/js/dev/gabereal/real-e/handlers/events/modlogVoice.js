const { EmbedBuilder, AuditLogEvent, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../schemas/logging/modlogs');
const { sendModLog } = require('../../utils/modlog');

// Logs voice moderation to the mod log: server mute/unmute, server deafen/undeafen,
// and moderators disconnecting or moving people out of calls.
// Who did it comes from the audit log, so Real-E needs the View Audit Log permission.

const AUDIT_DELAY = 1500;      // Discord takes a moment to write the audit log entry
const RECENT = 15_000;         // how new an entry has to be to count as "this one"

// Disconnects and moves are grouped in the audit log: the same mod disconnecting 3 people quickly
// is ONE entry with count 3. Remember each entry's count so we can tell when it goes up.
const seenCounts = new Map();
// Handle one guild's events in order, so two disconnects at once don't both claim the same entry.
const queues = new Map();

function queue(guildId, task) {
    const next = (queues.get(guildId) ?? Promise.resolve()).then(task, task);
    queues.set(guildId, next.catch(() => {}));
    return next;
}

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const canReadAudit = (guild) => guild.members.me?.permissions.has(PermissionFlagsBits.ViewAuditLog);

async function fetchEntries(guild, type) {
    try {
        const logs = await guild.fetchAuditLogs({ type, limit: 10 });
        return [...logs.entries.values()];
    } catch {
        return [];
    }
}

/** Finds the grouped entry (disconnect / move) that this event just added to. */
async function findGroupedEntry(guild, type, matches = () => true) {
    const entries = await fetchEntries(guild, type);
    let found = null;
    for (const entry of entries) {
        const count = entry.extra?.count ?? 1;
        const before = seenCounts.get(entry.id);
        seenCounts.set(entry.id, count);
        if (found || !matches(entry)) continue;
        const isNew = before === undefined
            ? Date.now() - entry.createdTimestamp < RECENT
            : count > before;
        if (isNew) found = entry;
    }
    if (seenCounts.size > 2000) seenCounts.delete(seenCounts.keys().next().value);
    return found;
}

/** Finds who server muted / deafened this member just now. */
async function findMemberUpdate(guild, userId, key, value) {
    const entries = await fetchEntries(guild, AuditLogEvent.MemberUpdate);
    return entries.find(e =>
        e.target?.id === userId
        && Date.now() - e.createdTimestamp < RECENT
        && e.changes?.some(c => c.key === key && c.new === value)) ?? null;
}

function buildEmbed({ title, colour, member, channelText, entry, auditOk, extra = [] }) {
    const moderator = entry?.executor
        ? `<@${entry.executor.id}>`
        : auditOk ? 'Unknown' : 'Unknown (Real-E needs **View Audit Log** to see who)';
    const embed = new EmbedBuilder()
        .setTitle(title)
        .setColor(colour)
        .addFields(
            { name: 'User', value: `${member.user.tag} (${member.id})`, inline: false },
            ...extra,
            ...(channelText ? [{ name: 'Channel', value: channelText, inline: false }] : []),
            { name: 'Moderator', value: moderator, inline: true },
        )
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
    if (entry?.reason) embed.addFields({ name: 'Reason', value: entry.reason.slice(0, 1024), inline: false });
    return embed;
}

const TOGGLES = [
    { key: 'serverMute', audit: 'mute', on: ['🔇 Server Muted', 'Orange'], off: ['🔈 Server Unmuted', 'Green'] },
    { key: 'serverDeaf', audit: 'deaf', on: ['🔕 Server Deafened', 'Orange'], off: ['🎧 Server Undeafened', 'Green'] },
];

module.exports = {
    name: 'voiceStateUpdate',

    async execute(oldState, newState, client) {
        const guild = newState.guild;
        const member = newState.member ?? oldState.member;
        if (!guild || !member || member.user.bot) return;

        // Only count mute/deafen changes while they're in a call. Joining a call also "changes" these
        // (from nothing to off, or to on if a mod muted them before they left), which isn't a mod action.
        // The values are copied now, because discord.js keeps updating newState as more voice events arrive.
        const inCallBothTimes = Boolean(oldState.channelId && newState.channelId);
        const changes = TOGGLES
            .filter(t => inCallBothTimes
                && typeof oldState[t.key] === 'boolean' && typeof newState[t.key] === 'boolean'
                && oldState[t.key] !== newState[t.key])
            .map(t => ({ t, turnedOn: newState[t.key] }));
        const oldChannelId = oldState.channelId;
        const newChannelId = newState.channelId;
        const left = Boolean(oldChannelId && !newChannelId);
        const moved = Boolean(oldChannelId && newChannelId && oldChannelId !== newChannelId);
        if (!changes.length && !left && !moved) return;

        // Nothing to do if this server hasn't set a mod log channel.
        const config = await ModLog.findOne({ guildId: guild.id }).lean();
        if (!config?.modlogChannelId) return;

        await queue(guild.id, async () => {
            await wait(AUDIT_DELAY);
            // Everything below needs the audit log to know a moderator did it (not the person themselves).
            const auditOk = canReadAudit(guild);
            if (!auditOk) return;
            const channelId = newChannelId ?? oldChannelId;

            // Server mute / deafen (and turning them off again). Only logged when the audit log shows a
            // moderator did it, so muting or deafening yourself never shows up here.
            for (const { t, turnedOn } of changes) {
                const entry = await findMemberUpdate(guild, member.id, t.audit, turnedOn);
                if (!entry) continue;
                const [title, colour] = turnedOn ? t.on : t.off;
                await sendModLog(guild, buildEmbed({
                    title, colour, member, entry, auditOk,
                    channelText: channelId ? `<#${channelId}>` : null,
                }));
            }

            // Leaving a call is only logged if a moderator did it. Without the audit log we can't
            // tell a disconnect from someone just leaving, so those are skipped.
            if (left) {
                const entry = await findGroupedEntry(guild, AuditLogEvent.MemberDisconnect);
                // /disconnect already logs itself with the real moderator, so skip Real-E's own.
                if (entry && entry.executor?.id !== client.user.id) {
                    await sendModLog(guild, buildEmbed({
                        title: '📵 Disconnected from Voice', colour: 'Red', member, entry, auditOk,
                        channelText: `<#${oldChannelId}>`,
                    }));
                }
            }

            if (moved) {
                const entry = await findGroupedEntry(guild, AuditLogEvent.MemberMove,
                    e => !e.extra?.channel || e.extra.channel.id === newChannelId);
                if (entry) {
                    await sendModLog(guild, buildEmbed({
                        title: '🔀 Moved to Another Call', colour: 'Blurple', member, entry, auditOk,
                        extra: [
                            { name: 'From', value: `<#${oldChannelId}>`, inline: true },
                            { name: 'To', value: `<#${newChannelId}>`, inline: true },
                        ],
                    }));
                }
            }
        });
    },
};
