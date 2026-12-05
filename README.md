<div align="center">

<a href="https://isratarna.github.io/medguard-ai/"><img src="docs/readme/banner.svg" alt="MedGuard AI: Connecting bedside safety to human care." width="100%"></a>

[![Live demo](https://img.shields.io/badge/▶_live_demo-isratarna.github.io%2Fmedguard--ai-1D5FBF?style=for-the-badge)](https://isratarna.github.io/medguard-ai/)
[![Miro](https://img.shields.io/badge/Miro-every_screen_planned-FFD02F?style=for-the-badge&logo=miro&logoColor=black)](https://miro.com/app/board/uXjVEJmlPzs=/)
[![Proposal](https://img.shields.io/badge/proposal-PDF-B42318?style=for-the-badge)](MedGuardAI_Proposal.pdf)
[![Knowledge graph](https://img.shields.io/badge/knowledge_graph-2,116_nodes-8DB4F5?style=for-the-badge)](#knowledge-graph)

![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06b6d4?logo=tailwindcss&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88ce02?logo=greensock&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline_ready-5a0fc8?logo=pwa&logoColor=white)
![Bangla](https://img.shields.io/badge/বাংলা_+_English-006a4e)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222?logo=githubpages&logoColor=white)

[Care loop](#care-loop) · [The apps](#apps) · [Try it](#try-it) · [Architecture](#architecture) · [Knowledge graph](#knowledge-graph) · [Safety](#safety) · [Run it](#run-it) · [Links](#links)

<br>

<a href="https://isratarna.github.io/medguard-ai/"><img src="docs/readme/demo-portal.webp" alt="Scrolling through the MedGuard landing portal: hero, the care loop story, the four apps and the safety section" width="100%"></a>

<sub>The landing portal, recorded from the live site.</sub>

</div>

<br>

## ⚡ By the numbers

<img src="docs/readme/stats.svg" alt="5 apps, 202 screens in the plans, 46k lines of TypeScript, 3.4k strings in Bangla, 7 roles, 0 backend servers" width="100%">

A ward at 3:45 AM runs on memory, paper and phone calls. A dose is missed, a fall goes unseen, an allergy sits in a file nobody opened, and the patient's history arrives in a plastic folder.

**MedGuard AI** gives every patient **one health record that follows them from home to the hospital bed and back**. Nurses get a dose checklist and a fall alarm, the ward manager gets a live control room, and the hospital gets the controls. Everything runs in Bangla and English.

<img src="docs/readme/divider.svg" alt="" width="100%">

<a id="care-loop"></a>

## 🔄 The care loop

<img src="docs/readme/care-loop.svg" alt="The care loop: snap it at home, one scan at admission, safe at the bedside, seen when she falls, the control room, home with a plan" width="100%">

Follow **Rahima, 62**, through the system. Her son photographs her prescriptions at home and the AI reads them. At admission a single QR scan brings her allergies and medicines to the bed. At night the nurse sees exactly which dose is due, and if Rahima gets up and falls, the camera raises the alarm. The ward manager watches beds, the queue and cameras live. When she goes home, the discharge summary lands back in her record.

<br>

<a id="apps"></a>

## ✨ Four apps, one patient

### 🩺 MedGuard Ward: the nurse's working tool

<img src="docs/readme/demo-ward.gif" alt="Ward app: nurse home with an overdue dose, the shift timeline, the patient list sorted by urgency, and the overdue dose sheet with Give now" width="100%">

- **Overdue · Now · Next.** Every dose of the shift on one timeline. *Give* takes two taps, and a missed dose needs a reason (refused, nil by mouth, out of stock, vomiting, held by doctor).
- **AI-read prescriptions, human-approved.** Photograph the prescription, the AI drafts the schedule, and **a doctor or senior nurse approves it**.
- **Fall alarm.** Full-screen to the assigned nurse, then to everyone after 60 seconds.
- **Voice command.** Say *"বেড ৭ বিপি ১২০ বাই ৮০"* or *"Bed 7 BP 120 by 80"*. A confirm card appears and nothing is saved until you tap.
- **One app, three layouts:** a nurse's phone, a shared ward tablet, the nurse-station PC. It keeps working when the Wi-Fi drops.

<sub>61 main screens + 10 settings screens · [plan](medguard-ward/PLAN.md) · [open it live](https://isratarna.github.io/medguard-ai/ward/)</sub>

<br>

### 🖥 Ward Dashboard: the manager's control room

<img src="docs/readme/demo-dashboard.gif" alt="Ward Dashboard: overview, the camera wall, the bed board and the waiting queue ranked by score" width="100%">

- **Overview:** beds occupied, open alerts, doses on time and staff on duty, with the next bed ready to assign.
- **Camera wall:** every feed with AI boxes and bed IDs, and **faces blurred**.
- **Bed board and waiting queue:** the queue is ranked by emergency level, hours waiting and booking order, with a *Why here?* for every rank. An urgency request from a family adds no points, so the manager decides.
- Staff, shifts with minimum-rest checks, incidents and reports.

<sub>21 screens · [plan](medguard-ward-dashboard/PLAN.md) · [open it live](https://isratarna.github.io/medguard-ai/dashboard/)</sub>

<br>

### 🧑‍⚕️ Health Profile: the patient's own record

<table>
<tr>
<td width="36%" align="center"><img src="docs/readme/demo-profile.gif" alt="Health Profile on a phone: the caregiver home, the next dose, and a 3D body map you can turn" width="100%"></td>
<td width="64%" valign="top">

- **Upload anything:** camera (many pages), gallery, PDF, or type it in. The AI reads it, **you confirm every line**, and the profile builds itself.
- **A 3D body map** built with Three.js. Drag to turn it; markers sit on each body system that has records.
- **Trends that explain themselves:** blood pressure out of range, shown against the normal band.
- **My QR** for admission, dose reminders with *Taken* and *Snooze*, family profiles, and *Ask AI* about your own record.
- Free and Premium plans. Phone PWA, works offline.

<sub>68 main screens + 17 settings screens · [plan](medguard-health-profile/PLAN.md) · [open it live](https://isratarna.github.io/medguard-ai/profile/)</sub>

</td>
</tr>
</table>

### ⚙️ Admin Console: setup and control

<img src="docs/readme/demo-admin.gif" alt="Admin Console: hospital overview with pending emergency-access reviews, the beds table, the staff directory and the audit log" width="100%">

- **Hospital admin:** wards, beds, staff and invites, shift rules, vital-sign ranges, drug formulary and subscription.
- **Safety review:** every emergency access to a patient's record waits for an admin to review it.
- **Audit log** of every change, with CSV export. Two-step login.
- **MedGuard team area:** hospital onboarding, cameras and infrastructure. Your login decides which area you land in, and you never see the other.

<sub>25 screens (13 hospital + 12 MedGuard team) · [plan](medguard-admin-console/PLAN.md) · [open it live](https://isratarna.github.io/medguard-ai/admin/)</sub>

<img src="docs/readme/divider.svg" alt="" width="100%">

<a id="try-it"></a>

## 🚀 Try it live

> **[isratarna.github.io/medguard-ai](https://isratarna.github.io/medguard-ai/)** → **Try a demo** → pick a person in the *Quick demo launcher*. One click signs you straight into the right app.

| Person | Role | Lands in |
|---|---|---|
| **Nurse Rina Akter** | Staff nurse · Neuro Ward B | 🩺 [Ward](https://isratarna.github.io/medguard-ai/ward/) |
| **Sister Shahana Parvin** | Senior nurse · approvals & emergency | 🩺 [Ward](https://isratarna.github.io/medguard-ai/ward/) |
| **Dr. Karim Hossain** | Consultant · ward & private chamber | 🩺 [Ward](https://isratarna.github.io/medguard-ai/ward/) |
| **Arif Hasan & Rahima Begum** | Patient & family caregiver | 🧑‍⚕️ [Health Profile](https://isratarna.github.io/medguard-ai/profile/) |
| **Habib Rahman** | Ward manager · control room | 🖥 [Dashboard](https://isratarna.github.io/medguard-ai/dashboard/) |
| **Salma Khatun** | Admission desk · waiting queue | 🖥 [Dashboard](https://isratarna.github.io/medguard-ai/dashboard/) |
| **Farhana Haque** | Hospital admin · Shanti Hospital | ⚙️ [Admin](https://isratarna.github.io/medguard-ai/admin/) |
| **Sabbir Ahmed** | MedGuard team · ops & cameras | ⚙️ [Admin](https://isratarna.github.io/medguard-ai/admin/) |

> [!TIP]
> **Open two apps side by side.** They share one live record in your browser, so an action in one shows up in the other: admit a patient in the Ward and the Dashboard's bed map changes. Every person, patient and hospital in the demo is made up.

<details>
<summary><b>🖼 More screens</b></summary>
<br>

<table>
<tr>
<td align="center" width="50%"><img src="docs/readme/shot-dashboard.webp" alt="Ward Dashboard overview"><br><sub><b>Dashboard</b> overview</sub></td>
<td align="center" width="50%"><img src="docs/readme/shot-ward.webp" alt="Ward app home"><br><sub><b>Ward</b> nurse home</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/readme/shot-profile.webp" alt="Health Profile home"><br><sub><b>Health Profile</b> home</sub></td>
<td align="center"><img src="docs/readme/shot-admin.webp" alt="Admin Console overview"><br><sub><b>Admin Console</b> overview</sub></td>
</tr>
</table>

<img src="medguard-ward/docs/screens/hero.jpg" alt="Ward app across devices" width="100%">

<img src="medguard-ward/docs/screens/phones.jpg" alt="Ward app on phones" width="100%">

| | |
|---|---|
| ![Nurse home](medguard-ward/docs/screens/desk-home-nurse.png)<br>**Nurse home** | ![Doctor home](medguard-ward/docs/screens/desk-home-doctor.png)<br>**Doctor home** |
| ![Patient](medguard-ward/docs/screens/desk-patient.png)<br>**Patient profile** | ![Vitals](medguard-ward/docs/screens/desk-vitals.png)<br>**Vitals** |
| ![Medicines](medguard-ward/docs/screens/desk-meds.png)<br>**Medicines** | ![Approve](medguard-ward/docs/screens/desk-approve.png)<br>**AI schedule approval** |
| ![Command](medguard-ward/docs/screens/desk-command.png)<br>**Voice command** | ![Camera](medguard-ward/docs/screens/desk-camera.png)<br>**Camera view** |
| ![Beds](medguard-ward/docs/screens/desk-beds.png)<br>**Bed board** | ![Queue](medguard-ward/docs/screens/desk-queue.png)<br>**Admission queue** |
| ![Shifts](medguard-ward/docs/screens/desk-shifts.png)<br>**Shifts** | ![Manager](medguard-ward/docs/screens/desk-manager.png)<br>**Manager view** |

<p align="center">
<img src="medguard-ward/docs/screens/m-login.png" width="23%" alt="Phone sign-in">
<img src="medguard-ward/docs/screens/m-lock.png" width="23%" alt="Phone lock screen">
<img src="medguard-ward/docs/screens/m-patients.png" width="23%" alt="Phone patient list">
<img src="medguard-ward/docs/screens/m-alerts.png" width="23%" alt="Phone alerts">
</p>

</details>

<br>

<a id="architecture"></a>

## 🏗️ How it fits together

Five independent Vite apps are built into **one static site** and tied together by a small shared package. That package acts as a client-side platform: one sign-in, one language setting, and one live record shared between tabs. There is no backend yet; the typed shared record is the contract a real API will replace.

```mermaid
flowchart TB
    subgraph People["👥 People"]
        direction LR
        PT["🧑 Patient & family"]
        NS["🩺 Nurse · Doctor"]
        MG["🖥 Manager · Desk"]
        AD["⚙️ Hospital admin · MedGuard team"]
    end

    subgraph Site["🌍 One static site · GitHub Pages"]
        PO["🌐 Portal  /<br/>sign-in · demo launcher"]
        HP["🧑‍⚕️ Health Profile  /profile"]
        WA["🩺 Ward  /ward"]
        DB["🖥 Dashboard  /dashboard"]
        AC["⚙️ Admin  /admin"]
    end

    subgraph Shared["📦 packages/shared"]
        AU["auth.ts<br/>role → app access"]
        BU["bus.ts<br/>PlatformDB + BroadcastChannel"]
        PR["prefs.ts<br/>language · text size"]
    end

    ST[("💾 localStorage")]

    People --> PO
    PO -->|"role-checked launch"| HP & WA & DB & AC
    PO --- AU
    HP & WA & DB & AC <-->|"publish · subscribe"| BU
    HP & WA & DB & AC --- PR
    BU <--> ST
```

### Who can open what

One central sign-in decides where each person goes. The map lives in [`packages/shared/src/auth.ts`](packages/shared/src/auth.ts).

```mermaid
flowchart LR
    patient["🧑 patient"] --> profile(["Health Profile"])
    nurse["🩺 nurse"] --> ward(["Ward"])
    doctor["👨‍⚕️ doctor"] --> ward
    manager["📋 manager"] --> dashboard(["Ward Dashboard"]) & ward
    desk["🛎 admission desk"] --> dashboard
    hadmin["🏥 hospital admin"] --> admin(["Admin Console"]) & dashboard
    team["🛡 MedGuard team"] --> admin & dashboard & ward & profile
```

### One patient moving through four apps

```mermaid
sequenceDiagram
    autonumber
    actor Fam as 🧑 Family
    participant HP as Health Profile
    participant Bus as 📦 shared bus
    participant W as Ward
    participant D as Dashboard
    actor Mgr as 🖥 Manager

    Fam->>HP: Show My QR
    HP->>Bus: QR token with allergies, expires soon
    W->>Bus: Nurse scans QR, admission recorded
    Bus-->>D: bed map updates live
    Fam->>HP: Ask for urgent admission
    HP->>Bus: urgency request on the queue entry
    Bus-->>D: request appears in the queue
    Mgr->>D: Raise priority and answer
    D->>Bus: override + answer
    Bus-->>HP: family sees the answer
    Note over W,D: Falls and discharge summaries travel the same way
```

<details>
<summary><b>📦 What travels through the shared bus</b></summary>
<br>

Typed in [`packages/shared/src/bus.ts`](packages/shared/src/bus.ts). It is the one contract all four apps agree on.

```mermaid
classDiagram
    class PlatformDB {
        beds
        queue
        qrTokens
        emergencies
        accessLog
        discharges
        falls
        admissions
        staff
        drugs
        vitalRanges
        audit
    }
    PlatformDB o-- SharedBedState
    PlatformDB o-- SharedQueueEntry
    PlatformDB o-- SharedQrToken
    PlatformDB o-- SharedFallEvent
    PlatformDB o-- SharedEmergencyEvent
    PlatformDB o-- SharedDischargeRecord
    PlatformDB o-- SharedAuditEvent
```

</details>

### Ship it

```mermaid
flowchart LR
    A["5 Vite apps"] --> B["npm run build<br/>scripts/build-platform.mjs"]
    B --> C["dist/<br/>/ · /profile · /ward · /dashboard · /admin"]
    C --> D["GitHub Pages<br/>isratarna/medguard-ai"]
```

Every app builds on its own, and [`build-platform.mjs`](scripts/build-platform.mjs) assembles them under one origin. Sharing one origin is what lets the apps share `localStorage` and a `BroadcastChannel`.

<details>
<summary><b>🧠 Design decisions</b></summary>
<br>

| Decision | Why |
|---|---|
| **A separate Vite app per product** | Four different users on four different devices. Each app ships and breaks on its own |
| **Share contracts, not a UI kit** | Only what must agree is shared: auth, bus types, language and the demo cast. The look is held together by one theme spec ([`UI theme prompt (1).md`](<UI theme prompt (1).md>)) |
| **`localStorage` + `BroadcastChannel` as the backend for now** | The whole platform demos end to end, live, with no servers. The typed `PlatformDB` is what a real API replaces |
| **Light, bluish theme in all four apps** | Calm and glare-safe on a night ward |
| **Bangla first-class** | Language and text size carry across apps through `prefs.ts` |

</details>

<img src="docs/readme/divider.svg" alt="" width="100%">

<a id="knowledge-graph"></a>

## 🕸️ The knowledge graph

The whole codebase mapped by **[graphify](https://docs.graphify.com)**: every component, hook, store and import becomes a node, and related nodes cluster into communities.

<a href="graphify-out/GRAPH_REPORT.md"><img src="docs/readme/graph-full.png" alt="Knowledge graph of the MedGuard codebase: four large app clusters joined at the centre, with 62 labelled communities" width="100%"></a>

<div align="center">

| 2,116 | 10,132 | 62 | 284 | 0 |
| :---: | :---: | :---: | :---: | :---: |
| **nodes** | **edges** | **communities** | **source files** | **import cycles** |

</div>

**What it shows.** The dense clusters are the apps: almost every one of the 62 communities belongs to a single app. They meet at the centre only because they all import the same libraries (`react`, `lucide-react`, `react-router-dom`). The real links *between* apps run through `packages/shared`:

<table>
<tr>
<td width="55%"><img src="docs/readme/graph-hub.jpg" alt="Zoomed into the centre of the graph: react, lucide-react and react-router-dom" width="100%"></td>
<td width="45%" valign="top">

**Cross-app links graphify found**

- Admin `makeInitialState()` → `readPlatformDB()`
- Admin `StoreProvider()` → `subscribePlatformDB()`
- Admin `reducer()` → `signOutCentral()`
- Health Profile `publishQrTokenToPlatform()` → `updatePlatformDB()`
- Portal `App()` → `readPlatformDB()`

**Most connected nodes**

`useT()` (translation, up to 165 edges) · `useApp()` / `useStore()` (app state) · `cx()` · `Button`

</td>
</tr>
</table>

<details>
<summary><b>Explore or rebuild the graph</b></summary>
<br>

- 🌐 **Interactive graph:** download [`graphify-out/graph.html`](graphify-out/graph.html) and open it in any browser. You can search, filter by community and click any node.
- 📄 **Full report:** [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md) lists all communities, their cohesion scores and suggested questions.

```bash
/graphify .                                    # rebuild graphify-out/
graphify explain "PlatformDB"                  # what a node is and what it touches
graphify path "SharedQrToken" "SharedBedState" # the shortest path between two ideas
```

This graph was built from the code alone (AST, no AI tokens). Running `/graphify . --update` adds the plans, logs and proposal as concept nodes.

</details>

<br>

## 📊 Inside each app

<img src="docs/readme/apps-chart.svg" alt="Screens, lines of TypeScript and Bangla strings per app" width="100%">

<br>

<a id="safety"></a>

## 🛡️ Safety by design

> **AI drafts. People decide.**

- 🧠 **A person confirms every AI result.** Prescription reads, schedules and voice commands always end at a confirm step, and a doctor or senior nurse approves AI schedules.
- ⚡ **Nothing urgent waits for an animation.** *Give dose*, the fall alarm, the allergy strip and confirm dialogs are never animated or delayed.
- 🥜 **Allergy and duplicate-drug checks** on every medicine.
- 🚨 **Fall alarms escalate** from the assigned nurse to everyone after 60 seconds.
- 🙈 **Faces are blurred** on every camera feed.
- 🔐 **Two-step login and a full audit trail** in the Admin Console. Every emergency access to a record is reviewed by an admin.
- 🧾 **Admission QR tokens expire.**
- 📴 **Offline-safe:** actions queue and sync later, and **a person resolves conflicts**, never the app.
- ♿ **Accessible:** larger-text toggle, reduced-motion support, Bangla and English everywhere.
- 🔄 **A forced-update screen** when a safety fix ships, so an old version cannot keep running.

<br>

## 🧰 Technology

| Layer | Technology |
|---|---|
| **UI** | React 19 · TypeScript · React Router · lucide-react |
| **Build** | Vite 8 · `vite-plugin-pwa` (install + offline) |
| **Styling** | Tailwind CSS v4 with theme tokens in `@theme`; one light, bluish theme (`#1D5FBF` on `#F5F8FC`) |
| **Motion** | GSAP + `ScrollTrigger`, anime.js; 150–250 ms, `power2.out`, all turned off for reduced motion |
| **3D** | Three.js (Health Profile body, record and case scenes) |
| **Platform layer** | `packages/shared`: central auth, typed `PlatformDB` in `localStorage`, `BroadcastChannel` sync |
| **Languages** | Bangla + English, with an `npm run i18n` coverage check per app |
| **Hosting** | GitHub Pages, one static origin |
| **Data** | Mock data for now; the backend is the next phase |

<br>

<a id="run-it"></a>

## 💻 Run it locally

```bash
git clone https://github.com/Aalvee-Aarham/medguard-planning.git
cd medguard-planning

# install each app once
for d in medguard-portal medguard-health-profile medguard-ward medguard-ward-dashboard medguard-admin-console; do (cd $d && npm install); done

npm run dev        # the whole platform behind one gateway → http://127.0.0.1:5173/
```

| Path | App | Dev port |
|---|---|---|
| `/` | 🌐 Landing portal | 5173 |
| `/profile/` | 🧑‍⚕️ Health Profile | 5174 |
| `/ward/` | 🩺 Ward | 5175 |
| `/dashboard/` | 🖥 Ward Dashboard | 5176 |
| `/admin/` | ⚙️ Admin Console | 5177 |

<details>
<summary><b>Build, preview and checks</b></summary>
<br>

```bash
npm run build      # build all five apps and assemble dist/
npm run preview    # serve the assembled dist/
npm run check      # i18n coverage checks + the Ward self-check
```

Each app is also an ordinary Vite project (`cd medguard-ward && npm run dev`). Several apps ship a **Dev panel** in `src/dev/`, and the Dashboard also has a **component gallery**, for working on one screen at a time.

</details>

<details>
<summary><b>📲 Install it as an app (PWA)</b></summary>
<br>

Health Profile and Ward are installable PWAs. The Dashboard and Admin Console are desktop web apps that can also be installed.

| | How |
|---|---|
| **Android (Chrome)** | *Install app* prompt, or menu → *Add to Home screen* |
| **iPhone (Safari)** | Share → *Add to Home Screen* (push works after install, iOS 16.4+) |
| **Desktop (Chrome / Edge)** | Install icon in the address bar |
| **Any browser** | Works as a normal website too |

**Offline:** the service worker caches the app shell, screens you have already seen still open, and actions taken offline are queued and sent when the connection returns. An offline banner always shows. Uploads and AI need internet, and their buttons say so.

</details>

<details>
<summary><b>🗂 Project structure</b></summary>
<br>

```text
medguard-planning/
├── medguard-portal/            🌐 landing portal: story, role doorways, central sign-in
├── medguard-health-profile/    🧑‍⚕️ app 1: patients, families, chamber doctors (phone PWA)
├── medguard-ward/              🩺 app 2: nurses and doctors (responsive PWA)
├── medguard-ward-dashboard/    🖥 app 3: ward manager and admission desk (desktop)
├── medguard-admin-console/     ⚙️ app 4: hospital admin and MedGuard team (desktop)
├── packages/shared/            📦 auth · bus · prefs · cast: the cross-app contract
├── scripts/                    🔧 dev gateway, build, preview, checks
├── graphify-out/               🕸 knowledge graph report + interactive graph
├── docs/readme/                🖼 README media
├── plan.md                     📘 full UI/UX plan
├── UI theme prompt (1).md      🎨 design system, shared by all four apps
└── MedGuardAI_Proposal.pdf     📄 project proposal
```

Each app folder has the same shape: `src/{app,components,screens,state,mock,i18n,dev}` and a `PLAN.md` with its screens, theme tokens and build setup.

</details>

<br>

## 👥 Team O(1)

| | Built |
|---|---|
| **Arko** | 🧑‍⚕️ Health Profile |
| **Anamika** · **Arna** | 🩺 Ward app · 🖥 Ward Dashboard |
| **Aalvee** | ⚙️ Admin Console |

<br>

<a id="links"></a>

## 🔗 All the links

| | |
|---|---|
| 🚀 **Live platform** | https://isratarna.github.io/medguard-ai/ |
| 🧑‍⚕️ Health Profile | https://isratarna.github.io/medguard-ai/profile/ |
| 🩺 Ward | https://isratarna.github.io/medguard-ai/ward/ |
| 🖥 Ward Dashboard | https://isratarna.github.io/medguard-ai/dashboard/ |
| ⚙️ Admin Console | https://isratarna.github.io/medguard-ai/admin/ |
| 🧠 **Miro board** (every screen) | https://miro.com/app/board/uXjVEJmlPzs=/ |
| 📦 Source | https://github.com/Aalvee-Aarham/medguard-planning |
| 📦 Fork | https://github.com/isratarna/medguard-planning |
| 🌍 Deployed site repo | https://github.com/isratarna/medguard-ai |
| 📘 UI/UX plan | [plan.md](plan.md) |
| 🎨 Design system | [UI theme prompt (1).md](<UI theme prompt (1).md>) |
| 📄 Proposal | [MedGuardAI_Proposal.pdf](MedGuardAI_Proposal.pdf) |
| 📖 App plans | [Health Profile](medguard-health-profile/PLAN.md) · [Ward](medguard-ward/PLAN.md) · [Dashboard](medguard-ward-dashboard/PLAN.md) · [Admin](medguard-admin-console/PLAN.md) |
| 🕸 Knowledge graph | [GRAPH_REPORT.md](graphify-out/GRAPH_REPORT.md) · [graph.html](graphify-out/graph.html) |

<br>

<img src="docs/readme/divider.svg" alt="" width="100%">

<div align="center">

### *So the right dose reaches the right bed, and nobody falls unseen.*

[**▶ Open the live demo**](https://isratarna.github.io/medguard-ai/)

<sub>MedGuard AI · Team O(1) · Ahsanullah University of Science and Technology · Dhaka, Bangladesh</sub>

</div>
