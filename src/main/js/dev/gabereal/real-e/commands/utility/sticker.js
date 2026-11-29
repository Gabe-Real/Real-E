const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { resolveStickers, stickerReply, stealSticker } = require('../../utils/stickers');
const { reply } = require('../../utils/emojis');
const { notice, text } = require('../../utils/ui');

// Stickers can't be typed into a slash command, so these take a message link (or sticker ID) instead.
const stickerOption = (o) => o.setName('sticker').setDescription('Link to a message with the sticker (right-click → Copy Message Link), or a sticker ID').setRequired(true).setMaxLength(200);
const publicOption = (o) => o.setName('public').setDescription('Show the result to everyone? (default: only you)');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sticker')
        .setDescription('Sticker tools')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand(sub => sub.setName('info').setDescription('A sticker\'s ID, name, format and more')
            .addStringOption(stickerOption).addBooleanOption(publicOption))
        .addSubcommand(sub => sub.setName('get').setDescription('Download a sticker')
            .addStringOption(stickerOption).addBooleanOption(publicOption))
        .addSubcommand(sub => sub.setName('steal').setDescription('Add a sticker from another server to this one')
            .addStringOption(stickerOption)),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const isPublic = interaction.options.getBoolean('public') ?? false;
        await interaction.deferReply({ flags: sub === 'steal' || isPublic ? undefined : 64 });

        const { stickers, error } = await resolveStickers(interaction, interaction.options.getString('sticker'));
        if (error) return interaction.editReply(notice('🔍 No sticker found', error));

        if (sub === 'steal') return interaction.editReply(await addSticker(interaction, stickers[0]));
        return interaction.editReply(stickerReply(stickers, { ephemeral: false, inGuild: interaction.inGuild(), kind: sub }));
    },

    // "Add to this server" buttons on sticker cards: sticker:steal:<id>
    async handleButton(interaction) {
        const [, action, id] = interaction.customId.split(':');
        if (action !== 'steal') return;
        await interaction.deferReply({ flags: 64 });
        const sticker = await interaction.client.fetchSticker(id).catch(() => null);
        if (!sticker) return interaction.editReply(notice('🔍 Sticker not found', 'It may have been deleted'));
        return interaction.editReply(await addSticker(interaction, sticker));
    },
};

async function addSticker(interaction, sticker) {
    const result = await stealSticker(interaction, sticker);
    return result.error
        ? reply([text(`## ❌ Couldn't add it\n-# ${result.error}`)], false)
        : reply([text(`## 🎉 Added the "${result.sticker.name}" sticker\n-# It's now in **${interaction.guild.name}**`)], false);
}
