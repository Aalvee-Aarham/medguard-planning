<div align="center">

<img src="docs/screens/hero.jpg" alt="MedGuard Ward: nurse home on a station PC, the Give dose sheet and the fall alarm on phones" width="100%">

<br><br>

![React](https://img.shields.io/badge/React-19-1D5FBF?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-174C99?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-1D5FBF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-174C99?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-067647?style=for-the-badge&logo=pwa&logoColor=white)
![Bangla and English](https://img.shields.io/badge/বাংলা-English-067647?style=for-the-badge)

**One app for the whole ward, on a nurse's phone, a shared tablet and the station PC.**

[Quick start](#-quick-start) · [Screens](#-screens) · [How it works](#-how-it-works) · [Safety rules](#-safety-rules) · [Roles](#-who-can-do-what) · [Code map](#-code-map)

</div>

> [!NOTE]
> This is a **frontend build on mock data**. The hospital server, cameras, fall detection, AI reading, SMS codes and sync are all simulated in the browser. No real patient data is used, and it is not a certified medical device.

---

## ✨ What it does

| | Feature | In one line |
|:-:|---|---|
| 💊 | **Dose checklist** | Overdue → Now → Next. Give a dose in two taps, with identity and allergies on top |
| 🚨 | **Fall alarm** | Full screen to the assigned nurse. After 60 seconds, everyone |
| 📷 | **Admission** | Scan the patient's QR, photograph the prescription, review the AI reading, record consent |
| 🎙️ | **Command** | Type or say `Bed 7 BP 120 by 80` in Bangla or English, check it, confirm |
| 🩺 | **Patient profile** | Summary, medicines, vitals, reports, timeline, notes, similar cases, health record |
| 🔁 | **Shifts and handover** | Automatic handover summary, shift calendar, swap requests |
| 🛏️ | **Discharge and beds** | Drafted summary, take-home sheet in Bangla, bed board, queue, transfers |
| 📡 | **Offline** | Actions queue on the device. A person resolves conflicts; nothing is silently overwritten |

**61 main screens + 10 settings screens**, three layouts, two languages.

---

## 📱 Screens

### In the pocket

<img src="docs/screens/phones.jpg" alt="Five phone screens: dose checklist, give dose, fall alarm, command confirmation, and the app in Bangla" width="100%">

### Nurse and doctor, on the station PC

<table>
<tr>
<td width="50%"><img src="docs/screens/desk-home-nurse.png" alt="Nurse home"><p align="center"><b>Nurse home</b><br>Urgent alert, shift timeline, doses and bed map</p></td>
<td width="50%"><img src="docs/screens/desk-home-doctor.png" alt="Doctor home"><p align="center"><b>Doctor home</b><br>Rounds, new results and approvals waiting</p></td>
</tr>
<tr>
<td><img src="docs/screens/desk-patient.png" alt="Patient summary"><p align="center"><b>Patient summary</b><br>Name, bed and allergy strip stay on top</p></td>
<td><img src="docs/screens/desk-vitals.png" alt="Vitals charts"><p align="center"><b>Vitals</b><br>Normal band, out-of-range points in red</p></td>
</tr>
<tr>
<td><img src="docs/screens/desk-meds.png" alt="Medication schedule"><p align="center"><b>Medications</b><br>Today's schedule, with items awaiting approval marked</p></td>
<td><img src="docs/screens/desk-approve.png" alt="Approve medicines beside the original prescription"><p align="center"><b>Approve medicines</b><br>Each AI-read line beside the original</p></td>
</tr>
<tr>
<td><img src="docs/screens/desk-command.png" alt="Command confirmation card"><p align="center"><b>Command</b><br>Nothing is saved until you confirm</p></td>
<td><img src="docs/screens/desk-camera.png" alt="Ward cameras with blurred faces"><p align="center"><b>Ward cameras</b><br>Bed numbers only, faces blurred</p></td>
</tr>
</table>

<details>
<summary><b>🧭 Ward manager and shifts</b></summary>
<br>

| Ward overview | Bed board |
|:-:|:-:|
| <img src="docs/screens/desk-manager.png" alt="Ward overview"> | <img src="docs/screens/desk-beds.png" alt="Bed board"> |
| **Admission queue** | **My shifts** |
| <img src="docs/screens/desk-queue.png" alt="Admission queue"> | <img src="docs/screens/desk-shifts.png" alt="My shifts"> |

</details>

<details>
<summary><b>🔐 Sign-in, shared device lock, patient list and alerts</b></summary>
<br>

| Sign in | Shared device lock | Patients | Alerts |
|:-:|:-:|:-:|:-:|
| <img src="docs/screens/m-login.png" alt="Sign in"> | <img src="docs/screens/m-lock.png" alt="Switch user"> | <img src="docs/screens/m-patients.png" alt="Patient list"> | <img src="docs/screens/m-alerts.png" alt="Alerts inbox"> |

</details>

---

## 🔄 How it works

### Where the Ward app sits

```mermaid
flowchart LR
  HP["📱 Health Profile<br/>patients and families"]
  CAM["🎥 Ward cameras"]
  W(["🏥 Ward app"])
  D["📊 Ward Dashboard"]
  A["⚙️ Admin Console"]

  HP -- "QR or emergency access" --> W
  W -- "stay records, take-home medicines" --> HP
  CAM -- "fall alarms, bed visits" --> W
  W <-- "beds, queue, shifts, approvals" --> D
  A -- "staff, beds, formulary, rules" --> W

  classDef app fill:#EAF2FD,stroke:#1D5FBF,color:#0F1B2D
  classDef me fill:#1D5FBF,stroke:#174C99,color:#ffffff
  class HP,CAM,D,A app
  class W me
```

<sub>All links are mocked in this build.</sub>

### 🚨 Fall alarm

```mermaid
sequenceDiagram
  autonumber
  participant C as 🎥 Camera
  participant N as 👩‍⚕️ Assigned nurse
  participant E as 👥 Escalation group
  participant D as 🩺 Doctors

  C->>N: Fall: Bed 7 (full screen, sound, vibration)
  alt Nurse taps "I am going" within 60 s
    N->>N: Goes to the bed
  else No answer for 60 s
    C->>E: All nurses, ward manager, duty doctor
    E->>E: First "I am going" wins, others see who
  end
  Note over N,E: The responder records: no injury, injury or false alarm
  opt Injury
    E->>D: Attending and duty doctor notified
  end
```

### 💊 From prescription to given dose

```mermaid
flowchart TD
  P["📷 Photo of prescription"] --> AI["🤖 AI reading"]
  AI --> R{"Staff check<br/>every field"}
  R --> AP{"Doctor or senior nurse<br/>approves each line"}
  ORD["🩺 Doctor's own order"] --> DUE
  AP -- reject --> X["❌ Never scheduled"]
  AP -- approve --> DUE["🕐 On the dose list"]
  DUE --> G["✅ Given"]
  DUE --> L["⏰ Given late"]
  DUE --> NG["🚫 Not given + reason"]
  DUE --> H["⏸️ Held or stopped by doctor"]

  classDef gate fill:#FEF0C7,stroke:#B54708,color:#0F1B2D
  classDef ok fill:#ECFDF3,stroke:#067647,color:#0F1B2D
  classDef no fill:#FEF3F2,stroke:#B42318,color:#0F1B2D
  class R,AP gate
  class DUE,G ok
  class X,NG no
```

### 🛏️ A patient's stay

**Coming in**

```mermaid
flowchart LR
  B["🛏️ Free bed"] --> I["🪪 Identify"] --> DOC["📷 Documents"] --> M["💊 Medicines"] --> C["✍️ Consent"] --> IN(["Admitted"])
```

**Going home**

```mermaid
flowchart LR
  S["📝 Sign summary"] --> TH["💊 Take-home list"] --> OUT(["Discharged"]) --> CL["🧹 Cleaning"] --> RD["✅ Bed ready"]
```

### 📡 Offline and sync

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Synced
  Synced --> Offline: network or server lost
  Offline --> Offline: actions queued
  Offline --> Replaying: connection returns
  Replaying --> Synced: no clash
  Replaying --> Conflict: dose marked twice
  Conflict --> Synced: a person picks one and gives a reason
```

---

## 🛡️ Safety rules

| Rule | How the app keeps it |
|---|---|
| **Right patient** | Name, bed and ID header on patient screens, dose sheets and confirm cards |
| **Allergies are never blank** | Shows the allergy, "No known allergies", or that none are recorded yet |
| **Allergy clash is blocked** | Penicillin, sulfa and aspirin groups, plus name matches. Approve or Give stays locked until acknowledged |
| **AI drafts, people decide** | An AI-read medicine cannot reach the dose list without approval |
| **Recorded doses stand** | Giving a dose again never overwrites the record; a sync clash is settled by a person |
| **Voice is checked** | Every command ends in a confirm card |
| **Honest camera wording** | "Visit seen by camera", never "dose verified" |
| **Shared devices** | Auto-lock after 2 min (5 min personal). 3 wrong PINs block the PIN until a phone code resets it |
| **Instant where it counts** | Give dose, alarms, the allergy strip and confirm dialogs never animate |

<sub>These are interface rules running in the browser on mock data. A real deployment must enforce them on the server too.</sub>

---

## 👥 Who can do what

| | Staff nurse | Senior nurse | Doctor | Intern | Manager | Desk |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Give doses, record vitals, commands | ✅ | ✅ | ✅ | ✅ | | |
| Admit a patient | ✅ | ✅ | ✅ | ✅ | | |
| Emergency access | | ✅ | ✅ | | | |
| Approve medicines | | ✅ | ✅ | | ➕ | |
| Order medicines | | | ✅ | draft | | |
| Stop or hold, discharge | | | ✅ | | | |
| Transfer a bed | | ✅ | ✅ | | ✅ | |
| Bed cameras | ✅ | ✅ | | | ✅ | |
| Add to queue | | | ✅ | | ✅ | ✅ |
| Set queue priority | | | ✅ | | ✅ | |
| Plan shifts | | | | | ✅ | |

<sub>➕ only when the manager also holds the senior-nurse flag. Source of truth: [`src/lib/perms.ts`](src/lib/perms.ts).</sub>

---

## 🚀 Quick start

```bash
cd medguard-ward
npm install
npm run dev
```

On first run: choose a language, enter the hospital code `SHANTI-01` on the connect screen, then sign in.

| Sign in as | Phone | Try |
|---|---|---|
| 👩‍⚕️ Nurse Rina | `01711000001` | Dose checklist, command, fall alarm |
| 👩‍⚕️ Sister Shahana | `01711000005` | Approvals, emergency access |
| 🩺 Dr. Karim | `01711000006` | Orders, approvals, discharge |
| 🎓 Dr. Tanvir (intern) | `01711000008` | Draft orders |
| 📋 Habib Rahman (manager) | `01711000009` | Overview, beds, queue, shift plan |
| 🛎️ Salma Khatun (desk) | `01711000010` | Queue |

**Code and PIN:** `123456`

### 🧪 Dev panel

In `npm run dev`, the **Dev** button switches user, simulates a fall, skips 60 seconds, creates overdue doses and critical results, goes offline, arms a sync conflict and resets the data. On a deployed demo, add `?dev` to the URL once.

### ✅ Checks

```bash
npm run check             # parser, allergy check, roles, approval gate, no overwrite, fall escalation, conflicts
npm run i18n -- --strict  # Bangla complete, placeholders intact
npm run build             # type check, production build, PWA
```

---

## 🗂️ Code map

```mermaid
flowchart TD
  UI["screens/<br/>one folder per flow"] --> CMP["components/<br/>shared UI"]
  UI --> ST["state/<br/>store, actions, selectors"]
  APP["app/<br/>routes, shell, gates, fall alarm"] --> UI
  APP --> ST
  ST --> LIB["lib/<br/>clinical rules, parser, permissions"]
  ST --> MOCK["mock/<br/>Shanti Hospital data"]
  UI --> I18N["i18n/<br/>en + bn"]
```

| Path | What lives there |
|---|---|
| [`src/app`](src/app) | Routes, sidebar and bottom bar, auto-lock, fall alarm |
| [`src/screens`](src/screens) | Auth, home, patients, admit, meds, vitals, alerts, command, discharge, shifts, manager, sync, me |
| [`src/state`](src/state) | Store saved in `localStorage`; every write is audited and queued when offline |
| [`src/lib`](src/lib) | Dose groups, schedules, drug safety, command parser, roles |
| [`scripts/selfcheck.ts`](scripts/selfcheck.ts) | Tests for the safety-critical logic |

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · Recharts · GSAP · Lucide · vite-plugin-pwa

---

## 📚 More reading

[Build plan](PLAN.md) · [UI/UX spec](WARD_APP_UIUX.md) · [UI ideas](UI_IDEAS.md) · [AI build log](AI_LOG.md) · [All four MedGuard apps](../README.md)

<div align="center">
<br>
<sub>🏥 Shanti Hospital, Neuro Ward B, and every person in these screenshots are fictional demo data.</sub>
</div>
