# Changelog

Notable changes, newest first. Test results are in `docs/`; the dated record is in [`evolution/`](https://dauresy.github.io/check/evolution/).

## 0.1.0 (not yet released)

* **2027-01-01, videos and feedback:** five short videos, one purpose each (why, asking, checking files, the Pecos example, how to help), shown as numbered cards on the home page and listed in the README; they replace the single tour. A link to Feedback mode on the home page, and the theme button no longer covers "Send results" in that mode.
* **2027-01-01, fixes found by loading real model folders:** a folder dragged onto the page is now read (before, only its name arrived and the page reported no errors); choosing the same folder again re-checks it; "Show me in the file" marks only the soil line with the bad value and scrolls to it; text from an added PDF no longer splits words in small capitals or leaves list numbers at the end of the line; a `null` in `soils.sol` is now found when the file header is written in capitals (it was missed).
* **2027-01-01, answers:** new known-error cards (forrtl severe 29, empty soil values, missing `swatmf_link.txt`, forrtl 157/174); checklists for little baseflow, high ET, empty outputs and a crash with no message; cards are no longer offered for the wrong model or for questions that are not errors; a how-to gets told that the tool is not a manual.
* **2027-01-01, drawings and tour:** simple drawings next to some answers and findings, forum counts for the type of problem, and a 2-minute video on the page.
* **Check my files:** reads the input files of a SWAT, SWAT+, SWAT-MODFLOW, SWAT+MODFLOW, MODFLOW (2005, NWT, USG, 6), APEX or APEX-MODFLOW model before a run, identifies what it is, and reports findings with the file and the reason. Each family states what it does not check.
* **Ask or paste an error:** matches a pasted error message to known errors with documented causes, and answers questions from community findings and any PDFs you add, showing how much evidence stands behind the answer. A local model (Ollama) is optional.
* **Example: Pecos:** a model on a map, with answers read from finished runs, "Not run" when no run holds the answer, and a test of whether the equations help.
* **Known errors answer alone:** when a pasted error matches, its card is shown with no AI text and no match-strength label beside it.
* **Pecos page tidied:** the charts and tests below the map are folded; an answer in the chat opens the chart it is about.
* **Feedback mode** (`?study=1`): optional and off by default; nothing is sent anywhere.
* **Fixed, December 2026:** the Pecos numbers were recomputed after correcting a program fault that removed channel-bed seepage from the river without giving it to the aquifer.
* **Tested:** two blind rounds, cause named for 5 of 98 faults (95% interval 2 to 11%), 0 of 20 false alarms on harmless edits. The question-answering part has not been benchmarked.

## Earlier

* 2026-07-10: first public version, later renamed from *Hydra Check* to *iHydro Check*.
