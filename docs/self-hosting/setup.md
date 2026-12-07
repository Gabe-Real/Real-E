# Setup

Real-E is open source, so you can run your own copy under the [GPL-3.0 licence](https://github.com/Gabe-Real/Real-E/blob/main/LICENSE).

## You'll need

- [Node.js](https://nodejs.org) **18.17 or newer**
- A [MongoDB](https://www.mongodb.com/atlas) database
- A bot from the [Discord Developer Portal](https://discord.com/developers/applications) with the **Server Members** and **Message Content** intents turned on

## Install

```bash
git clone https://github.com/Gabe-Real/Real-E.git
cd Real-E
npm install
cp .env.example .env      # then fill it in
npm start
```

`npm start` deploys the slash commands, then starts the bot. If deploying fails, the bot still starts so it isn't left offline.

To deploy commands on their own, run `npm run deploy`.

Fill in `.env` using [Configuration](configuration.md).

## First start

- Every server the bot is already in gets **added to the allowlist** automatically.
- Approved invite links need **Public Bot** turned on in the Developer Portal. Keep the install link set to **None** so the bot isn't publicly addable.

## Hosting

The main Real-E runs on [Cybrancee](https://cybrancee.com), which pulls the latest code from GitHub when the server starts. After pushing an update, restart the bot in the panel.
