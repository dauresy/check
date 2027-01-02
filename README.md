<p align="center"><img src="assets/ihydro-check-logo.png" alt="iHydro Check" width="300"></p>

<h3 align="center">Check your hydrologic model before you run it</h3>

<p align="center">SWAT &middot; SWAT+ &middot; MODFLOW &middot; APEX and their couplings &middot; free &middot; in your browser &middot; your files stay on your computer</p>

<p align="center">
<a href="https://github.com/dauresy/check/actions/workflows/tests.yml"><img src="https://github.com/dauresy/check/actions/workflows/tests.yml/badge.svg" alt="tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="license: MIT"></a>
<img src="https://img.shields.io/badge/status-early_version-orange.svg" alt="status: early version">
</p>

<p align="center"><a href="https://dauresy.github.io/check/"><b>&#9654; Try it now</b></a> &nbsp;&middot;&nbsp; <a href="#videos">Five short videos</a> &nbsp;&middot;&nbsp; <a href="https://dauresy.github.io/check/evolution/">How it was built, in nine steps</a> &nbsp;&middot;&nbsp; <a href="https://github.com/dauresy/check/issues/new/choose">Report a problem</a></p>

<p align="center"><a href="https://dauresy.github.io/check/"><img src="assets/demo.gif" alt="An error message is typed into the box, Ask is pressed, and the page shows the known cause and the recommended action" width="700"></a></p>

## Videos

Text on screen, no sound. Also on the [home page](https://dauresy.github.io/check/).

| | Watch | For | What you see | Length |
|---|---|---|---|---|
| <a href="https://dauresy.github.io/check/video/iHydro_Check_1_why.mp4"><img src="video/thumb_1.jpg" width="150" alt="Video 1"></a> | [**1 · Why iHydro Check**](https://dauresy.github.io/check/video/iHydro_Check_1_why.mp4) | Everyone, start here | Why the tool exists, what it does, how it got here | 2:42 |
| <a href="https://dauresy.github.io/check/video/iHydro_Check_2_ask.mp4"><img src="video/thumb_2.jpg" width="150" alt="Video 2"></a> | [**2 · Ask a question**](https://dauresy.github.io/check/video/iHydro_Check_2_ask.mp4) | Modellers | A known error, a symptom, your PDF manual, a local AI, and when it says no | 2:34 |
| <a href="https://dauresy.github.io/check/video/iHydro_Check_3_files.mp4"><img src="video/thumb_3.jpg" width="150" alt="Video 3"></a> | [**3 · Check your files**](https://dauresy.github.io/check/video/iHydro_Check_3_files.mp4) | Modellers | Your model folder: which file, which line, what to fix, and how it is tested | 3:03 |
| <a href="https://dauresy.github.io/check/video/iHydro_Check_4_pecos.mp4"><img src="video/thumb_4.jpg" width="150" alt="Video 4"></a> | [**4 · Pecos: ask a river model**](https://dauresy.github.io/check/video/iHydro_Check_4_pecos.mp4) | Stakeholders | Where released treated water would go in the Pecos River, and what is not known | 2:02 |
| <a href="https://dauresy.github.io/check/video/iHydro_Check_5_help.mp4"><img src="video/thumb_5.jpg" width="150" alt="Video 5"></a> | [**5 · Help us improve it**](https://dauresy.github.io/check/video/iHydro_Check_5_help.mp4) | Anyone who tries it | Send a note, or rate answers in Feedback mode | 1:14 |

## Three ways in

| &#128172; [Ask or paste an error](https://dauresy.github.io/check/) | &#128194; [Check my files](https://dauresy.github.io/check/) | &#128506; [Example: Pecos](https://dauresy.github.io/check/) |
|---|---|---|
| A known error gets its cause and fix; other questions get the closest sources and how strong they are. | Drop your model folder. Rules name the file and the reason. | Ask what a release of treated produced water would do to a river. |

```mermaid
flowchart LR
  Y(["You"]) -->|type or paste| A["Known errors, forum findings, your PDFs"] --> A2["Answer with its evidence"]
  Y -->|drop a folder| B["Rules read the files"] --> B2["Findings: file and reason"]
  Y -->|click or ask| C["Finished runs of the Pecos model"] --> C2["A number, or Not run"]
```

## Does it work?

**5 of 98** faults named in blind tests &nbsp;&middot;&nbsp; **0 of 20** false alarms on harmless edits.
The checks are quiet but narrow: **a clean report does not mean your model is fine.**

<details>
<summary><b>See the tests</b></summary>
<br>

We break working models on purpose, run the real programs on the broken copies, and ask the tool what it sees **before** any run. The rules were frozen before each blind round was scored.

| Test | Result |
|---|---|
| Blind round 2: 111 new cases (SWAT2012, SWAT+, SWAT-MODFLOW, MODFLOW 6, APEX, APEX-MODFLOW) | cause named for 5 of 60 faults that stop the program and 0 of 19 that silently change results |
| Blind round 3: faults taken from real forum threads | cause named for 0 of 19; no finding raised on any copy |
| Both rounds | **5 of 98 (95% interval 2 to 11%)** |
| False alarms on harmless edits (round 2) | 0 of 20 |

The checks are quiet on working models, but narrow: they catch the problems their rules were written for. Results: [round 2](docs/BLIND_TEST_RESULTS.md), [round 3](docs/BLIND_TEST_ROUND3_RESULTS.md); method and limits: [`bench/README.md`](bench/README.md). The question-answering part has not been benchmarked.

</details>

## More

Click a line to open it.

<details>
<summary><b>What it reads, and the three doors in detail</b></summary>
<br>

A free, private, in-browser pre-run checker. It first works out **what you gave it** (SWAT2012, SWAT+ rev 61/62 and older formats, SWAT-MODFLOW, SWAT+MODFLOW, MODFLOW 2005/NWT/USG/6, APEX, APEX-MODFLOW, and the groundwater module or coupling in use), then checks it. Full rule sets exist for SWAT2012, SWAT+, SWAT-MODFLOW and MODFLOW; MODFLOW 6 has six checks (name-file references, NPER, convergence failures recorded in a run's listing, and three IMS settings that made test models fail to converge); APEX has basic checks (empty control files, the APEX-MODFLOW link file).
Ask a question or paste an error message, or drop your model folder, and get a diagnosis — no upload,
no account, no server.

It does not replace the official Google Groups. It is a triage layer in front of them: it
resolves the same procedural questions that get asked hundreds of times, and it drafts a
well-formed report (framework, version, error, files, what you already tried) for the
genuinely hard questions, so human experts can answer in one round instead of three.

</details>

<details>
<summary><b>Privacy and trust</b></summary>
<br>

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

The in-app **"How this works & trust"** page has the full method.

</details>

<details>
<summary><b>What the rules cover</b></summary>
<br>

The rule engine currently covers the highest-frequency **procedural and configuration**
issue categories identified in the underlying taxonomy — the ones with a documented, definite
fix (null soil fields, inverted simulation dates, low MODFLOW file-unit numbers, missing
name-file references, solver non-convergence signatures, and others). **Theoretical / frontier**
categories (e.g. boundary-condition conceptualization, joint-calibration strategy) are
deliberately left out of automation: they need an expert's judgement.

</details>

<details>
<summary><b>Run it on your computer</b></summary>
<br>

No build step. Open [`index.html`](index.html) directly in any browser, or visit the
GitHub Pages link above. To run it locally instead of via the web:

```bash
git clone https://github.com/dauresy/check.git
cd check
# then just open index.html in your browser — no server required
```

</details>

<details>
<summary><b>Feedback mode for workshops</b></summary>
<br>

Open the page with `?study=1` at the end of the address (optionally `&cohort=agu-poster` to label a session, `&task=T07` to tag the task). Ordinary visitors see nothing of this.
A thin bar offers **Download results** (JSON, or CSV) and **Send results**, and each answer is followed by *Was this useful? Yes / Somewhat / No* and an optional comment.

Each answer adds one record: a random participant ID, the tool version, a timestamp, the task or a label of the question, the kind of answer, the evidence level shown, the rating and the comment.
The text of a question is included only if the participant ticks a separate box, and files, logs and paths are never recorded. Records stay in the tab and disappear when it is closed.
**Send results** is disabled until the participant ticks the consent box; it adds the rows to the authors' private sheet (the address is `ENDPOINT` in `src/report.js`). Results can also be downloaded.

Outside this mode, every answer and file check has a **Wrong or missed something?** box: the text is shown first and leaves only when the person presses Send, or opens it as a GitHub issue.
Tests: `node tests/study.test.js`.

</details>

<details>
<summary><b>How to cite</b></summary>
<br>

If you use the tool, please cite the software:

> Serrano Suarez, D., & Park, S. (2026). *iHydro Check* (version 0.1.0) [Computer software]. https://github.com/dauresy/check

A DOI will be added here when the first release is archived. `CITATION.cff` is included for GitHub's "Cite this repository" button.

A related manuscript, on how experts answer in these communities and a design for choosing between answering, asking and declining:

> Serrano Suarez, D., & Park, S. (2026). *Answer, ask, or decline? A cost-aware design for supporting
> hydrological modelling questions, learned from four expert communities.* [Manuscript in preparation].

</details>

<details>
<summary><b>Contribute, or repeat this for another community</b></summary>
<br>

Corrections to a rule, missing checks and real error messages are the most useful: see [`CONTRIBUTING.md`](CONTRIBUTING.md). What changed, by version: [`CHANGELOG.md`](CHANGELOG.md).

**Reproducing the method.** The rule-extraction methodology is model-agnostic. In short: mine a technical forum corpus,
apply grounded-theory coding to build a taxonomy, classify each issue's *nature* (procedural
vs. theoretical vs. configuration vs. bug), extract deterministic signatures for the
high-frequency procedural/configuration categories, and deliberately exclude the theoretical
frontier from automation. The scripts, coding scheme and data of that study are not public yet.

</details>

<details>
<summary><b>License</b></summary>
<br>

The code in this repository (the diagnostic tool itself) is released under the [MIT
License](LICENSE). The underlying research corpus, full taxonomy, and classification pipeline
are maintained in a separate repository under a pre-publication license and will be released
upon peer-reviewed publication.

</details>

**Authors:** David Serrano Suarez and Seonggyu Park, Dept. of Civil, Environmental, and Construction Engineering, Texas Tech University.

<sub>**iHydro Check** (formerly *Hydra Check*): understand and validate existing hydrologic models. It is the first of a planned family from the iHydroLab research group: *iHydro Build* (construct models automatically from specifications) and *iHydro Hybrid* (combine physics-based and data-driven components).</sub>
