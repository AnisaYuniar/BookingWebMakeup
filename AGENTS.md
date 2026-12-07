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
