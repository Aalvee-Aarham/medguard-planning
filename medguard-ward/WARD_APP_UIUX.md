# MedGuard Ward App: UI/UX reference

Everything about the Ward app from two sources, gathered in one place:

- The doc **MedGuard AI — Full UI/UX Plan** (as of 2026-11-25), both tabs: the main plan and the UI theme prompt. https://claude.ai/artifact/NmTTBg8YuXtPws8pHJXtLE
- The **Miro board "MedGuard AI: the 4 apps"** (read 2026-11-26): the Ward app screens frame, the Ward app workflows frame, and the shared Decisions, Roles, Design rules and Open questions frames. https://miro.com/app/board/uXjVEJmlPzs=/

This file adds to [PLAN.md](PLAN.md), the build plan. Last checked against both sources on 2026-11-26. Where this file adds its own reading rather than quoting a source, it says so.

**Screen IDs: this file follows [PLAN.md](PLAN.md)'s numbering (W1–W62 + S-numbers) everywhere**, which is also the doc's numbering. The Miro board and the UI theme prompt number the same screens W1–W71. Use [section 5a](#5a-miro-board-screen-ids-w1w71) to translate a board ID into the PLAN ID. Decisions on where the sources disagreed, and what is still open, are in [section 14](#14-inconsistencies-to-resolve).

---

## 1. What the Ward app is

- It is the hospital staff app: **62 screens in 13 areas** (61 main screens plus W62 Settings, which reuses 10 shared settings screens).
- It is **one responsive app** with phone, tablet and PC layouts, because nurses use all three: their own phones, shared ward tablets and nurse-station PCs.
- It **works offline on the hospital network**. Actions queue and sync later. Conflicts are resolved by a person and never silently overwritten.
- **Users:** staff nurses, senior nurse (sister-in-charge), doctors (consultant, MO), interns (a separate role with fewer rights, see section 9), and the ward manager on phone (W55–W58).
- **What each person sees depends on their role** (section 9).
- **Language:** Bangla or English, picked on first launch and changeable later. **Theme:** light only.

### Where it sits among the four front-ends

Four front-ends share **one Health Profile record per person**:

| Front-end | Users | Device | Screens |
|---|---|---|---|
| Health Profile app | Patients, families, outside doctors | Phone (PWA) | 68 + 17 settings |
| **Ward app** | Nurses, doctors, senior nurses (+ ward manager on phone) | Phone, tablet, PC | 61 + 10 settings (reused) |
| Ward Dashboard | Ward manager, admission desk | Desktop web | 21 |
| Admin Console | Hospital admin, MedGuard team | Desktop web | 25 |

- **Health Profile → Ward:** the hospital opens a patient's profile by **QR scan**, or by **emergency access** for unconscious patients (fully logged).
- **Ward → Health Profile:** at discharge, stay records and take-home medicines flow back to the profile automatically. The user can delete them later.
- **Cameras → Ward:** fall alarms and visit events go to nurses. Live view and events go to the manager.
- **Ward ↔ Dashboard:** beds, queue, shift plans and approvals. The dashboard mirrors its most-used parts on phone inside the Ward app (W55–W58).
- **Admin Console → Ward:** staff, beds, the vitals list, formulary additions and shift rules.

---

## 2. Brainstorm decisions that affect the Ward app

| Area | Question | Decision |
|---|---|---|
| Structure | One app or two? | Two separate apps: Health Profile (public) and MedGuard Ward (hospital). The board phrases it as four apps: Health Profile, Ward app, Ward Dashboard, Admin Console |
| Hospital link | How does a hospital open a profile? | Patient shows a QR code; emergency access for unconscious patients, fully logged |
| Hospital link | After discharge | Hospital data is added to the profile automatically; the user can delete it |
| Bed queue | Scope | One queue per hospital ward |
| Bed queue | Who adds patients? | Admission desk, ward doctor or ward manager |
| Bed queue | Priority | Staff set it; the patient can request urgency from their app; staff decide |
| Ward | Who approves AI-read medicines? | A doctor or the senior nurse (sister-in-charge) |
| Ward | Paper or digital orders? | Both: paper photographed, or typed in the app |
| Ward | Nurse devices | Own phones, shared ward tablets and nurse-station PCs (all three) |
| Ward | Vitals | Manual entry plus voice ("Bed 7 BP 120 by 80") |
| Fall alarm | First recipient | The assigned nurse |
| Fall alarm | Escalation | After 60 seconds unacknowledged: all nurses, ward manager and duty doctor at once |
| Camera | Who sees the live feed? | Ward manager and nurses |
| Manager | Devices | Desktop PC and phone (no wall TV) |
| Shifts | Pattern | Each hospital configures its own shifts and ratios |
| Admin | Who runs the Admin Console? | Split: MedGuard team does cameras and setup; hospital manages staff and beds |
| Similar cases | Safeguards | Disclaimer before first results, share with doctor, outcomes collapsed by default, urgent-sign warning |
| Language | Default | User picks Bangla or English on first launch; changeable later |
| Theme | Light/dark | Light only |
| Roles | Staff permission tiers | No preference given; the proposed default in section 9 is still to be confirmed |

---

## 3. Design rules (all apps; Ward-specific detail in bold)

| # | Rule | On screen | Failure it prevents |
|---|---|---|---|
| 1 | AI drafts, a person confirms | **AI-read medicines become a dose schedule only after a doctor or senior nurse approves.** Low-confidence fields highlighted; original photo one tap away | Wrong drug or dose in the schedule |
| 2 | Every data point shows its source | "Added by Dr. X", "From Hospital Y", plus date | Trusting a self-entered or outdated record |
| 3 | Honest camera wording | **"Visit seen by camera", never "Dose verified". The nurse taps Given** | False assurance a dose was given |
| 4 | Patient identity on every patient screen | **Header: photo, full name, age/sex, bed, patient ID. Camera view shows ID only** | Wrong-patient errors |
| 5 | Allergies always pinned | **Red allergy strip at the top of every profile and dose sheet**; "No known allergies" shown explicitly, never blank | Giving a drug the patient reacts to |
| 6 | Two taps to anything critical | **Give dose, acknowledge alarm**: at most two taps from Home. Tap targets ≥ 48 px; one-hand reach | Delays while gloved or walking |
| 7 | Status = colour + icon + word | "Overdue" = red + clock icon + the word | Colour-blind users, poor screens |
| 8 | Alarm tiers | **Critical (fall): full-screen, sound, vibration, needs acknowledgement. High (overdue dose, urgent result): banner + sound. Normal: inbox only** | Alarm fatigue hiding real emergencies |
| 9 | Offline is visible | **Banner: "Offline. 3 actions waiting to sync". Queued actions listed; conflicts must be resolved** | Lost or duplicated doses |
| 10 | Dangerous actions need a reason | **Stop medicine, discharge, override queue, emergency access**: confirm + reason field | Accidental or unaccountable changes |
| 11 | Everything is audited | Who created, edited, viewed, shared, and when, including emergency access | Disputes, misuse |
| 12 | Language chosen at first launch | Full Bangla and English, switchable any time. **Drug names stay as written on the prescription** | Misreading medical terms |
| 13 | Light theme, high contrast | WCAG AA; adjustable text size; screen-reader labels on every control | Unreadable screens |
| 14 | **Responsive Ward app** | **One Ward app with phone, tablet and PC layouts** | Separate apps drifting apart |
| 15 | Session safety | **Auto-lock after inactivity; quick PIN switch on shared tablets and PCs; biometric unlock on own phones** | Someone acting under your name |

---

## 4. Navigation and layout

- **Phone, bottom bar (5 tabs):** Home · Patients · **Command** (centre, microphone) · Alerts · Me. The bar is 64 px tall and always shows icon plus label. The active item gets a blue icon and label on a primary-100 pill.
- **Phone, ward manager's bottom bar (decision 8):** Overview (W55) · Patients · Queue (W57) · Alerts · Me. There's no Command tab, because the manager can't record doses or vitals. Overview has cards for Bed board (W56) and Shift plan (W58), each with a badge when something needs action. A manager who is also the senior nurse gets an extra Approvals card (W33).
- **Tablet (≥ 768 px) and PC (≥ 1024 px):** the same five items in a **left sidebar** (248 px, white). Nurses also get **Beds** and **Camera**. The ward manager also gets **Overview, Queue and Shifts**. The active item gets a primary-50 background, primary-700 text and a 3 px blue bar on the left.
- **Persistent top bar (56 px, white):** ward name · shift time left · sync status (dot plus word) · logged-in person's avatar and name. This means a shared device never hides who is acting.
- **Patient identity header:** sticky on every patient screen, with the allergy strip directly below it (section 11).

---

## 5. Screen inventory (W1–W62)

### A. Sign-in and session (9)

| ID | Screen | What is on it |
|---|---|---|
| W1 | Splash | Connects to the hospital server; offline state if unreachable |
| W2 | Language | Bangla / English on first launch |
| W3 | Connect device | Scan the hospital's setup QR or enter hospital code; registers the device as personal or shared |
| W4 | Login | Phone number (invited staff only) |
| W5 | OTP | Code, resend timer |
| W6 | Set PIN | 6-digit PIN for quick unlock |
| W7 | Quick unlock / switch user | Shared devices: recent staff faces, tap and enter PIN. Personal phones: biometric |
| W8 | Choose ward | Only for staff assigned to more than one ward |
| W9 | Forgot PIN | OTP reset |

### B. Home (3, by role)

| ID | Screen | What is on it |
|---|---|---|
| W10 | Nurse home | Dose checklist grouped Overdue / Now / Next with patient photo and bed; my beds; handover to acknowledge; shift time left |
| W11 | Doctor home | Needs your approval (AI-read medicines and documents); new results; my patients; alerts on my patients |
| W12 | Senior nurse home | Nurse home plus approvals and a ward strip (free beds, open alerts, overdue doses) |

**Intern home (decision 6):** interns are set up as role Doctor + tier Intern, so they see W11 with two changes:
- **"Needs your approval" is replaced by "My drafts":** orders the intern typed (W35), each marked Awaiting / Approved / Rejected, with the approver's name.
- **"Doses due on my patients" is added,** because interns give doses.

New results, my patients and alerts on my patients stay as they are. It isn't a new screen; the count stays 61.

### C. Patients (11)

| ID | Screen | What is on it |
|---|---|---|
| W13 | Patient list | Sorted by bed; filters: mine, overdue, high fall risk, new results, awaiting approval; each row: photo, name, bed, ID, next dose, status chips |
| W14 | Profile: Summary | Identity header, allergy strip, diagnosis, bed priority, fall-risk level, next dose, last visit seen by camera, attending doctor |
| W15 | Profile: Medications | Active schedule; day-by-day record (given / late / missed / held); items awaiting approval marked |
| W16 | Profile: Vitals | Trend charts with abnormal flags; Add vitals |
| W17 | Profile: Reports | Prescriptions, tests, imaging from this stay |
| W18 | Profile: Timeline | Everything in this stay, newest first |
| W19 | Profile: Notes | Doctor progress notes, nursing notes, transcribed voice notes |
| W20 | Profile: Similar cases | Doctors and nurses; same disclaimer and collapsed outcomes as the public app |
| W21 | Profile: Health record | The patient's own Health Profile history (read-only, every item source-labelled) |
| W22 | Document viewer | Original image beside extracted data, who confirmed it, when |
| W23 | Bed camera | Live feed for this bed (nurses and manager), faces blurred, recent events |

### D. Admission and documents (9)

| ID | Screen | What is on it |
|---|---|---|
| W24 | Admit 1: Bed | Free beds, or pick the next patient from the queue for this bed |
| W25 | Admit 2: Identify | Scan Health Profile QR, emergency access, or new patient with no profile (hospital creates one; handed to the patient's phone later) |
| W26 | Emergency access | Reason required; logged; patient and caregivers notified in their app |
| W27 | Admit 3: Documents | Multi-page capture of prescriptions and reports |
| W28 | Admit 4: Review | AI-extracted fields beside originals; low-confidence fields highlighted |
| W29 | Admit 5: Medicine draft | Proposed dose schedule; doctor or senior nurse approves now, or it goes to their approval queue |
| W30 | Admit 6: Consent | Patient or guardian consent for camera monitoring and data use; on-screen signature or thumbprint photo |
| W31 | Admit done | Summary; bed now Occupied; camera mapping linked |
| W32 | Add report | Capture, AI read, review, attach to profile |

### E. Medicines (6)

| ID | Screen | What is on it |
|---|---|---|
| W33 | Approval queue | Pending AI-read and nurse-entered medicines, oldest first |
| W34 | Approve medicines | Prescription image beside each extracted line; approve, edit or reject per line; allergy-conflict warning |
| W35 | Medicine order | Typed orders: drug from formulary, dose, unit, route, frequency, times, duration, as-needed, instructions |
| W36 | Stop or hold | Reason required; nurse notified |
| W37 | Give dose | Identity header, allergy strip, drug, dose, route, due time; Given / Given late / Not given (refused, nil by mouth, out of stock, vomiting, held by doctor); "visit seen by camera" indicator |
| W38 | Overdue dose | How late, assigned nurse, Give now, or reason |

### F. Vitals (2)

| ID | Screen | What is on it |
|---|---|---|
| W39 | Record vitals | BP, pulse, temperature, SpO2, respiratory rate, blood sugar (hospital configures the list); out-of-range values flagged; Notify doctor |
| W40 | Voice vitals confirm | "Bed 7: BP 120/80, pulse 88" shown as a card: Confirm / Edit |

### G. Alerts (4)

| ID | Screen | What is on it |
|---|---|---|
| W41 | Alerts inbox | Tiers, filters, acknowledged and open |
| W42 | Fall alarm | Full screen, sound and vibration; bed, patient, time, blurred snapshot, live view; I'm going / Resolved / False alarm; countdown to escalation |
| W43 | Fall outcome | No injury / Injury (notify doctor) / False alarm; notes; goes to incident log |
| W44 | Alert detail | Overdue dose or urgent result, with the action to take |

### H. Command assistant (2)

| ID | Screen | What is on it |
|---|---|---|
| W45 | Command | Type or hold to talk, Bangla or English; example commands |
| W46 | Confirm card | "I understood: Bed 7, insulin 10 units, given 8:05"; Confirm / Edit / Cancel. **Nothing is saved without Confirm** |

### I. Discharge and transfer (4)

| ID | Screen | What is on it |
|---|---|---|
| W47 | Discharge 1: Summary | AI draft from the record; doctor edits and signs |
| W48 | Discharge 2: Take-home medicines | Sent to the patient's Health Profile with reminders |
| W49 | Discharge 3: Confirm | Bed becomes Cleaning; manager told the next patient in queue |
| W50 | Bed transfer | New bed or ward, reason; camera mapping updates |

### J. Shifts (4)

| ID | Screen | What is on it |
|---|---|---|
| W51 | Start shift | Confirm ward and assigned beds |
| W52 | Handover | Auto summary of pending doses, new admissions, open alerts; outgoing nurse reviews, incoming nurse acknowledges |
| W53 | My shifts | Calendar of upcoming shifts |
| W54 | Swap request | Pick a shift and colleague; manager approves |

### K. Ward manager on phone (4)

The doc says these mirror "the most-used parts" of the Ward Dashboard. The closest Dashboard screens are D3 Overview, D6 Bed board, D8–D10 Queue and D14 Shift planner (this pairing is my reading, not stated in the sources).

| ID | Screen | What is on it |
|---|---|---|
| W55 | Ward overview | Free beds, open alerts, staff on duty |
| W56 | Bed board | Bed statuses; mark ready |
| W57 | Queue | Ranked waiting list; add patient; review urgency requests |
| W58 | Approve shift plan | Review and publish the proposed plan; **Swap requests** list (Approve / Decline nurse swaps from W54, the same job as Dashboard D15), added by decision 7 |

### L. Sync (2)

| ID | Screen | What is on it |
|---|---|---|
| W59 | Sync status | Actions waiting, last synced time |
| W60 | Resolve conflict | Two versions side by side (for example, a dose marked by two nurses); choose which stands, with reason |

### M. Me (2)

| ID | Screen | What is on it |
|---|---|---|
| W61 | My profile | Photo, name, role, wards, phone |
| W62 | Settings | The 10 shared settings screens below |

### Settings reused from the Health Profile app (10 of 17)

Staff names, phones and roles are managed by the hospital admin, so the Ward app leaves out the account screens (change phone, email, password, sign-in methods, privacy, download data, delete account).

| ID | Screen | In Ward app | What is on it |
|---|---|---|---|
| S1 | Settings home | ✓ | Grouped list of everything below |
| S2 | Edit personal info | Photo only | Name, photo, date of birth, sex |
| S7 | Security | ✓ | Biometric, auto-lock time, change PIN, logged-in devices with Log out |
| S8 | Language | ✓ | Bangla / English |
| S9 | Text size | ✓ | Preview at each size |
| S10 | Notification settings | ✓ | Per type; critical alerts cannot be turned off |
| S14 | Help and FAQ | ✓ | Searchable answers, short videos |
| S15 | Contact support | ✓ | Describe the problem, attach a screenshot |
| S16 | About and legal | ✓ | Terms, privacy policy, licences, app version |
| S17 | Log out | ✓ | Confirm; warns if offline actions have not synced |

---

## 5a. Miro board screen IDs (W1–W71)

The board ("App 2 Ward app: screens" frame) lists **71 screens**. Unlike the doc, it gives each settings screen its own W-number. Its columns follow the phone navigation from left to right. **Red cards (🔴) are safety-critical.**

**The project uses the PLAN ID.** The board ID is listed only so you can translate when reading the Miro board or the UI theme prompt. For example, the theme prompt's "W41 Give dose" is **W37** in PLAN numbering. When asking a designer or an AI design tool for a screen, give the screen name along with the ID so the two numberings can't be confused.

| Nav group (board) | PLAN ID (use this) | Screen | Board card text | Board ID (Miro only) |
|---|---|---|---|---|
| Before you log in · Sign-in (9) | W1 | Splash | Connects to the hospital server | W1 |
| | W2 | Language | Bangla or English | W2 |
| | W3 | Connect device | Scan hospital QR; personal or shared device | W3 |
| | W4 | Login | Phone number, invited staff only | W4 |
| | W5 | OTP | Code, resend timer | W5 |
| | W6 | Set PIN | 6-digit PIN for quick unlock | W6 |
| | W7 | Quick unlock | Shared device: tap your face, enter PIN | W7 |
| | W8 | Choose ward | Only if you work in more than one ward | W8 |
| | W9 | Forgot PIN | Reset with OTP | W9 |
| Home tab · Home (3) | W10 | Nurse home | Doses due: Overdue, Now, Next; my beds | W10 |
| | W11 | Doctor home | Waiting for my approval, new results | W11 |
| | W12 | Senior nurse home | Nurse home plus approvals | W12 |
| Home tab · Shifts (4) | W51 | Start shift | Confirm ward and my beds | W13 |
| | W52 | Handover | Auto summary; outgoing reviews, incoming accepts | W14 |
| | W53 | My shifts | Calendar of upcoming shifts | W15 |
| | W54 | Swap request | Ask a colleague; manager approves | W16 |
| Patients tab · Patient profile (11) | W13 | Patient list | By bed; filters: mine, overdue, fall risk | W17 |
| | W14 | Patient summary 🔴 | Photo, name, bed, ID, allergies, next dose | W18 |
| | W15 | Medications tab | Schedule; given, late, missed | W19 |
| | W16 | Vitals tab | Trend charts, abnormal values flagged | W20 |
| | W17 | Reports tab | Prescriptions, tests, imaging | W21 |
| | W18 | Timeline tab | Everything in this stay | W22 |
| | W19 | Notes tab | Doctor, nurse and voice notes | W23 |
| | W20 | Similar cases tab | Published cases, outcomes hidden | W24 |
| | W21 | Health record tab | Patient's own history, read-only | W25 |
| | W22 | Document viewer | Original beside extracted data | W26 |
| | W23 | Bed camera | Live view of this bed, faces blurred | W27 |
| Patients tab · Admit (9) | W24 | Admit 1: Bed | Pick a free bed or the next in queue | W28 |
| | W25 | Admit 2: Identify | Scan QR, emergency access or new patient | W29 |
| | W26 | Emergency access 🔴 | Reason required; logged; family notified | W30 |
| | W27 | Admit 3: Documents | Photograph prescriptions and reports | W31 |
| | W28 | Admit 4: Review | AI reading beside the originals | W32 |
| | W29 | Admit 5: Medicine draft | Doctor or senior nurse approves | W33 |
| | W30 | Admit 6: Consent | Camera and data consent, signature | W34 |
| | W31 | Admit done | Bed occupied, camera linked | W35 |
| | W32 | Add report | Photograph, AI reads, attach to profile | W36 |
| Patients tab · Medicines (6) | W33 | Approval queue | Medicines waiting for approval | W37 |
| | W34 | Approve medicines 🔴 | Each line beside the prescription; allergy check | W38 |
| | W35 | Medicine order | Doctor types drug, dose, route, times | W39 |
| | W36 | Stop or hold | Reason required; nurse is told | W40 |
| | W37 | Give dose 🔴 | Check patient and allergies; Given or Not given | W41 |
| | W38 | Overdue dose | How late; give now or give a reason | W42 |
| Patients tab · Vitals (2) | W39 | Record vitals | BP, pulse, temperature, SpO2, sugar | W43 |
| | W40 | Voice vitals | Spoken values shown to confirm | W44 |
| Patients tab · Discharge (4) | W47 | Discharge 1: Summary | AI draft; doctor edits and signs | W45 |
| | W48 | Discharge 2: Medicines | Take-home medicines sent to the patient app | W46 |
| | W49 | Discharge 3: Confirm | Bed turns Cleaning; manager is told | W47 |
| | W50 | Bed transfer | New bed or ward, with a reason | W48 |
| Centre button · Command (2) | W45 | Command | Type or speak, Bangla or English | W49 |
| | W46 | Confirm card | Shows what was understood; Confirm or Edit | W50 |
| Alerts tab · Alerts (4) | W41 | Alerts inbox | All alerts, open and done | W51 |
| | W42 | Fall alarm 🔴 | Full screen with sound; I am going | W52 |
| | W43 | Fall outcome | No injury, injury or false alarm | W53 |
| | W44 | Alert detail | Overdue dose or urgent result | W54 |
| Me tab · Me and settings (13) | W61 | My profile | Photo, name, role, wards | W55 |
| | W59 | Sync status | Actions waiting to sync | W56 |
| | W60 | Resolve conflict | Two versions; choose one with a reason | W57 |
| | S1 | Settings home | All settings in one list | W58 |
| | S2 (photo only) | Edit photo | Change profile photo | W59 |
| | S7 | Security | Auto-lock, change PIN, devices | W60 |
| | S8 | Language | Bangla or English | W61 |
| | S9 | Text size | Bigger or smaller text | W62 |
| | S10 | Notification settings | Safety alerts always on | W63 |
| | S14 | Help and FAQ | Answers and short videos | W64 |
| | S15 | Contact support | Describe the problem, add a screenshot | W65 |
| | S16 | About and legal | Terms, privacy, app version | W66 |
| | S17 | Log out | Warns about unsynced actions | W67 |
| Ward managers only · Manager on phone (4) | W55 | Ward overview | Free beds, open alerts, staff on duty | W68 |
| | W56 | Bed board | Bed statuses; mark ready | W69 |
| | W57 | Queue | Waiting list; review urgency requests | W70 |
| | W58 | Approve shift plan | Review and publish | W71 |

The board's grouping differs from the doc in three ways:
- **Shifts sit under the Home tab.**
- **Discharge sits under the Patients tab.**
- **Sync sits under the Me tab.**

---

## 6. States every screen needs (12)

| State | What the user sees |
|---|---|
| Loading | Skeleton of the layout (blocks in #E3E9F1), never a blank screen |
| Empty | Why it is empty and the one action to fill it |
| Error | What went wrong in plain words, Retry, and what was saved |
| Offline | Banner; actions that need internet are greyed with the reason |
| **Hospital server unreachable** | **Ward app keeps working from local data; banner says so** |
| Permission denied | Camera, microphone or notifications blocked: why it is needed, Open settings |
| No access | Role cannot see this; who to ask |
| Session locked or expired | PIN or biometric unlock, without losing unsaved input |
| **Sync conflict** | **Opens W60** |
| Free limit reached | Opens H60 (Health Profile only; not relevant to Ward) |
| Forced update | Old app version blocked until updated (needed when a safety fix ships) |
| Maintenance | Planned downtime notice with expected end time |

---

## 7. Ward notifications

| Event | Sent to | Tier |
|---|---|---|
| Fall detected | Assigned nurse; after 60 s all nurses, ward manager, duty doctor | **Critical** |
| Dose overdue | Assigned nurse, then senior nurse | High |
| Critical result or out-of-range vital | Attending doctor, assigned nurse | High |
| Medicines awaiting approval | Doctors and senior nurse on the ward | Normal |
| Bed freed, next patient ready | Ward manager | Normal |
| Patient urgency request | Ward manager | Normal |
| Handover to acknowledge | Incoming nurse | Normal |
| Shift plan published, swap request | Nurses, ward manager | Normal |
| Sync conflict | The staff member involved | Normal |

**Decision (2026-11-26): the Ward app sends no notifications to the admission desk.** The doc also lists the admission desk for "Bed freed, next patient ready". The desk doesn't use the Ward app; it works only in the Ward Dashboard's queue screens.

What the Ward app triggers in the **Health Profile app**:
- Profile opened by QR or emergency access → owner and caregivers, **High, cannot be turned off**.
- Hospital record added, discharge summary → owner and caregivers, Normal.
- Queue status, urgency request answered → owner and caregivers, Normal.

---

## 8. Key flows involving the Ward app

### Admission and first dose
1. **Nurse:** picks the bed, then scans the patient's QR, uses emergency access with a reason, or creates a new profile (W24–W26).
2. **Nurse:** photographs prescriptions and reports, then reviews the AI reading (W27, W28).
3. **Nurse:** records consent for camera monitoring and data use (W30). **This step is required in every admission**, including any demo click-through (PLAN.md's flow 1 leaves it out; this spec keeps it).
4. **Doctor or senior nurse:** approves each medicine line against the prescription image (W29, or W33 → W34).
5. **App:** approved medicines appear on the assigned nurse's dose checklist (W10).
6. **Nurse:** at the due time, opens Give dose, checks identity and the allergy strip, and taps Given. The camera's visit appears beside it (W37).

### Fall alarm
1. **Camera AI:** detects a fall at a bed.
2. **Assigned nurse:** gets the full-screen alarm with sound (W42).
3. **If not acknowledged in 60 seconds:** all nurses on duty, the ward manager and the duty doctor get it at once.
4. **First responder:** taps I'm going. Others see who is going.
5. **Responder:** records the outcome: no injury, injury (doctor notified) or false alarm (W43).
6. **Ward manager:** reviews the incident timeline and response time (Dashboard D16, D17).

### Discharge
1. **Doctor:** reviews and signs the AI-drafted discharge summary (W47).
2. **Doctor:** confirms take-home medicines. They go to the patient's Health Profile with reminders (W48).
3. **App:** stay records are added to the patient's profile automatically and the hospital's access ends (this rule is still open, see section 13).
4. **Bed:** turns Cleaning. The ward manager is told the next patient in the queue (W49).

### Waiting list to admission (Ward + Dashboard + patient app)
1. **Admission desk or ward staff:** scans the patient's QR (or enters details) and adds them to the ward queue with a priority level (D9, or W57 on phone).
2. **Patient:** sees queue status in their app and can send an urgency request with a reason (H18).
3. **Ward manager:** reviews the request, then raises priority or declines with a reason (D10 / W57).
4. **Doctor at discharge:** frees a bed. It turns Cleaning, then Ready (W49, D6 / W56).
5. **Ward manager:** confirms the top patient for the freed bed. The patient and admission desk are notified (D11).

The phone screens (W56, W57) in steps 1, 3 and 4 are added from the screen list; the doc's flow names only the Dashboard screens. The admission itself then starts at W24, which offers "the next patient from the queue for this bed".

### Workflow diagrams from the Miro board

Board colour key:
- Green: start or end.
- Cyan: a decision.
- Blue: a screen.
- **Orange: safety-critical.**
- Grey: done by the camera AI or another app.

The steps are the board's; the screen labels have been changed to PLAN numbering (the board's own ID is in brackets).

**1. Admit a patient and give the first dose**
```mermaid
flowchart TD
    classDef critical fill:#FFB575,stroke:#CA7933,color:#542700
    s([Patient arrives]) --> a["W24 Admit 1: Bed (board W28)<br/>Nurse picks the bed"]
    a --> q{"W25 Has a QR code? (board W29)"}
    q -->|Yes| b[Scan QR<br/>Profile opens]
    q -->|Unconscious| c["W26 Emergency access (board W30)<br/>Unconscious: reason, logged"]:::critical
    q -->|No profile| d[New profile<br/>No phone, no profile]
    b --> e["W27, W28 Documents (board W31, W32)<br/>Photograph, check AI reading"]
    c --> e
    d --> e
    e --> f["W30 Consent (board W34)<br/>Required step"]
    f --> g["W34 Approve medicines (board W38)<br/>Doctor or senior nurse"]:::critical
    g --> h["W10 Nurse home (board W10)<br/>Dose appears on checklist"]
    h --> i["W37 Give dose (board W41)<br/>Check patient, allergies, Given"]:::critical
    i --> e2([Dose recorded])
```

**2. Fall alarm**
```mermaid
flowchart TD
    classDef critical fill:#FFB575,stroke:#CA7933,color:#542700
    s([Camera AI detects a fall]) --> a["W42 Fall alarm (board W52)<br/>Assigned nurse, full screen"]:::critical
    a --> q1{Accepted in 60 seconds?}
    q1 -->|No| b[Everyone alerted<br/>All nurses, manager, duty doctor]:::critical
    q1 -->|Yes| c[I am going<br/>Others see who is going]
    b --> c
    c --> d["W43 Fall outcome (board W53)<br/>No injury, injury or false alarm"]
    d --> q2{Injury?}
    q2 -->|Yes| e[Doctor notified]
    q2 -->|No| f([Incident logged for the manager])
    e --> f
```

**3. Discharge**
```mermaid
flowchart TD
    s([Doctor decides to discharge]) --> a["W47 Discharge 1: Summary (board W45)<br/>Check AI draft, sign"]
    a --> b["W48 Discharge 2: Medicines (board W46)<br/>Confirm take-home medicines"]
    b --> c["W49 Discharge 3: Confirm (board W47)"]
    c --> d[Health Profile app<br/>Patient gets summary and reminders]
    d --> e([Bed turns Cleaning; next patient called])
```

**Other apps' workflows where the Ward app is a step:**

| Board workflow (app) | Steps (Ward app steps in bold) |
|---|---|
| Waiting list to bed (Dashboard) | D9 Add to queue (desk scans QR) → D8 Waiting queue → urgency request? → D10 → **Ward app: a patient is discharged** → D6 Bed board (Cleaning, then Ready) → D11 Assign bed → patient and desk notified |
| Plan the week's shifts (Dashboard) | D14 AI proposes a fair plan → any rule broken? manager drags nurses → Publish → **Ward app: nurses see W53 My shifts** (board W15) → D15 Swap requests → week covered |
| A hospital stay (Health Profile) | P48 My QR code → **Ward app: nurse scans QR and admits** → P18 Home, in hospital (ward and bed) → **Ward app: doctor discharges** → P26 Hospital stay summary added → P43 Medicines with reminders |
| Add a staff member (Admin) | A4 Invite staff (name, phone, role, wards) → **Ward app: W4, W5 login → W6 Set PIN** → working on the ward → A5 Deactivate when they leave |
| Review emergency access (Admin) | **Ward app: W26 Emergency access (board W30), reason recorded** → A10 Emergency access review → justified? Mark reviewed : Escalate (check A11 Audit log) → closed |

---

## 9. Roles and permissions (proposed default, not yet confirmed)

Defaults: interns cannot approve or stop medicines, and only doctors discharge.

| Action | Staff nurse | Senior nurse | Doctor (consultant, MO) | Intern | Ward manager | Admission desk | Hospital admin |
|---|---|---|---|---|---|---|---|
| View ward patient profiles | ✓ | ✓ | ✓ | ✓ | ✓ | Name and bed only | — |
| Admit patient, capture documents | ✓ | ✓ | ✓ | ✓ | — | — | — |
| Emergency access to a profile | — | ✓ | ✓ | — | — | — | — |
| Approve AI-read medicines | — | ✓ | ✓ | — | If senior nurse | — | — |
| Type medicine orders | — | — | ✓ | Draft, needs approval | — | — | — |
| Stop or hold a medicine | — | — | ✓ | — | — | — | — |
| Give dose, record vitals | ✓ | ✓ | ✓ | ✓ | — | — | — |
| Live camera view | ✓ | ✓ | — | — | ✓ | — | — |
| Similar cases | ✓ | ✓ | ✓ | ✓ | — | — | — |
| Discharge | — | — | ✓ | — | — | — | — |
| Bed transfer | — | ✓ | ✓ | — | ✓ | — | — |
| Add patient to queue | — | — | ✓ | — | ✓ | ✓ | — |
| Set priority, override queue | — | — | ✓ | — | ✓ | — | — |
| Plan and publish shifts | — | — | — | — | ✓ | — | — |
| Manage staff, beds, rules | — | — | — | — | — | — | ✓ |
| Audit log, emergency access review | — | — | — | — | — | — | ✓ |

The hospital's view of a patient's Health Profile: it can **view the full record until discharge** and **adds stay records**.

### Ward manager's screens in the Ward app (decision 7)

The sources list only W55–W58 for the manager. This list follows the roles table, so it gives no extra rights:

| Screens | Manager gets | Why |
|---|---|---|
| W13 Patient list, W14–W19, W21, W22 profile tabs | ✓ **read-only** (no Add vitals, no Give) | Can view profiles; can't give doses or record vitals |
| W20 Similar cases | ✗ | Roles table: no |
| W23 Bed camera | ✓ | Live camera: yes |
| W50 Bed transfer | ✓ | Bed transfer: yes |
| W33, W34 Approvals | Only with the senior-nurse flag | "If senior nurse" |
| W41 Alerts, W42 Fall alarm, W43 Fall outcome, W44 Alert detail | ✓ | Gets escalated fall alarms, so can answer and record the outcome |
| W24–W32 Admission | ✗ | Admit: no |
| W35–W40 Orders, dose, vitals | ✗ | Not allowed |
| W47–W49 Discharge | ✗ | Doctors only |
| W45, W46 Command | ✗ | Commands mostly record doses and vitals |
| W51–W54 Shifts (nurse side) | ✗ | For nurses; the manager works in W58 |
| W55–W58 Manager screens (W58 includes swap requests) | ✓ | |
| W59–W62 Sync, Me, Settings | ✓ | |

---

## 10. Admin Console settings that drive the Ward app

| Admin screen | What it controls in the Ward app |
|---|---|
| A4 Invite or edit staff | Name, phone, role, doctor tier, senior-nurse flag, wards (W4 login is for invited staff only; W8 ward choice) |
| A5 Deactivate staff | Removes access immediately; audit history kept |
| A6 Beds | Beds per ward, bed type, out of service |
| A7 Shift rules | Shift pattern and times, nurse-to-patient ratio, minimum rest |
| A8 Vitals setup | Which vitals each ward records and their normal ranges (W39 fields and flags) |
| A9 Formulary additions | Hospital drugs added to MedGuard's base list (W35 drug picker) |
| A10 Emergency access review | Review of every W26 emergency access |
| A13 Hospital settings | Consent form text (W30) |
| M6 Bed-zone mapping (MedGuard team) | Camera box per bed, linked to a bed number (W23, W31, W50) |
| M7 Server and devices | Local server, AI model versions, registered devices (W3) |
| M9 Base formulary | Bangladeshi brand names mapped to generics |

---

## 11. Visual design system (from the UI theme prompt tab)

**One theme across all four apps.** Only the layout changes per device. No app gets its own accent colour.

### Look and feel
- Light only. Calm, clean, clinical, bluish: white cards on a very light blue-grey page.
- Blue means brand and action. Every other colour means a status. Never use colour for decoration.
- Flat design: cards have a thin border and no shadow. Shadows only on floating things (sheets, menus, dialogs, sticky bars).
- No gradients, glass effects, stock photos, decorative emoji or busy illustrations. Simple blue line illustrations appear only in empty states and onboarding.
- Generous white space and big text, because users may be tired, gloved, on a small screen or in poor light.

### Colours
| Token | Hex | Use |
|---|---|---|
| primary-700 | #174C99 | Pressed buttons, text on blue tints, sidebar active text |
| primary-600 | #1D5FBF | Main buttons, links, active tab, focus ring |
| primary-100 | #D6E6FB | Selected rows/chips, active nav pill |
| primary-50 | #EAF2FD | Info banners, tinted panels, row hover, normal-range band on charts |
| page | #F5F8FC | Page background |
| surface | #FFFFFF | Cards, sheets, dialogs, bars |
| ink-900 | #0F1B2D | Main text |
| ink-700 | #475467 | Secondary text, labels |
| ink-500 | #5B6B80 | Hints, timestamps; **never for doses, names or allergies** |
| border-input | #7B8BA1 | Input/checkbox borders |
| border-subtle | #E3E9F1 | Card borders, dividers, skeletons |

| Status | Text / icon | Background | Border | Used for |
|---|---|---|---|---|
| Danger | #B42318 | #FEF3F2 | #FDA29B | Overdue, missed, allergy strip, errors, destructive buttons |
| Critical alarm | #FFFFFF on solid #B42318 | #B42318 | none | Fall alarm full screen only |
| Warning | #B54708 | #FFFAEB | #FEC84B | Due now, awaiting approval, offline banner |
| Needs check (AI) | #93370D | #FEF0C7 | #FEC84B dashed | Low-confidence AI fields, "AI read: check this" |
| Success | #067647 | #ECFDF3 | #75E0A7 | Given, confirmed, synced, verified |
| Info | #1D5FBF | #EAF2FD | #D6E6FB | Tips, next dose, neutral notices |
| Neutral | #344054 | #F2F4F7 | #E3E9F1 | Held, out of service, archived |

### Typography
- Noto Sans (English) + Noto Sans Bengali (Bangla); fallback system-ui. **Tabular figures** for doses, times, vitals and bed numbers.

| Style | English | Bangla | Weight | Use |
|---|---|---|---|---|
| Display | 28/36 | 28/40 | Bold | Home greeting, big numbers on dashboards |
| H1 | 24/32 | 24/36 | Semibold | Screen title, one per screen |
| H2 | 20/28 | 20/32 | Semibold | Section title |
| H3 | 18/26 | 18/30 | Semibold | Card title, patient name |
| Body | 16/24 | 17/28 | Regular | Default |
| Body strong | 16/24 | 17/28 | Semibold | Drug names, doses, key values |
| Small | 14/20 | 15/24 | Regular | Secondary details, desktop table cells |
| Caption | 12/16 | 13/20 | Regular | Timestamps and source labels only |

- Patient name, drug name, dose and allergies are always **≥ 16 px semibold**.
- Leave about 30% extra width for Bangla, and never go below 13 px.
- Sentence case everywhere. No ALL CAPS except IDs ("Bed 7").

### Spacing, shape, touch
- Spacing scale is 4 px based: 4, 8, 12, 16, 24, 32, 48, 64 only.
- Phone: 16 px side margins, 16 px card padding, 12 px between cards. Desktop: 12-column grid, 24 px gutters, 32 px padding, max width 1440 px.
- Radius: 8 px controls, 12 px cards, 16 px dialogs and sheet tops, fully round for chips and avatars.
- Shadows: sticky bars `0 1px 3px rgba(15,27,45,0.08)`; sheets, menus and dialogs `0 8px 24px rgba(15,27,45,0.12)`.
- Touch targets ≥ 48×48 px with 8 px gaps. **Critical buttons (Give dose, I am going) are 56 px tall.**
- Icons: Lucide outline, 1.75 stroke, 24 px (20 px in dense tables). Nav and status icons always have a text label.

### Components with Ward-specific rules
- **Buttons:**
    - Only one primary button per screen (filled #1D5FBF).
    - Destructive buttons are filled #B42318 and used only for stop, delete and discharge, always with a confirm step.
    - Height is 48 px on phone (full width in forms) and 40 px on desktop.
    - Labels are verbs ("Give dose", "Approve"), never "OK" or "Submit".
    - While loading, the spinner sits inside the button and the label stays.
- **Inputs:**
    - The label always sits above the field.
    - Fields are 48 px tall with a #7B8BA1 border. Focus is a 2 px blue border plus a ring.
    - Errors show a red border, a red icon and a message saying how to fix it.
    - Units sit inside the field on the right (mg, mmHg, °C).
- **Patient identity header:**
    - Sticky. It shows a 48 px photo, full name (H3), age and sex, a large bed chip ("Bed 7") and the patient ID.
    - The allergy strip sits directly below: red tint, warning icon, "Allergies: Penicillin, Sulfa". With no allergies, a neutral strip says "No known allergies". It is never blank.
- **Status chips:** pill shape, tint background, icon plus word. The set is Overdue, Due now, Next, Given, Missed, Held, Awaiting approval, Offline, Verified.
- **Dose row (W10):** time, drug, dose and route ("Insulin 10 units SC"), bed and patient name, status chip, Give button. **Overdue rows always sort to the top.**
- **Alerts:**
    1. **Critical (fall only):** full-screen takeover in solid #B42318 with white text.
        - 32 px title ("Fall: Bed 7"), patient name, time, blurred snapshot.
        - Buttons, following PLAN.md W42: **I am going** (56 px, white with red text), **Resolved** and **False alarm**. (The theme prompt shows only two buttons, I am going and False alarm; the decision is to follow PLAN.)
        - Escalation countdown on screen.
        - Repeating sound plus vibration. It still works with sound off.
    2. **High:** banner under the top bar with an icon and one action. It stays until someone acts. Sound once.
    3. **Normal:** badge on Alerts plus an inbox item. No sound.
- **Toasts:** only for confirmations ("Dose saved"). They disappear after 4 s and are never used for errors that need action.
- **Offline banner:** under the top bar, warning tint, "Offline. 3 actions waiting to sync". It turns green with "All synced" for 3 s when back online.
- **AI-read content:**
    - Each AI-extracted field shows an amber "AI read: check this" tag until confirmed.
    - Low-confidence fields get an amber background, a dashed border and a warning icon.
    - "View original" opens the photo beside the fields.
    - After confirmation the tag becomes a source label: "Confirmed by Nurse Rina, 8:05 AM".
- **Source label:** caption size with an icon, for example "Added by Dr. Karim, Dhaka Medical".
- **Confirm dialogs:** the title names the action ("Stop insulin?") and the body says the consequence. A reason field appears when needed. Cancel is on the left, the action on the right.
- **Bottom sheets (phone):** for quick actions like Give dose, with a grab handle and the main button at the bottom within thumb reach.
- **Charts (vitals):** line charts with the normal range as a primary-50 band. Out-of-range points are red with their value written beside them. Axis labels are 14 px ink-700.

### Words, accessibility, motion
- Staff tone: clinical, precise, as short as possible. Both languages complete, with no text inside images.
- Dates look like "25 Nov 2026". Times are 12-hour with AM/PM (team to confirm).
- **Until open item 1 is decided, show doses, vitals and times in English digits, even in Bangla mode.**
- Error messages say what happened and what to do next.
- WCAG 2.2 AA: 4.5:1 for text, 3:1 for icons, borders and large text. Text scales to 200% without breaking layouts. Every control has a screen-reader label. Focus is always visible.
- Alarms use sound, vibration and visuals together. Respect "reduce motion". Nothing flashes more than 3 times per second.
- Motion: 150–200 ms ease-out for small changes, 250 ms for sheets and dialogs. No decorative animation. The fall alarm icon may pulse once per second.

### Design tokens
```css
:root {
  --primary-700: #174C99;
  --primary-600: #1D5FBF;
  --primary-100: #D6E6FB;
  --primary-50:  #EAF2FD;
  --page: #F5F8FC;
  --surface: #FFFFFF;
  --ink-900: #0F1B2D;
  --ink-700: #475467;
  --ink-500: #5B6B80;
  --border-input: #7B8BA1;
  --border-subtle: #E3E9F1;
  --danger-text: #B42318;  --danger-bg: #FEF3F2;  --danger-border: #FDA29B;
  --warning-text: #B54708; --warning-bg: #FFFAEB; --warning-border: #FEC84B;
  --check-text: #93370D;   --check-bg: #FEF0C7;
  --success-text: #067647; --success-bg: #ECFDF3; --success-border: #75E0A7;
  --neutral-text: #344054; --neutral-bg: #F2F4F7;
  --font: 'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif;
  --radius-control: 8px;
  --radius-card: 12px;
  --radius-sheet: 16px;
  --shadow-bar: 0 1px 3px rgba(15,27,45,0.08);
  --shadow-float: 0 8px 24px rgba(15,27,45,0.12);
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s6: 24px; --s8: 32px; --s12: 48px; --s16: 64px;
}
```

---

## 12. Hand-over checklist per screen

- [ ] Same theme as the other three apps: light, blue only for brand and actions
- [ ] Every status has colour, icon and word
- [ ] Text passes contrast; nothing important under 16 px
- [ ] Touch targets at least 48 px
- [ ] Patient identity and allergy strip on every patient screen (Ward app)
- [ ] AI-read fields marked until confirmed
- [ ] Works in Bangla (longer text) and English
- [ ] Loading, empty, error and offline states designed
- [ ] Only one primary button on the screen

The list above is the theme prompt's checklist, word for word. Two Ward-specific checks come from other sections: critical buttons are 56 px tall (section 11), and the server-unreachable and session-locked states (section 6).

---

## 13. Open items that affect the Ward app

From the doc's 12 open items. The Miro board's Open questions table has the same 12, **all still Status: Open** as of 2026-11-26. The ones that touch the Ward app are below. The board marks 1, 2, 3, 4 and 6 (bed labels) as safety-critical.

- [ ] **Numbers in Bangla mode:** Bangla digits (১০ মিগ্রা) or always English digits (10 mg) for doses and vitals? (English digits until decided.)
- [ ] **Roles:** confirm the proposed default (interns cannot approve or stop medicines; only doctors and senior nurses use emergency access; doctors do not see the live camera).
- [ ] **Emergency access:** is one staff member's reason enough, or must a second staff member confirm? (Affects W26.)
- [ ] **Drug safety checks:** besides allergy conflicts, check drug interactions and duplicate drugs? This needs a drug database. (Affects W34, W35.)
- [ ] **New patient with no phone:** how do they get their Health Profile later (printed QR card at discharge, SMS link to a relative)? (Affects W25, W47–W49.)
- [ ] **Bed labels:** print a QR label or wristband per patient so nurses scan before giving a dose? (Would add a scan step to W37.)
- [ ] **QR access length:** how long a scanned QR gives the hospital access (until discharge?).
- [ ] **Queue ranking:** how much weight a patient's urgency request carries next to emergency level, hours waiting and booking time. (Affects W57.)
- [ ] **Account deletion:** do hospitals keep their own copy of a stay's records after a user deletes theirs?

---

## 14. Inconsistencies to resolve

### Decided (2026-11-26)

Where the sources or PLAN.md disagreed, this file now follows these decisions:

| # | Disagreement | Decision |
|---|---|---|
| 1 | **Screen numbering:** the doc and PLAN.md use W1–W62 + S-numbers; the Miro board and theme prompt use W1–W71 (for example, Give dose is W37 in PLAN, W41 on the board) | **Follow PLAN.md's numbering.** Board IDs appear only in section 5a and in brackets in the board diagrams, for translation. This also settles the screen count: 61 main + 10 reused settings screens (W62 Settings is the entry point to the 10; the board numbers them W58–W67). |
| 2 | **Consent in admission:** PLAN.md's click-through flow 1 skips W30 Consent; both sources include it | **Consent (W30) is a required step** in every admission flow (section 8). |
| 3 | **"Bed freed" notification:** the doc sends it to the ward manager and admission desk | **No Ward app notification to the admission desk**, ward manager only (section 7). |
| 4 | **Fall alarm buttons:** PLAN.md and the doc list I am going / Resolved / False alarm; the theme prompt shows two buttons; the board card shows only I am going | **Follow PLAN.md:** I am going (56 px), Resolved, False alarm (sections 5 and 11). The outcome is still recorded on W43. |
| 5 | **Intern:** PLAN.md's header said "doctors (consultant, MO, intern)" | **Intern is a separate role** for permissions, with fewer rights (sections 1 and 9). In the data an intern is role Doctor + tier Intern (Admin A4), so `can()` checks the tier as well as the role. |
| 6 | **Intern's home screen:** the sources have only three homes (W10, W11, W12) and don't say which one an intern sees | **W11 Doctor home with "Needs your approval" replaced by "My drafts" and "Doses due on my patients" added** (section 5B). No new screen. |
| 7 | **Ward manager's screens:** the sources list only W55–W58; swap approvals exist only on the Dashboard (D15) | **Screens follow the roles table** (section 9), with read-only profiles, camera, transfer and alerts. **W58 gains a Swap requests list** so swaps can be approved from the phone. No new screen. |
| 8 | **Manager menu on phone:** the doc names Overview, Queue and Shifts only under tablet/PC | **Also on phone:** the manager's bar is Overview · Patients · Queue · Alerts · Me (no Command), with Bed board and Shift plan as cards on Overview (section 4). Tablet/PC keeps the sidebar as drawn in PLAN.md. |

Decisions 6–8 are proposals you approved on 2026-11-26. They are not in the doc or the Miro board, so tell the designers and the doc owner.

### Still open

Nothing from this list. The source open questions in section 13 are still undecided.
