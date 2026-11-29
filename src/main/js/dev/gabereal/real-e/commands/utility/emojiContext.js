const { ContextMenuCommandBuilder, ApplicationCommandType, InteractionContextType, SeparatorBuilder, SeparatorSpacingSize } = require('discord.js');
const { findEmojis, emojiReply } = require('../../utils/emojis');
const { stickersFromMessage, stickerReply } = require('../../utils/stickers');
const { notice } = require('../../utils/ui');

// Right-click a message → Apps → "Emoji & Sticker Info". Covers emojis in the text, its reactions, and its stickers.
module.exports = {
    data: new ContextMenuCommandBuilder()
        .setName('Emoji & Sticker Info')
        .setType(ApplicationCommandType.Message)
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM),

    async execute(interaction) {
        const message = interaction.targetMessage;
        const reactions = message.reactions?.cache.map(r => r.emoji.id
            ? `<${r.emoji.animated ? 'a' : ''}:${r.emoji.name}:${r.emoji.id}>`
            : r.emoji.name) ?? [];
        const emojis = findEmojis([message.content ?? '', ...reactions].join(' '));
        const { stickers = [] } = message.stickers?.size ? await stickersFromMessage(interaction.client, message) : {};

        if (!emojis.length && !stickers.length) {
            return interaction.reply(notice('🔍 Nothing to show', 'That message has no emojis, reactions with emojis, or stickers', { ephemeral: true }));
        }

        const inGuild = interaction.inGuild();
        const payload = stickers.length ? stickerReply(stickers, { inGuild }) : await emojiReply(interaction.client, emojis, { inGuild });
        if (stickers.length && emojis.length) {
            // Both: stickers first, then emojis (fewer emojis so it stays within Discord's component limit).
            const emojiPart = await emojiReply(interaction.client, emojis.slice(0, 3), { inGuild });
            payload.components.push(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large), ...emojiPart.components);
        }
        return interaction.reply(payload);
    },
};
