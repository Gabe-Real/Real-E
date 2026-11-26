// Prints one line to the console for every slash command / right-click command used.
// Free-text options (messages, reasons, code...) are hidden so private content never ends up in the logs.
// Set LOG_COMMAND_TEXT=true in .env to show them while debugging.

const HIDDEN = new Set(['text', 'message', 'content', 'description', 'reason', 'note', 'code', 'footer', 'title', 'body']);
const MAX_VALUE = 40;

/** "warn user target:@Gabe (123) reason:[hidden]" style summary of the options used. */
function describeOptions(options, showText) {
    const parts = [];
    const walk = (list) => {
        for (const opt of list ?? []) {
            if (opt.options) {                      // subcommand group / subcommand
                parts.push(opt.name);
                walk(opt.options);
                continue;
            }
            let value;
            if (opt.user) value = `@${opt.user.username} (${opt.user.id})`;
            else if (opt.channel) value = `#${opt.channel.name ?? opt.channel.id}`;
            else if (opt.role) value = `@${opt.role.name}`;
            else if (opt.attachment) value = `[file ${opt.attachment.name}]`;
            else if (HIDDEN.has(opt.name) && !showText) value = '[hidden]';
            else value = String(opt.value);
            if (value.length > MAX_VALUE) value = value.slice(0, MAX_VALUE - 1) + '…';
            parts.push(`${opt.name}:${value}`);
        }
    };
    walk(options);
    return parts.join(' ');
}

function logCommand(interaction) {
    try {
        const showText = process.env.LOG_COMMAND_TEXT === 'true';
        const time = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const where = interaction.guild ? `${interaction.guild.name} (${interaction.guildId})` : 'DMs';
        const name = interaction.isContextMenuCommand()
            ? `[right-click] ${interaction.commandName}`
            : `/${interaction.commandName} ${describeOptions(interaction.options.data, showText)}`.trim();
        console.log(`[command] ${time} · ${interaction.user.username} (${interaction.user.id}) · ${where} · ${name}`);
    } catch {
        // Logging must never stop a command from running.
    }
}

module.exports = { logCommand };
