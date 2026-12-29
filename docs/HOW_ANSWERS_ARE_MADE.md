# How an answer is made in iHydro Check

The page can answer in different ways, and the three pages (Ask or paste an error, Check my files, Example: Pecos) do not all use the same layers. This note explains each layer, what it can and cannot do, and which page uses it. The page shows these layers above the question, or right under it on the Pecos example, with their state.

| Layer | Ask or paste an error | Check my files | Example: Pecos |
|---|---|---|---|
| 1. Rules | on (known errors) | on (file checks) | on (question grammar and the ledger of runs) |
| 2. Sources (retrieval, RAG) | on; you can switch each source | not used | off by default; a switch. The figures come from the runs |
| 3. Equations decide | off by default; a switch | not used | on by default; a switch |
| 4. The AI writer | on if a local model is running; a switch | not used | off by default; a switch |

Nothing is uploaded on any page. The AI writer, when used, runs on your own computer.

## 1. Rules

Fixed checks written from the forum threads and the model documentation. They run first and need no AI, so the same input always gives the same result.

* **Ask:** your text is compared with the known error messages. A match shows a card with the likely cause, the fix and the forum threads where it was reported.
* **Check my files:** each rule reads a named file and says what it found there, and the finding names the file and the rule.
* **Pecos:** a fixed grammar reads the question (site, volume, quantity; English and Spanish), and a ledger says which runs exist and which do not.

**Limit.** Rules only know the problems they were written for. In blind tests on errors added on purpose, the file checks named the cause of few of them; the results are in the evolution record and under "What the tests show" on the page.

## 2. Sources (retrieval, RAG)

RAG means retrieval-augmented generation. Here the "retrieval" is the part that is used on every question: the page looks up the passages closest in meaning to the question in written sources.

* **Forum findings:** coded forum threads summarised by topic, each with its real count and the share that ended with a confirmed fix.
* **Known errors:** error messages with a known cause and action.
* **Your documents:** PDF manuals and papers you add. They are read and indexed on your computer. Official manuals and suggested readings by topic are listed under Advanced settings.
* **Your notes:** short notes you save; they stay on your computer.

How it works: a small model (about 25 MB, inside the browser) turns the question and each passage into numbers; the closest passages are picked, with a place kept for each source; they are shown with their source and the answer cites them.

**Limit.** It finds what is written, not what was run. A source that is not in the list cannot be found. The document search has not been benchmarked yet; read the passage that is cited.

## 3. Equations decide

Optional and experimental. Instead of always showing the closest passage, equations turn the evidence for each possible reading (a cause or an approach) into a probability and decide between answering and declining.

1. Each passage adds a score to its reading, weighted by how close the passage is and by how often that reading was confirmed.
2. The scores become probabilities.
3. The page answers only if the largest probability is at least 1 − κ. κ is the cost of asking divided by the cost of a wrong answer. Otherwise it declines to name a reading and shows the closest passage as a lead.

**Limit.** The weights and κ are assumed, not fitted to outcomes. The decision rule describes behaviour (when it answers and when it holds back), not accuracy.

## 4. The AI writer

A language model that runs on your computer, through [Ollama](https://ollama.com), writes a short answer using only the selected passages and cites them as [1], [2]. Nothing is sent to a server. Without a local model, or with this switched off, you get the closest passage as it is.

To use it: [download Ollama](https://ollama.com/download) and run `ollama pull qwen2.5:7b`. On the published page Ollama must also be told to accept it: set the environment variable `OLLAMA_ORIGINS` to `https://dauresy.github.io`, quit Ollama and start it again. By default Ollama only accepts pages from your own computer.

**Limit.** A small model can word an answer badly or go beyond the passages. Read the cited passages. When the equations are on, they decide whether the page answers; the text is not allowed to change that decision, and a check flags a citation to a passage that was not selected.

When a pasted error matches a known error, the model is not asked: the card of that error is the whole answer, and the passages stay under "See evidence".

## 5. Finished runs (the Pecos example)

Every figure of the Pecos example comes from runs that were made with the project model, and a ledger lists what was not run (salts, fish, crops). Two layers can be added under the question box; neither changes a figure.

* **Written sources (RAG):** passages close to your question (notes on these runs, forum findings, known errors, and the PDF documents you add) are shown under the answer.
* **AI wording:** a model on your computer says the reply in other words, below the reply. It is not shown if it writes a number of its own. In a trial of five models on nine questions (28 December 2026, one try each) none kept the meaning every time, and the order changed when the text given to them changed. Read the reply from the runs.

1. Each number comes from a finished run, with its years and unit.
2. Where no run exists the page says "not run" and no figure stands in for it.
3. When a question lacks something (for example, how much water) it asks for it.
4. Buttons open the map and the chart of the run.

**Limit.** The runs are of an uncalibrated model, the release sites are channel centres and not permit points, and the page shows flow, not salts or water chemistry. The page does not run the model.
