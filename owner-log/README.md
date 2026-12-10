# Owner log: the owner's diary for every session

**Why this exists:** the owner doesn't write documentation and doesn't want anything they say to get lost between sessions.
So every agent session records everything the owner says that carries meaning, and records where it was acted on.

## Files

| File | Holds |
|---|---|
| `YYYY-MM-DD.md` | One file per day. Every owner message that carries an idea, preference, decision, correction, complaint, question or feeling about the project, in order |
| [`ideas.md`](ideas.md) | Backlog of ideas the owner mentioned (or agents proposed and the owner liked) that aren't scheduled yet |
| [`preferences.md`](preferences.md) | Standing preferences: how the owner wants to be treated, the look they like, words they use. Agents read this **every session** |

## Entry format (in the day file)

```markdown
### HH:MM: short title
> What the owner said, close to verbatim (fix typos only; keep their words)

- **Type:** idea | preference | decision | correction | complaint | question | context
- **Meaning:** one line, how the agent understood it
- **Applied in:** links to the commit / ADR / intent / doc changed because of it. Or `pending: <why>` or `parked → ideas.md`
```

## Rules (also in CLAUDE.md §8)

1. Log **during** the session, in the same commit as the work it caused. If the work is done, update the "Applied in" line.
2. Never delete entries. If the owner changes their mind, add a new entry that says so and link the old one.
3. Quote, don't paraphrase away meaning. Private details beyond the project (passwords, other people, personal life) are **not** logged.
4. Anything that changes a decision gets an ADR. Anything that adds work gets a unit in an intent, or goes to `ideas.md`.
