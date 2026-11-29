// Sticker helpers for /sticker and the "Emoji & Sticker Info" right-click command.
const {
    TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MediaGalleryBuilder, MediaGalleryItemBuilder,
    ActionRowBuilder, ButtonBuilder, ButtonStyle, StickerFormatType, StickerType, PermissionFlagsBits,
} = require('discord.js');
const { reply } = require('./emojis');

const FORMAT = { [StickerFormatType.PNG]: 'PNG', [StickerFormatType.APNG]: 'Animated PNG', [StickerFormatType.Lottie]: 'Lottie (animated vector)', [StickerFormatType.GIF]: 'GIF' };
const MESSAGE_LINK = /discord(?:app)?\.com\/channels\/(\d+|@me)\/(\d+)\/(\d+)/;

/**
 * Find stickers from what someone typed: a message link (any channel Real-E can see),
 * a message ID in this channel, or a sticker ID.
 */
async function resolveStickers(interaction, input) {
    const text = input.trim();
    const link = text.match(MESSAGE_LINK);
    let message = null;

    if (link) {
        const channel = await interaction.client.channels.fetch(link[2]).catch(() => null);
        message = await channel?.messages?.fetch(link[3]).catch(() => null);
        if (!message) return { error: 'Couldn\'t open that message. Real-E needs to be able to see the channel' };
    } else if (/^\d{17,20}$/.test(text)) {
        // Could be a sticker ID or a message ID in this channel: try the sticker first.
        const sticker = await interaction.client.fetchSticker(text).catch(() => null);
        if (sticker) return { stickers: [sticker] };
        message = await interaction.channel?.messages?.fetch(text).catch(() => null);
        if (!message) return { error: 'That ID isn\'t a sticker, or a message in this channel' };
    } else {
        return { error: 'Paste a message link (right-click the message → Copy Message Link) or a sticker ID' };
    }

    return stickersFromMessage(interaction.client, message);
}

/** The full sticker objects for every sticker on a message. */
async function stickersFromMessage(client, message) {
    const stickers = await Promise.all([...message.stickers.values()].map(s => client.fetchSticker(s.id).catch(() => s)));
    return stickers.length ? { stickers } : { error: 'That message has no stickers' };
}

function stickerFiles(sticker) {
    if (sticker.format === StickerFormatType.Lottie) return { preview: null, files: [['JSON', `https://discord.com/stickers/${sticker.id}.json`]] };
    const ext = sticker.format === StickerFormatType.GIF ? 'gif' : 'png';
    const url = `https://media.discordapp.net/stickers/${sticker.id}.${ext}?size=1024`;
    return { preview: `https://media.discordapp.net/stickers/${sticker.id}.${ext}?size=320`, files: [[ext.toUpperCase(), url]] };
}

/** One sticker card: preview, details, download link and "Add to this server". */
function stickerCard(sticker, { inGuild, kind = 'info' }) {
    const { preview, files } = stickerFiles(sticker);
    const standard = sticker.type === StickerType.Standard;
    const lines = [
        `## ${sticker.name}`,
        `-# ${standard ? 'Discord sticker (from a sticker pack)' : 'Server sticker'} · ${FORMAT[sticker.format] ?? 'unknown format'}`,
    ];
    if (kind === 'info') {
        lines.push(`**ID:** \`${sticker.id}\``);
        if (sticker.description) lines.push(`**Description:** ${sticker.description}`);
        if (sticker.tags) lines.push(`**Related emoji:** ${sticker.tags}`);
        if (sticker.guildId) lines.push(`**From server:** \`${sticker.guildId}\``);
    }

    const components = [new TextDisplayBuilder().setContent(lines.join('\n'))];
    if (preview) components.push(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(preview)));
    else components.push(new TextDisplayBuilder().setContent('-# Lottie stickers can\'t be previewed or added to servers, only Discord\'s own packs use them'));

    const row = new ActionRowBuilder().addComponents(files.map(([label, url]) => new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(`Download ${label}`)));
    if (inGuild && !standard && sticker.format !== StickerFormatType.Lottie) {
        row.addComponents(new ButtonBuilder().setCustomId(`sticker:steal:${sticker.id}`).setLabel('Add to this server').setEmoji('➕').setStyle(ButtonStyle.Success));
    }
    components.push(row);
    return components;
}

function stickerReply(stickers, { ephemeral = true, inGuild = false, kind = 'info' } = {}) {
    const components = [];
    stickers.slice(0, 3).forEach((sticker, i) => {
        if (i) components.push(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
        components.push(...stickerCard(sticker, { inGuild, kind }));
    });
    return reply(components, ephemeral);
}

/** Copy a server sticker into this server. Returns { sticker } or { error }. */
async function stealSticker(interaction, sticker) {
    if (!interaction.inGuild()) return { error: 'Use this in the server you want the sticker added to' };
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuildExpressions)) return { error: 'You need **Manage Expressions** to add stickers' };
    const me = interaction.guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.ManageGuildExpressions) && !me.permissions.has(PermissionFlagsBits.CreateGuildExpressions)) {
        return { error: 'Real-E needs the **Create Expressions** permission to add stickers' };
    }
    if (sticker.type === StickerType.Standard || sticker.format === StickerFormatType.Lottie) {
        return { error: 'That\'s one of Discord\'s own stickers, which can\'t be added to servers' };
    }

    const { files } = stickerFiles(sticker);
    try {
        const created = await interaction.guild.stickers.create({
            file: files[0][1],
            name: sticker.name.slice(0, 30).padEnd(2, '_'),
            tags: sticker.tags || '⭐',
            description: sticker.description ?? '',
            reason: `Added by ${interaction.user.username} with /sticker steal`,
        });
        return { sticker: created };
    } catch (err) {
        if (err.code === 30039) return { error: 'This server has no sticker slots left. Boosting the server adds more' };
        if (err.code === 50045 || err.code === 50035) return { error: 'Discord rejected that sticker. It may be too big (max 512 KB)' };
        console.error('[sticker steal]', err);
        return { error: 'Something went wrong adding it. Try again in a moment' };
    }
}

module.exports = { resolveStickers, stickersFromMessage, stickerReply, stealSticker };
