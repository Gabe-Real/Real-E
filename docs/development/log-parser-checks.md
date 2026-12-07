# Adding a Log Parser Check

The log parser works in three steps:

1. **Retrievers** (`retrievers/`) get the text: attachments (`.log`, `.txt`, `.log.gz`) and paste sites.
2. **Parsers** (`parsers/`) read facts: launcher, loader, Minecraft version, environment, mod and plugin lists.
3. **Processors** (`processors/`) look for problems and add messages.

Everything is listed in `config.js` and runs in `order`, lowest first.

## Writing a check

Create a file in `modules/logparser/processors/`, then add it to `config.js`:

```js
const { Order } = require('../../constants');

module.exports = {
    id: 'my-check',
    order: Order.Default,
    predicate: (log) => log.getLoader('fabric') !== null,   // optional
    process(log) {
        if (log.content.includes('something bad')) {
            log.addProblem('**Something bad happened.** Here is how to fix it.');
        }
    },
};
```

- **`predicate`** (optional): only run for some logs, e.g. only Fabric.
- **`log.abort(reason)`**: stops everything after it and shows just that reason in red.

## Useful on `log`

| Property / method | What it is |
|---|---|
| `content` | The full log text |
| `minecraftVersion` | The detected Minecraft version |
| `getLoader(id)` | A loader, e.g. `'fabric'`, or `null` |
| `getMod(id)` | A mod by ID |
| `userMods` | The user's mods |
| `environment`, `launcher` | Detected system and launcher info |
| `addMessage()` | Add a note |
| `addProblem()` | Add a problem (also turns the result yellow) |
| `sections` | Add an extra block to the result |
