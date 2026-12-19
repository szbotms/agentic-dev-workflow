# Test Readability Guidelines

Use these guidelines when adding or refactoring tests. The synchronization
tests in `functions/test/synchronizer.test.ts` are the concrete example.

## Make each test read like a behavior scenario

- Name tests after observable behavior, not helper or implementation details.
- Keep the test body focused on its scenario and separate Arrange, Act, and
  Assert with clear blocks and blank lines.
- Keep each Arrange call on its own line. A reviewer should be able to see the
  initial state, fake response, and expected outcome without opening a scenario
  factory.
- Keep a consistent abstraction level within a test. Prefer a few meaningful
  domain operations over long inline construction or a helper that hides the
  entire scenario.

## Arrange through named helpers

- Keep mutable test state inside the relevant `describe` suite, not at module
  scope. Initialize a fresh context in `beforeEach` and clear it in `afterEach`.
- Make each Arrange helper establish one understandable fact, for example
  `ArrangeLastCompletedFullSyncDate(...)`, `ArrangeCatalogVideos(...)`, or
  `ArrangeYouTubeVideos(...)`.
- Use data-fixture builders to create individual records. Avoid scenario
  factories that preassemble the state, fake responses, and behavior of an
  entire test; that hides the Arrange phase and makes scenarios harder to vary.
- Call `ArrangeSynchronizer()` after its state and fake responses are arranged.
  It should wire the prepared fakes to the system under test, not choose the
  scenario's inputs for the test.
- If tests share mutable suite state, do not run them concurrently. If
  concurrency is needed, give each test an isolated context.

## Keep Act straightforward

- For a simple operation, call the system under test directly in the test:

  ```ts
  const result = await synchronizer.run();
  ```

- Keep unusual coordination visible. For example, an overlap test should make
  it clear when the first operation blocks, when the competing call happens,
  and when the first operation is released. Always release barriers in a
  `finally` block.

## Assert outcomes at the right level

- Keep a simple, unique assertion inline.
- Use named Assert helpers for repeated or multi-part domain outcomes, such as
  `AssertFullSyncCompleted(...)` or `AssertCatalogReconciliation(...)`.
- Pass expected values at the call site so the test still states what it
  expects. Helpers should group related checks, not choose expected values or
  hide which behavior the test covers.
- Prefer behavior-focused checks over incidental fake internals. A helper may
  check several related observable results together, such as a video becoming
  available, a missing video becoming unavailable, and the reconciliation run
  completing.

## Keep focused decision tests compact

For pure decision functions, a small table of named cases with input, expected
result, and a useful failure description is often clearer than a full suite of
Arrange helpers. Keep that table close to the function under test.
