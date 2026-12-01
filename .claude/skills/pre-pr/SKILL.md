---
name: pre-pr
description: Get the current branch ready for a pull request into develop. Pulls develop, runs tests and the build, reviews the change, warns about test data, and drafts the PR description.
disable-model-invocation: true
argument-hint: [base branch, default develop]
---

Get this branch ready for a pull request. The base branch is `$ARGUMENTS`, or `develop` if that is empty.

Do not push, open a PR or use `--force`. Only prepare the branch and report.

1. **Check the branch.** Run `git status -sb`. If the branch is `main` or `develop`, stop and tell the user to make a feature branch.
2. **Look for test data.** `.data/*.json` files are tracked by Git, and using the app changes them.
   - If they have uncommitted changes, show what changed. Ask whether to keep them as a change, or stash them with `git stash push -- <file>`.
   - Also run `git fetch origin`, then `git diff --stat origin/<base>...HEAD -- .data`. Always compare with `origin/<base>`, because the local copy can be out of date and show false changes. If the branch changes these files, warn the user, because local test data may be in the PR.
3. **Check other uncommitted work.** If other files have changes, ask whether to commit them first. Never stage everything without looking.
4. **Update the branch.** Run `git pull origin <base>`. If there is a conflict, stop and show which files. Do not resolve `package-lock.json` by hand: tell the user first, because it should be regenerated with `npm install`.
5. **Run the checks.** Run `npm test`, then `npm run build`. If the build fails with a memory error, say so and suggest closing other apps. That does not count as a pass.
6. **Review the change.** Run the `ui-reviewer` agent with `origin/<base>` as the base branch. Show its findings. Do not fix them without asking.
7. **Check the size.** Run `git diff --stat origin/<base>...HEAD`. If `package-lock.json` looks huge, recount with `--diff-algorithm=patience`, because the default count can be misleading.
8. **Draft the PR description** in simple English:
   - **What changed** and why, in a few lines.
   - **How it was tested:** test and build results, and what was not checked in a browser.
   - **Screenshots needed**, if the UI changed.

End with one clear result: ready, or not ready and why.
