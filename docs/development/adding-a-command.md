# Adding a Command

Commands are loaded automatically from the `commands/` folder. There's nothing to register by hand.

## 1. Create the file

Put it in the right category folder, e.g. `commands/utility/hello.js`:

```js
const { SlashCommandBuilder } = require('discord.js');
const { notice } = require('../../utils/ui');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hello')
        .setDescription('Say hello'),

    async execute(interaction) {
        await interaction.reply(notice('👋 Hello!', `Hi ${interaction.user.username}`));
    },
};
```

Every command file needs both **`data`** and **`execute`**, or it's skipped with a warning.

## 2. Deploy it

- **Testing:** `npm run deploy` pushes commands to your `TESTING_GUILD_ID` server instantly.
- **Everywhere:** set `DEPLOY_GLOBAL=true`. `npm start` deploys before starting the bot.

## 3. Push it

Commit and push to GitHub, then restart the bot on the host so it pulls the new code.

## Tips

- Use the helpers in `utils/ui.js` so it matches the rest of the bot (see [Message Design](message-design.md)).
- Pop-up forms go in `handlers/modals/`, and buttons or events in `handlers/events/`.
- For a big feature, make a folder in `modules/` with its own `README.md`.
