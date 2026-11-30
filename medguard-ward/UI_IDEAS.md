# MedGuard Ward: UI improvement ideas

30 Nov 2026. **Built (layout only, no clinical rules changed):** changes 2 and 7, patient header, tabs, all admission steps, W3, W15, W17–W25, W27, W28, W30–W32, W34–W38, W40, W42, W44, W45, W48, W50, W51, W53, W54, W57, W58, W60, S1, S2, S7, S9, S17. W1 was left as it is. Everything else is still an idea.

Based on screenshots of the running app (desktop 1280 px for most screens, 390 px phone for ten), mock data, and web research. Numbers like [4] point to **Sources**. A row with no number is design judgement, not research.

**Effort:** S = hours, M = about a day, L = several days (rough estimates).
**⚠** = changes clinical logic or a safety surface. Agree it first.

## Rules every idea follows

- Plan fonts and colour tokens only. Tints made from those tokens are fine.
- Soft shadows, glass, depth and decorative motion: Ward only.
- Give dose, fall alarm, allergy strip, confirm dialogs and the status line never animate. Reduced motion is respected.
- Status is always colour + icon + word. Only the fall alarm takes over the screen.
- No new libraries (GSAP, Recharts, Lucide and CSS are enough). New text needs Bangla.

## Why it looks dull

1. Home has a hero, depth and motion. Almost every other screen is flat white cards with a thin border on pale blue.
2. On desktop, forms and settings sit in a narrow middle column with large blank areas around it.
3. Lists are rows of text. Beds, vitals, doses and time are rarely drawn.
4. Every block has the same size and weight, so nothing leads the eye.
5. Empty and "done" states are mostly one line of text.

Google reports that bolder use of colour, size and shape helped people find key controls much faster, and also that removing text labels hurt usability [19]. So: bigger and richer, labels kept.

## Eight changes that lift every screen

| # | Change | What it looks like | Reuses | Effort |
|---|---|---|---|---|
| 1 | **Page header band** | Patients, Beds, Alerts, Approvals, Shifts and Queue open with a calm version of the Home hero: title, 3–4 big live numbers that filter the list on tap, small illustration | `.hero-aurora`, `.glass`, `.depth`, `EmptyArt` | M |
| 2 | **Use the whole desktop** | Two columns: the task on the left, a sticky live panel on the right (patient, bed, summary of what will be saved) | `Panel` | M |
| 3 | **One bed tile everywhere** | Number, name, status colour + icon + word, next dose countdown, small risk icons. Same tile on Home, Beds, Admit, Transfer, Cameras, Queue and handover | `WardMap` | L |
| 4 | **Draw the data** | Dose day bars, vital sparklines with normal band, occupancy ring, waiting-time bars, shift progress | Recharts, `Trend` in Home | M |
| 5 | **Icon tiles by record type** | Medicine, vitals, note, report and alert each get one icon and one token tint, used on timeline, reports, alerts and sync | Lucide, `TONE` | S |
| 6 | **Clear hierarchy** | One large primary block per screen, large tabular numbers, quiet secondary cards, section headings with counts | `TYPE` | M |
| 7 | **Motion with a purpose** | Cards rise in once, numbers count up, chart lines draw, tab underline slides, bed tile grows into the patient header | GSAP | M |
| 8 | **Rewarding empty and done states** | Illustration + what happened + next action, for example "All doses given. Next at 4:45 PM" | `EmptyArt`, `CheckDraw`-style tick | S |

Optional, ask first: a deep-blue sidebar using `primary-700` would add a lot of contrast, but the shell is meant to match the other three apps.

## Screen by screen

\* = not screenshotted, or only a blank or finished state was seen. Check the screen before building.

### A. Sign-in and session

| Screen | Ideas | Effort |
|---|---|---|
| W1 Splash \* | Shield draws itself, then hospital name and "Connecting…" steps | S |
| W2 Language | Split desktop layout: brand panel with ward illustration on the left; two large language cards. Same shell for W3–W9 | M |
| W3 Connect device | Animated scan line in the viewfinder; success card showing the hospital found; Personal and Shared as picture cards | S |
| W4 Login | Move demo numbers into the Dev panel; show hospital and ward badge above the field | S |
| W5 OTP | Six separate digit boxes, auto-advance, resend ring | S |
| W6 Set PIN | Keypad with dots; tick when both match | S |
| W7 Quick unlock \* | Large staff faces with "on shift now" first, big keypad. Tap-to-switch is the common shared-device pattern [14]; badge tap needs hardware, so later | M |
| W8 Choose ward \* | Ward cards with beds occupied, open alerts, your assigned beds | S |
| W9 Forgot PIN | 3-step progress, same shell as W2 | S |

### B. Home

| Screen | Ideas | Effort |
|---|---|---|
| W10 Nurse home | "Next up" focus card with countdown above the list; shift ring (given of total); doses groupable by patient so one visit covers all [1][2]. | M |
| W11 Doctor home | Rounds cards with severity edge, last note line, 3 mini vitals; "Start round" mode that steps patient by patient | M |
| W12 Senior nurse home \* | Staff-by-bed load strip: who has overdue doses or high-risk patients ⚠ | M |

### C. Patients

| Screen | Ideas | Effort |
|---|---|---|
| W13 List | Header band with counts; switch between table and bed cards; per-row next-dose countdown and risk icons with a legend. NHS ward boards show care symbols and length of stay at a glance [3] | M |
| W14 Summary | Replace the label/value table with a tile grid: diagnosis hero, next dose, latest vitals with arrows and sparklines, fall risk, last camera visit, today strip | M |
| Patient header (all tabs) | Larger photo, status ring, day of stay and attending doctor; compacts on scroll. Name and identifiers stay prominent [4]. Allergy strip unchanged ⚠ | M |
| Tabs (all tabs) | Icons and a sliding underline (the scroll fade is already fixed) | S |
| W15 Medications | One 24-hour chart: medicines as rows, hours as columns, given / due / missed marks, "now" line. A study found nurses switching between four screens to learn what was due or missed [5]. Show earliest next time for as-needed doses [6] ⚠ | L |
| W16 Vitals | Latest-value tiles on top, 24 h / 3 d / stay switch, drug-given markers on charts, mark missed observation times [7]. An early warning score (NEWS2 bands [8]) needs consciousness and oxygen fields the app lacks ⚠ | M (score: L) |
| W17 Reports | Thumbnail cards, "Check AI read" ones first, filter chips | S |
| W18 Timeline | Group by day and shift, type filters, coloured icon rail, tap to expand; overview strip then zoom and filter [9]. Don't imply cause from timing [10] | M |
| W19 Notes | Composer with templates and live dictation waveform; doctor and nursing notes visually distinct; pin the handover note | M |
| W20 Similar cases | Case cards with match reasons as chips; disclaimer stays first, outcomes stay collapsed ⚠ | S |
| W21 Health record | Year timeline with source badges; conditions, allergies, medicines summary on top | M |
| W22 Document viewer | Tap a field to highlight its line on the image, and the reverse [11][12] | M |
| W23 Bed camera, ward cameras | Draw beds as a ward floor view with state outlines and event ticks on a timeline. Keep faces blurred; pose-only or anonymised views are researched options [13] ⚠ | M |

### D. Admission

| Screen | Ideas | Effort |
|---|---|---|
| All steps | Side panel that fills up as you go (bed, patient, pages, medicines, consent); step ticks; slide between steps | M |
| W24 Bed | Real ward layout instead of a number grid; queue's next patient beside the selected bed | M |
| W25 Identify | Three large choice cards with icons; scan success flips to the patient card | S |
| W26 Emergency access | Reason chips plus free text; clear "what gets logged" list ⚠ | S |
| W27 Documents | Large thumbnails, drag to reorder, blur and glare warning, page count | M |
| W28 Review | Image beside fields with line highlight; "2 of 5 checked" progress; jump to next unchecked [11][12]. Keep per-field confirm ⚠ | M |
| W29 Medicine draft | Preview the schedule on a 24-hour strip; show who can approve, with faces | M |
| W30 Consent | Plain-language icon cards, read-aloud in Bangla, large signature pad ⚠ | M |
| W31 Done \* | Bed turns Occupied with a tick; buttons for first vitals and printing | S |
| W32 Add report \* | Same capture and review pattern as W27–W28 | S |

### E. Medicines

| Screen | Ideas | Effort |
|---|---|---|
| W33 Approval queue | Cards with prescription thumbnail, waiting time, allergy flag; desktop list + detail side by side | M |
| W34 Approve | Zoomable original with the matching line highlighted [11][12]; progress per line. No bulk approve ⚠ | M |
| W35 Order | Drug search with common-dose chips, sentence preview ("Metformin 500 mg PO twice daily"), schedule strip ⚠ | M |
| W36 Stop or hold \* | Reason chips, consequence line. No animation ⚠ | S |
| W37 Give dose | Larger drug and dose, route icon, last-given time, success tick after saving. Opens instantly ⚠ | S |
| W38 Overdue \* | Lateness bar from due time to now; reason cards with icons. Only a just-due dose was seen ⚠ | S |

### F. Vitals

| Screen | Ideas | Effort |
|---|---|---|
| W39 Record | One large field at a time with number pad on phone; last value and normal range beside it; desktop shows live trend on the right ⚠ | M |
| W40 Voice confirm \* | Value tiles with transcript words highlighted under each, editable before Confirm [15] ⚠ | M |

### G. Alerts

| Screen | Ideas | Effort |
|---|---|---|
| W41 Inbox | Group by tier, critical on top; age and "escalates to … in 4:00" on each; desktop list + detail. A patent proposes escalating unresolved alarms to the next staff role [16] ⚠ | M |
| Overdue strip (all pages) | Hide it on the screen that is already about that alert ⚠ | S |
| W42 Fall alarm | Add a mini ward map showing the bed and a patient risk line; thicker countdown bar. Layout only, no new motion ⚠ | M |
| W43 Outcome \* | Large outcome cards, injury body picker, notes | M |
| W44 Detail | Event timeline: raised, seen, acknowledged, done; patient context beside it | M |

### H. Command

| Screen | Ideas | Effort |
|---|---|---|
| W45 Command | Large pulsing mic with live waveform and transcript, history of today's commands, suggestions from your own beds | M |
| W46 Confirm card \* | "Heard" sentence above parsed fields; amber on uncertain words [15]. No animation ⚠ | S |

### I. Discharge and transfer

| Screen | Ideas | Effort |
|---|---|---|
| W47 Summary | Sectioned cards with "from record" links instead of one text box; signature block | M |
| W48 Take-home meds \* | Day timeline: morning, noon and night in order, each listing its medicines with tablet or injection pictures, with a Bangla preview of what the patient sees. Illustrated schedules aid understanding [17]; test the icons with real users ⚠ | L |
| W49 Confirm \* | Checklist of what happens: bed to Cleaning, queue told, meds sent. The two "Sign first" pages become one inline step ⚠ | S |
| W50 Transfer | Current bed → new bed on the ward map, instead of a lone dropdown | M |

### J. Shifts

| Screen | Ideas | Effort |
|---|---|---|
| W51 Start shift | Greeting, shift ring, bed tiles with risks and first dose; tick through beds, then a start animation | M |
| W52 Handover | One card per patient in I-PASS order (severity, summary, actions, watch-outs, read-back) [18]; progress "3 of 5 reviewed" ⚠ | L |
| W53 My shifts | Coloured week and month grid, hours bar, rest warnings kept visible | M |
| W54 Swap | Pick the shift on the calendar; show only free colleagues with faces; request status tracker [20] | M |

### K. Ward manager

| Screen | Ideas | Effort |
|---|---|---|
| W55 Overview | Occupancy ring, live bed map, alert trend, staff load | M |
| W56 Bed board | Floor map with state colours, day of stay, expected discharge [21]; drag-free tap actions | M |
| W57 Queue | Waiting-time bar per patient, priority colour edge, "next free bed" link; priority menu behind Edit | M |
| W58 Shift plan | Coverage heatmap, gaps outlined, tap a gap to see who is free | M |

### L. Sync

| Screen | Ideas | Effort |
|---|---|---|
| W59 Status | Device → server picture, queued / syncing / synced / failed states, retry button. Offline should not look like an error [22] | S |
| W60 Conflict \* | Two versions side by side with differences highlighted, who and when, plain words ⚠ | M |

### M. Me and settings

| Screen | Ideas | Effort |
|---|---|---|
| W61 My profile | Profile banner, this shift's doses given, beds as tiles | M |
| S1 Settings | Desktop two-pane: menu left, selected setting right (covers S2–S16) | M |
| S2 Photo | Crop circle and preview of the unlock screen | S |
| S7 Security | Auto-lock as segmented choices, device cards, PIN keypad | S |
| S8 Language | Live preview of a dose row in each language | S |
| S9 Text size | Slider with a live dose row and allergy strip preview | S |
| S10 Notifications | Icon per type, tier chips, "play test sound" | S |
| S14 Help | Search plus picture cards for the six questions | S |
| S15 Contact | Category chips, screenshot preview, sent confirmation | S |
| S16 About | Brand card with version and sync time | S |
| S17 Log out \* | List unsynced actions inside the dialog ⚠ | S |

## Bugs fixed on 30 Nov 2026

| Bug | What changed |
|---|---|
| Temperature chart labels were cut off | Full labels, whole numbers |
| Doctor home was wider than a 390 px phone | Rounds cards now fit the screen |
| Bed map cut names to "Fat…" | Names wrap to two lines; icons moved under the text |
| "Open patient" broke onto two lines | The button moves down whole when there is no room |
| Patient tabs gave no sign they scroll | Faded right edge, and the open tab scrolls into view |
| Dose broke mid-line on Approve medicines | Dose and warning stay together |
| "Shift started" never reset | It now expires when the next shift begins |

## Suggested order

1. **Quick wins:** changes 5 and 8, tabs.
2. **Biggest visual jump:** changes 1, 3 and 6 on Patients, Summary and Beds.
3. **Standout features:** 24-hour medicine chart (W15), handover cards (W52), pictogram discharge sheet (W48). All need clinical sign-off.

## What the research did not cover

No study comparing sparklines with full charts, no confirmed layout of Epic Rover's home screen, and nothing on nurse fatigue rules or coverage heatmaps. Several sources are vendor pages, patents or small studies, and the findings were read as search summaries, not full texts.

## Sources

1. [Clinada: nurse shift planner](https://apps.apple.com/app/id6748029574)
2. [Nursely: nurse brain and SBAR](https://apps.apple.com/au/app/scanbrain/id6760734104)
3. [University Hospital Southampton: electronic whiteboards](https://www.uhs.nhs.uk/AboutTheTrust/UHS-Digital/Our-projects/Electronic-whiteboards.aspx)
4. [NHS Common User Interface: patient banner (older guidance)](https://pacharanero.github.io/nhs-cui/patient-identification-and-information-entry-and-display/patben)
5. [HIMSS: heuristic evaluation of an eMAR](https://www.himss.org/sites/hde/files/FileDownloads/ChallengingEHRDesign_HeuristicEvaleMARBCMA_Slides.pdf)
6. [WSU: showing the next as-needed dose time (proposal)](https://nursing.wsu.edu/?p=990020)
7. [NHS Lothian: NEWS2 on Trak user guide](https://policyonline.nhslothian.scot/wp-content/uploads/2026/08/NEWS2-on-Trak-User-Guide.pdf)
8. [Royal College of Physicians: NEWS2 thresholds](https://www.rcp.ac.uk/media/2acdezkd/news2-chart-2_news-thresholds-and-triggers_0.pdf)
9. [University of Southampton: UHS Lifelines](https://www.southampton.ac.uk/research/projects/uhs-lifelines-a-transformative-visualisation-system-for-the-nhs-electronic)
10. [NHS Common User Interface: timeline view](https://pacharanero.github.io/nhs-cui/medications-management/timelineview)
11. [LandingAI: human review for document AI](https://landing.ai/llms/building-human-in-the-loop-review-workflows-for-document-ai)
12. [Box: confidence levels and human review](https://support.box.com/hc/en-us/articles/50863269944595-Confidence-levels-and-human-in-the-loop-review-for-Box-Preview)
13. [Applied Sciences 2024: privacy in camera monitoring](https://mdpi.com/2076-3417/14/10/4150)
14. [Imprivata: fast user switching](https://www.imprivata.com/sites/imprivata/files/2026-05/7042-2026_EAM-DS-fast-user-switching.pdf)
15. [Microsoft: Dragon Copilot for nurses](https://techcommunity.microsoft.com/blog/healthcareandlifesciencesblog/introducing-the-dragon-copilot-experience-for-nurses/4474034)
16. [Patent: reducing alarm fatigue](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11380186)
17. [Illustrated medication schedule study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2656019)
18. [Standard handover tool (I-PASS) evaluation](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10482360/)
19. [Google: research behind Material 3 Expressive](https://design.google/library/expressive-material-design-google-research)
20. [Nursegrid: swapping shifts](https://nursegrid.com/support/swapping-shifts)
21. [Bed management case study](https://nirmitee.io/case-study/real-time-bed-management-er-wait-times-discharge-prediction/)
22. [Google Open Health Stack: offline and sync guidelines](https://developers.google.com/open-health-stack/design/offline-sync-guideline)
