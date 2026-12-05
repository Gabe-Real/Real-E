const { SlashCommandBuilder, InteractionContextType, AttachmentBuilder, version: djsVersion } = require('discord.js');
const { text, divider, gallery, buttons, v2 } = require('../../utils/ui');
const monitor = require('../../modules/status/monitor');
const { renderChart } = require('../../modules/status/chart');

// Line colours on the chart. The coloured names in the text block use the closest
// colours Discord's ```ansi code blocks have, so they match the chart.
const COLOURS = { green: '#23a55a', yellow: '#f0b232', blue: '#5c7cfa', pink: '#eb459e' };
const ANSI = { green: 32, yellow: 33, blue: 34, pink: 35, cyan: 36 };
const paint = (colour, s) => `\u001b[0;${ANSI[colour]}m${s}\u001b[0m`;

const REFRESH_COOLDOWN = 10_000;
const lastRefresh = new Map();

const STATUS_DOTS = { none: '🟢', minor: '🟡', major: '🟠', critical: '🔴', maintenance: '🔧' };

/** One line of the stats block: coloured name, right-aligned value, then a short explanation. */
function row(colour, name, value, note) {
    return `${paint(colour, name.padEnd(11))} ${String(value).padStart(7)}  (${note})`;
}

const ms = (v) => (v == null ? '—' : `${Math.round(v)}ms`);

function duration(seconds) {
    const d = Math.floor(seconds / 86400), h = Math.floor(seconds / 3600) % 24, m = Math.floor(seconds / 60) % 60;
    if (d) return `${d}d ${h}h`;
    if (h) return `${h}h ${m}m`;
    return `${m}m ${Math.floor(seconds % 60)}s`;
}

function footer(now) {
    const since = monitor.monitorStartedAt();
    const shortHistory = now - since < monitor.WINDOW ? ` · history starts at <t:${Math.floor(since / 1000)}:t> (last restart)` : '';
    return `-# Last 30 minutes, checked every 30 seconds · Updated <t:${Math.floor(now / 1000)}:R>${shortHistory}`;
}

function viewButtons(view) {
    const other = view === 'discord'
        ? { id: 'status:reale', label: 'Real-E status', emoji: '🤖' }
        : { id: 'status:discord', label: 'Discord status', emoji: '📶' };
    const row = [{ id: `status:${view}`, label: 'Refresh', emoji: '🔄' }, other];
    if (view === 'discord') row.push({ url: monitor.STATUS_PAGE, label: 'discordstatus.com' });
    return buttons(...row);
}

async function discordView(client) {
    const [latest, summary] = await Promise.all([
        monitor.live(client),
        monitor.discordSummary(),
        monitor.refreshApiMetric(),
    ]);
    const now = Date.now();
    const samples = monitor.getSamples();
    const api = monitor.getApiPoints();
    const apiLatest = api.at(-1);
    const apiNow = apiLatest?.value;

    const stats = [
        row('green', 'WebSocket', ms(latest.ws), 'Live connection delay'),
        row('yellow', 'REST', ms(latest.rest), 'Request-response time'),
        row('blue', 'Discord', ms(apiNow), 'API performance'),
    ].join('\n');

    const png = renderChart({
        windowMs: monitor.WINDOW,
        now,
        series: [
            { label: 'WebSocket', colour: COLOURS.green, points: samples.map(s => ({ t: s.t, value: s.ws })) },
            { label: 'REST', colour: COLOURS.yellow, points: samples.map(s => ({ t: s.t, value: s.rest })) },
            { label: 'Discord', colour: COLOURS.blue, points: api, dots: true },
        ],
    });

    const components = [
        text('## 📶 Ping status\n-# How quickly Real-E can talk to Discord right now'),
        text(`\`\`\`ansi\n${stats}\n\`\`\``),
    ];

    if (summary) {
        const lines = [`${STATUS_DOTS[summary.indicator] ?? '⚪'} **${summary.description}**`];
        for (const i of summary.incidents) lines.push(`-# ⚠️ [${i.name}](${i.url}) · ${i.status}`);
        for (const c of summary.broken.slice(0, 5)) lines.push(`-# ${c.name}: ${c.status}`);
        components.push(text(lines.join('\n')));
    }

    const apiAge = apiLatest
        ? `\n-# The Discord line is Discord's own figure: one reading every 5 minutes, latest from <t:${Math.floor(apiLatest.t / 1000)}:R>`
        : '';
    components.push(
        gallery('attachment://status.png'),
        text(footer(now) + apiAge),
        divider(),
        viewButtons('discord'),
    );
    return { components, png };
}

async function realeView(client) {
    const latest = await monitor.live(client);
    const now = Date.now();
    const samples = monitor.getSamples();
    const servers = client.guilds.cache.size;
    const members = client.guilds.cache.reduce((sum, g) => sum + (g.memberCount ?? 0), 0);

    const stats = [
        row('green', 'Database', ms(latest.db), 'MongoDB ping'),
        row('yellow', 'Event loop', `${latest.loop}ms`, 'How busy Real-E is'),
        row('pink', 'Memory', `${Math.round(latest.memory)}MB`, 'RAM in use'),
        row('blue', 'CPU', `${latest.cpu}%`, 'Of one core'),
        row('cyan', 'Uptime', duration(process.uptime()), 'Since last restart'),
    ].join('\n');

    const png = renderChart({
        windowMs: monitor.WINDOW,
        now,
        series: [
            { label: 'Database', colour: COLOURS.green, points: samples.map(s => ({ t: s.t, value: s.db })) },
            { label: 'Event loop', colour: COLOURS.yellow, points: samples.map(s => ({ t: s.t, value: s.loop })) },
        ],
    });

    const info = [
        `${servers} server${servers === 1 ? '' : 's'}`,
        `${members.toLocaleString('en-GB')} members`,
        `${client.commands?.size ?? 0} commands`,
        `Node ${process.version}`,
        `discord.js ${djsVersion}`,
    ].join(' · ');

    const components = [
        text('## 🤖 Real-E status\n-# How Real-E itself is running'),
        text(`\`\`\`ansi\n${stats}\n\`\`\``),
        text(`-# ${info}`),
        gallery('attachment://status.png'),
        text(footer(now)),
        divider(),
        viewButtons('reale'),
    ];
    return { components, png };
}

async function build(client, view) {
    const { components, png } = view === 'reale' ? await realeView(client) : await discordView(client);
    return {
        ...v2(components),
        files: [new AttachmentBuilder(png, { name: 'status.png' })],
    };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('status')
        .setDescription('Check how Discord and Real-E are running')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand(sub => sub.setName('discord').setDescription('Ping to Discord, with a 30 minute chart'))
        .addSubcommand(sub => sub.setName('reale').setDescription('Real-E\'s database speed, memory, CPU and uptime')),

    async execute(interaction) {
        await interaction.deferReply();
        const payload = await build(interaction.client, interaction.options.getSubcommand());
        const message = await interaction.editReply(payload);
        lastRefresh.set(message.id, Date.now());
    },

    // Refresh / switch view buttons: status:discord or status:reale
    async handleButton(interaction) {
        const [, view] = interaction.customId.split(':');
        if (view !== 'discord' && view !== 'reale') return;

        const id = interaction.message.id;
        if (Date.now() - (lastRefresh.get(id) ?? 0) < REFRESH_COOLDOWN) {
            return interaction.reply({ ...v2([text('-# ⏳ Give it a few seconds before refreshing again')], { ephemeral: true }) });
        }
        lastRefresh.set(id, Date.now());
        if (lastRefresh.size > 500) lastRefresh.delete(lastRefresh.keys().next().value);

        await interaction.deferUpdate();
        const payload = await build(interaction.client, view);
        await interaction.editReply({ ...payload, attachments: [] });
    },
};
