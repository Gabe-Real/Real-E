# Status

Check how Discord and Real-E are running, with live charts.

| Command | Shows |
|---|---|
| `/status discord` | Ping to Discord with a 30-minute chart, plus Discord's own API response time and status |
| `/status reale` | Real-E's database speed, memory, CPU and uptime |

Real-E records a sample every **30 seconds** and keeps the last **30 minutes** in memory only, so nothing is stored. The chart starts empty after a restart and fills up over the first half hour.
