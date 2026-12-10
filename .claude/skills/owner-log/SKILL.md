---
name: owner-log
description: Keep the owner's diary in owner-log/ - record every owner message with meaning (ideas, preferences, decisions, corrections, complaints, questions, context), where it was applied, and keep preferences.md and ideas.md current. Use on EVERY owner message in the Theme Studio repo and before every commit; the UserPromptSubmit hook reminds you.
---

# Owner log: nothing the owner says gets lost

Why: the owner said *"keep log of what we chat and update the docs with it, basically have diary of my thoughts ideas and comments
for future sessions … so nothing i say will be lost"* (owner-log/2026-12-10.md). They will **not** write docs themselves.

## On every owner message
1. Decide: does it carry an idea, preference, decision, correction, complaint, question, feeling or context about the project?
   Only pure acknowledgements ("ok", "thanks") carry none. When unsure, log it.
2. Append to `owner-log/YYYY-MM-DD.md` (today's date; create it with a `# Owner log: YYYY-MM-DD (<session purpose>, <model>)` header):
   ```markdown
   ### HH:MM: short title
   > their words, near-verbatim (fix typos only)

   - **Type:** idea | preference | decision | correction | complaint | question | context
   - **Meaning:** how you understood it, in one line
   - **Applied in:** links to the commit/ADR/intent/doc, or `pending: <why>`, or `parked → ideas.md`
   ```
   Answers picked in AskUserQuestion dialogs count as owner messages: log the question and the chosen option.
3. Route it:
   - Standing preference → add or update a row in `owner-log/preferences.md`.
   - New idea not scheduled → `owner-log/ideas.md` (if it's *your* idea, log it only when the owner reacted to it).
   - Changes a decision → new ADR that supersedes the old one, linked from the entry.
   - Adds work → a new unit in the right intent, or a new intent.
   - Contradicts an earlier entry → don't edit the old one. Add a new entry that links it: "changes [earlier](…)".
4. Act on it, then fill in **Applied in**.

## Before every commit
- The log entries that caused the work are in the same commit, with "Applied in" filled.

## Never log
Passwords, tokens, personal details unrelated to the project, or other people's private information.
