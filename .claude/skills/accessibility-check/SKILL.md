---
name: accessibility-check
description: Check RAGStudio UI code for accessibility problems such as missing labels, keyboard traps, lost focus outlines and low color contrast. Reports problems and does not edit files.
disable-model-invocation: true
argument-hint: [file, folder or page, default is the changed files]
---

Check accessibility for: $ARGUMENTS

If that is empty, run `git fetch origin`, then check the files from `git diff origin/develop...HEAD`, `git diff` and `git diff --cached`. If there are no changed UI files, say so and stop.

Do not edit files or add a library. Only report.

1. **Read the code.** Read each target file and the components it uses. Report only real problems in the target files. Do not invent problems.
2. **Labels.** Every input has a `<label>` (`sr-only` if hidden). Icon-only buttons have an `aria-label`. Images have useful `alt` text, or `alt=""` if they are only decoration.
3. **Real elements.** Use `<button>` and `<a>` or `<Link>`, not clickable `<div>`s. A link goes somewhere, and a button does something.
4. **Keyboard.** Everything clickable can be reached and used with the keyboard. Look for hover-only actions and `tabIndex` values above 0. Radix and HeroUI already handle keys in their dialogs and menus, so only report these if our code changes that behavior.
5. **Focus.** Keep the focus outline. `outline-none` is fine only if the same element has a `focus-visible` style.
6. **Forms and states.** Errors say what is wrong and are linked to the input with `aria-describedby` or `aria-invalid`. Status is not shown by color alone, so pills also have text.
7. **Updates on the screen.** New chat answers, upload progress and errors that appear without a page change should be announced, for example with `aria-live` or `role="status"`.
8. **Language.** Khmer text uses `lang="km"`, so it gets the right font and is read correctly.
9. **Color contrast.** For text colors that look risky, such as `text-ink-muted` or status pills, find the token values in `src/app/globals.css` for light and dark mode. Normal text needs 4.5:1, and large text needs 3:1. Report the ratio only if you could work it out. Otherwise list it as not checked.
10. **Browser check.** If a browser is available, use Tab to move through the page, and open and close any dialogs. Otherwise say it was not checked in a browser.

For each problem, give `file:line`, who it affects and a short fix, most serious first. End with what was checked and what was not. This check reads the code, so it cannot prove that a page works with a screen reader.
