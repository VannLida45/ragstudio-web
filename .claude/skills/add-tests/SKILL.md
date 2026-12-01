---
name: add-tests
description: Write tests with Node's built-in test runner for RAGStudio logic such as status rules, validators and formatters.
disable-model-invocation: true
argument-hint: <file or domain to test>
---

Write tests for: $ARGUMENTS

1. **Pick what to test.** Test pure logic: status rules, limits, validators, formatters and name or link helpers. Do not test React components or anything that writes to `.data/`. If the target has no pure logic, say so and stop. Do not add a test library.
2. **Read an example.** Follow `src/features/chatbots/tests/status.test.mjs`:
   - Files go in `features/<domain>/tests/<name>.test.mjs`.
   - Use `node:test` and `node:assert/strict`.
   - Import the code with a relative path that includes `.ts`, such as `../status.ts`.
3. **Check the file can load.** Node runs these tests directly, so it cannot read JSX or normal `@/` imports. `import type` lines are fine, even with `@/`, because Node removes them. If the code needs anything else, tell the user what would need moving. Do not restructure code without asking.
4. **Base tests on the rules, not the code.** Take expected results from "Product rules the UI must follow" in CLAUDE.md where a rule exists. Cover the limits on both sides (50 and 51 characters) and values that are not allowed.
5. **Name tests in plain words,** such as `"no document means DRAFT, one means PENDING"`.
6. **Run them.** Run `npm test`.
7. **If a test finds a bug, do not change the test to make it pass.** Report the rule, the expected result and the actual result, then ask whether to fix the code.

Report how many tests were added, the `npm test` result and any bugs found.
