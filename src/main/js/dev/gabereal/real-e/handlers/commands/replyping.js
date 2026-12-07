const AntiReply = require('../../schemas/replyping/replyping');
const ReplyPingStrike = require('../../schemas/replyping/strikes');
const ms = require('ms');
const ModLog = require("../../schemas/logging/modlogs");
const { EmbedBuilder, MessageReferenceType } = require("discord.js");

const MAX_TIMEOUT = 28 * 24 * 60 * 60 * 1000; // Discord won't time anyone out for longer than 28 days
const long = (n) => ms(n, { long: true });
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]}`;

/**
 * Works out the timeout for this reply ping. With stacking on, it's the next step on the server's
 * ladder (and the count resets after the server's reset time without a reply ping).
 */
async function getPunishment(doc, guildId, userId, protectedUser) {
    const stacking = doc.stacking;
    if (!stacking?.enabled || !stacking.steps?.length) {
        return { timeout: Math.min(protectedUser.timeout, MAX_TIMEOUT), strike: null };
    }

    const strike = await ReplyPingStrike.findOne({ guildId, userId });
    const stillCounting = strike && Date.now() - strike.lastAt.getTime() <= stacking.resetAfter;
    const count = (stillCounting ? strike.count : 0) + 1;
    const steps = stacking.steps;

    return {
        timeout: Math.min(steps[Math.min(count - 1, steps.length - 1)], MAX_TIMEOUT),
        strike: {
            count,
            next: Math.min(steps[Math.min(count, steps.length - 1)], MAX_TIMEOUT),
            resetAfter: stacking.resetAfter,
        },
    };
}

module.exports = {
    name: 'replyping',

    async handle(client, message) {
        if (!message.guild || message.author.bot) return;
        if (!message.reference || !message.reference.messageId) return;

        // Only act on actual replies. Forwarded messages also carry a reference, but it points to a
        // message in another channel — fetching it here would always throw "Unknown Message".
        if (MessageReferenceType && message.reference.type != null &&
            message.reference.type !== MessageReferenceType.Default) {
            return;
        }

        try {
            const doc = await AntiReply.findOne({ guildId: message.guild.id });
            if (!doc || doc.protectedUsers.length === 0) return;

            if (doc.exemptChannels && doc.exemptChannels.includes(message.channel.id)) return;

            // The replied-to message may have been deleted. Bail quietly instead of throwing.
            const repliedMessage = await message.channel.messages
                .fetch(message.reference.messageId)
                .catch(() => null);
            if (!repliedMessage) return;

            const protectedUser = doc.protectedUsers.find(u => u.userId === repliedMessage.author.id);
            if (!protectedUser) return;

            if (message.mentions.users.has(repliedMessage.author.id)) {
                const member = await message.guild.members.fetch(message.author.id).catch(() => null);
                if (!member) return;

                if (doc.exemptRoles && doc.exemptRoles.length > 0) {
                    const hasExemptRole = member.roles.cache.some(role => doc.exemptRoles.includes(role.id));
                    if (hasExemptRole) return;
                }

                if (!member.moderatable) return;

                const { timeout, strike } = await getPunishment(doc, message.guild.id, member.id, protectedUser);
                const strikeText = strike ? ` (${ordinal(strike.count)} reply ping)` : '';

                await member.timeout(timeout, `Reply pinged protected user (${repliedMessage.author.tag})${strikeText}`);

                // Only count the strike once the timeout actually worked.
                if (strike) {
                    await ReplyPingStrike.updateOne(
                        { guildId: message.guild.id, userId: member.id },
                        { count: strike.count, lastAt: new Date() },
                        { upsert: true },
                    );
                }

                const stackingNote = strike
                    ? `\n-# This is your ${ordinal(strike.count)} reply ping. Next time it will be **${long(strike.next)}**. ` +
                      `This goes back to the start after **${long(strike.resetAfter)}** without reply pinging.`
                    : '';

                await member.send(
                    `## 🔕 Timed out in ${message.guild.name}\n` +
                    `You've been timed out for **${long(timeout)}** because you reply pinged **${repliedMessage.author.tag}**. ` +
                    `Please turn off the @ mention when replying to them.${stackingNote}`
                ).catch(() => {});

                const modlogData = await ModLog.findOne({ guildId: message.guild.id });
                if (modlogData?.modlogChannelId) {
                    const modlogChannel = await message.guild.channels.fetch(modlogData.modlogChannelId).catch(() => null);
                    if (modlogChannel?.isTextBased()) {
                        const embed = new EmbedBuilder()
                            .setTitle('❗ User Reply Pinged')
                            .setColor('Yellow')
                            .addFields(
                                { name: 'User', value: `${member.user.username} (${member.id})`, inline: false },
                                { name: 'Reply Pinged', value: `${repliedMessage.author.username} (${repliedMessage.author.id})`, inline: false },
                                { name: 'Channel', value: `${message.channel.name} (${message.channel.id})`, inline: false },
                                { name: 'Timeout Duration', value: long(timeout), inline: false },
                                ...(strike ? [{ name: 'Stacking', value: `${ordinal(strike.count)} reply ping · next: ${long(strike.next)}`, inline: false }] : [])
                            )
                            .setTimestamp();

                        await modlogChannel.send({ embeds: [embed] }).catch(() => null);
                    }
                }
            }

        } catch (err) {
            console.error('Anti-reply system error:', err);
        }
    }
};