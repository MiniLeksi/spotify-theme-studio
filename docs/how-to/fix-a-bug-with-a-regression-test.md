# How to fix a bug with a regression test (red → green → red → green)

*How-to · mandatory for every bug, found by anyone, at any test level (ADR-0012). Load the `debugging-protocol` and `tdd` skills.*

1. **Reproduce.** Get the exact symptom (error text, wrong colour, a screenshot). Find the smallest input that shows it.
2. **RED: write the test first.** Add a test at the lowest level that can show the bug (unit if possible, otherwise integration, system or e2e).
   Name it `regression: <what went wrong>`. Run it and **watch it fail for the right reason**: the failure message must describe the bug.
3. **GREEN: fix.** Make the smallest change that fixes the cause, not the symptom. Run the new test → it passes. Run `npm run check` → all green.
4. **RED again: prove the test guards the bug.** Temporarily undo the fix (comment it out, or `git stash` only the fix file).
   Run the new test → it **must fail again**. If it doesn't, the test doesn't really catch the bug: go back to step 2.
5. **GREEN again: restore the fix.** Run the test plus `npm run check` → green.
6. **Record it.** In the intent's bolt log: the bug, the cause, the test name, and "red-green-red-green verified".
   If the bug came from a wrong assumption in the docs, fix the docs in the same commit.
7. **Commit:** `fix(<scope>): <what now works>`, with body: cause, fix, regression test name, `Refs: I-NNN/U-NN`.

If two genuinely different fix attempts fail, stop and escalate (`ask-the-human`, problem report format).
