const { SlashCommandBuilder, InteractionContextType, AttachmentBuilder } = require('discord.js');
const { text, divider, section, heading, v2, notice } = require('../../utils/ui');
const { getStatus, StatusError } = require('../../modules/minecraft/status');

/** Discord markdown would turn _ and * in names and MOTDs into formatting. */
const escape = (s) => s.replace(/([\\*_`~|>])/g, '\\$1');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mcstatus')
        .setDescription('Check if a Minecraft server is online, and who\'s playing')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addStringOption(o => o.setName('address').setDescription('Server address, e.g. play.example.com or 1.2.3.4:25565').setRequired(true).setMaxLength(260))
        .addStringOption(o => o.setName('edition').setDescription('Java (default) or Bedrock').addChoices(
            { name: 'Java', value: 'java' }, { name: 'Bedrock', value: 'bedrock' })),

    async execute(interaction) {
        const address = interaction.options.getString('address', true);
        const edition = interaction.options.getString('edition') ?? 'java';
        await interaction.deferReply();

        let s;
        try {
            s = await getStatus(address, edition);
        } catch (err) {
            await interaction.deleteReply().catch(() => {});
            const why = err instanceof StatusError ? err.message : 'Something went wrong. Try again in a minute';
            if (!(err instanceof StatusError)) console.error('[mcstatus]', err);
            return interaction.followUp(notice('⛏️ Couldn\'t check that server', why, { ephemeral: true }));
        }

        const name = escape(s.hostname || s.address);
        const checked = s.cachedAt ? ` · Checked <t:${Math.floor(s.cachedAt / 1000)}:R>` : '';
        const footer = text(`-# ${edition === 'bedrock' ? 'Bedrock' : 'Java'} · Status from mcsrvstat.us, updated every 5 minutes${checked}`);

        if (!s.online) {
            return interaction.editReply(v2([
                heading(`🔴 ${name}`, 'Offline, or the address is wrong'),
                text(edition === 'java' ? '-# If it\'s a Bedrock server, try again with `edition: Bedrock`' : '-# If it\'s a Java server, try again with `edition: Java`'),
                footer,
            ]));
        }

        const files = [];
        const top = `## 🟢 ${name}\n-# Online${s.version ? ` · ${escape(s.version.slice(0, 80))}` : ''}` +
            (s.motd.length ? `\n${s.motd.slice(0, 3).map(l => `> ${escape(l.slice(0, 120))}`).join('\n')}` : '');
        let topBlock = text(top);
        if (s.icon) {
            files.push(new AttachmentBuilder(s.icon, { name: 'icon.png' }));
            topBlock = section(top, 'attachment://icon.png');
        }

        const players = s.players ? `**Players:** ${s.players.online.toLocaleString('en-GB')} / ${s.players.max.toLocaleString('en-GB')}` : '**Players:** Unknown';
        const names = s.players?.list?.length
            ? `\n${s.players.list.slice(0, 20).map(escape).join(', ')}${s.players.list.length > 20 ? ` and ${s.players.list.length - 20} more` : ''}`
            : '';
        const details = [
            players + names,
            s.software ? `**Software:** ${escape(s.software)}` : null,
            s.gamemode ? `**Game mode:** ${escape(s.gamemode)}` : null,
            s.ip ? `**IP:** \`${s.ip}${s.port ? `:${s.port}` : ''}\`` : null,
            s.eulaBlocked ? '⚠️ Mojang has blocked this server for breaking the EULA' : null,
        ].filter(Boolean).join('\n');

        return interaction.editReply({ ...v2([topBlock, divider(), text(details), footer]), files });
    },
};
