const { randomBytes } = require('node:crypto');
const {
    SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, EmbedBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const { generateFromMessages } = require('discord-html-transcripts');
const { text, divider, buttons, heading, v2, notice } = require('../../utils/ui');
const { sendModLog } = require('../../utils/modlog');

// Discord only bulk-deletes messages under 14 days old, 100 at a time. Older ones are deleted one by one.
// A minute of margin so a message that turns 14 days old mid-command doesn't make a bulk batch fail.
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000 - 60_000;
const MAX_AMOUNT = 500;
const SCAN_LIMIT = 1000;          // most messages looked through for filtered clears
const CONFIRM_OVER = 50;          // ask before deleting more than this
const CONFIRM_TIMEOUT = 60_000;

const LINK = /https?:\/\/\S+/i;
const INVITE = /(discord\.gg|discord(app)?\.com\/invite)\/[\w-]+/i;

// Each filter: [subcommand description, test(message, options)]
const FILTERS = {
    all: ['Delete the last messages, whoever sent them', () => true],
    user: ['Delete messages from one person', (m, o) => m.author.id === o.user?.id],
    bots: ['Delete messages from bots', (m) => m.author.bot],
    humans: ['Delete messages from people (not bots)', (m) => !m.author.bot],
    links: ['Delete messages with links', (m) => LINK.test(m.content)],
    attachments: ['Delete messages with images or files', (m) => m.attachments.size > 0],
    embeds: ['Delete messages with embeds', (m) => m.embeds.length > 0],
    mentions: ['Delete messages that @mention someone', (m) => m.mentions.users.size > 0 || m.mentions.roles.size > 0 || m.mentions.everyone],
    contains: ['Delete messages containing some text', (m, o) => m.content.toLowerCase().includes(o.text.toLowerCase())],
    stickers: ['Delete messages with stickers', (m) => m.stickers.size > 0],
    invites: ['Delete messages with Discord invite links', (m) => INVITE.test(m.content)],
};

const FILTER_NAMES = {
    all: 'All messages', user: 'From one person', bots: 'From bots', humans: 'From people', links: 'With links',
    attachments: 'With images or files', embeds: 'With embeds', mentions: 'With mentions', contains: 'Containing text',
    stickers: 'With stickers', invites: 'With invite links',
};

// Clears waiting for the ✅ button: token → { userId, channelId, messages, options, expires }
const pending = new Map();

function buildData() {
    const data = new SlashCommandBuilder()
        .setName('clear')
        .setDescription('Delete messages in this channel, with filters')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .setContexts(InteractionContextType.Guild);

    for (const [name, [description]] of Object.entries(FILTERS)) {
        data.addSubcommand(sub => {
            sub.setName(name).setDescription(description);
            if (name === 'user') sub.addUserOption(o => o.setName('user').setDescription('Whose messages to delete').setRequired(true));
            if (name === 'contains') sub.addStringOption(o => o.setName('text').setDescription('Delete messages with this text in them').setRequired(true).setMaxLength(200));
            sub.addIntegerOption(o => o.setName('amount').setDescription(`How many matching messages to delete (1-${MAX_AMOUNT})`).setRequired(true).setMinValue(1).setMaxValue(MAX_AMOUNT));
            if (name !== 'user') sub.addUserOption(o => o.setName('user').setDescription('Only messages from this person'));
            if (name !== 'contains') sub.addStringOption(o => o.setName('text').setDescription('Only messages containing this text').setMaxLength(200));
            return sub;
        });
    }
    return data;
}

/**
 * Looks back through the channel for the last `amount` messages that match.
 * Messages under 14 days old go in `recent` (bulk-deleted, fast). Older ones go in `old` (Discord only
 * lets them be deleted one at a time, which is slower). Pinned and undeletable ones are counted, not deleted.
 */
async function findMessages(channel, filter, options) {
    const test = FILTERS[filter][1];
    const extra = (m) => (!options.user || m.author.id === options.user.id)
        && (!options.text || m.content.toLowerCase().includes(options.text.toLowerCase()));
    const result = { recent: [], old: [], pinned: 0, other: 0, scanned: 0 };
    const cutoff = Date.now() - FOURTEEN_DAYS;
    const limit = filter === 'all' && !options.user && !options.text ? options.amount : SCAN_LIMIT;
    let before;

    while (result.scanned < limit) {
        const batch = await channel.messages.fetch({ limit: Math.min(100, limit - result.scanned), ...(before ? { before } : {}) });
        if (!batch.size) break;
        for (const m of batch.values()) {
            result.scanned++;
            if (!test(m, options) || !extra(m)) continue;
            if (m.pinned) result.pinned++;
            else if (m.createdTimestamp >= cutoff && m.bulkDeletable) result.recent.push(m);
            else if (m.createdTimestamp < cutoff && m.deletable) result.old.push(m);
            else result.other++;
            if (result.recent.length + result.old.length + result.pinned + result.other >= options.amount) return result;
        }
        before = batch.last().id;
    }
    return result;
}

const total = (found) => found.recent.length + found.old.length;

/** "2 pinned, 1 that can't be deleted" (or '' when nothing was skipped). */
function skipped(found) {
    return [
        found.pinned && `${found.pinned} pinned`,
        found.other && `${found.other} that can't be deleted`,
    ].filter(Boolean).join(', ');
}

/** "Deleted 87 (12 older than 14 days) · skipped 2 pinned" */
function summary(found, { deleted, oldDeleted, missed }) {
    const s = [skipped(found), missed && `${missed} that had already gone`].filter(Boolean).join(', ');
    return `Deleted ${deleted}${oldDeleted ? ` (${oldDeleted} older than 14 days)` : ''}${s ? ` · skipped ${s}` : ''}`;
}

/** Old messages are deleted one by one, roughly one a second. "about 2 minutes" for the confirm message. */
function slowNote(found) {
    if (!found.old.length) return '';
    const minutes = Math.max(1, Math.round(found.old.length * 1.2 / 60));
    return `\n-# ${found.old.length} of them are older than 14 days. Discord makes those go one at a time, so this takes about ${minutes} minute${minutes === 1 ? '' : 's'}`;
}

/**
 * Deletes everything found: recent messages in batches of 100, then old ones one at a time.
 * `onProgress(done, total)` is called now and then so the reply can show a count.
 * Logs to the mod log with a transcript of what was deleted.
 */
async function deleteMessages(interaction, channel, found, options, onProgress = async () => {}) {
    const gone = [];
    for (let i = 0; i < found.recent.length; i += 100) {
        const chunk = found.recent.slice(i, i + 100);
        if (chunk.length === 1) {
            if (await chunk[0].delete().then(() => true).catch(() => false)) gone.push(chunk[0]);
        } else {
            const removed = await channel.bulkDelete(chunk.map(m => m.id), true).catch(() => null);
            if (removed) gone.push(...chunk.filter(m => removed.has(m.id)));
        }
    }

    let oldDeleted = 0;
    let lastUpdate = Date.now();
    for (const m of found.old) {
        // discord.js waits for Discord's rate limit between these by itself.
        if (await m.delete().then(() => true).catch(() => false)) {
            gone.push(m);
            oldDeleted++;
        }
        if (Date.now() - lastUpdate > 5000) {
            lastUpdate = Date.now();
            await onProgress(gone.length, total(found)).catch(() => {});
        }
    }

    if (gone.length) {
        const embed = new EmbedBuilder()
            .setTitle('🧹 Messages Cleared')
            .setColor('Orange')
            .addFields(
                { name: 'Channel', value: `<#${channel.id}>`, inline: true },
                { name: 'Deleted', value: String(gone.length), inline: true },
                { name: 'Filter', value: describeFilter(options), inline: false },
                { name: 'Moderator', value: `<@${interaction.user.id}>`, inline: true },
            )
            .setTimestamp();
        const files = [];
        try {
            // Oldest first, so the transcript reads like the channel did.
            const messages = [...gone].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
            files.push(await generateFromMessages(messages, channel, {
                filename: `cleared-${channel.name}-${new Date().toISOString().slice(0, 10)}.html`,
                saveImages: false,
                poweredBy: false,
            }));
            embed.setFooter({ text: 'To see the deleted messages, download the attached transcript and open it in your browser' });
        } catch (err) {
            console.warn('[clear] Transcript failed:', err.message);
        }
        await sendModLog(interaction.guild, embed, { files });
    }
    return { deleted: gone.length, oldDeleted, missed: total(found) - gone.length };
}

/** Runs the delete, showing "Deleting... 40 of 120" while old messages go one by one, then the result. */
async function runDelete(interaction, channel, found, options) {
    const progress = (done, all) => interaction.editReply(v2([heading('🧹 Deleting...', `${done} of ${all} done. Older messages go one at a time`)]));
    if (found.old.length) await progress(0, total(found)).catch(() => {});
    const result = await deleteMessages(interaction, channel, found, options, progress);
    // If this took longer than Discord allows (15 minutes), the reply can't be edited any more. The mod log still has it.
    return interaction.editReply(v2([heading('🧹 Messages cleared', summary(found, result))])).catch(() => {});
}

function describeFilter({ filter, user, text: t }) {
    return [
        FILTER_NAMES[filter],
        user && filter !== 'user' ? `from ${user.tag ?? user.username}` : user ? `(${user.tag ?? user.username})` : null,
        t ? `containing "${t.slice(0, 100)}"` : null,
    ].filter(Boolean).join(' ');
}

module.exports = {
    data: buildData(),

    async execute(interaction) {
        const channel = interaction.channel;
        const me = interaction.guild.members.me;
        const filter = interaction.options.getSubcommand();
        const options = {
            filter,
            amount: interaction.options.getInteger('amount', true),
            user: interaction.options.getUser('user'),
            text: interaction.options.getString('text')?.trim() || null,
        };

        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
            return interaction.reply(notice('🔒 Not allowed', 'You need **Manage Messages** in this channel', { ephemeral: true }));
        }
        const botPerms = channel?.permissionsFor?.(me);
        if (!channel?.bulkDelete || !botPerms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages])) {
            return interaction.reply(notice('🔒 Real-E can\'t do that here', 'Real-E needs **View Channel**, **Read Message History** and **Manage Messages** in this channel', { ephemeral: true }));
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const found = await findMessages(channel, filter, options);

        if (!total(found)) {
            const why = skipped(found) ? `Skipped ${skipped(found)}` : `No matching messages in the last ${found.scanned} messages`;
            return interaction.editReply(v2([heading('🧹 Nothing to delete', why)]));
        }

        if (total(found) > CONFIRM_OVER) {
            const token = randomBytes(6).toString('hex');
            pending.set(token, { userId: interaction.user.id, channelId: channel.id, found, options, expires: Date.now() + CONFIRM_TIMEOUT });
            setTimeout(() => pending.delete(token), CONFIRM_TIMEOUT).unref();
            return interaction.editReply(v2([
                heading(`🧹 Delete ${total(found)} messages?`, describeFilter(options)),
                text(`This can't be undone.${slowNote(found)}${skipped(found) ? `\n-# Skipping ${skipped(found)}` : ''}`),
                buttons(
                    { id: `clear:confirm:${token}`, label: `Delete ${total(found)}`, style: ButtonStyle.Danger },
                    { id: `clear:cancel:${token}`, label: 'Cancel', style: ButtonStyle.Secondary },
                ),
            ]));
        }

        return runDelete(interaction, channel, found, options);
    },

    // ✅ / Cancel on the "Delete 87 messages?" question: clear:confirm:<token> / clear:cancel:<token>
    async handleButton(interaction) {
        const [, action, token] = interaction.customId.split(':');
        const job = pending.get(token);

        if (!job || job.expires < Date.now()) {
            pending.delete(token);
            return interaction.update(v2([heading('🧹 Timed out', 'Run /clear again')]));
        }
        if (job.userId !== interaction.user.id) {
            return interaction.reply(notice('🔒 Not yours', 'Only the person who ran /clear can confirm it', { ephemeral: true }));
        }
        pending.delete(token);

        if (action === 'cancel') return interaction.update(v2([heading('🧹 Cancelled', 'Nothing was deleted')]));

        await interaction.update(v2([heading('🧹 Deleting...', `${total(job.found)} messages`)]));
        return runDelete(interaction, interaction.channel, job.found, job.options);
    },
};
