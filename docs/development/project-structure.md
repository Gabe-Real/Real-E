# Project Structure

```
index.js                  Starts everything: loads commands, events and modules
start.js                  Deploys commands, then runs index.js
deploy-commands.js        Registers slash commands with Discord
src/main/js/dev/gabereal/real-e/
├── commands/             One folder per category, one file per command
├── handlers/
│   ├── commands/         Message-based features (quick tags, reply-ping)
│   ├── events/           Discord events (mod logs, bans, tickets, autocomplete...)
│   └── modals/           Pop-up form handlers
├── modules/              Bigger self-contained features
│   ├── logparser/        Minecraft log parser
│   ├── access/           Access requests and the server allowlist
│   ├── staff/            Bot staff roles and /reale tools
│   └── status/           Ping and health history, /status charts
├── schemas/              MongoDB models
└── utils/                Shared helpers (cases, modlog, permissions, UI...)
```

## Command categories

| Folder | Commands |
|---|---|
| `access` | `/request`, `/requests` |
| `cordboard` | `/pinboard` |
| `fun` | `/avatar`, `/banner`, `/qrcode`, `/skin`, `/user`, `/uuid` |
| `logging` | `/logs` |
| `logparser` | `/logparser`, Parse Minecraft Log |
| `moderation` | `/ban`, `/kick`, `/mute`, `/warn`, `/case`, `/history`, `/notes`, `/tickets` and more |
| `notify` | `/notify` |
| `staff` | `/reale` |
| `tags` | `/tags` |
| `utility` | `/roles`, `/welcome`, `/emoji`, `/sticker`, `/botprofile`, `/status` and more |

Each module has its own `README.md` in the repo explaining how it works and how to extend it.
