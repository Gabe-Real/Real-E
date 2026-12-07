const { EmbedBuilder, AuditLogEvent } = require('discord.js');
const ms = require('ms');
const { sendModLog } = require('../../utils/modlog');
const { createCase, caseLabel } = require('../../utils/cases');
const { cancelUnban } = require('../../utils/tempBans');

// Logs kicks, bans, unbans and timeouts that mods do with Discord's own menus (right-click → Kick,
// Ban, Timeout, or the server's ban list), and gives each one a case so /history stays complete.
// Real-E's own /kick, /ban, /unban and /mute already log themselves, so anything Real-E did is skipped.
// Needs the View Audit Log permission (Discord only sends these events to bots that have it).

const ACTIONS = {
    [AuditLogEvent.MemberKick]: { case: 'kick', title: '👢 User Kicked', colour: 'Orange' },
    [AuditLogEvent.MemberBanAdd]: { case: 'ban', title: '📛 User Banned', colour: 'Red' },
    [AuditLogEvent.MemberBanRemove]: { case: 'unban', title: '🔓 User Unbanned', colour: 'Green' },
};

/** Was this member update a timeout being set or taken off? Returns { until } or null. */
function timeoutChange(entry) {
    const change = entry.changes?.find(c => c.key === 'communication_disabled_until');
    if (!change) return null;
    return { until: change.new ? new Date(change.new).getTime() : null };
}

/** "10m", "1h", "1d" etc., rounded to the nearest minute so Discord's 1 week shows as 7d, not 6d 23h. */
function timeoutLength(until, from) {
    const minutes = Math.max(1, Math.round((until - from) / 60_000));
    return ms(minutes * 60_000);
}

module.exports = {
    name: 'guildAuditLogEntryCreate',

    async execute(entry, guild, client) {
        if (!entry.executorId || entry.executorId === client.user.id) return;

        let info = ACTIONS[entry.action];
        let duration;

        if (entry.action === AuditLogEvent.MemberUpdate) {
            const timeout = timeoutChange(entry);
            if (!timeout) return; // some other member change, like a nickname
            if (timeout.until && timeout.until > Date.now()) {
                duration = timeoutLength(timeout.until, entry.createdTimestamp);
                info = { case: 'mute', title: '🔕 User Muted', colour: 'Yellow' };
            } else {
                info = { case: 'unmute', title: '🔔 User Unmuted', colour: 'Green' };
            }
        }
        if (!info) return;

        const target = entry.target?.id ? entry.target : await client.users.fetch(entry.targetId).catch(() => null);
        const moderator = entry.executor ?? await client.users.fetch(entry.executorId).catch(() => null);
        if (!target || !moderator) return;

        // A temp ban set with /ban shouldn't still try to unban someone who was banned for good
        // or already unbanned by hand.
        if (entry.action === AuditLogEvent.MemberBanAdd || entry.action === AuditLogEvent.MemberBanRemove) {
            await cancelUnban(guild.id, target.id).catch(() => {});
        }

        const reason = entry.reason || 'No reason provided';
        const modCase = await createCase({ guild, action: info.case, user: target, moderator, reason, duration });

        const embed = new EmbedBuilder()
            .setTitle(info.title)
            .setColor(info.colour)
            .addFields(
                { name: 'User', value: `${target.tag ?? target.username} (${target.id})`, inline: false },
                { name: 'Reason', value: reason.slice(0, 1024), inline: false },
                ...(duration ? [{ name: 'Duration', value: duration, inline: false }] : []),
                { name: 'Moderator', value: `<@${moderator.id}>`, inline: false },
            )
            .setFooter({ text: [caseLabel(modCase), 'Done with Discord, not Real-E'].filter(Boolean).join(' · ') })
            .setTimestamp();

        await sendModLog(guild, embed);
    },
};
