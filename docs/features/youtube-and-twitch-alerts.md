# YouTube & Twitch Alerts

Real-E posts in your server when a YouTube channel uploads (videos, Shorts and streams) or a Twitch streamer goes live.

## Adding an alert

Run **`/notify add`** and fill in:

| Option | What to put |
|---|---|
| `platform` | YouTube or Twitch |
| `account` | A YouTube @handle, link or channel ID, or a Twitch username or link |
| `channel` | Where to post (defaults to the current channel) |
| `role` | A role to ping (optional) |
| `message` | A custom message (optional) |

### Custom message placeholders

| Placeholder | Becomes |
|---|---|
| `{name}` | The channel or streamer's name |
| `{title}` | The video or stream title |
| `{url}` | The link |
| `{type}` | Video, Short or stream (YouTube only) |
| `{game}` | The game being streamed (Twitch only) |

Example: `{name} just posted: {title} {url}`

## Managing alerts

- **`/notify list`**: every alert in the server
- **`/notify test`**: send a test alert to see what it looks like
- **`/notify remove`**: stop an alert

YouTube needs no API key. Twitch alerts need a Twitch app if you're self-hosting (see [Configuration](../self-hosting/configuration.md)).
