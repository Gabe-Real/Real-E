// The ✏️ form from /case edit and the Edit button on a case card. Custom ID: case:edit:<caseId>
module.exports = {
    customId: 'case:edit',
    execute: (interaction) => require('../../commands/moderation/case').handleEditSubmit(interaction),
};
