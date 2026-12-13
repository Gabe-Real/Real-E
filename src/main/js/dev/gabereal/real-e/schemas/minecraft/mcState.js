const mongoose = require('mongoose');

// Which Minecraft patch notes have already been posted (shared by every server), so a restart
// never posts the same update twice.
const mcStateSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    seen: { type: [String], default: [] },
});

module.exports = mongoose.model('McState', mcStateSchema);
