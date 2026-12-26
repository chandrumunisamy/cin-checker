# CIN & LLPIN checker

[Open the checker](https://chandrumunisamy.github.io/cin-checker/) · [Try a company lookup on FileSure](https://www.filesure.in/search?q=L17110MH1973PLC019786) · [Try an LLP lookup](https://www.filesure.in/search?q=AAA-1234)

Paste a single Indian Corporate Identity Number (CIN), a Limited Liability Partnership Identification Number (LLPIN), or an entire spreadsheet column. The checker explains the fields it can read and helps you fix mistakes in the original list.

This is an independent internship project for FileSure. It runs locally in the browser using React, TypeScript and Vite. **A valid format cannot establish that a registration exists or is active.**

## Try the correction flow

1. Choose **Try sample list**. It includes companies, an LLP, typos, an unfamiliar code and a duplicate.
2. Choose **Invalid** and click line 3. The editor selects the letter `O` in the year. Type `0`. The row leaves the filter immediately.
3. Use **Next issue** to move through lines that need attention. When a line has several problems, select an individual message to jump to its field.
4. Choose **Export CSV** to download every row in the current filter across all pages. Select **All** first for the complete list.

You can also paste one identifier per line and press **Ctrl + Enter** or **⌘ + Enter**. Blank lines are skipped while the original line numbers stay intact. **Undo clear** restores a cleared list until you start another one.

## Run locally

Use Node.js 24 and npm. No API key or environment file is required.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run validation, parsing, selection, duplicate and CSV tests with Node’s built-in test runner. |
| `npm run build` | Type-check the app and tests, then produce `dist/`. |
| `npm run preview` | Serve the existing production build locally. |
| `npm run test:browser` | After building, run Playwright against a temporary preview on port 4173. |

Browser tests use installed Chrome. To use bundled Chromium instead, run `npx playwright install chromium` and set `PW_CHANNEL` to `chromium`. To test an existing deployment, set `CHECK_URL` to its full URL with a trailing slash. Browser tests include a real 10,000-line clipboard paste in an isolated context, a 200-row correction and download, and touch interaction at phone width.

[GitHub Actions](.github/workflows/pages.yml) runs the tests and build on pushes to `main`. Only `dist/` goes to GitHub Pages. For a fork, select GitHub Actions as the Pages source.

## Validation rules

| Outcome | Meaning |
| --- | --- |
| **Valid format** | The fields fit the expected structure and pass the local checks. |
| **Needs verification** | A code is unfamiliar, a combination is unusual, or the entry resembles a historical record. Check the source document or look up the identifier. |
| **Invalid format** | The checker found a structural error such as a letter in a numeric year, a missing hyphen, or an impossible year. |

A definite error takes priority over a warning. The checker reports multiple errors when field positions are reliable. With shifted fields or unexpected symbols it tackles the alignment problem first. It never rewrites the pasted text.

### CIN

A standard CIN has 21 characters. For example, `L17110MH1973PLC019786` splits into six fields.

| Positions | Example | Interpretation |
| --- | --- | --- |
| 1 | `L` | `L` listed, `U` unlisted. A public company can be unlisted. |
| 2–6 | `17110` | Five industry digits. The tool displays the code without inferring a current business activity. Both `00000` and `99999` occur in records. |
| 7–8 | `MH` | Registration jurisdiction, here Maharashtra. Unknown letter pairs go to verification. |
| 9–12 | `1973` | Incorporation year. Zero and future years fail. Years before 1850 get a warning. The current year comes from the device. |
| 13–15 | `PLC` | Company type, here public limited. Unknown three-letter types go to verification. |
| 16–21 | `019786` | Six registration digits, including leading zeros. An all-zero number gets a warning. |

The [reference tables](src/core/reference.ts) cover 42 jurisdiction codes and 12 company types. They can be extended as new evidence appears. The checker interprets the code on the document. It does not assume that the state boundaries or company type stayed the same after incorporation.

- `TG` and `TS` both map to Telangana, `OR` and `OD` to Odisha, and `UR` and `UT` to Uttarakhand. `PN` and `TZ` identify registration jurisdictions in Maharashtra and Tamil Nadu. The detail view explains ambiguous or merged jurisdictions.
- `L` combined with a private type gets a warning. Government and not-for-profit codes are shown without inferring a further legal class.
- Some published records have four industry digits or a letter in the fifth position. These get a warning only when the remaining fields align with known codes and a plausible year. A 20-character record is left undecoded. The same rules apply to every identifier.
- The 1850 threshold and all-zero serial warnings are review heuristics. They are not official rejection rules.

### LLPIN

The domestic format is three ASCII letters, a hyphen and four digits. `ZZZ-9999` passes the format check. The checker makes no assumption about the highest issued series. `AAA-0000` gets a warning for its zero serial.

An LLPIN is a serial identifier. The state and incorporation year require a record lookup. Company listing status does not apply. **View on FileSure** opens an exact-identifier search in a new tab. FileSure controls the results and may have no match. Foreign registration numbers and other identifier systems are outside the scope of this tool.

### Pasted text, privacy and exports

- Leading and trailing whitespace is trimmed for comparison. ASCII letters are uppercased. Common typographic dashes are accepted in otherwise well-formed LLPINs. Other Unicode lookalikes and internal whitespace are flagged. Offsets use the same UTF-16 units as the browser selection API.
- A duplicate is any later occurrence of the same normalised identifier, including a repeated mistake. Each points to its first line. Duplicates overlap the status filters and never remove a row.
- Checking and exporting do not send the list to a server. Fonts are bundled locally. There is no analytics, application storage or registry API. Following a lookup sends the selected identifier to FileSure in the URL. It may remain in browser history.
- CSV includes the original line, identifier, outcome, duplicate reference, decoded details, all issue messages and lookup link where available. Invalid identifiers retain their trimmed input. Fields are quoted and potentially executable spreadsheet formulas receive a leading apostrophe.

## Design and code

The layout draws on FileSure’s [Compliance Check](https://www.filesure.in/tools/compliance-check) and [XBRL Viewer](https://www.filesure.in/xbrl-viewer). The empty state shows an interactive example. A single result takes its place. For a batch, a compact editor stays above the results. The desktop table supports scanning by column. Narrow screens use stacked entries with labels, and selecting an error takes you back to the editor.

Only 25 results and the visible line numbers are rendered at a time. Validation still runs on the full list after each edit. Very large pastes depend on device memory and browser performance.

| To change | Start here |
| --- | --- |
| Line splitting, offsets, normalisation or FileSure URL | [parse.ts](src/core/parse.ts) |
| State aliases or company type labels | [reference.ts](src/core/reference.ts) |
| Validation conditions, messages or selection ranges | [validate.ts](src/core/validate.ts) |
| Outcome priority, decoding or duplicate detection | [check.ts](src/core/check.ts) |
| Spreadsheet columns and export | [csv.ts](src/core/csv.ts) |
| Editor state and jump-to-line behaviour | [App.tsx](src/App.tsx) and [Editor.tsx](src/components/Editor.tsx) |
| Breakdown, filters, pagination and responsive layout | [Inspector.tsx](src/components/Inspector.tsx), [Results.tsx](src/components/Results.tsx) and [styles.css](src/styles.css) |
| Regression cases | [Logic tests](tests/check.test.ts) and [browser tests](tests/browser.spec.ts) |

## Research notes

- [MoSPI ASI Instruction Manual 2023–24, §3.3.3](https://mospi.gov.in/sites/default/files/asi_results/Instruction-Manual-2023-24.pdf#page=23) describes the CIN fields. [MCA records with OPC](https://www.mca.gov.in/Ministry/pdf/STK5ListOfCOSearchable.pdf#page=74) supplement its type table. [MCA Form INC-6](https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_INC-6.pdf#page=3) documents conversion to an OPC.
- [MCA’s June 2014 newsletter, page 2](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf#page=2) explains the AP to TG change. [MCA’s 1981 list](https://www.mca.gov.in/Ministry/pdf/llpreg_1981.pdf#page=5) provides a concrete example in `L26942TG1981PLC002887`.
- Historical evidence includes [an alphabetic industry character](https://www.mca.gov.in/Ministry/pdf/llpreg_1982.pdf#page=98), [a 20-character entry](https://www.mca.gov.in/Ministry/pdf/rocDelhi_14062017.pdf#page=19), [an all-zero industry code](https://www.mca.gov.in/Ministry/pdf/llpreg_1983.pdf#page=20) and [the unfamiliar type NIL](https://www.mca.gov.in/Ministry/pdf/llpreg_1993.pdf#page=118). A published anomaly could itself be a transcription error.
- [LLP Rules 2009, Rule 14(2)](https://indiacode.gov.in/server/api/core/bitstreams/2d22d59c-4f09-4529-9566-e261c9341d6a/content#page=112) and [MCA’s 2009 LLP list](https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2009.pdf) inform the serial-number interpretation.
- [Supreme Court discussion of the 1850 legislation, paragraph 15.16](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104) provides historical context for the year warning.
- [MCA Company Master Data](https://www.data.gov.in/catalog/company-master-data) and a [third-party historical archive](https://github.com/matcdac/CorporateIndiaDataSourceXLSX) informed code coverage. Historical observations cannot establish an exhaustive catalogue or live registration status.
