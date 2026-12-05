<div align="center">

<img src="medguard-portal/public/icon-192.png" width="96" alt="MedGuard AI shield logo" />

# MedGuard AI

### *Connecting bedside safety to human care.*

**One calm platform — from the home health record to the hospital bed.**
An AI ward assistant built for Bangladeshi hospitals, in Bangla and English.

[![Live demo](https://img.shields.io/badge/▶_LIVE_DEMO-open_the_platform-1D5FBF?style=for-the-badge)](https://isratarna.github.io/medguard-ai/)
[![Miro board](https://img.shields.io/badge/Miro-full_plan_&_all_screens-FFD02F?style=for-the-badge&logo=miro&logoColor=black)](https://miro.com/app/board/uXjVEJmlPzs=/)
[![Proposal](https://img.shields.io/badge/Proposal-PDF-B42318?style=for-the-badge)](MedGuardAI_Proposal.pdf)

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=flat-square&logo=greensock&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable_&_offline-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![Bangla + English](https://img.shields.io/badge/বাংলা_%2B_English-bilingual-006A4E?style=flat-square)
![Status](https://img.shields.io/badge/status-frontend_on_mock_data-orange?style=flat-square)

<br />

<a href="https://isratarna.github.io/medguard-ai/">
  <img src="docs/readme/portal-hero.png" alt="MedGuard AI landing portal: 'Connecting bedside safety to human care.'" width="100%" />
</a>

</div>

---

## 📑 Contents

[The problem](#-the-problem) · [Try it live](#-try-it-live) · [The 4 apps](#-the-4-apps) · [Screenshots](#-screenshots) · [Architecture](#-architecture) · [Knowledge graph](#-knowledge-graph) · [Safety by design](#-safety-by-design) · [Tech stack](#-tech-stack) · [Run it locally](#-run-it-locally) · [Repo map](#-repo-map) · [PWA](#-pwa-mobile-and-web) · [Team](#-team) · [All links](#-all-the-links)

---

## 🩺 The problem

A ward at 3:45 AM runs on memory, paper and phone calls. A dose is missed, a fall goes unseen, an allergy sits in a file the night nurse never opened, and a patient arrives at the hospital with their history in a plastic folder.

MedGuard AI closes those gaps with **one health profile per patient** that follows them from home to bed:

| Moment | What MedGuard does |
|---|---|
| 🏠 **At home** | Patients and families keep one clean health profile: prescriptions and reports are read by AI, the person confirms, and the record builds itself |
| 🏥 **At admission** | The nurse scans the patient's QR. History, allergies and medicines appear. AI drafts the schedule and **a doctor or senior nurse approves it** |
| 💊 **At the bedside** | A dose checklist (Overdue / Now / Next), two-tap *Give*, voice commands in Bangla or English |
| 🚨 **When a patient falls** | The camera sees it. A full-screen alarm goes to the assigned nurse, and after 60 s to everyone |
| 🗺 **For the ward manager** | A live control room: bed map, camera wall, waiting queue, staff, shifts, incidents |
| 🛠 **For the hospital** | Admins manage their own staff, beds and rules. The MedGuard team handles onboarding, cameras and infrastructure |

---

## 🚀 Try it live

> **[isratarna.github.io/medguard-ai](https://isratarna.github.io/medguard-ai/)** — no install, no backend. Pick a role on the portal, or sign in with a demo account.

| App | Live URL | Demo sign-in |
|---|---|---|
| 🌐 **Landing portal** | **[/medguard-ai/](https://isratarna.github.io/medguard-ai/)** | *Try a demo* → pick any role doorway |
| 🧑‍⚕️ **Health Profile** | [/medguard-ai/profile/](https://isratarna.github.io/medguard-ai/profile/) | via portal |
| 🩺 **Ward app** | [/medguard-ai/ward/](https://isratarna.github.io/medguard-ai/ward/) | via portal |
| 🖥 **Ward Dashboard** | [/medguard-ai/dashboard/](https://isratarna.github.io/medguard-ai/dashboard/) | phone `01711000009` (Habib, ward manager) · `01711000012` (Salma, admission desk) · code `123456` · PIN `1234` |
| ⚙️ **Admin Console** | [/medguard-ai/admin/](https://isratarna.github.io/medguard-ai/admin/) | via portal |

> 🔒 Demo data only. Every account, patient and hospital here is made up. The 4 apps talk to each other live in your browser, so **open two apps side by side and watch an action in one show up in the other.**

---

## 🧩 The 4 apps

One platform, four products, one design language.

<table>
<tr>
<td width="50%" valign="top">

### 🧑‍⚕️ Health Profile
**App 1 · Phone PWA · 68 + 17 screens**
For **patients, families and chamber doctors**.

📸 Upload prescriptions and reports → AI reads → you confirm → a clean profile builds itself. QR for hospital admission, reminders, family profiles, Free + Premium.

[📖 Plan](medguard-health-profile/PLAN.md) · [🚀 Live](https://isratarna.github.io/medguard-ai/profile/)

</td>
<td width="50%" valign="top">

### 🩺 MedGuard Ward
**App 2 · Responsive PWA · 61 + 10 screens**
For **nurses, senior nurses, doctors**.

💊 Dose checklist · 📷 AI-read prescriptions with human approval · 🚨 fall alarm · 🎙 voice command ("Bed 7 BP 120 by 80") · works offline on hospital Wi-Fi.

[📖 Plan](medguard-ward/PLAN.md) · [🚀 Live](https://isratarna.github.io/medguard-ai/ward/)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🖥 Ward Dashboard
**App 3 · Desktop web · 21 screens**
For the **ward manager** (and the admission desk: queue only).

🗺 Bed map · 📹 camera wall with AI boxes and blurred faces · ⏳ waiting queue · 👥 staff · 🗓 shifts · 🚨 incidents · 📊 reports.

[📖 Plan](medguard-ward-dashboard/PLAN.md) · [🚀 Live](https://isratarna.github.io/medguard-ai/dashboard/)

</td>
<td width="50%" valign="top">

### ⚙️ Admin Console
**App 4 · Desktop web · 25 screens**
For **hospital admins** (13 screens) and the **MedGuard team** (12 screens).

🔐 Two-step login, everything audited. One app, two areas: login decides which side you land on and you never see the other.

[📖 Plan](medguard-admin-console/PLAN.md) · [🚀 Live](https://isratarna.github.io/medguard-ai/admin/)

</td>
</tr>
</table>

Plus the **🌐 Landing Portal** ([`medguard-portal`](medguard-portal/)): the front door. A scroll-driven story of the care loop, an exploded 3D-style bed view, role doorways, a demo switcher and central sign-in that sends each role to the right app.

---

## 📸 Screenshots

<div align="center">

### The landing portal

<img src="docs/readme/portal-hero.png" alt="Landing portal hero" width="92%" />

<br /><br />

### Ward Dashboard — the manager's control room &nbsp;·&nbsp; Ward app — the nurse's dose checklist

<table>
<tr>
<td align="center" width="50%"><img src="docs/readme/shot-dashboard.webp" alt="Ward Dashboard overview: bed map, open alerts, doses on time, staff on duty" /><br /><sub><b>Dashboard</b>: 7 of 10 beds occupied, 3 open alerts, next bed to assign</sub></td>
<td align="center" width="50%"><img src="docs/readme/shot-ward.webp" alt="Ward app: overdue dose alert and shift dose timeline" /><br /><sub><b>Ward</b>: overdue dose alert, shift timeline, <i>Give</i> in two taps</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/readme/shot-profile.webp" alt="Health Profile app" /><br /><sub><b>Health Profile</b>: next dose, My QR, Ask AI and a 3D body map</sub></td>
<td align="center"><img src="docs/readme/shot-admin.webp" alt="Admin Console" /><br /><sub><b>Admin Console</b>: beds, staff, emergency-access reviews, audit log</sub></td>
</tr>
</table>

<br />

### Inside the Ward app

<img src="medguard-ward/docs/screens/hero.jpg" alt="Ward app hero across devices" width="92%" />

<br /><br />

<img src="medguard-ward/docs/screens/phones.jpg" alt="Ward app on phones" width="92%" />

</div>

<details>
<summary><b>🖼 More Ward app screens</b> (desktop and phone)</summary>
<br />

| | |
|---|---|
| ![Nurse home](medguard-ward/docs/screens/desk-home-nurse.png)<br />**Nurse home** | ![Doctor home](medguard-ward/docs/screens/desk-home-doctor.png)<br />**Doctor home** |
| ![Patient](medguard-ward/docs/screens/desk-patient.png)<br />**Patient profile** | ![Vitals](medguard-ward/docs/screens/desk-vitals.png)<br />**Vitals** |
| ![Meds](medguard-ward/docs/screens/desk-meds.png)<br />**Medicines** | ![Approve](medguard-ward/docs/screens/desk-approve.png)<br />**AI schedule approval** |
| ![Command](medguard-ward/docs/screens/desk-command.png)<br />**Voice / typed command** | ![Camera](medguard-ward/docs/screens/desk-camera.png)<br />**Camera view** |
| ![Beds](medguard-ward/docs/screens/desk-beds.png)<br />**Bed board** | ![Queue](medguard-ward/docs/screens/desk-queue.png)<br />**Admission queue** |
| ![Shifts](medguard-ward/docs/screens/desk-shifts.png)<br />**Shifts** | ![Manager](medguard-ward/docs/screens/desk-manager.png)<br />**Manager view** |

<p align="center">
<img src="medguard-ward/docs/screens/m-login.png" width="22%" alt="Phone login" />
<img src="medguard-ward/docs/screens/m-lock.png" width="22%" alt="Phone lock" />
<img src="medguard-ward/docs/screens/m-patients.png" width="22%" alt="Phone patients" />
<img src="medguard-ward/docs/screens/m-alerts.png" width="22%" alt="Phone alerts" />
</p>

</details>

---

## 🏛 Architecture

MedGuard is a **monorepo of five independent Vite apps** assembled into **one static site**, stitched together by a tiny **shared package** that acts as a client-side platform: auth, language, and a cross-tab event bus. There is no backend yet; the bus is the stand-in for one.

### 1. System view

```mermaid
flowchart TB
  subgraph Users["👥 People"]
    P["🧑 Patient / Family"]
    N["🩺 Nurse / Doctor"]
    M["🖥 Ward Manager / Desk"]
    A["⚙️ Hospital Admin / MedGuard team"]
  end

  subgraph Site["🌍 One static site · GitHub Pages · /medguard-ai/"]
    direction TB
    Portal["🌐 Landing Portal<br/>/ · sign-in, role doorways, demo switcher"]
    Profile["🧑‍⚕️ Health Profile<br/>/profile/ · phone PWA"]
    Ward["🩺 Ward<br/>/ward/ · responsive PWA"]
    Dash["🖥 Ward Dashboard<br/>/dashboard/ · desktop"]
    Admin["⚙️ Admin Console<br/>/admin/ · desktop"]
  end

  subgraph Shared["📦 packages/shared"]
    Auth["auth.ts<br/>central session + role → app access"]
    Bus["bus.ts<br/>PlatformDB + BroadcastChannel"]
    Prefs["prefs.ts<br/>language + text size"]
    Cast["cast.ts<br/>canonical hospital, wards, staff, personas"]
  end

  Store[("💾 localStorage<br/>medguard-platform-db-v1")]

  P --> Portal
  N --> Portal
  M --> Portal
  A --> Portal
  Portal -->|"role-checked launch"| Profile
  Portal -->|"role-checked launch"| Ward
  Portal -->|"role-checked launch"| Dash
  Portal -->|"role-checked launch"| Admin

  Portal --- Auth
  Profile --- Bus
  Ward --- Bus
  Dash --- Bus
  Admin --- Bus
  Bus <--> Store
  Auth --- Cast
  Profile --- Prefs
  Ward --- Prefs
  Dash --- Prefs
  Admin --- Prefs
```

### 2. Role → app access

One central sign-in decides where each person can go. The map lives in [`packages/shared/src/auth.ts`](packages/shared/src/auth.ts).

```mermaid
flowchart LR
  patient["🧑 patient"] --> profile(["Health Profile"])
  nurse["🩺 nurse"] --> ward(["Ward"])
  doctor["👨‍⚕️ doctor"] --> ward
  manager["📋 manager"] --> dashboard(["Ward Dashboard"])
  manager --> ward
  desk["🛎 admission desk"] --> dashboard
  hadmin["🏥 hospital_admin"] --> admin(["Admin Console"])
  hadmin --> dashboard
  team["🛡 medguard_team"] --> admin
  team --> dashboard
  team --> ward
  team --> profile
```

### 3. How the four apps stay in sync

Every app reads and writes **one shared database** (`PlatformDB`) and tells the others when it changes. Same-origin tabs hear it over a `BroadcastChannel`, so an action in one app appears in the others in real time.

```mermaid
sequenceDiagram
  autonumber
  actor Fam as Family (Health Profile)
  participant HP as 🧑‍⚕️ Health Profile
  participant Bus as 📦 shared bus
  participant WD as 🖥 Ward Dashboard
  participant W as 🩺 Ward app
  actor Mgr as Ward Manager
  actor Nu as Nurse

  Fam->>HP: Generate QR token
  HP->>Bus: publish QR token with allergies and expiry
  Nu->>W: Scan QR at admission
  W->>Bus: read token, record SharedBedAdmission
  Bus-->>WD: broadcast · bed becomes occupied
  Fam->>HP: Request urgency for a waiting patient
  HP->>Bus: urgencyRequest on queue entry
  Bus-->>WD: broadcast · queue shows request
  Mgr->>WD: Raise priority and answer
  WD->>Bus: override + answer
  Bus-->>HP: broadcast · family sees the answer
  Note over W,WD: Fall events carry cameraId and escalatedAt; the plan escalates after 60 s
```

### 4. What flows through the bus

The shared contract is typed in [`packages/shared/src/bus.ts`](packages/shared/src/bus.ts). It is the one place all four apps agree on.

```mermaid
classDiagram
  class PlatformDB {
    version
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
  class SharedBedState {
    wardKey
    status
  }
  class SharedQueueEntry {
    priority
    source
    urgencyRequest
  }
  class SharedQrToken {
    allergies
    expiresAt
  }
  class SharedFallEvent {
    cameraId
    escalatedAt
    outcome
  }
  class SharedEmergencyEvent {
    status
  }
  class SharedDischargeRecord {
    medicines
    sendToProfile
  }
  class SharedAuditEvent {
    sourceApp
    action
  }
  PlatformDB o-- SharedBedState
  PlatformDB o-- SharedQueueEntry
  PlatformDB o-- SharedQrToken
  PlatformDB o-- SharedFallEvent
  PlatformDB o-- SharedEmergencyEvent
  PlatformDB o-- SharedDischargeRecord
  PlatformDB o-- SharedAuditEvent
```

### 5. Build and deploy pipeline

```mermaid
flowchart LR
  subgraph apps["5 Vite apps"]
    a1["medguard-portal"]
    a2["medguard-health-profile"]
    a3["medguard-ward"]
    a4["medguard-ward-dashboard"]
    a5["medguard-admin-console"]
  end
  build["scripts/build-platform.mjs<br/>npm run build in each app"]
  dist["dist/<br/>/ · /profile · /ward · /dashboard · /admin"]
  pages["📄 GitHub Pages<br/>isratarna/medguard-ai"]
  a1 & a2 & a3 & a4 & a5 --> build --> dist --> pages
```

Each app builds to its own `dist/`. [`scripts/build-platform.mjs`](scripts/build-platform.mjs) copies them into a single root `dist/`: the portal at `/`, and the others under `/profile`, `/ward`, `/dashboard` and `/admin`. One site, one origin. That shared origin is what lets the apps share `localStorage` and a `BroadcastChannel`.

### Design decisions

| Decision | Why |
|---|---|
| **Separate Vite app per product** | Four very different users and devices (phone PWA, tablet, desktop). Each ships and breaks on its own |
| **Shared package, not shared UI kit** | Only what *must* agree is shared: auth, bus types, language, canonical cast. Look and feel is held together by one theme spec ([`UI theme prompt (1).md`](<UI theme prompt (1).md>)) |
| **`localStorage` + `BroadcastChannel` as the "backend"** | Lets the whole platform demo end to end, live, with zero servers. The typed `PlatformDB` is the contract a real API replaces |
| **Single origin, path-mounted apps** | Shared storage, one deploy, one set of links |
| **Light-only, bluish theme in all four apps** | Clinical calm, glare-safe, no dark-mode surprises on a night ward |
| **Bangla + English everywhere** | The users are Bangladeshi. Language and text size persist across apps via `prefs.ts` |

---

## 🕸 Knowledge graph

How the pieces of the project relate: who builds what, what each app consumes, and which concepts hold it together.

```mermaid
graph LR
  MG(("🛡 MedGuard AI"))

  MG --> P["🌐 Portal"]
  MG --> HP["🧑‍⚕️ Health Profile"]
  MG --> WD["🩺 Ward"]
  MG --> DB["🖥 Dashboard"]
  MG --> AD["⚙️ Admin"]
  MG --> SH["📦 shared pkg"]

  SH --> AUTH["auth · roles"]
  SH --> BUS["bus · PlatformDB"]
  SH --> PREFS["prefs · lang · text size"]
  SH --> CAST["cast · demo personas"]

  HP -. "QR token" .-> WD
  HP -. "urgency request" .-> DB
  WD -. "admission" .-> DB
  WD -. "fall event" .-> DB
  DB -. "priority answer" .-> HP
  DB -. "bed state" .-> WD
  AD -. "staff · drugs · vital ranges" .-> WD
  AD -. "staff · wards" .-> DB
  WD -. "discharge summary" .-> HP

  P -->|"role-checked launch"| HP
  P -->|"role-checked launch"| WD
  P -->|"role-checked launch"| DB
  P -->|"role-checked launch"| AD

  HP --- THREE["Three.js body & record scenes"]
  WD --- GSAP["GSAP motion"]
  P --- SCROLLY["Scrollytelling care loop"]

  classDef app fill:#EAF2FF,stroke:#1D5FBF,color:#0B2A5B;
  classDef pkg fill:#E8F7EF,stroke:#047857,color:#064E3B;
  classDef tech fill:#FFF4E5,stroke:#B54708,color:#7A2E0E;
  class P,HP,WD,DB,AD app;
  class SH,AUTH,BUS,PREFS,CAST pkg;
  class THREE,GSAP,SCROLLY tech;
```

> Dotted arrows are **data flows through the shared bus**. Solid arrows are **ownership or navigation**.

<details>
<summary><b>🔬 Generate the live code graph with graphify</b></summary>

The repo is set up for **graphify**, which turns code, docs and screenshots into a queryable knowledge graph (god nodes, communities, shortest paths):

```bash
/graphify .                                   # build graphify-out/graph.json
graphify explain "PlatformDB"                 # plain-language explanation of a node
graphify path "SharedQrToken" "SharedBedState" # shortest path between two concepts
```

The diagram above is hand-drawn from the shared types and each app's `PLAN.md`. The graphify output is generated from the source and is not committed.

</details>

---

## 🛡 Safety by design

A hospital app that is clever but unsafe is worse than no app. These rules hold in all four apps:

- 🧠 **AI drafts, a human decides.** Prescription reads, schedules and voice commands always end in a confirm step. A **doctor or senior nurse approves** the AI schedule.
- ⚡ **Never delay what must act instantly.** *Give dose*, the fall alarm, the allergy strip and confirm dialogs are **never animated or delayed**.
- 🥜 **Allergy and duplicate-drug checks** on every medicine (allergy conflict + same-drug duplicate warning).
- 🚨 **Fall alarm escalation.** Full-screen to the assigned nurse; after **60 s**, to everyone.
- 🙈 **Faces blurred** on the camera wall.
- 🔐 **Two-step login and a full audit trail** in the Admin Console (`SharedAuditEvent`).
- 🧾 **Time-limited QR tokens** for admission; emergency access is logged with a reason and reviewed.
- 📴 **Offline-safe.** Actions queue locally and sync later; **conflicts are resolved by a person**, never silently.
- ♿ **Accessible by default.** Larger-text toggle, reduced-motion support (`prefers-reduced-motion`), Bangla + English.
- 🔄 **Forced-update screen** when a safety fix ships, so an old version cannot keep running.

The full list and the reasoning are in each app's `PLAN.md` and in [`plan.md`](plan.md).

---

## 🧰 Tech stack

| Layer | Choice |
|---|---|
| **UI** | React 19 · TypeScript · React Router |
| **Build** | Vite 8 · `vite-plugin-pwa` (install + offline) |
| **Styling** | Tailwind CSS v4 with theme tokens in `@theme`, light bluish theme (`#1D5FBF` on `#F5F8FC`) |
| **Motion** | GSAP + `ScrollTrigger` (150–250 ms, `power2.out`), `gsap.matchMedia()` for reduced motion |
| **3D** | Three.js (Health Profile body, record and case scenes) |
| **Icons** | lucide-react |
| **State / sync** | Typed `PlatformDB` in `localStorage` + `BroadcastChannel` ([`packages/shared`](packages/shared/src)) |
| **i18n** | Bangla + English with `npm run i18n` coverage checks |
| **Hosting** | GitHub Pages, static |
| **Data** | Mock only. Backend is the next phase |

---

## 💻 Run it locally

**Requirements:** a current Node.js (Vite 8 needs a recent one) and npm.

```bash
git clone https://github.com/Aalvee-Aarham/medguard-planning.git
cd medguard-planning

# install each app once
for d in medguard-portal medguard-health-profile medguard-ward medguard-ward-dashboard medguard-admin-console; do (cd $d && npm install); done

# start the whole platform behind one gateway
npm run dev
```

Then open **http://127.0.0.1:5173/**

| Path | App | Dev port |
|---|---|---|
| `/` | 🌐 Landing portal | 5173 |
| `/profile/` | 🧑‍⚕️ Health Profile | 5174 |
| `/ward/` | 🩺 Ward | 5175 |
| `/dashboard/` | 🖥 Ward Dashboard | 5176 |
| `/admin/` | ⚙️ Admin Console | 5177 |

```bash
npm run build     # build all five apps and assemble dist/
npm run preview   # serve the assembled dist/
npm run check     # i18n coverage + Ward self-check
```

Each app is also a normal standalone Vite project: `cd medguard-ward && npm run dev`. Several apps ship a **Dev panel** and **component gallery** under `src/dev/` for working on screens in isolation.

---

## 🗂 Repo map

```text
medguard-planning/
├── medguard-portal/            🌐 Landing portal: scrollytelling, role doorways, central sign-in
├── medguard-health-profile/    🧑‍⚕️ App 1: patients, families, doctors   (phone PWA)
├── medguard-ward/              🩺 App 2: nurses, doctors                (responsive PWA)
├── medguard-ward-dashboard/    🖥 App 3: ward manager, admission desk  (desktop)
├── medguard-admin-console/     ⚙️ App 4: hospital admin, MedGuard team (desktop)
├── packages/shared/            📦 auth · bus · prefs · cast: the cross-app contract
├── scripts/                    🔧 dev · build · preview · check gateways
├── docs/readme/                🖼 README images
├── plan.md                     📘 Full UI/UX plan
├── UI theme prompt (1).md      🎨 Design system, identical in all 4 apps
└── MedGuardAI_Proposal.pdf     📄 Project proposal
```

Each app folder follows the same shape: `src/{app,components,screens,state,mock,i18n,dev}` plus a `PLAN.md` with its screens, theme tokens and build setup.

---

## 📲 PWA: mobile and web

Health Profile and Ward are **installable PWAs**. The Dashboard and Admin Console are desktop web apps that can also be installed.

| | How it works |
|---|---|
| **Android (Chrome)** | "Install app" prompt, or menu → *Add to Home screen*. Opens full-screen with its own icon. Push works |
| **iPhone (Safari)** | Share → *Add to Home Screen*. Push works after install (iOS 16.4+) |
| **Desktop (Chrome / Edge)** | Install icon in the address bar. Opens in its own window |
| **Any browser** | Works as a normal website with nothing installed |

**Offline:** a service worker caches the app shell; data a user has already seen is kept in `localStorage`; actions taken offline are queued and sent when the connection returns; an offline banner always shows. Uploads and AI features need internet, and their buttons are greyed out with the reason.

**Updates:** a new version installs in the background. A safety fix triggers a forced-update screen.

---

## 👥 Team

| Person | Owns |
|---|---|
| **Arko** | 🧑‍⚕️ Health Profile |
| **Anamika, Arna** | 🩺 Ward app · 🖥 Ward Dashboard |
| **Aalvee** | ⚙️ Admin Console |

---

## 🔗 All the links

| | |
|---|---|
| 🚀 **Live platform** | https://isratarna.github.io/medguard-ai/ |
| 🧑‍⚕️ Health Profile (live) | https://isratarna.github.io/medguard-ai/profile/ |
| 🩺 Ward (live) | https://isratarna.github.io/medguard-ai/ward/ |
| 🖥 Ward Dashboard (live) | https://isratarna.github.io/medguard-ai/dashboard/ |
| ⚙️ Admin Console (live) | https://isratarna.github.io/medguard-ai/admin/ |
| 🧠 **Miro board** (full plan, all screens) | https://miro.com/app/board/uXjVEJmlPzs=/ |
| 📦 Source (origin) | https://github.com/Aalvee-Aarham/medguard-planning |
| 📦 Source (fork) | https://github.com/isratarna/medguard-planning |
| 📄 Pages repo (deployed site) | https://github.com/isratarna/medguard-ai |
| 📘 Full UI/UX plan | [plan.md](plan.md) |
| 🎨 Design system | [UI theme prompt (1).md](<UI theme prompt (1).md>) |
| 📄 Proposal | [MedGuardAI_Proposal.pdf](MedGuardAI_Proposal.pdf) |
| 📖 App plans | [Health Profile](medguard-health-profile/PLAN.md) · [Ward](medguard-ward/PLAN.md) · [Dashboard](medguard-ward-dashboard/PLAN.md) · [Admin](medguard-admin-console/PLAN.md) |
| 📚 Shared package | [packages/shared](packages/shared/src) |

---

<div align="center">

**Built so the right dose reaches the right bed, and nobody falls unseen.**

<sub>MedGuard AI · Frontend prototype on mock data · Dhaka, Bangladesh</sub>

</div>
