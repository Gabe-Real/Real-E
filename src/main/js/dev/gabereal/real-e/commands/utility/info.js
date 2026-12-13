const fs = require('node:fs');
const path = require('node:path');
const {
    SlashCommandBuilder, InteractionContextType, ChannelType, GuildVerificationLevel, PermissionFlagsBits,
    version: djsVersion,
} = require('discord.js');
const { SectionBuilder, TextDisplayBuilder, ButtonBuilder } = require('discord.js');
const { text, divider, section, gallery, buttons, heading, v2, notice, ButtonStyle } = require('../../utils/ui');
const { requestUrl } = require('../../modules/access/links');
const { devIds, listAll } = require('../../modules/staff/roles');

const ROOT = path.resolve(__dirname, '../../../../../../../..');
const GITHUB = 'https://github.com/Gabe-Real/Real-E';
const POLICY_URL = `${GITHUB}/blob/main/PRIVACY.md`;
const TERMS_URL = `${GITHUB}/blob/main/TERMS.md`;
const DEVELOPER_LINKS = [
    { url: 'https://www.youtube.com/@Gabe_Reals', label: 'YouTube', emoji: '📺' },
    { url: 'https://github.com/Gabe-Real', label: 'GitHub', emoji: '💻' },
    { url: 'https://discord.gabereal.co.uk', label: 'Discord server', emoji: '💬' },
];

// The docs site. Set DOCS_URL in .env to point somewhere else (e.g. a custom domain).
const DOCS_SITE = 'https://gabe-real.gitbook.io/real-e';

// GitBook page addresses. These follow the sidebar groups in docs/SUMMARY.md, not the file paths,
// so "All Commands" (docs/commands/README.md) lives at commands/commands.
const DOC_PATHS = {
    gettingStarted: 'getting-started/getting-real-e',
    commands: 'commands/commands',
    moderation: 'features/moderation-and-cases',
    logParser: 'features/minecraft-log-parser',
    alerts: 'features/youtube-and-twitch-alerts',
    status: 'features/status',
    staff: 'more/staff-members',
    changelog: 'more/changelog',
    privacy: 'more/privacy',
    terms: 'more/terms',
    selfHosting: 'self-hosting/setup',
};

/** Link to a docs page by its key in DOC_PATHS, or the docs home page with no key. */
function docsUrl(page) {
    const site = (process.env.DOCS_URL || DOCS_SITE).replace(/\/+$/, '');
    return page ? `${site}/${DOC_PATHS[page]}` : site;
}

// /info docs, grouped like the docs sidebar (a divider goes between each group): [page key, title, one-line description]
const DOC_GROUPS = [
    [
        ['gettingStarted', 'Getting Real-E', 'How to get Real-E in your server'],
        ['commands', 'All commands', 'Every command and what it does'],
    ],
    [
        ['moderation', 'Moderation & cases', 'Warns, bans, cases and mod logs'],
        ['logParser', 'Minecraft log parser', 'Crash reports explained automatically'],
        ['alerts', 'YouTube & Twitch alerts', 'Uploads, Shorts and streams'],
    ],
    [
        ['staff', 'Staff members', 'Who looks after Real-E'],
        ['changelog', 'Changelog', 'What\'s new'],
        ['privacy', 'Privacy policy', 'What Real-E keeps and why'],
        ['terms', 'Terms of Service', 'The rules for using Real-E'],
    ],
];

const ts = (ms, style = 'D') => `<t:${Math.floor(ms / 1000)}:${style}>`;
const created = (ms) => `${ts(ms)} (${ts(ms, 'R')})`;
const yesNo = (v) => (v ? 'Yes' : 'No');

function uptime(seconds) {
    const d = Math.floor(seconds / 86400), h = Math.floor(seconds / 3600) % 24, m = Math.floor(seconds / 60) % 60;
    if (d) return `${d}d ${h}h ${m}m`;
    if (h) return `${h}h ${m}m`;
    return `${m}m ${Math.floor(seconds % 60)}s`;
}

/** package.json version plus the short git commit, e.g. "1.0.0 (0366ef7)". Commit is skipped if it can't be read. */
let versionCache = null;
function botVersion() {
    if (versionCache) return versionCache;
    let version = 'unknown';
    try { version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; } catch { /* keep unknown */ }
    try {
        const head = fs.readFileSync(path.join(ROOT, '.git', 'HEAD'), 'utf8').trim();
        let sha = head;
        if (head.startsWith('ref: ')) {
            const ref = head.slice(5);
            const loose = path.join(ROOT, '.git', ref);
            sha = fs.existsSync(loose)
                ? fs.readFileSync(loose, 'utf8').trim()
                : (fs.readFileSync(path.join(ROOT, '.git', 'packed-refs'), 'utf8').split('\n').find(l => l.endsWith(` ${ref}`)) ?? '').split(' ')[0];
        }
        if (/^[0-9a-f]{7,40}$/.test(sha)) version += ` (${sha.slice(0, 7)})`;
    } catch { /* not a git checkout */ }
    versionCache = version;
    return version;
}

// ─── Subcommands ───────────────────────────────────────────────────────────────────

function botInfo(interaction) {
    const client = interaction.client;
    const servers = client.guilds.cache.size;
    const ping = client.ws.ping >= 0 ? `${client.ws.ping}ms` : 'checking...';
    return v2([
        section(
            '## 🤖 Real-E\n-# A private Discord bot for moderation, alerts, Minecraft help and more\n' +
            `**Version:** ${botVersion()}\n` +
            `**Uptime:** ${uptime(process.uptime())}\n` +
            `**Servers:** ${servers}\n` +
            `**Commands:** ${client.commands?.size ?? 0}\n` +
            `**Ping:** ${ping}`,
            client.user.displayAvatarURL({ size: 256 }),
        ),
        text(`-# Node ${process.version} · discord.js ${djsVersion} · Run \`/status reale\` for live charts`),
        divider(),
        buttons(
            { url: docsUrl(), label: 'Docs', emoji: '📖' },
            { url: GITHUB, label: 'Source code', emoji: '💻' },
            { url: POLICY_URL, label: 'Privacy policy', emoji: '🔒' },
        ),
    ]);
}

async function developerInfo(interaction) {
    const devId = devIds()[0];
    const dev = devId ? await interaction.client.users.fetch(devId).catch(() => null) : null;
    const body = '## 👋 Made by Gabe\n-# Gabe_Real\n' +
        'Real-E is built and run by Gabe, a UK YouTuber who makes gaming and tech videos. ' +
        'It started as Cord-E and is open source under GPL-3.0.\n\n' +
        'Found a bug or have an idea? Open an issue on GitHub or ask in the Discord server.';
    return v2([
        dev ? section(body, dev.displayAvatarURL({ size: 256 })) : text(body),
        divider(),
        buttons(...DEVELOPER_LINKS),
    ]);
}

/** One docs page: title and description on the left, an "Open" button lined up on the right. */
const docRow = ([page, title, description]) => new SectionBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**${title}**\n-# ${description}`))
    .setButtonAccessory(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Open').setURL(docsUrl(page)));

function docsInfo() {
    const components = [heading('📖 Real-E docs', 'Guides for every feature and command')];
    for (const pages of DOC_GROUPS) {
        components.push(divider(), ...pages.map(docRow));
    }
    components.push(divider(), buttons({ url: docsUrl(), label: 'Open the full docs', emoji: '📖' }));
    return v2(components);
}

function privacyInfo() {
    return v2([
        heading('🔒 Privacy', 'What Real-E keeps, and how to get it deleted'),
        text(
            'Real-E stores Discord IDs, moderation records and the things people set up (tags, alerts and so on). ' +
            'It reads messages for features like the log parser, but **doesn\'t save them**. Nothing is sold or used for ads.'
        ),
        text('-# Run `/privacy` for the full summary and a button to ask for your data to be deleted'),
        divider(),
        buttons(
            { url: POLICY_URL, label: 'Full privacy policy', emoji: '📄' },
            { url: docsUrl('privacy'), label: 'Privacy in the docs', emoji: '📖' },
            { url: TERMS_URL, label: 'Terms of Service' },
        ),
    ]);
}

function termsInfo() {
    return v2([
        heading('📜 Terms of Service', 'The rules for using Real-E'),
        text(
            '- Follow Discord\'s Terms of Service and Community Guidelines when using Real-E.\n' +
            '- Don\'t abuse, spam or try to break Real-E, or use it to hurt anyone.\n' +
            '- Breaking the rules can get you blocked from Real-E, your server removed, or a report to Discord, without warning.\n' +
            '- Real-E is free and comes with no guarantees. It might be down, change, or make mistakes.'
        ),
        text('-# What Real-E stores about you is covered by the privacy policy. Run `/privacy` to ask for your data to be deleted'),
        divider(),
        buttons(
            { url: TERMS_URL, label: 'Full terms' },
            { url: docsUrl('terms'), label: 'Terms in the docs' },
            { url: POLICY_URL, label: 'Privacy policy' },
        ),
    ]);
}

async function staffInfo() {
    const { dev, management, staff } = await listAll();
    const count = dev.length + management.length + staff.length;
    const list = (ids) => (ids.length ? ids.map(id => `- <@${id}>`).join('\n') : '-# Nobody yet');
    return v2([
        heading('👥 Real-E staff', `${count} ${count === 1 ? 'person looks' : 'people look'} after Real-E`),
        divider(),
        text(`### Developers\n${list(dev)}\n### Management\n${list(management)}\n### Staff\n${list(staff)}`),
        text('-# Anyone else saying they\'re Real-E staff isn\'t. Report it in Gabe\'s Discord server'),
        divider(),
        buttons({ url: docsUrl('staff'), label: 'Staff page in the docs' }),
    ]);
}

function inviteInfo() {
    return v2([
        heading('📨 Getting Real-E', 'Real-E is invite-only'),
        text(
            'To get Real-E in your server, run `/request` in a server that already has it, ' +
            'or ask in Gabe\'s Discord server. Once it\'s approved you get an invite link by DM.'
        ),
        divider(),
        buttons(
            { url: requestUrl(), label: 'Ask for access', emoji: '📨' },
            { url: docsUrl('gettingStarted'), label: 'How it works', emoji: '📖' },
        ),
    ]);
}

const VERIFICATION = {
    [GuildVerificationLevel.None]: 'None',
    [GuildVerificationLevel.Low]: 'Low (verified email)',
    [GuildVerificationLevel.Medium]: 'Medium (account older than 5 minutes)',
    [GuildVerificationLevel.High]: 'High (member for 10 minutes)',
    [GuildVerificationLevel.VeryHigh]: 'Highest (verified phone)',
};

async function serverInfo(interaction) {
    const guild = interaction.guild;
    const channels = guild.channels.cache;
    const count = (...types) => channels.filter(c => types.includes(c.type)).size;
    const icon = guild.iconURL({ size: 256 });
    const banner = guild.bannerURL({ size: 1024 });

    const main =
        `## 🏠 ${guild.name}\n-# Server ID: ${guild.id}\n` +
        `**Owner:** <@${guild.ownerId}>\n` +
        `**Created:** ${created(guild.createdTimestamp)}\n` +
        `**Members:** ${guild.memberCount.toLocaleString('en-GB')}\n` +
        `**Boosts:** ${guild.premiumSubscriptionCount ?? 0} (level ${guild.premiumTier})`;

    const components = [icon ? section(main, icon) : text(main), divider()];
    components.push(text(
        `**Channels:** ${count(ChannelType.GuildText, ChannelType.GuildAnnouncement)} text · ` +
        `${count(ChannelType.GuildVoice, ChannelType.GuildStageVoice)} voice · ` +
        `${count(ChannelType.GuildForum, ChannelType.GuildMedia)} forum · ${count(ChannelType.GuildCategory)} categories\n` +
        `**Roles:** ${guild.roles.cache.size - 1}\n` +
        `**Emojis:** ${guild.emojis.cache.size} · **Stickers:** ${guild.stickers.cache.size}\n` +
        `**Verification:** ${VERIFICATION[guild.verificationLevel] ?? 'Unknown'}` +
        (guild.vanityURLCode ? `\n**Invite link:** discord.gg/${guild.vanityURLCode}` : '')
    ));
    if (banner) components.push(gallery(banner));

    const links = [];
    if (icon) links.push({ url: guild.iconURL({ size: 4096 }), label: 'Icon', emoji: '🖼️' });
    if (banner) links.push({ url: guild.bannerURL({ size: 4096 }), label: 'Banner', emoji: '🏞️' });
    if (links.length) components.push(buttons(...links));
    return v2(components);
}

// Permissions worth calling out on a role. Anything with Administrator just says that.
const KEY_PERMISSIONS = [
    ['ManageGuild', 'Manage Server'], ['ManageRoles', 'Manage Roles'], ['ManageChannels', 'Manage Channels'],
    ['BanMembers', 'Ban'], ['KickMembers', 'Kick'], ['ModerateMembers', 'Timeout'],
    ['ManageMessages', 'Manage Messages'], ['MentionEveryone', 'Mention @everyone'], ['ManageWebhooks', 'Manage Webhooks'],
    ['ManageNicknames', 'Manage Nicknames'], ['ManageGuildExpressions', 'Manage Expressions'], ['ViewAuditLog', 'View Audit Log'],
    ['MoveMembers', 'Move Members'], ['MuteMembers', 'Mute Members'], ['DeafenMembers', 'Deafen Members'],
];

const hexOf = (n) => `#${n.toString(16).padStart(6, '0').toUpperCase()}`;

/** "#FF8800", "Gradient #FF8800 → #0088FF", "Holographic" or "Default (no colour)". */
function roleColour(role) {
    const { primaryColor = 0, secondaryColor = null, tertiaryColor = null } = role.colors ?? {};
    if (tertiaryColor != null) return 'Holographic';
    if (secondaryColor != null) return `Gradient ${hexOf(primaryColor)} → ${hexOf(secondaryColor)}`;
    return primaryColor ? hexOf(primaryColor) : 'Default (no colour)';
}

async function roleInfo(interaction) {
    const role = interaction.options.getRole('role', true);
    const guild = interaction.guild;

    // Make sure members are loaded so the count is right (fine for Real-E's server sizes).
    if (guild.members.cache.size < guild.memberCount && guild.memberCount <= 10_000) {
        await guild.members.fetch({ time: 10_000 }).catch(() => {});
    }
    const members = guild.roles.cache.get(role.id)?.members.size ?? role.members?.size ?? 0;

    const perms = role.permissions.has(PermissionFlagsBits.Administrator)
        ? '**Administrator** (can do everything)'
        : KEY_PERMISSIONS.filter(([flag]) => role.permissions.has(PermissionFlagsBits[flag])).map(([, name]) => name).join(', ') || 'None of the moderation ones';

    const managed = role.tags?.botId ? `Yes (<@${role.tags.botId}>'s role)`
        : role.tags?.premiumSubscriberRole ? 'Yes (Server Booster role)'
            : role.managed ? 'Yes (an integration)' : 'No';
    const colour = roleColour(role);
    const position = `${guild.roles.cache.size - role.position} of ${guild.roles.cache.size}`;

    const main =
        `## 🎭 ${role.unicodeEmoji ? `${role.unicodeEmoji} ` : ''}${role.name}\n-# Role ID: ${role.id}\n` +
        `**Mention:** ${role}\n` +
        `**Colour:** ${colour}\n` +
        `**Members:** ${members.toLocaleString('en-GB')}\n` +
        `**Position:** ${position} (from the top)\n` +
        `**Created:** ${created(role.createdTimestamp)}`;

    const iconUrl = role.iconURL({ size: 256 });
    return v2([
        iconUrl ? section(main, iconUrl) : text(main),
        divider(),
        text(
            `**Shown separately:** ${yesNo(role.hoist)} · **Anyone can @mention:** ${yesNo(role.mentionable)}\n` +
            `**Managed by Discord:** ${managed}\n` +
            `**Key permissions:** ${perms}`
        ),
    ]);
}

const CHANNEL_TYPES = {
    [ChannelType.GuildText]: '💬 Text', [ChannelType.GuildVoice]: '🔊 Voice', [ChannelType.GuildCategory]: '📁 Category',
    [ChannelType.GuildAnnouncement]: '📢 Announcement', [ChannelType.AnnouncementThread]: '🧵 Announcement thread',
    [ChannelType.PublicThread]: '🧵 Thread', [ChannelType.PrivateThread]: '🔒 Private thread',
    [ChannelType.GuildStageVoice]: '🎙️ Stage', [ChannelType.GuildForum]: '🗂️ Forum', [ChannelType.GuildMedia]: '🖼️ Media',
};

function channelInfo(interaction) {
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const lines = [
        `**Type:** ${CHANNEL_TYPES[channel.type] ?? 'Other'}`,
        `**Created:** ${created(channel.createdTimestamp)}`,
    ];
    if (channel.parent) lines.push(`**${channel.isThread() ? 'In' : 'Category'}:** ${channel.parent}`);
    if (channel.topic) lines.push(`**Topic:** ${channel.topic.length > 300 ? `${channel.topic.slice(0, 297)}...` : channel.topic}`);

    const extra = [];
    if (channel.rateLimitPerUser) extra.push(`**Slowmode:** ${channel.rateLimitPerUser}s`);
    if ('nsfw' in channel && channel.type !== ChannelType.GuildCategory) extra.push(`**Age-restricted:** ${yesNo(channel.nsfw)}`);
    if (channel.isVoiceBased?.()) {
        extra.push(`**Bitrate:** ${Math.round(channel.bitrate / 1000)} kbps`);
        extra.push(`**User limit:** ${channel.userLimit || 'None'}`);
        extra.push(`**In the call now:** ${channel.members.size}`);
        extra.push(`**Region:** ${channel.rtcRegion ?? 'Automatic'}`);
    }
    if (channel.type === ChannelType.GuildCategory) extra.push(`**Channels inside:** ${channel.children.cache.size}`);
    if (channel.isThread()) {
        if (channel.ownerId) extra.push(`**Started by:** <@${channel.ownerId}>`);
        extra.push(`**Messages:** ${channel.messageCount ?? 'Unknown'}`);
        extra.push(`**Archived:** ${yesNo(channel.archived)} · **Locked:** ${yesNo(channel.locked)}`);
    }
    if (channel.type === ChannelType.GuildForum || channel.type === ChannelType.GuildMedia) {
        extra.push(`**Post tags:** ${channel.availableTags.length ? channel.availableTags.map(t => t.name).join(', ') : 'None'}`);
    }

    const components = [
        heading(`${channel.isThread() ? '🧵' : '#️⃣'} ${channel.name}`, `Channel ID: ${channel.id}`),
        text(`**Channel:** ${channel}\n${lines.join('\n')}`),
    ];
    if (extra.length) components.push(divider(), text(extra.join('\n')));
    if (channel.url && channel.type !== ChannelType.GuildCategory) components.push(buttons({ url: channel.url, label: 'Open channel', emoji: '↗️' }));
    return v2(components);
}

// ─── Command ───────────────────────────────────────────────────────────────────────

const SERVER_ONLY = new Set(['server', 'role', 'channel']);

module.exports = {
    data: new SlashCommandBuilder()
        .setName('info')
        .setDescription('Info about Real-E, its docs and rules, this server, a role or a channel')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand(sub => sub.setName('bot').setDescription('Real-E\'s version, uptime, servers and ping'))
        .addSubcommand(sub => sub.setName('developer').setDescription('Who makes Real-E'))
        .addSubcommand(sub => sub.setName('docs').setDescription('Links to the Real-E docs'))
        .addSubcommand(sub => sub.setName('privacy').setDescription('What Real-E keeps about you'))
        .addSubcommand(sub => sub.setName('terms').setDescription('The rules for using Real-E'))
        .addSubcommand(sub => sub.setName('invite').setDescription('How to get Real-E in your server'))
        .addSubcommand(sub => sub.setName('staff').setDescription('Who\'s on the Real-E staff team'))
        .addSubcommand(sub => sub.setName('server').setDescription('Info about this server'))
        .addSubcommand(sub => sub.setName('role').setDescription('Info about a role')
            .addRoleOption(o => o.setName('role').setDescription('The role').setRequired(true)))
        .addSubcommand(sub => sub.setName('channel').setDescription('Info about a channel (this one if you leave it empty)')
            .addChannelOption(o => o.setName('channel').setDescription('The channel'))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        if (SERVER_ONLY.has(sub) && !interaction.inGuild()) {
            return interaction.reply(notice('🏠 Server only', `\`/info ${sub}\` only works in a server`, { ephemeral: true }));
        }

        if (sub === 'bot') return interaction.reply(botInfo(interaction));
        if (sub === 'developer') return interaction.reply(await developerInfo(interaction));
        if (sub === 'docs') return interaction.reply(docsInfo());
        if (sub === 'privacy') return interaction.reply(privacyInfo());
        if (sub === 'terms') return interaction.reply(termsInfo());
        if (sub === 'invite') return interaction.reply(inviteInfo());
        if (sub === 'staff') return interaction.reply(await staffInfo());
        if (sub === 'server') return interaction.reply(await serverInfo(interaction));
        if (sub === 'channel') return interaction.reply(channelInfo(interaction));
        if (sub === 'role') {
            // Loading members for the count can take a moment in bigger servers.
            await interaction.deferReply();
            return interaction.editReply(await roleInfo(interaction));
        }
    },
};