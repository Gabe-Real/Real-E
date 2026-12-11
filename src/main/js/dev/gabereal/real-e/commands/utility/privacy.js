const { SlashCommandBuilder, InteractionContextType, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { text, divider, v2 } = require('../../utils/ui');
const { notifyOwners } = require('../../modules/access');

const POLICY_URL = 'https://github.com/Gabe-Real/Real-E/blob/main/PRIVACY.md';
const TERMS_URL = 'https://github.com/Gabe-Real/Real-E/blob/main/TERMS.md';

// One deletion request per person per day, so the button can't be used to spam staff.
const recentRequests = new Map();
const DAY = 24 * 60 * 60 * 1000;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('privacy')
        .setDescription('What Real-E stores about you, and how to get it deleted')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM),

    async execute(interaction) {
        return interaction.reply(v2([
            text('## 🔒 Real-E & your privacy\n-# The short version. The full policy is linked below'),
            divider(),
            text(
                '**What Real-E keeps:** Discord IDs and usernames, moderation records (cases, warnings, notes, temp bans), ' +
                'things people create (tags, welcome messages, alerts), access requests, and staff logs.\n\n' +
                '**Messages:** Real-E reads messages for features like quick tags and the Minecraft log parser, but **doesn\'t save them**.\n\n' +
                '**Command logs:** the console shows who used which command and where. Free text like reasons is hidden.\n\n' +
                '**Never:** sold, used for ads, or shared beyond the services that run the bot (Discord, Cybrancee hosting, MongoDB).'
            ),
            divider(),
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setURL(POLICY_URL).setLabel('Full privacy policy').setStyle(ButtonStyle.Link),
                new ButtonBuilder().setURL(TERMS_URL).setLabel('Terms of Service').setStyle(ButtonStyle.Link),
                new ButtonBuilder().setCustomId('privacy:delete').setLabel('Request deletion').setEmoji('🗑️').setStyle(ButtonStyle.Danger),
            ),
        ], { ephemeral: true }));
    },

    // "Request deletion" button: tells Real-E's devs and management, who handle it within 30 days.
    async handleButton(interaction) {
        const last = recentRequests.get(interaction.user.id);
        if (last && Date.now() - last < DAY) {
            return interaction.reply(v2([text('## 🗑️ Already requested\n-# Your request was sent in the last 24 hours. It\'ll be handled within 30 days')], { ephemeral: true }));
        }
        recentRequests.set(interaction.user.id, Date.now());

        await notifyOwners(interaction.client, v2([text(
            `## 🗑️ Data deletion request\n<@${interaction.user.id}> · ${interaction.user.username} · \`${interaction.user.id}\`\n` +
            `-# Sent from ${interaction.guild ? `**${interaction.guild.name}**` : 'DMs'} · delete or anonymise their data within 30 days, then let them know`
        )]));

        return interaction.reply(v2([text('## 🗑️ Request sent\n-# Real-E\'s team will delete your data within 30 days and DM you when it\'s done. Keep your DMs open')], { ephemeral: true }));
    },
};
