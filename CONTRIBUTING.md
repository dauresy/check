# Contributing to iHydro Check

Thank you. The most useful contributions are **corrections** (a rule that is wrong or too strong), **missing checks** (an input mistake that gives a wrong result or a stopped run), and **real error messages** with their cause.

## Report something

Use the issue templates: *The answer was wrong or unhelpful*, *An error the tool does not know*, *Something does not work*. Please do not attach private model files; a few lines of the error and the model and version are enough. If you can share a small model that reproduces the problem, say so and we will agree how.

## Add or change a rule

1. Say which official document and version the rule implements. A rule should follow the documentation of the input files, not a single case.
2. Severity: use ERROR only where the documentation says the program rejects the input (or where it was verified on the program), WARN otherwise.
3. The message must name the file, the line when known, what was found and what is expected.
4. Add a test: one that passes on a working model and one that fires on an example taken from the documentation. Do not build tests from the benchmark case files.
5. Run the suites before opening a pull request:

```bash
node tests/run_node.js
```

```bash
node tests/run_rules_node.js
```

```bash
node tests/run_fix_node.js
```

```bash
node tests/signatures.test.js
```

```bash
node tests/evidence.test.js
```

```bash
node tests/study.test.js
```

```bash
node tests/promises.test.js
```

6. Source code lives in `src/` and the page is built with `python build.py` (CI checks that `index.html` is up to date).

## The benchmark is not a training set

The cases in `bench/` and the rules frozen at the tags `blind-v2-rules-frozen` are used to measure the tool. Rules must not be tuned on cases of a round that has not been scored yet, and changes made after a round is scored are labelled **post-hoc**. See `docs/BLIND_TEST_PROTOCOL.md`.

## Privacy

The tool must keep working without uploading anything. The only things that may leave the page are a comment or a rating that the person chooses to send, after seeing what it holds; model files never do. Feedback mode records nothing unless the address contains `?study=1`, and exports only the fields in `toExportPayload` (`src/study.js`).

## Conduct

Be courteous and specific. Criticism of a rule is welcome; the evaluation shows the tool has large gaps, and pointing at them is the purpose of the project.

## License

By contributing you agree that your contribution is released under the MIT License of the project.
