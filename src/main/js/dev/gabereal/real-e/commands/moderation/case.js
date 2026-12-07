const {
    SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, EmbedBuilder, AttachmentBuilder,
    ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, FileUploadBuilder, StringSelectMenuBuilder, MessageFlags,
} = require('discord.js');
const ModCase = require('../../schemas/moderation/case');
const { ACTIONS, formatCaseLine, caseSelectMenu } = require('../../utils/cases');
const { sendModLog } = require('../../utils/modlog');
const { text, divider, section, gallery, buttons, v2, notice } = require('../../utils/ui');

const IMAGE_URL = /^https?:\/\/\S+\.(png|jpe?g|gif|webp)(\?\S*)?$/i;
const PER_PAGE = 6;

// The case number option, with autocomplete so you can search by number, user or reason.
const idOption = (o) => o.setName('id').setDescription('Case number (start typing to search)').setMinValue(1).setRequired(true).setAutocomplete(true);

module.exports = {
    data: new SlashCommandBuilder()
        .setName('case')
        .setDescription('Look up or edit a moderation case')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(sub =>
            sub.setName('view')
                .setDescription('Show a case')
                .addIntegerOption(idOption))
        .addSubcommand(sub =>
            sub.setName('edit')
                .setDescription('Edit the reason, evidence or image on a case')
                .addIntegerOption(idOption))
        .addSubcommand(sub =>
            sub.setName('delete')
                .setDescription('Delete a case (Manage Server only)')
                .addIntegerOption(idOption))
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('Browse every case in this server')
                .addUserOption(o => o.setName('user').setDescription('Only cases against this user'))
                .addUserOption(o => o.setName('moderator').setDescription('Only cases by this moderator'))
                .addStringOption(o => o.setName('action').setDescription('Only this type of action')
                    .addChoices(...Object.entries(ACTIONS).map(([value, a]) => ({ name: `${a.emoji} ${a.label}`, value }))))
                .addBooleanOption(o => o.setName('public').setDescription('Show this to everyone in the channel? (default: only you)'))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'list') {
            const filters = {
                userId: interaction.options.getUser('user')?.id,
                moderatorId: interaction.options.getUser('moderator')?.id,
                action: interaction.options.getString('action') ?? undefined,
            };
            const isPublic = interaction.options.getBoolean('public') ?? false;
            return interaction.reply(await buildCaseList(interaction.guild, filters, 1, { ephemeral: !isPublic }));
        }

        const caseId = interaction.options.getInteger('id');
        const modCase = await ModCase.findOne({ guildId: interaction.guildId, caseId });

        if (!modCase) {
            return interaction.reply(notice(`🔍 Case #${caseId} not found`, 'Check the number with `/history`', { ephemeral: true }));
        }

        if (sub === 'view') {
            return interaction.reply(await buildCaseMessage(interaction, modCase));
        }

        if (sub === 'edit') {
            return interaction.showModal(buildEditModal(modCase));
        }

        if (sub === 'delete') {
            // Deleting history is more serious than editing it, so it needs more than the default permission.
            if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
                return interaction.reply(notice('🔒 Not allowed', 'You need **Manage Server** to delete cases', { ephemeral: true }));
            }

            await modCase.deleteOne();
            await interaction.reply(notice(`🗑️ Case #${caseId} deleted`, `Was a ${ACTIONS[modCase.action]?.one ?? modCase.action} on ${modCase.userTag ?? modCase.userId}`, { ephemeral: true }));

            await sendModLog(interaction.guild, new EmbedBuilder()
                .setTitle(`🗑️ Case #${caseId} Deleted`)
                .setColor('Red')
                .addFields(
                    { name: 'Was', value: `${ACTIONS[modCase.action]?.label ?? modCase.action} on ${modCase.userTag ?? modCase.userId} (${modCase.userId})` },
                    { name: 'Reason', value: modCase.reason.slice(0, 1024) },
                    { name: 'Deleted by', value: `<@${interaction.user.id}>` }
                )
                .setTimestamp());
        }
    },

    /** Suggest cases as you type: matches the number, the user's name, or the reason. */
    async autocomplete(interaction) {
        const typed = String(interaction.options.getFocused()).toLowerCase().replace('#', '').trim();
        const recent = await ModCase.find({ guildId: interaction.guildId }).sort({ caseId: -1 }).limit(300);
        const matches = recent.filter(c => !typed
            || String(c.caseId).startsWith(typed)
            || (c.userTag ?? '').toLowerCase().includes(typed)
            || c.reason.toLowerCase().includes(typed));

        await interaction.respond(matches.slice(0, 25).map(c => ({
            name: `#${c.caseId} · ${ACTIONS[c.action]?.label ?? c.action} · ${c.userTag ?? c.userId} · ${c.reason}`.slice(0, 100),
            value: c.caseId,
        })));
    },

    /** Page buttons on /case list: `case:list:<page>:<userId>:<moderatorId>:<action>` ("-" = no filter). */
    async handleButton(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply(notice('🔒 Not allowed', 'You need **Timeout Members** to browse cases', { ephemeral: true }));
        }
        const [, kind, page, userId, moderatorId, action] = interaction.customId.split(':');

        // ✏️ Edit button on a case card: case:edit:<caseId>
        if (kind === 'edit') {
            const modCase = await ModCase.findOne({ guildId: interaction.guildId, caseId: Number(page) });
            if (!modCase) return interaction.reply(notice('🔍 Case not found', 'It may have been deleted', { ephemeral: true }));
            return interaction.showModal(buildEditModal(modCase));
        }
        if (kind !== 'list') return;
        const unset = (v) => (v === '-' ? undefined : v);
        const filters = { userId: unset(userId), moderatorId: unset(moderatorId), action: unset(action) };
        return interaction.update(await buildCaseList(interaction.guild, filters, Number(page)));
    },

    /** "Open a case..." dropdown on /history and /case list. */
    async handleSelect(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply(notice('🔒 Not allowed', 'You need **Timeout Members** to view cases', { ephemeral: true }));
        }
        const caseId = Number(interaction.values[0]);
        const modCase = await ModCase.findOne({ guildId: interaction.guildId, caseId });
        if (!modCase) return interaction.reply(notice(`🔍 Case #${caseId} not found`, 'It may have been deleted', { ephemeral: true }));
        return interaction.reply(await buildCaseMessage(interaction, modCase, { ephemeral: true }));
    },

    /** The edit form was sent (handlers/modals/caseEdit.js passes it here). */
    handleEditSubmit,
};

const hasImageFile = (modCase) => Boolean(modCase.evidenceFile?.messageId);

/** The pop-up form for /case edit and the ✏️ Edit button, filled in with what the case says now. */
function buildEditModal(modCase) {
    const modal = new ModalBuilder()
        .setCustomId(`case:edit:${modCase.caseId}`)
        .setTitle(`Edit case #${modCase.caseId}`);

    const reason = new TextInputBuilder()
        .setCustomId('reason')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(500)
        .setRequired(true)
        .setValue(modCase.reason.slice(0, 500));

    const evidence = new TextInputBuilder()
        .setCustomId('evidence')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(500)
        .setRequired(false)
        .setPlaceholder('https://... or a short note');
    if (modCase.evidence) evidence.setValue(modCase.evidence.slice(0, 500));

    const image = new FileUploadBuilder()
        .setCustomId('image')
        .setRequired(false)
        .setMaxValues(1);

    modal.addLabelComponents(
        new LabelBuilder().setLabel('Reason').setTextInputComponent(reason),
        new LabelBuilder()
            .setLabel('Evidence link or note')
            .setDescription('Image links show as a picture. Leave empty to remove it.')
            .setTextInputComponent(evidence),
        new LabelBuilder()
            .setLabel(hasImageFile(modCase) ? 'Replace the image' : 'Add an image')
            .setDescription(hasImageFile(modCase) ? 'Upload a new screenshot to replace the current one' : 'Upload a screenshot or other proof')
            .setFileUploadComponent(image),
    );

    if (hasImageFile(modCase)) {
        modal.addLabelComponents(new LabelBuilder()
            .setLabel('Current image')
            .setStringSelectMenuComponent(new StringSelectMenuBuilder()
                .setCustomId('removeImage')
                .setRequired(false)
                .addOptions(
                    { label: 'Keep it', value: 'keep', emoji: '🖼️', default: true },
                    { label: 'Remove it', value: 'remove', emoji: '🗑️' },
                )));
    }
    return modal;
}

/** The image in a mod log message: inside its embed (how Real-E posts it), or as a plain attachment. */
const imageFromMessage = (message) => message?.embeds?.[0]?.image?.url ?? message?.attachments?.first()?.url ?? null;

const DISCORD_CDN = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//i;

/**
 * Discord image links stop working after about a day. This asks Discord for a fresh copy of the link.
 * Returns the link unchanged if it isn't a Discord one, or null if Discord won't refresh it.
 */
async function refreshDiscordLink(client, url) {
    if (!DISCORD_CDN.test(url)) return url;
    try {
        const res = await client.rest.post('/attachments/refresh-urls', { body: { attachment_urls: [url] } });
        return res?.refreshed_urls?.[0]?.refreshed ?? null;
    } catch {
        return null;
    }
}

/**
 * The image to show on a case card, plus a note if there should be one but Real-E can't get it.
 * Uploaded images live in the mod log, so the fresh link is looked up from that message each time.
 */
async function resolveImage(interaction, modCase) {
    const guild = interaction.guild;
    if (hasImageFile(modCase)) {
        const { channelId, messageId, url } = modCase.evidenceFile;
        const channel = await guild.channels.fetch(channelId).catch(() => null);
        const message = await channel?.messages?.fetch(messageId).catch(() => null);
        // The image sits inside the mod log embed, and Discord leaves the attachments list empty when it does that.
        const fresh = imageFromMessage(message);
        if (fresh) return { url: fresh };

        // Couldn't read the message (deleted, or no permission). Try refreshing the saved link instead.
        const refreshed = url && await refreshDiscordLink(interaction.client, url);
        if (refreshed) return { url: refreshed };

        if (!channel) return { problem: 'This case had an image, but the mod log channel it was kept in has been deleted.' };
        if (!message) {
            const me = guild.members.me;
            const perms = me && channel.permissionsFor(me);
            const canRead = perms?.has(['ViewChannel', 'ReadMessageHistory']);
            return {
                problem: canRead
                    ? `This case had an image, but its message in <#${channelId}> has been deleted. Upload it again with ✏️ Edit.`
                    : `This case has an image, but Real-E can't open it. Give Real-E **View Channel** and **Read Message History** in <#${channelId}>.`,
            };
        }
        return { problem: 'This case has an image, but Discord didn\'t return it.' };
    }

    if (modCase.evidence && IMAGE_URL.test(modCase.evidence)) {
        const url = await refreshDiscordLink(interaction.client, modCase.evidence);
        return url ? { url } : { problem: 'The evidence image has expired. Upload it again with ✏️ Edit.' };
    }
    return {};
}

const shorten = (s, n = 300) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

async function handleEditSubmit(interaction) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
        return interaction.reply(notice('🔒 Not allowed', 'You need **Timeout Members** to edit cases', { ephemeral: true }));
    }
    const caseId = Number(interaction.customId.split(':')[2]);
    const modCase = await ModCase.findOne({ guildId: interaction.guildId, caseId });
    if (!modCase) return interaction.reply(notice(`🔍 Case #${caseId} not found`, 'It may have been deleted while you were editing', { ephemeral: true }));

    const fields = interaction.fields;
    const reason = fields.getTextInputValue('reason').trim() || 'No reason provided';
    const evidence = fields.getTextInputValue('evidence')?.trim() || undefined;
    const upload = fields.getUploadedFiles('image')?.first() ?? null;
    let remove = false;
    try { remove = fields.getStringSelectValues('removeImage')?.[0] === 'remove'; } catch { /* no image, so no dropdown */ }

    if (upload && !upload.contentType?.startsWith('image/')) {
        return interaction.reply(notice('🖼️ That isn\'t an image', 'Upload a PNG, JPG, GIF or WEBP', { ephemeral: true }));
    }

    const changes = [];
    if (reason !== modCase.reason) changes.push({ name: 'Reason', before: modCase.reason, after: reason });
    if (evidence !== (modCase.evidence || undefined)) changes.push({ name: 'Evidence', before: modCase.evidence || 'None', after: evidence || 'Removed' });
    if (upload) changes.push({ name: 'Image', before: hasImageFile(modCase) ? 'Old image' : 'None', after: 'New image uploaded' });
    else if (remove && hasImageFile(modCase)) changes.push({ name: 'Image', before: 'Image', after: 'Removed' });

    if (!changes.length) {
        return interaction.reply(notice('✏️ Nothing changed', `Case #${caseId} is the same as before`, { ephemeral: true }));
    }

    // Uploading a file and posting to the mod log can take a moment.
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const embed = new EmbedBuilder()
        .setTitle(`✏️ Case #${caseId} Edited`)
        .setColor('Blurple')
        .addFields(
            ...changes.map(c => ({ name: c.name, value: `**Before:** ${shorten(c.before, 450)}\n**After:** ${shorten(c.after, 450)}` })),
            { name: 'Moderator', value: `<@${interaction.user.id}>` },
        )
        .setTimestamp();

    let warning = '';
    if (upload) {
        const ext = (upload.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
        const name = `case-${caseId}-evidence.${ext}`;
        embed.setImage(`attachment://${name}`);
        const logged = await sendModLog(interaction.guild, embed, { files: [new AttachmentBuilder(upload.url, { name })] });
        if (logged) {
            modCase.evidenceFile = { channelId: logged.channelId, messageId: logged.id, url: imageFromMessage(logged) };
        } else {
            // No mod log channel to keep the file in. Save the link anyway, but it will stop working after about a day.
            modCase.evidenceFile = undefined;
            modCase.evidence = upload.url;
            warning = '\n-# ⚠️ No mod log channel is set, so the image link will stop working after about a day. Set one with `/logs modlogs` and upload it again.';
        }
    } else {
        if (remove) modCase.evidenceFile = undefined;
        await sendModLog(interaction.guild, embed);
    }

    modCase.reason = reason;
    if (!(upload && warning)) modCase.evidence = evidence;
    modCase.editedBy = interaction.user.id;
    modCase.editedAt = new Date();
    await modCase.save();

    const summary = changes.map(c => c.name === 'Image'
        ? `**Image:** ${c.after.toLowerCase()}`
        : `**${c.name}:** ~~${shorten(c.before, 200)}~~ → ${shorten(c.after, 300)}`).join('\n');

    return interaction.editReply(v2([
        text(`## ✏️ Case #${caseId} updated\n-# ${changes.length} change${changes.length === 1 ? '' : 's'} saved${warning}`),
        divider(),
        text(summary),
        buttons({ id: `case:edit:${caseId}`, label: 'Edit again', emoji: '✏️' }),
    ]));
}

/** A page of cases matching the filters, with arrows and an "open a case" dropdown. */
async function buildCaseList(guild, filters, page, options = {}) {
    const query = { guildId: guild.id };
    if (filters.userId) query.userId = filters.userId;
    if (filters.moderatorId) query.moderatorId = filters.moderatorId;
    if (filters.action) query.action = filters.action;

    const total = await ModCase.countDocuments(query);
    const pages = Math.max(1, Math.ceil(total / PER_PAGE));
    page = Math.min(Math.max(1, page), pages);

    // Describe the filters in the subtext, e.g. "against @user · by @mod · bans only".
    const filterText = [
        filters.userId && `against <@${filters.userId}>`,
        filters.moderatorId && `by <@${filters.moderatorId}>`,
        filters.action && `${ACTIONS[filters.action]?.many ?? filters.action} only`,
    ].filter(Boolean).join(' · ');

    if (total === 0) {
        return v2([text(`## 🗂️ No cases found\n-# ${filterText || 'Nothing has been logged in this server yet'}`)], options);
    }

    const cases = await ModCase.find(query).sort({ caseId: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE);
    const components = [
        text(`## 🗂️ Cases in ${guild.name}\n-# ${total} case${total === 1 ? '' : 's'}${filterText ? ` · ${filterText}` : ''}`),
        divider(),
        text(cases.map(c => formatCaseLine(c, { showUser: !filters.userId })).join('\n\n').slice(0, 3500)),
        caseSelectMenu(cases),
    ];

    if (pages > 1) {
        const f = `${filters.userId ?? '-'}:${filters.moderatorId ?? '-'}:${filters.action ?? '-'}`;
        components.push(buttons(
            { id: `case:list:${page - 1}:${f}`, label: 'Newer', emoji: '◀️', disabled: page <= 1 },
            { id: `case:page:${page}:${f}`, label: `Page ${page}/${pages}`, disabled: true },
            { id: `case:list:${page + 1}:${f}`, label: 'Older', emoji: '▶️', disabled: page >= pages },
        ));
    }

    return v2(components, options);
}

/** The full case card: header with the user's avatar, details, evidence, and a button to their history. */
async function buildCaseMessage(interaction, modCase, options = {}) {
    const { emoji, label } = ACTIONS[modCase.action] ?? { emoji: '•', label: modCase.action };
    const user = await interaction.client.users.fetch(modCase.userId).catch(() => null);
    const avatar = user?.displayAvatarURL({ size: 256 }) ?? 'https://cdn.discordapp.com/embed/avatars/0.png';

    const details = [
        `**User:** <@${modCase.userId}> · ${modCase.userTag ?? 'unknown'} · \`${modCase.userId}\``,
        `**Moderator:** <@${modCase.moderatorId}>`,
        modCase.duration && `**Duration:** ${modCase.duration}`,
        `**Reason:** ${modCase.reason}`,
        modCase.evidence && !IMAGE_URL.test(modCase.evidence) && `**Evidence:** ${modCase.evidence}`,
    ].filter(Boolean).join('\n');
    const image = await resolveImage(interaction, modCase);

    const components = [
        section(`## ${emoji} Case #${modCase.caseId} · ${label}\n-# <t:${Math.floor(modCase.createdAt.getTime() / 1000)}:F>`, avatar),
        divider(),
        text(details),
    ];

    if (image.url) components.push(gallery(image.url));
    else if (image.problem) components.push(text(`-# 🖼️ ${image.problem}`));
    if (modCase.editedBy) {
        const when = modCase.editedAt ? ` <t:${Math.floor(modCase.editedAt.getTime() / 1000)}:R>` : '';
        components.push(text(`-# Last edited by <@${modCase.editedBy}>${when}`));
    }

    components.push(buttons(
        { id: `case:edit:${modCase.caseId}`, label: 'Edit', emoji: '✏️' },
        { id: `history:${modCase.userId}:1:new`, label: 'View history', emoji: '📂' },
    ));
    return v2(components, options);
}
