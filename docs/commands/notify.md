# YouTube & Twitch Alerts

Post when a YouTube channel uploads or a Twitch streamer goes live.

## /notify

YouTube upload and Twitch live alerts.

### /notify add

Get alerts for a YouTube channel or Twitch streamer

| Option | Type | Required | What it does |
|---|---|---|---|
| `platform` | Text | Yes | Where they post |
| `account` | Text | Yes | YouTube @handle/link/channel ID, or Twitch username/link |
| `channel` | Channel | No | Where to post alerts (defaults to this channel) |
| `role` | Role | No | Role to ping |
| `message` | Text | No | Custom message. Use {name} {title} {url}, plus {type} (YouTube) or {game} (Twitch) |

### /notify remove

Stop alerts for an account

| Option | Type | Required | What it does |
|---|---|---|---|
| `account` | Text | Yes | The alert to remove |

### /notify list

Show all alerts set up in this server

_No options._

### /notify test

Send a test alert so you can see what it looks like

| Option | Type | Required | What it does |
|---|---|---|---|
| `account` | Text | Yes | The alert to test |

