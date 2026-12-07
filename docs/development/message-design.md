# Message Design

Every Real-E reply uses the same tidy look, built with Discord's **Components V2**, not old-style embeds.

## The style

- A heading: `## emoji Title`
- Grey subtext underneath: `-# a short line of extra info`
- Dividers between sections
- Buttons and select menus for actions
- **No old-style embeds**

## The helpers

All of this lives in `utils/ui.js`, so commands don't build components by hand.

| Helper | What it makes |
|---|---|
| `heading(title, sub, body)` | The `## Title` + `-# subtext` block |
| `text(content)` | A block of markdown |
| `divider(large)` | A thin line, with extra space if `large` is true |
| `section(content, imageUrl)` | Text with a small picture (like an avatar) on the right |
| `gallery(...urls)` | One or more full-width images |
| `buttons(...defs)` | A row of buttons. Each is `{ id, label, emoji, style }` or `{ url, label }` for a link. |
| `v2(components, options)` | Wraps everything into a message |
| `notice(title, sub)` | A quick one-block message |

## Example

```js
const { heading, divider, text, buttons, v2 } = require('../../utils/ui');

await interaction.reply(v2([
    heading('✅ User warned', `Case #${caseId}`),
    divider(),
    text(`**Reason:** ${reason}`),
    buttons({ id: `case:${caseId}`, label: 'View case' }),
], { ephemeral: true }));
```

{% hint style="info" %}
`v2()` turns mentions **off** by default, so a case or history lookup can never ping anyone. Only use `ephemeral: true` on the first reply, not on edits.
{% endhint %}
