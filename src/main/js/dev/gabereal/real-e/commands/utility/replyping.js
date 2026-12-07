const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const ms = require('ms');
const AntiReply = require('../../schemas/replyping/replyping');
const ReplyPingStrike = require('../../schemas/replyping/strikes');
const { text, divider, v2, notice } = require('../../utils/ui');

const { DEFAULT_STEPS } = AntiReply;
const DAY = 24 * 60 * 60 * 1000;
const MAX_TIMEOUT = 28 * DAY; // Discord's limit
const MAX_STEPS = 10;
const MIN_RESET = 60 * 1000;
const MAX_RESET = ms('10y');

const long = (n) => ms(n, { long: true });
const privately = (components) => v2(components, { ephemeral: true });
const ladderText = (steps) => steps.map(n => ms(n)).join(' → ');

/** "1m, 2m, 15m, 1h, 1d, 1w" → [60000, ...]. Returns { error } if something can't be read. */
function parseSteps(input) {
    const parts = input.split(/[,\s→>]+/).filter(Boolean);
    if (!parts.length) return { error: 'Give at least one time, e.g. `1m, 2m, 15m, 1h, 1d, 1w`' };
    if (parts.length > MAX_STEPS) return { error: `That's ${parts.length} steps. The most you can have is ${MAX_STEPS}.` };
    const steps = [];
    for (const part of parts) {
        const value = ms(part);
        if (!value || value < 10_000) return { error: `\`${part}\` isn't a time Real-E understands. Use things like \`30s\`, \`5m\`, \`2h\`, \`1d\`, \`1w\`.` };
        if (value > MAX_TIMEOUT) return { error: `\`${part}\` is too long. Discord only allows timeouts of up to 28 days.` };
        steps.push(value);
    }
    return { steps };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('replyping')
        .setDescription('Stop people reply pinging certain members')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(sub =>
            sub.setName('add')
                .setDescription('Add a user to the protected list')
                .addUserOption(opt => opt.setName('user').setDescription('User to protect').setRequired(true))
                .addIntegerOption(opt => opt.setName('timeout').setDescription('Timeout in minutes (default 10, not used while stacking is on)').setMinValue(1).setMaxValue(40320)))
        .addSubcommand(sub =>
            sub.setName('remove')
                .setDescription('Remove a user from the protected list')
                .addUserOption(opt => opt.setName('user').setDescription('User to remove').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('List all protected users'))
        .addSubcommand(sub =>
            sub.setName('stacking')
                .setDescription('Give each reply ping a longer timeout (leave everything empty to see the settings)')
                .addBooleanOption(opt => opt.setName('enabled').setDescription('Turn stacking timeouts on or off'))
                .addStringOption(opt => opt.setName('steps').setDescription('Timeouts in order, e.g. 1m, 2m, 15m, 1h, 1d, 1w').setMaxLength(200))
                .addStringOption(opt => opt.setName('reset').setDescription('Start again after this long without a reply ping, e.g. 1d, 30d, 1y').setMaxLength(20))
                .addBooleanOption(opt => opt.setName('default-steps').setDescription('Put the steps back to 1m, 2m, 15m, 1h, 1d, 1w')))
        .addSubcommand(sub =>
            sub.setName('strikes')
                .setDescription('See how many times someone has reply pinged, or reset it')
                .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(true))
                .addBooleanOption(opt => opt.setName('clear').setDescription('Reset their count back to 0')))
        .addSubcommand(sub =>
            sub.setName('exempt-role')
                .setDescription('Manage exempt roles')
                .addStringOption(opt => opt.setName('action').setDescription('Add or remove role').setRequired(true)
                    .addChoices(
                        { name: 'add', value: 'add' },
                        { name: 'remove', value: 'remove' }
                    ))
                .addRoleOption(opt => opt.setName('role').setDescription('Role to exempt').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('exempt-channel')
                .setDescription('Manage exempt channels')
                .addStringOption(opt => opt.setName('action').setDescription('Add or remove channel').setRequired(true)
                    .addChoices(
                        { name: 'add', value: 'add' },
                        { name: 'remove', value: 'remove' }
                    ))
                .addChannelOption(opt => opt.setName('channel').setDescription('Channel to exempt').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('exemptions')
                .setDescription('List all exempt roles and channels')),

    async execute(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply(notice('🔒 Not allowed', 'You need **Administrator** to change reply ping settings', { ephemeral: true }));
        }

        const sub = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;
        let doc = await AntiReply.findOne({ guildId });
        if (!doc) doc = new AntiReply({ guildId, protectedUsers: [], exemptRoles: [], exemptChannels: [] });
        const stackingOn = Boolean(doc.stacking?.enabled);

        if (sub === 'add') {
            const user = interaction.options.getUser('user');
            const timeout = (interaction.options.getInteger('timeout') ?? 10) * 60 * 1000;

            if (doc.protectedUsers.some(u => u.userId === user.id)) {
                return interaction.reply(notice('🔐 Already protected', `${user} is already on the list`, { ephemeral: true }));
            }

            doc.protectedUsers.push({ userId: user.id, timeout });
            await doc.save();
            const how = stackingOn
                ? `Stacking is on, so reply pingers get ${ladderText(doc.stacking.steps)}`
                : `Reply pinging them means a ${long(timeout)} timeout`;
            return interaction.reply(notice('🔐 User protected', `${user} · ${how}`, { ephemeral: true }));
        }

        if (sub === 'remove') {
            const user = interaction.options.getUser('user');
            const before = doc.protectedUsers.length;
            doc.protectedUsers = doc.protectedUsers.filter(u => u.userId !== user.id);
            if (doc.protectedUsers.length === before) {
                return interaction.reply(notice('🔓 Not on the list', `${user} wasn't protected`, { ephemeral: true }));
            }
            await doc.save();
            return interaction.reply(notice('🔓 User removed', `People can reply ping ${user} again`, { ephemeral: true }));
        }

        if (sub === 'list') {
            if (doc.protectedUsers.length === 0) {
                return interaction.reply(notice('🔐 No protected users', 'Add one with `/replyping add`', { ephemeral: true }));
            }
            const list = doc.protectedUsers
                .map(u => (stackingOn ? `<@${u.userId}>` : `<@${u.userId}> · ${long(u.timeout)}`))
                .join('\n');
            const mode = stackingOn
                ? `Stacking on: ${ladderText(doc.stacking.steps)} · resets after ${long(doc.stacking.resetAfter)}`
                : 'Each user has their own timeout';
            return interaction.reply(privately([
                text(`## 🔐 Protected users\n-# ${mode}`),
                divider(),
                text(list),
            ]));
        }

        if (sub === 'stacking') {
            const enabled = interaction.options.getBoolean('enabled');
            const stepsInput = interaction.options.getString('steps');
            const resetInput = interaction.options.getString('reset');
            const useDefault = interaction.options.getBoolean('default-steps');
            let changed = false;

            if (stepsInput && useDefault) {
                return interaction.reply(notice('🤔 Pick one', 'Either type your own `steps` or use `default-steps`, not both', { ephemeral: true }));
            }
            if (stepsInput) {
                const { steps, error } = parseSteps(stepsInput);
                if (error) return interaction.reply(notice('⏱️ Couldn\'t read those steps', error, { ephemeral: true }));
                doc.stacking.steps = steps;
                changed = true;
            }
            if (useDefault) {
                doc.stacking.steps = DEFAULT_STEPS.slice();
                changed = true;
            }
            if (resetInput) {
                const value = ms(resetInput.trim());
                if (!value || value < MIN_RESET || value > MAX_RESET) {
                    return interaction.reply(notice('⏱️ Couldn\'t read that reset time', 'Use something between `1m` and `10y`, e.g. `1d`, `30d`, `1y`', { ephemeral: true }));
                }
                doc.stacking.resetAfter = value;
                changed = true;
            }
            if (enabled != null) {
                doc.stacking.enabled = enabled;
                changed = true;
            }
            if (changed) {
                doc.markModified('stacking');
                await doc.save();
            }

            const s = doc.stacking;
            const steps = s.steps?.length ? s.steps : DEFAULT_STEPS;
            const title = changed ? '## 📈 Stacking timeouts updated' : '## 📈 Stacking timeouts';
            const status = s.enabled
                ? '-# On: each reply ping gets a longer timeout'
                : '-# Off: each protected user\'s own timeout is used. Turn on with `/replyping stacking enabled:True`';
            const ladder = steps
                .map((v, i) => `**${i + 1}.** ${long(v)}${i === steps.length - 1 ? ' (and every time after)' : ''}`)
                .join('\n');
            return interaction.reply(privately([
                text(`${title}\n${status}`),
                divider(),
                text(`### Timeouts\n${ladder}`),
                text(`### Resets\nAfter **${long(s.resetAfter)}** without a reply ping, the count goes back to the start.`),
            ]));
        }

        if (sub === 'strikes') {
            const user = interaction.options.getUser('user');
            const strike = await ReplyPingStrike.findOne({ guildId, userId: user.id });

            if (interaction.options.getBoolean('clear')) {
                if (strike) await strike.deleteOne();
                return interaction.reply(notice('🧹 Count reset', `${user}'s next reply ping will count as their first`, { ephemeral: true }));
            }

            const resetAfter = doc.stacking?.resetAfter ?? DAY;
            const active = strike && Date.now() - strike.lastAt.getTime() <= resetAfter;
            if (!active) {
                const why = strike
                    ? `Their last one was <t:${Math.floor(strike.lastAt.getTime() / 1000)}:R>, so the count has reset`
                    : 'They haven\'t reply pinged anyone protected';
                return interaction.reply(notice(`📊 ${user.username}: 0 reply pings`, why, { ephemeral: true }));
            }

            const steps = doc.stacking?.steps?.length ? doc.stacking.steps : DEFAULT_STEPS;
            const next = steps[Math.min(strike.count, steps.length - 1)];
            const resetsAt = Math.floor((strike.lastAt.getTime() + resetAfter) / 1000);
            return interaction.reply(privately([
                text(`## 📊 ${user.username}: ${strike.count} reply ping${strike.count === 1 ? '' : 's'}\n-# Last one <t:${Math.floor(strike.lastAt.getTime() / 1000)}:R>`),
                divider(),
                text(stackingOn
                    ? `**Next timeout:** ${long(next)}\n**Count resets:** <t:${resetsAt}:R> if they don't do it again`
                    : `Stacking is off right now, so this count isn't being used.\n**Count resets:** <t:${resetsAt}:R>`),
            ]));
        }

        if (sub === 'exempt-role') {
            const action = interaction.options.getString('action');
            const role = interaction.options.getRole('role');

            if (action === 'add') {
                if (doc.exemptRoles.includes(role.id)) {
                    return interaction.reply(notice('🛡️ Already exempt', `${role} can already reply ping`, { ephemeral: true }));
                }
                doc.exemptRoles.push(role.id);
                await doc.save();
                return interaction.reply(notice('🛡️ Role exempt', `${role} can reply ping protected users`, { ephemeral: true }));
            }
            doc.exemptRoles = doc.exemptRoles.filter(r => r !== role.id);
            await doc.save();
            return interaction.reply(notice('🛡️ Role no longer exempt', `${role} will be timed out like everyone else`, { ephemeral: true }));
        }

        if (sub === 'exempt-channel') {
            const action = interaction.options.getString('action');
            const channel = interaction.options.getChannel('channel');

            if (action === 'add') {
                if (doc.exemptChannels.includes(channel.id)) {
                    return interaction.reply(notice('🛡️ Already exempt', `Reply pings are already allowed in ${channel}`, { ephemeral: true }));
                }
                doc.exemptChannels.push(channel.id);
                await doc.save();
                return interaction.reply(notice('🛡️ Channel exempt', `Reply pings are allowed in ${channel}`, { ephemeral: true }));
            }
            doc.exemptChannels = doc.exemptChannels.filter(c => c !== channel.id);
            await doc.save();
            return interaction.reply(notice('🛡️ Channel no longer exempt', `Reply pings in ${channel} will be timed out`, { ephemeral: true }));
        }

        if (sub === 'exemptions') {
            const roles = doc.exemptRoles?.length ? doc.exemptRoles.map(id => `<@&${id}>`).join('\n') : 'None';
            const channels = doc.exemptChannels?.length ? doc.exemptChannels.map(id => `<#${id}>`).join('\n') : 'None';
            return interaction.reply(privately([
                text('## 📋 Exemptions\n-# These can reply ping protected users without a timeout'),
                divider(),
                text(`### Roles\n${roles}`),
                text(`### Channels\n${channels}`),
            ]));
        }
    }
};
