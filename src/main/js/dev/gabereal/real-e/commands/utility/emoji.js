const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { findEmojis, enrich, emojiReply, stealEmoji, reply } = require('../../utils/emojis');
const { notice, text } = require('../../utils/ui');

const emojiOption = (o) => o.setName('emoji').setDescription('Paste one or more emojis, or a custom emoji\'s ID').setRequired(true).setMaxLength(500);
const publicOption = (o) => o.setName('public').setDescription('Show the result to everyone? (default: only you)');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('emoji')
        .setDescription('Emoji tools')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand(sub => sub.setName('info').setDescription('An emoji\'s ID, code and AutoMod keyword')
            .addStringOption(emojiOption).addBooleanOption(publicOption))
        .addSubcommand(sub => sub.setName('get').setDescription('Download an emoji as PNG, WEBP, JPG or GIF')
            .addStringOption(emojiOption).addBooleanOption(publicOption))
        .addSubcommand(sub => sub.setName('steal').setDescription('Add an emoji from another server to this one')
            .addStringOption(o => o.setName('emoji').setDescription('Paste the custom emoji, or its ID').setRequired(true).setMaxLength(200))
            .addStringOption(o => o.setName('name').setDescription('Name for it here (default: its current name)').setMinLength(2).setMaxLength(32))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const emojis = findEmojis(interaction.options.getString('emoji'), { allowBareId: true });

        if (!emojis.length) {
            return interaction.reply(notice('🔍 No emoji found', 'Paste an emoji (custom or normal) or a custom emoji\'s ID', { ephemeral: true }));
        }

        if (sub === 'steal') {
            const custom = emojis.find(e => e.type === 'custom');
            if (!custom) return interaction.reply(notice('🌍 That\'s a built-in emoji', 'Everyone already has it, so there\'s nothing to add', { ephemeral: true }));

            await interaction.deferReply();
            const emoji = await enrich(interaction.client, custom);
            const name = interaction.options.getString('name') ?? emoji.name;
            const result = await stealEmoji(interaction, { ...emoji, name });
            return interaction.editReply(result.error
                ? reply([text(`## ❌ Couldn't add it\n-# ${result.error}`)], false)
                : reply([text(`## ${result.emoji} Added :${result.emoji.name}:\n-# It's now in **${interaction.guild.name}** · \`${result.emoji}\``)], false));
        }

        const isPublic = interaction.options.getBoolean('public') ?? false;
        return interaction.reply(await emojiReply(interaction.client, emojis, { ephemeral: !isPublic, kind: sub, inGuild: interaction.inGuild() }));
    },

    // "Add to this server" buttons on emoji cards: emoji:steal:<id>:<a or empty>:<name>
    async handleButton(interaction) {
        const [, action, id, animated, name] = interaction.customId.split(':');
        if (action !== 'steal') return;
        await interaction.deferReply({ flags: 64 });
        const result = await stealEmoji(interaction, { id, animated: animated === 'a', name });
        return interaction.editReply(result.error
            ? reply([text(`## ❌ Couldn't add it\n-# ${result.error}`)], false)
            : reply([text(`## ${result.emoji} Added :${result.emoji.name}:\n-# It's now in **${interaction.guild.name}**`)], false));
    },
};
