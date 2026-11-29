// Emoji helpers for /emoji and the "Emoji & Sticker Info" right-click command.
const {
    SectionBuilder, ThumbnailBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MediaGalleryBuilder,
    MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, PermissionFlagsBits,
} = require('discord.js');

const CUSTOM = /<(a?):([\w~]{1,32}):(\d{17,20})>/g;
// A built-in emoji: a pictograph plus any skin-tone / joiner / variation parts (👍🏽, 👨‍👩‍👧, ❤️), or a flag (🇬🇧).
const UNICODE = /\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier}|‍\p{Extended_Pictographic}️?)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu;
const MAX = 5;

/** Every distinct emoji in some text: custom ones first, then built-in. With allowBareId, plain IDs count too. */
function findEmojis(content, { allowBareId = false } = {}) {
    const found = [];
    const seen = new Set();
    const add = (key, emoji) => { if (!seen.has(key)) { seen.add(key); found.push(emoji); } };

    for (const m of content.matchAll(CUSTOM)) add(m[3], { type: 'custom', animated: m[1] === 'a', name: m[2], id: m[3] });
    const rest = content.replace(CUSTOM, '');
    if (allowBareId) for (const m of rest.matchAll(/\b(\d{17,20})\b/g)) add(m[1], { type: 'custom', animated: null, name: null, id: m[1] });
    for (const m of rest.matchAll(UNICODE)) add(m[0], { type: 'unicode', char: m[0] });
    return found;
}

/** Fill in name/animated for a bare ID if Real-E can see that emoji (its servers or its own app emojis). */
async function enrich(client, emoji) {
    if (emoji.type !== 'custom' || emoji.name) return emoji;
    const known = client.emojis.cache.get(emoji.id) ?? await client.application?.emojis?.fetch(emoji.id).catch(() => null);
    return known ? { ...emoji, name: known.name, animated: known.animated } : emoji;
}

const codePoints = (char) => [...char].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
const jsEscape = (char) => [...char].map(c => `\\u{${c.codePointAt(0).toString(16).toUpperCase()}}`).join('');

/** Download links in each format. Built-in emojis use Twemoji, the artwork Discord shows. */
function emojiFiles(emoji) {
    if (emoji.type === 'unicode') {
        // Twemoji drops the FE0F variation selector unless the emoji has a zero-width joiner.
        const chars = emoji.char.includes('‍') ? [...emoji.char] : [...emoji.char].filter(c => c !== '️');
        const code = chars.map(c => c.codePointAt(0).toString(16)).join('-');
        const base = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets';
        return { preview: `${base}/72x72/${code}.png`, files: [['PNG', `${base}/72x72/${code}.png`], ['SVG', `${base}/svg/${code}.svg`]] };
    }
    const base = `https://cdn.discordapp.com/emojis/${emoji.id}`;
    const files = [['PNG', `${base}.png?size=4096`], ['WEBP', `${base}.webp?size=4096&quality=lossless`], ['JPG', `${base}.jpg?size=4096`]];
    if (emoji.animated) files.unshift(['GIF', `${base}.gif?size=4096`], ['Animated WEBP', `${base}.webp?size=4096&animated=true`]);
    return { preview: `${base}.${emoji.animated ? 'gif' : 'png'}?size=256`, files };
}

const fullCode = (emoji) => `<${emoji.animated ? 'a' : ''}:${emoji.name ?? 'name'}:${emoji.id}>`;

/** Buttons under a card: download links, plus "Add to this server" for custom emojis. */
function emojiButtons(emoji, { inGuild }) {
    const { files } = emojiFiles(emoji);
    const row = new ActionRowBuilder().addComponents(
        files.slice(0, 4).map(([label, url]) => new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(label)));
    if (emoji.type === 'custom' && inGuild) {
        row.addComponents(new ButtonBuilder()
            .setCustomId(`emoji:steal:${emoji.id}:${emoji.animated ? 'a' : ''}:${(emoji.name ?? 'emoji').slice(0, 32)}`)
            .setLabel('Add to this server').setEmoji('➕').setStyle(ButtonStyle.Success));
    }
    return row;
}

/** "info" card: ID, full code and AutoMod keywords. */
function infoCard(emoji, opts) {
    if (emoji.type === 'unicode') {
        return [
            new TextDisplayBuilder().setContent(
                `## ${emoji.char} Built-in emoji\n-# ${codePoints(emoji.char)} · built-in emojis don't have an ID\n` +
                `**Use it:** just paste \`${emoji.char}\`\n**In code:** \`'${jsEscape(emoji.char)}'\`\n**AutoMod keyword:** \`${emoji.char}\``),
            emojiButtons(emoji, opts),
        ];
    }
    const lines = [
        `## ${emoji.name ? `:${emoji.name}:` : 'Custom emoji'}`,
        `-# Custom${emoji.animated ? ' · animated' : ''}${emoji.name ? '' : ' · name unknown, use any name'}`,
        `**ID:** \`${emoji.id}\``,
        `**Full code:** \`${fullCode(emoji)}\``,
        `**AutoMod keyword:** \`*${emoji.id}*\``,
        `**AutoMod regex:** \`<a?:\\w+:${emoji.id}>\``,
    ];
    return [
        new SectionBuilder()
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
            .setThumbnailAccessory(new ThumbnailBuilder().setURL(emojiFiles(emoji).preview)),
        emojiButtons(emoji, opts),
    ];
}

/** "get" card: big preview plus every download format. */
function getCard(emoji, opts) {
    const { preview, files } = emojiFiles(emoji);
    const title = emoji.type === 'unicode' ? `${emoji.char} Built-in emoji` : emoji.name ? `:${emoji.name}:` : 'Custom emoji';
    return [
        new TextDisplayBuilder().setContent(`## ${title}\n-# ${files.map(([label]) => label).join(' · ')}${emoji.type === 'unicode' ? ' · Twemoji artwork, the same images Discord uses' : ' · up to 4096px'}`),
        new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(preview)),
        emojiButtons(emoji, opts),
    ];
}

/** Several cards in one private (by default) Components V2 reply. */
async function emojiReply(client, emojis, { ephemeral = true, kind = 'info', inGuild = false } = {}) {
    const list = await Promise.all(emojis.slice(0, MAX).map(e => enrich(client, e)));
    const components = [];
    list.forEach((emoji, i) => {
        if (i) components.push(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
        components.push(...(kind === 'get' ? getCard : infoCard)(emoji, { inGuild }));
    });
    if (emojis.length > MAX) components.push(new TextDisplayBuilder().setContent(`-# Showing the first ${MAX} of ${emojis.length} emojis`));
    return reply(components, ephemeral);
}

const reply = (components, ephemeral = true) => ({
    components,
    flags: MessageFlags.IsComponentsV2 | (ephemeral ? MessageFlags.Ephemeral : 0),
    allowedMentions: { parse: [] },
});

/**
 * Copy a custom emoji into a server. Checks both the person and Real-E can manage emojis.
 * Returns { emoji } on success or { error } with a friendly message.
 */
async function stealEmoji(interaction, { id, animated, name }) {
    if (!interaction.inGuild()) return { error: 'Use this in the server you want the emoji added to' };
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuildExpressions)) return { error: 'You need **Manage Expressions** to add emojis' };
    const me = interaction.guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.ManageGuildExpressions) && !me.permissions.has(PermissionFlagsBits.CreateGuildExpressions)) {
        return { error: 'Real-E needs the **Create Expressions** permission to add emojis' };
    }

    const cleanName = (name ?? 'emoji').replace(/[^\w]/g, '_').slice(0, 32).padEnd(2, '_');
    const url = `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}?size=128`;
    try {
        const emoji = await interaction.guild.emojis.create({ attachment: url, name: cleanName, reason: `Added by ${interaction.user.username} with /emoji steal` });
        return { emoji };
    } catch (err) {
        if (err.code === 30008) return { error: 'This server has no emoji slots left. Boosting the server adds more' };
        if (err.code === 50045 || err.code === 50035) return { error: 'Discord rejected the image. It may be too big, or the ID may be wrong' };
        if (err.status === 404) return { error: 'Couldn\'t find that emoji. Check the ID' };
        console.error('[emoji steal]', err);
        return { error: 'Something went wrong adding it. Try again in a moment' };
    }
}

module.exports = { findEmojis, enrich, emojiReply, stealEmoji, fullCode, reply, MAX };
