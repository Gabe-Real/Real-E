const mongoose = require('mongoose');

// One per server: where Minecraft update posts go (set with /mcalerts setup).
const mcAlertsSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },
    channelId: { type: String, required: true },
    roleId: { type: String, default: null },            // pinged with each post (the guild ID means @everyone)
    message: { type: String, default: null },           // text above the card; {title} {version} {type} {url}
    snapshots: { type: Boolean, default: true },        // snapshots, pre-releases and release candidates too
    thread: { type: Boolean, default: true },           // start a thread on each post for discussion
    publish: { type: Boolean, default: true },          // publish to following servers in announcement channels
});

module.exports = mongoose.model('McAlerts', mcAlertsSchema);
