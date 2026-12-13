const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, ChannelType, MessageFlags } = require('discord.js');
const { text, divider, heading, v2, notice } = require('../../utils/ui');
const McAlerts = require('../../schemas/minecraft/mcAlerts');
const ModAlert = require('../../schemas/minecraft/modAlert');
const patchnotes = require('../../modules/minecraft/patchnotes');
const modrinth = require('../../modules/minecraft/modrinth');
const { header } = require('../../modules/minecraft/poller');
const { modrinthSearch } = require('../../modules/lookup/sources');

const MAX_MODS = 25;
const TEXT_CHANNELS = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
const yesNo = (v) => (v ? 'On' : 'Off');
const ping = (roleId, guildId) => (!roleId ? 'Nobody' : roleId === guildId ? '@everyone' : `<@&${roleId}>`);

/** What Real-E is missing in a channel to post there (and start threads, if asked). */
function missingPerms(channel, me, { thread = false } = {}) {
    const perms = channel.permissionsFor(me);
    const need = [['ViewChannel', 'View Channel'], ['SendMessages', 'Send Messages']];
    if (thread) need.push(['CreatePublicThreads', 'Create Public Threads'], ['SendMessagesInThreads', 'Send Messages in Threads']);
    return need.filter(([flag]) => !perms?.has(PermissionFlagsBits[flag])).map(([, name]) => name);
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mcalerts')
        .setDescription('Post Minecraft updates and Modrinth mod updates in a channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(sub => sub.setName('setup').setDescription('Post new Minecraft releases and snapshots in a channel')
            .addChannelOption(o => o.setName('channel').setDescription('Where to post them').setRequired(true).addChannelTypes(...TEXT_CHANNELS))
            .addRoleOption(o => o.setName('role').setDescription('Role to ping with each post'))
            .addStringOption(o => o.setName('message').setDescription('Text above each post. Use {title} {version} {type} {url}').setMaxLength(500))
            .addBooleanOption(o => o.setName('snapshots').setDescription('Include snapshots, pre-releases and release candidates (default on)'))
            .addBooleanOption(o => o.setName('thread').setDescription('Start a thread on each post for discussion (default on)'))
            .addBooleanOption(o => o.setName('publish').setDescription('Publish posts in announcement channels to following servers (default on)')))
        .addSubcommand(sub => sub.setName('off').setDescription('Stop posting Minecraft updates (followed mods keep going)'))
        .addSubcommand(sub => sub.setName('status').setDescription('See the current settings and followed mods'))
        .addSubcommand(sub => sub.setName('preview').setDescription('See what the latest update post looks like (only you see it, nobody is pinged)'))
        .addSubcommandGroup(group => group.setName('mod').setDescription('Follow Modrinth projects')
            .addSubcommand(sub => sub.setName('add').setDescription('Post new versions of a Modrinth project')
                .addStringOption(o => o.setName('project').setDescription('The project (start typing to search)').setRequired(true).setAutocomplete(true).setMaxLength(100))
                .addChannelOption(o => o.setName('channel').setDescription('Where to post (default: the Minecraft updates channel, or this one)').addChannelTypes(...TEXT_CHANNELS))
                .addRoleOption(o => o.setName('role').setDescription('Role to ping with each post'))
                .addStringOption(o => o.setName('message').setDescription('Text above each post. Use {project} {version} {url}').setMaxLength(500)))
            .addSubcommand(sub => sub.setName('remove').setDescription('Stop following a Modrinth project')
                .addStringOption(o => o.setName('project').setDescription('The project').setRequired(true).setAutocomplete(true)))
            .addSubcommand(sub => sub.setName('list').setDescription('See which Modrinth projects this server follows'))),

    async execute(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
            return interaction.reply(notice('🔒 Not allowed', 'You need **Manage Server** to change Minecraft alerts', { ephemeral: true }));
        }
        const group = interaction.options.getSubcommandGroup(false);
        const sub = interaction.options.getSubcommand();
        const guildId = interaction.guildId;
        const me = interaction.guild.members.me;
        const privately = (components) => v2(components, { ephemeral: true });

        if (!group && sub === 'setup') {
            const channel = interaction.options.getChannel('channel', true);
            const role = interaction.options.getRole('role');
            const existing = await McAlerts.findOne({ guildId });
            const settings = {
                guildId,
                channelId: channel.id,
                roleId: role?.id ?? null,
                message: interaction.options.getString('message')?.trim() || null,
                snapshots: interaction.options.getBoolean('snapshots') ?? existing?.snapshots ?? true,
                thread: interaction.options.getBoolean('thread') ?? existing?.thread ?? true,
                publish: interaction.options.getBoolean('publish') ?? existing?.publish ?? true,
            };
            const missing = missingPerms(channel, me, { thread: settings.thread });
            if (missing.includes('View Channel') || missing.includes('Send Messages')) {
                return interaction.reply(notice('🔒 Real-E can\'t post there', `Real-E needs ${missing.map(m => `**${m}**`).join(', ')} in ${channel}`, { ephemeral: true }));
            }
            if (role && role.id !== guildId && !role.mentionable && !channel.permissionsFor(me)?.has(PermissionFlagsBits.MentionEveryone)) {
                missing.push('Mention All Roles (or make the role mentionable)');
            }
            await McAlerts.findOneAndUpdate({ guildId }, settings, { upsert: true });
            return interaction.reply(privately([
                heading('⛏️ Minecraft updates on', `New ${settings.snapshots ? 'releases and snapshots' : 'releases'} will be posted in ${channel}`),
                divider(),
                text(`**Ping:** ${ping(settings.roleId, guildId)}\n**Message:** ${settings.message ?? 'None'}\n**Threads:** ${yesNo(settings.thread)}` +
                    (channel.type === ChannelType.GuildAnnouncement ? ` · **Publish:** ${yesNo(settings.publish)}` : '')),
                text(missing.length ? `-# ⚠️ Real-E is missing ${missing.join(', ')} there, so some of this won't work` : '-# Use `/mcalerts preview` to see what a post looks like'),
            ]));
        }

        if (!group && sub === 'off') {
            const removed = await McAlerts.deleteOne({ guildId });
            return interaction.reply(notice('⛏️ Minecraft updates off', removed.deletedCount ? 'No more update posts. Followed mods still get posted' : 'They weren\'t on', { ephemeral: true }));
        }

        if (!group && sub === 'status') {
            const [config, mods] = await Promise.all([McAlerts.findOne({ guildId }), ModAlert.find({ guildId })]);
            const updates = config
                ? `**Channel:** <#${config.channelId}>\n**Posting:** ${config.snapshots ? 'Releases and snapshots' : 'Releases only'}\n` +
                  `**Ping:** ${ping(config.roleId, guildId)} · **Threads:** ${yesNo(config.thread)} · **Publish:** ${yesNo(config.publish)}\n**Message:** ${config.message ?? 'None'}`
                : 'Off. Turn on with `/mcalerts setup`';
            const modList = mods.length ? mods.map(m => `- **${m.title}** → <#${m.channelId}>${m.roleId ? ` · ${ping(m.roleId, guildId)}` : ''}`).join('\n') : 'None. Add one with `/mcalerts mod add`';
            return interaction.reply(privately([
                heading('⛏️ Minecraft alerts', 'Updates and followed Modrinth projects'),
                divider(),
                text(`### Minecraft updates\n${updates}`),
                text(`### Modrinth projects (${mods.length}/${MAX_MODS})\n${modList}`),
            ]));
        }

        if (!group && sub === 'preview') {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            const config = await McAlerts.findOne({ guildId });
            let note;
            try {
                // The newest update this server would actually get (releases only, if snapshots are off).
                const entries = await patchnotes.getEntries();
                const entry = entries.find(e => !config || config.snapshots || e.type === 'release') ?? entries[0];
                note = await patchnotes.getNote(entry);
            } catch {
                return interaction.editReply(v2([heading('⛏️ Couldn\'t load the patch notes', 'Mojang\'s site didn\'t answer. Try again in a minute')]));
            }
            const top = config ? header(config, { title: note.title, version: note.version, type: note.type, url: patchnotes.readMoreUrl(note.version) }).header : '';
            const card = patchnotes.buildCard(note, { header: top });
            return interaction.editReply({ ...card, allowedMentions: { parse: [] } });
        }

        if (group === 'mod' && sub === 'add') {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            if (await ModAlert.countDocuments({ guildId }) >= MAX_MODS) {
                return interaction.editReply(v2([heading('🧩 Too many projects', `A server can follow up to ${MAX_MODS}. Remove one with \`/mcalerts mod remove\``)]));
            }
            const query = interaction.options.getString('project', true).trim();
            let project = await modrinth.getProject(query).catch(() => null);
            if (!project) {
                const [best] = await modrinthSearch(query, 1).catch(() => []);
                if (best) project = await modrinth.getProject(best.slug).catch(() => null);
            }
            if (!project) return interaction.editReply(v2([heading('🧩 Not found', `Nothing on Modrinth matches **${query.slice(0, 80)}**`)]));

            const config = await McAlerts.findOne({ guildId });
            const channel = interaction.options.getChannel('channel')
                ?? (config && interaction.guild.channels.cache.get(config.channelId))
                ?? interaction.channel;
            const missing = missingPerms(channel, me);
            if (missing.length) return interaction.editReply(v2([heading('🔒 Real-E can\'t post there', `Real-E needs ${missing.map(m => `**${m}**`).join(', ')} in ${channel}`)]));

            // Start from the newest version, so only versions released from now on get posted.
            const versions = await modrinth.getVersions(project.id).catch(() => []);
            const role = interaction.options.getRole('role');
            await ModAlert.findOneAndUpdate(
                { guildId, projectId: project.id },
                {
                    guildId, projectId: project.id, slug: project.slug, title: project.title, channelId: channel.id,
                    roleId: role?.id ?? null, message: interaction.options.getString('message')?.trim() || null,
                    lastPublishedAt: versions[0] ? new Date(versions[0].date_published) : new Date(),
                },
                { upsert: true },
            );
            return interaction.editReply(v2([
                heading(`🧩 Following ${project.title}`, `New versions will be posted in ${channel}`),
                text(`**Ping:** ${ping(role?.id, guildId)}${versions[0] ? `\n-# Latest right now: ${versions[0].version_number}. Only newer ones will be posted` : ''}`),
            ]));
        }

        if (group === 'mod' && sub === 'remove') {
            const query = interaction.options.getString('project', true).trim().toLowerCase();
            const subs = await ModAlert.find({ guildId });
            const match = subs.find(s => s.projectId.toLowerCase() === query || s.slug.toLowerCase() === query || s.title.toLowerCase() === query);
            if (!match) return interaction.reply(notice('🧩 Not followed', 'This server isn\'t following that project. See `/mcalerts mod list`', { ephemeral: true }));
            await match.deleteOne();
            return interaction.reply(notice('🧩 Unfollowed', `No more posts for **${match.title}**`, { ephemeral: true }));
        }

        if (group === 'mod' && sub === 'list') {
            const subs = await ModAlert.find({ guildId });
            return interaction.reply(privately([
                heading('🧩 Followed Modrinth projects', `${subs.length} of ${MAX_MODS}`),
                divider(),
                text(subs.length
                    ? subs.map(s => `- [${s.title}](https://modrinth.com/project/${s.slug}) → <#${s.channelId}>${s.roleId ? ` · ${ping(s.roleId, guildId)}` : ''}`).join('\n')
                    : 'None yet. Add one with `/mcalerts mod add`'),
            ]));
        }
    },

    async autocomplete(interaction) {
        const sub = interaction.options.getSubcommand();
        const typed = interaction.options.getFocused().trim();
        try {
            if (sub === 'remove') {
                const subs = await ModAlert.find({ guildId: interaction.guildId });
                return interaction.respond(subs
                    .filter(s => !typed || s.title.toLowerCase().includes(typed.toLowerCase()))
                    .slice(0, 25)
                    .map(s => ({ name: s.title.slice(0, 100), value: s.projectId })));
            }
            if (typed.length < 2) return interaction.respond([]);
            const results = await modrinthSearch(typed);
            return interaction.respond(results.slice(0, 25).map(p => ({ name: `${p.title} · by ${p.author}`.slice(0, 100), value: p.slug })));
        } catch {
            return interaction.respond([]).catch(() => {});
        }
    },
};
