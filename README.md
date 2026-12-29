<p align="center"><img src="assets/ihydro-check-logo.png" alt="iHydro Check" width="320"></p>

# iHydro Check

[![tests](https://github.com/dauresy/check/actions/workflows/tests.yml/badge.svg)](https://github.com/dauresy/check/actions/workflows/tests.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Try it in your browser](https://dauresy.github.io/check/)** &middot; [How it was built, in nine steps](https://dauresy.github.io/check/evolution/) &middot; [Report a problem](https://github.com/dauresy/check/issues/new/choose) &middot; Early version

**iHydro Check** (formerly *Hydra Check*) — understand and validate existing hydrologic models. It is the first of a planned family from the iHydroLab research group: *iHydro Build* (construct models automatically from specifications) and *iHydro Hybrid* (combine physics-based and data-driven components).

A free, private, in-browser pre-run checker. It first works out **what you gave it** (SWAT2012, SWAT+ rev 61/62 and older formats, SWAT-MODFLOW, SWAT+MODFLOW, MODFLOW 2005/NWT/USG/6, APEX, APEX-MODFLOW, and the groundwater module or coupling in use), then checks it. Full rule sets exist for SWAT2012, SWAT+, SWAT-MODFLOW and MODFLOW; MODFLOW 6 has six checks (name-file references, NPER, convergence failures recorded in a run's listing, and three IMS settings that made test models fail to converge); APEX has basic checks (empty control files, the APEX-MODFLOW link file).
Ask a question or paste an error message, or drop your model folder, and get a diagnosis — no upload,
no account, no server.

<p align="center"><a href="https://dauresy.github.io/check/"><img src="assets/screenshot.png" alt="The iHydro Check page: a box to ask or paste an error, a file check and a Pecos example" width="760"></a></p>

## What this is

Built from a taxonomy of thousands of user-reported implementation issues from the public SWAT, SWAT+,
SWAT-MODFLOW and MODFLOW communities (2009–2026). If you type, everything goes in one box; if you bring files,
they go to the file check; and there is one worked example of a model on a map.

- **Ask or paste an error** — one box. A pasted error is first matched, instantly and
  without a model, against known error messages with a documented cause and fix (each links to the
  forum threads where it was reported). Then the same question searches your own PDF manuals, a
  community-knowledge index built from the coded corpus (every suggested solution carries its real
  support count) and those known errors, and says how much evidence stands behind the result.
  A written answer is generated only if you have a local model running (via
  [Ollama](https://ollama.com)), entirely on your machine. This door is a beta and has not been
  benchmarked yet.
- **Check my files** — a rule-based checker that runs in your browser before you run the model.
  Every finding names the file or pattern that triggered it. The rules cover a limited set of problems:
  a clean report does not mean the model is fine (see the numbers below).
- **Example: Pecos** — a ready-made example of a model on a map (a SWAT+ model of the Pecos River
  with a groundwater module). Click the river, or ask in English or Spanish what a release of treated
  produced water would do (to the river, or to the water table if it replaces irrigation pumping); each
  answer is short and has buttons that show it on the map and in the charts. The numbers are read from finished runs of the model (flow only, a model that is not
  calibrated, a developer build), never made up, and a question with no run behind it is declined.
  It is a prototype, not a permit assessment.

It does not replace the official Google Groups. It is a triage layer in front of them: it
resolves the same procedural questions that get asked hundreds of times, and it drafts a
well-formed report (framework, version, error, files, what you already tried) for the
genuinely hard questions, so human experts can answer in one round instead of three.

See the in-app **"How this works & trust"** page for the full method.

## How well does it work? (measured)

We break working models on purpose, run the real programs on the broken copies, and ask the tool what it sees **before** any run. The rules were frozen before each blind round was scored.

| Test | Result |
|---|---|
| Blind round 2: 111 new cases (SWAT2012, SWAT+, SWAT-MODFLOW, MODFLOW 6, APEX, APEX-MODFLOW) | cause named for 5 of 60 faults that stop the program and 0 of 19 that silently change results |
| Blind round 3: faults taken from real forum threads | cause named for 0 of 19; no finding raised on any copy |
| Both rounds | **5 of 98 (95% interval 2 to 11%)** |
| False alarms on harmless edits (round 2) | 0 of 20 |

The checks are quiet on working models, but narrow: they catch the problems their rules were written for. Results: [round 2](docs/BLIND_TEST_RESULTS.md), [round 3](docs/BLIND_TEST_ROUND3_RESULTS.md); method and limits: [`bench/README.md`](bench/README.md). The question-answering part has not been benchmarked.

## Why you can trust it

- **Your files stay on your computer.** Model files and pasted text are analysed in your browser. Written
  answers, when you use them, come from a model running on *your* machine; nothing you type or drop is sent to
  a third-party service. (The page downloads its search model and three pinned libraries from a public network.)
- **Traceable.** Every finding names the file and the pattern that triggered it, and an answer says which kind
  of source supports it. Nothing is a black-box guess.
- **Attributed, not copied.** Recurring community solutions are re-expressed and attributed at
  the community level (e.g. "as commonly advised in the SWAT-MODFLOW group") — no verbatim
  forum posts are reproduced.
- **Admits its limits.** Questions that fall at a framework's *complexity frontier*
  (boundary-condition conceptualization, SW–GW exchange behavior, joint-calibration judgment)
  are explicitly flagged for expert review rather than answered with false confidence.

## Using it

No build step. Open [`index.html`](index.html) directly in any browser, or visit the
GitHub Pages link above. To run it locally instead of via the web:

```bash
git clone https://github.com/dauresy/check.git
cd check
# then just open index.html in your browser — no server required
```

## Feedback mode (demonstrations and workshops)

Open the page with `?study=1` at the end of the address (optionally `&cohort=agu-poster` to label a session, `&task=T07` to tag the task). Ordinary visitors see nothing of this.
A thin bar offers **Download results** (JSON, or CSV) and **Send results**, and each answer is followed by *Was this useful? Yes / Somewhat / No* and an optional comment.

Each answer adds one record: a random participant ID, the tool version, a timestamp, the task or a label of the question, the kind of answer, the evidence level shown, the rating and the comment.
The text of a question is included only if the participant ticks a separate box, and files, logs and paths are never recorded. Records stay in the tab and disappear when it is closed.
**Send results** is disabled until the participant ticks the consent box and an endpoint has been configured (`HDAStudy.configure({endpoint: ...})` in `src/study.js`); until then the results are shared by downloading the file.
Tests: `node tests/study.test.js`.

## Scope

The rule engine currently covers the highest-frequency **procedural and configuration**
issue categories identified in the underlying taxonomy — the ones with a documented, definite
fix (null soil fields, inverted simulation dates, low MODFLOW file-unit numbers, missing
name-file references, solver non-convergence signatures, and others). **Theoretical / frontier**
categories (e.g. boundary-condition conceptualization, joint-calibration strategy) are
deliberately left out of automation: they need an expert's judgement.

## Citation

If you use the tool, please cite the software:

> Serrano Suarez, D., & Park, S. (2026). *iHydro Check* (version 0.1.0) [Computer software]. https://github.com/dauresy/check

A DOI will be added here when the first release is archived. `CITATION.cff` is included for GitHub's "Cite this repository" button.

A related manuscript, on how experts answer in these communities and a design for choosing between answering, asking and declining:

> Serrano Suarez, D., & Park, S. (2026). *Answer, ask, or decline? A cost-aware design for supporting
> hydrological modelling questions, learned from four expert communities.* [Manuscript in preparation].

## Reproducing this for another modeling community

The rule-extraction methodology is model-agnostic. In short: mine a technical forum corpus,
apply grounded-theory coding to build a taxonomy, classify each issue's *nature* (procedural
vs. theoretical vs. configuration vs. bug), extract deterministic signatures for the
high-frequency procedural/configuration categories, and deliberately exclude the theoretical
frontier from automation. The scripts, coding scheme and data of that study are not public yet.

## Contributing

Corrections to a rule, missing checks and real error messages are the most useful: see [`CONTRIBUTING.md`](CONTRIBUTING.md). What changed, by version: [`CHANGELOG.md`](CHANGELOG.md).

## License

The code in this repository (the diagnostic tool itself) is released under the [MIT
License](LICENSE). The underlying research corpus, full taxonomy, and classification pipeline
are maintained in a separate repository under a pre-publication license and will be released
upon peer-reviewed publication.

## Authors

David Serrano Suarez¹, Seonggyu Park¹
¹ Dept. of Civil, Environmental, and Construction Engineering, Texas Tech University
