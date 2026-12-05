# Status module

Powers `/status discord` and `/status reale`.

| File | What it does |
|------|--------------|
| `monitor.js` | Every 30 seconds records WebSocket ping, REST round trip, MongoDB ping, event loop delay, CPU and memory. Keeps the last 30 minutes in memory only (nothing is stored). Also reads Discord's "API Response Time" and overall status from discordstatus.com. |
| `chart.js` | Draws the line chart PNG with `@napi-rs/canvas`. |
| `fonts/` | Inter (SIL Open Font License, see `OFL.txt`), bundled so the chart text works on hosts with no fonts installed. |

`startStatusMonitor(client)` is called once in `index.js` when the bot is ready.
History starts empty after every restart, so the chart fills up over the first 30 minutes.

To add a line to a chart, record the value in `sample()` in `monitor.js`, then add a series in
`commands/utility/status.js` (`{ label, colour, points: [{ t, value }] }`).
