const mongoose = require('mongoose');

// A server following a Modrinth project (/mcalerts mod add). New versions get posted to `channelId`.
const modAlertSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    projectId: { type: String, required: true },
    slug: { type: String, required: true },
    title: { type: String, required: true },
    channelId: { type: String, required: true },
    roleId: { type: String, default: null },
    message: { type: String, default: null },          // {project} {version} {url}
    lastPublishedAt: { type: Date, default: Date.now }, // newest version already posted
});

modAlertSchema.index({ guildId: 1, projectId: 1 }, { unique: true });

module.exports = mongoose.model('ModAlert', modAlertSchema);
