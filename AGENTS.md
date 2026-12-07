# Repository Guidelines

## Project Structure

BookingWebMakeup is at its initial setup stage. The root `README.md` is the project entry point and currently contains only the project name. Directories for application code, tests, and assets have yet to be established. When introducing any of these, update the README with their paths and a brief description of what belongs in each.

## Development and Verification

The repository has no configured build, local server, test runner, or coverage target. When adding the first runnable feature, document its prerequisites and the exact commands to start it and run its tests from a fresh checkout.

For documentation changes, preview the rendered Markdown and check links. Run `git diff --check` to catch whitespace errors in unstaged changes to tracked files. After staging a new or edited file, run `git diff --cached --check` to check the version intended for commit.

## Style and Naming

Use one top-level Markdown heading for the document title and second-level headings for major sections. Choose descriptive link labels and use backticks for filenames, paths, and commands. When introducing a programming language, document the indentation, naming conventions, and formatter used for its source files.

## Commits and Pull Requests

The sole commit, `Initial commit`, establishes no recurring message convention. Use a concise subject that describes the change, such as `Document local setup`. In the pull request, explain what changed and how you verified it. Link a related issue when one exists and include screenshots for visible interface changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
