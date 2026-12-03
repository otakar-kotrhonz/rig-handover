---
name: preview-upload
description: Put one HTML page of rig on a public HTTPS link (GitHub Pages, no commit), upload over it, or take it down. Use for a plan's "Preview for review" and "Clean up" sections (ADR 0003).
---

# preview-upload

One routine for every preview, so each goes up and comes down the same way. Needs `gh`,
authenticated with `repo` and `workflow` scopes, and rig running locally (`pnpm start`).

## Put a page up

1. Ask the human first: what goes up, where (the Pages link), who sees it (anyone), how to undo.
2. Save the page with a command, never a browser's "save as":
   `scripts/preview.sh save /digest/2026-10-28` → `var/preview/digest-2026-10-28.html` (git-ignored).
3. Check the file: it holds only sample data and the lane banner.
4. `scripts/preview.sh put var/preview/digest-2026-10-28.html` → prints the public link.
   The page travels as a workflow input; it is never committed (ADR 0003).
5. Open the link and check the banner.

## Upload over it (marker off)

1. Ask the human first.
2. Restart rig with `LANE_MARKER` unset (e.g. `LANE_MARKER= pnpm start`); the banner reads "no marker set".
3. Save and put again with the same file name: same link, new content.
4. Delete the earlier `preview` workflow runs (`gh run delete <id>`): their logs hold the old page.

## Take it down

`scripts/preview.sh down` removes the whole Pages site. Ask the human first.

## Don'ts

- No previews in the repo, in issues, or in chat attachments.
- Don't guess flags: `gh workflow run --help`, `gh api --help`.
