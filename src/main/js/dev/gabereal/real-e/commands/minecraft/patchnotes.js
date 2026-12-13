const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { notice } = require('../../utils/ui');
const patchnotes = require('../../modules/minecraft/patchnotes');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('patchnotes')
        .setDescription('Show the Minecraft: Java Edition patch notes for a version (the newest if empty)')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addStringOption(o => o.setName('version').setDescription('e.g. 26.4 or 26.4-rc-1 (start typing to search)').setAutocomplete(true).setMaxLength(60)),

    async execute(interaction) {
        const version = interaction.options.getString('version');
        await interaction.deferReply();

        let entry;
        try {
            entry = await patchnotes.findEntry(version);
            if (entry) entry = await patchnotes.getNote(entry);
        } catch {
            await interaction.deleteReply().catch(() => {});
            return interaction.followUp(notice('⛏️ Couldn\'t load the patch notes', 'Mojang\'s site didn\'t answer. Try again in a minute', { ephemeral: true }));
        }
        if (!entry) {
            await interaction.deleteReply().catch(() => {});
            return interaction.followUp(notice('⛏️ Unknown version', `No patch notes for \`${version?.slice(0, 60)}\`. Pick one from the list as you type`, { ephemeral: true }));
        }
        return interaction.editReply(patchnotes.buildCard(entry));
    },

    async autocomplete(interaction) {
        const typed = interaction.options.getFocused().trim().toLowerCase();
        let entries = patchnotes.cachedEntries();
        if (!entries.length) entries = await patchnotes.getEntries().catch(() => []);
        return interaction.respond(entries
            .filter(e => !typed || e.version.toLowerCase().includes(typed) || e.title.toLowerCase().includes(typed))
            .slice(0, 25)
            .map(e => ({ name: `${e.title} (${e.type})`.slice(0, 100), value: e.version.slice(0, 100) })))
            .catch(() => {});
    },
};
