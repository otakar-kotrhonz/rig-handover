---
name: plan-to-issues
description: Split this repo's plan.md into GitHub issues with gh, one per unit of work, after a human has reviewed the split. Use when a plan is ready and has no issues yet.
---

# plan-to-issues

Turns `plan.md` into GitHub issues that workers can pick up cold. Easiest with `gh`, authenticated,
in a shell this agent can run.

## Steps

1. Read `plan.md`, `AGENTS.md` and `docs/adr/`.
2. Draft the split as a table: title · plan section · scope · done when · blocked by.
   One issue per unit of work.
3. **Stop and show the table to the human.** Publish nothing until they approve it.
4. Every issue carries the shape under "Issue shape" below. Ask the human only about fields,
   labels or wording beyond it.
5. Create each issue in dependency order, so blocked-by can cite real numbers:

   ```sh
   gh issue create --title "<title>" --body-file <tmp.md> --label plan:<plan>
   ```

   Create them one call at a time, or check each title against its body file before you run a
   loop. A loop that pairs a title with the wrong body publishes the wrong issue.
6. Record every issue URL from gh's output (not from memory) and reply with the list.
7. Check every issue: its first line, its label, and that its title matches its body.

## Issue shape

The human approved this shape for the morning-digest plan on 2026-12-03. It holds for every
plan here until a human changes it.

- **Label:** `plan:<plan>`, the `plan:` value from the plan's frontmatter (e.g. `plan:morning-digest`).
- **First line of the body**, exactly: `Source: plan.md § <n>`, where `<n>` is the plan section
  (`1`, `2a`, …).
- **Then these sections, in order:**
  - **Scope**: what this issue changes, in the plan's words. Only its own section.
  - **Done when**: the plan's "Done when" line, copied word for word.
  - **Blocked by**: issue numbers (`#1`), or `—`. Name a person too when a step waits on one
    (e.g. "the reviewer's review being in").
  - **Suggested model**: the strongest model for logic, a cheaper one for views, tests and ops
    (AGENTS.md).

```md
Source: plan.md § 2a

**Scope**
…

**Done when**
…

**Blocked by**
#1

**Suggested model**
Cheaper model (view).
```

### Issues that wait on a person

When a step hands work to a person (a review, an approval), its issue stays open until that
person has acted, even when its "Done when" reads as met once the link is sent. Any issue that
follows that step (e.g. the clean-up) is blocked by it and names the person. The morning-digest
preview issue was closed when the link went out, before the reviewer looked, and had to be
reopened.

Closing one, with the closing comment from AGENTS.md:

```sh
gh issue close <n> -c "<closing comment>"
```

## No `gh`

Steps 1–4 hold either way. GitHub reachable another way (a connector, the REST API, the web UI):
the same issues, made that way. GitHub issues out of reach altogether: write them as files in
`docs/issues/`, format in ADR 0004, then commit and push.

## Don'ts

- Don't paste the whole plan into one issue, and don't keep issues only in chat.
- Don't invent sections the plan doesn't have. If the plan is unclear, ask.
