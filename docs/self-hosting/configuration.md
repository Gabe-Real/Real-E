# Configuration

All settings go in the `.env` file. Lists are comma separated.

| Variable | Required | What it's for |
|---|---|---|
| `TOKEN` | Yes | Your bot's token |
| `CLIENT_ID` | Yes | Your bot's user ID |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `TESTING_GUILD_ID` | Yes | The server commands deploy to while testing. Always allowed. |
| `DEPLOY_GLOBAL` | No | `true` to deploy commands to every server |
| `BOT_OWNER_IDS` | No | Developer user IDs for `/reale dev`. Defaults to the app owner. |
| `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` | No | For Twitch alerts. [Create an app](https://dev.twitch.tv/console). |
| `ACCESS_REQUEST_URL` | No | Where unapproved servers are pointed. Default `https://discord.gabereal.co.uk` |
| `INVITE_PERMISSIONS` | No | Permissions in approved invite links. Default `8` (Administrator). |
| `LOG_COMMAND_TEXT` | No | `true` shows free-text options (reasons, messages) in the console log. Leave off normally. |

{% hint style="danger" %}
Never commit your `.env` file or share your bot token. If it leaks, reset it in the Developer Portal straight away.
{% endhint %}
