# Graph Report - medguard-planning  (2026-12-06)

## Corpus Check
- 299 files · ~342,181 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 7, .css 5, .glb 2)

## Summary
- 2116 nodes · 10132 edges · 62 communities (59 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 53 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Ward Self-Check & Fall Logic
- Ward Routing & Auth Gates
- Dashboard Component Gallery
- Health Profile UI Kit
- Dashboard Bed & Priority Chips
- Ward Art & Parallax
- Health Profile Doses & Dev Panel
- Admin Mock Data & i18n
- Dashboard App Shell & Lock
- Health Profile Glass UI
- Ward Dose Rows & Camera
- Admin Data Table
- Health Profile Routes
- Health Profile Motion & Art
- Ward Top Bar & Shift Status
- Ward Voice & Vitals
- Ward Dependencies
- Dashboard Stats & Incidents
- Admin Dependencies
- Dashboard Dependencies
- Dashboard Access & Routes
- Dashboard Patient & Allergy UI
- Admin Idle Lock & Dev Events
- Portal Dependencies
- Shared Platform Bus
- Health Profile AI Upload Review
- Dashboard Alerts & Fall Alarm
- Admin Area Guards & Shells
- Health Profile Gates & Layout
- Portal Care-Loop Scrollytelling
- Admin Form Fields
- Health Profile Dev Dependencies
- Admin App & Platform Sync
- Health Profile Status & Format
- Portal Pointer Trail & Proofs
- Portal Hero Clinical Canvas
- Dashboard Shift Planning
- Central Auth & Demo Accounts
- Admin TS Config
- Health Profile TS Config
- Portal TS Config
- Dashboard TS Config
- Ward TS Config
- Admin State Boxes & Stats
- Health Profile Dependencies
- Ward Auto-Lock & States
- Dashboard Queue Ranking
- Ward i18n Check
- Portal i18n Check
- Health Profile 3D Record Scene
- Health Profile i18n Check
- Health Profile 3D Case Scene
- Health Profile Platform Sync
- Root Package Scripts
- Platform Dev & Check Scripts
- Platform Preview Server
- Health Profile npm Scripts
- Platform Build Script
- Health Profile 3D Body Scene

## God Nodes (most connected - your core abstractions)
1. `useT()` - 165 edges
2. `useT()` - 161 edges
3. `useApp()` - 142 edges
4. `useApp()` - 129 edges
5. `cx()` - 122 edges
6. `useT()` - 117 edges
7. `useStore()` - 99 edges
8. `cx()` - 97 edges
9. `Button` - 97 edges
10. `Button` - 91 edges

## Surprising Connections (you probably didn't know these)
- `App()` --indirect_call--> `readPlatformDB()`  [INFERRED]
  medguard-portal/src/App.tsx → packages/shared/src/bus.ts
- `makeInitialState()` --calls--> `readPlatformDB()`  [EXTRACTED]
  medguard-admin-console/src/state/store.tsx → packages/shared/src/bus.ts
- `reducer()` --calls--> `signOutCentral()`  [EXTRACTED]
  medguard-admin-console/src/state/store.tsx → packages/shared/src/auth.ts
- `StoreProvider()` --calls--> `subscribePlatformDB()`  [EXTRACTED]
  medguard-admin-console/src/state/store.tsx → packages/shared/src/bus.ts
- `publishQrTokenToPlatform()` --calls--> `updatePlatformDB()`  [EXTRACTED]
  medguard-health-profile/src/lib/platformBridge.ts → packages/shared/src/bus.ts

## Import Cycles
- None detected.

## Communities (62 total, 3 thin omitted)

### Community 0 - "Ward Self-Check & Fall Logic"
Cohesion: 0.04
Nodes (111): fall, g, nb, now, s, FallAlarm(), LockOverlay(), Banners() (+103 more)

### Community 1 - "Ward Routing & Auth Gates"
Cohesion: 0.11
Nodes (105): Gate(), RequireAuth(), SystemGate(), AppRouter(), AppRoutes(), PreSignInDev(), Paper(), ConfirmDialog() (+97 more)

### Community 2 - "Dashboard Component Gallery"
Cohesion: 0.05
Nodes (83): KIND_ICON, EDGE, Props, PRIORITIES, Section(), STATUSES, onDevPanelToggle(), openDevPanel() (+75 more)

### Community 3 - "Health Profile UI Kit"
Cohesion: 0.15
Nodes (80): AppRouter(), ConfirmDialog(), Button, Card(), Checkbox(), Input, List(), ListRow() (+72 more)

### Community 4 - "Dashboard Bed & Priority Chips"
Cohesion: 0.14
Nodes (58): BedTile(), BED_STATUS, BedStatusChip(), Chip(), PRIORITY, PriorityBadge(), TONE_CLASSES, DataTable() (+50 more)

### Community 5 - "Ward Art & Parallax"
Cohesion: 0.08
Nodes (60): EmptyArt(), useParallax(), FLOOR, FloorTile, MarChart(), ROUTE_LOOK, Flag(), BtnProps (+52 more)

### Community 6 - "Health Profile Doses & Dev Panel"
Cohesion: 0.06
Nodes (58): DevPanel(), doseId(), Mutate, Upcoming, upcoming(), MOTHER, Seed, SELF (+50 more)

### Community 7 - "Admin Mock Data & i18n"
Cohesion: 0.07
Nodes (58): INITIAL_AUDIT, INITIAL_BED_ZONES, INITIAL_BEDS, INITIAL_BMDC_CHECKS, INITIAL_CAMERAS, INITIAL_DEVICES, INITIAL_DRUGS, INITIAL_EMERGENCY_ACCESS (+50 more)

### Community 8 - "Dashboard App Shell & Lock"
Cohesion: 0.08
Nodes (49): App(), LockScreen(), Root(), APP_VERSION, ForcedUpdate(), FullPage(), Maintenance(), REQUIRED_VERSION (+41 more)

### Community 9 - "Health Profile Glass UI"
Cohesion: 0.10
Nodes (53): AuroraBackdrop(), GlassHero(), GlassPage(), NeuStat(), Panel(), Segmented(), TiltCard, TiltProps (+45 more)

### Community 10 - "Ward Dose Rows & Camera"
Cohesion: 0.12
Nodes (58): CountUp(), DoseRow(), STRIPE, useOpenSheet(), CameraView(), AllergyStrip(), BedChip(), PatientHeader() (+50 more)

### Community 11 - "Admin Data Table"
Cohesion: 0.17
Nodes (40): RFC-4180, collator, Column, DataTable(), Props, PageHeader(), Props, Props (+32 more)

### Community 12 - "Health Profile Routes"
Cohesion: 0.08
Nodes (45): ai(), doc(), Fallback(), fam(), med(), noti(), pre(), rec() (+37 more)

### Community 13 - "Health Profile Motion & Art"
Cohesion: 0.10
Nodes (46): CountUp(), EmptyArt(), useParallax(), CheckDraw(), Sparkline(), Skeleton(), SourceLabel(), sourceText() (+38 more)

### Community 14 - "Ward Top Bar & Shift Status"
Cohesion: 0.09
Nodes (48): ShiftProgress(), SyncStatus(), TopBar(), Reveal(), Skeleton(), Avatar(), BedTag(), List() (+40 more)

### Community 15 - "Ward Voice & Vitals"
Cohesion: 0.12
Nodes (40): Rec, useSpeech(), VitalsChart(), Listening(), PermissionDenied(), Checkbox(), abnormalKeys(), ALLERGY_CLASS (+32 more)

### Community 16 - "Ward Dependencies"
Cohesion: 0.06
Nodes (42): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.81.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7, recharts@^3.11.1 (+34 more)

### Community 17 - "Dashboard Stats & Incidents"
Cohesion: 0.08
Nodes (35): Props, StatTile(), at(), average(), DoseCount, doseStats(), DRUGS, ESCALATE_AFTER_SECS (+27 more)

### Community 18 - "Admin Dependencies"
Cohesion: 0.07
Nodes (38): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.81.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7, recharts@^3.11.1 (+30 more)

### Community 19 - "Dashboard Dependencies"
Cohesion: 0.07
Nodes (38): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.81.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7, recharts@^3.11.1 (+30 more)

### Community 20 - "Dashboard Access & Routes"
Cohesion: 0.13
Nodes (26): canSee(), AlertsPanel(), AppRoutes(), BUILT, ManagerOnly(), NotFound(), RequireSession(), RoleGate() (+18 more)

### Community 21 - "Dashboard Patient & Allergy UI"
Cohesion: 0.12
Nodes (30): Tone, Column, AllergyStrip(), BedChip(), initials(), PatientAvatar(), PatientHeader(), RISK_TONE (+22 more)

### Community 22 - "Admin Idle Lock & Dev Events"
Cohesion: 0.12
Nodes (25): ACTIVITY, Spinner(), listeners, onDevPanelToggle(), openDevPanel(), DevPanel(), SWITCH_USERS, Toggle() (+17 more)

### Community 23 - "Portal Dependencies"
Cohesion: 0.08
Nodes (31): dependencies, lucide-react@^1.81.0, react@^19.3.1, react-dom@^19.3.1, devDependencies, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3 (+23 more)

### Community 24 - "Shared Platform Bus"
Cohesion: 0.10
Nodes (30): publishAdminChangeToPlatform(), publishUrgencyToPlatform(), publishAdmissionToPlatform(), publishDischargeToPlatform(), publishEmergencyAccessToPlatform(), publishQrAccessToPlatform(), appendPlatformAudit(), consumeDemoLaunch() (+22 more)

### Community 25 - "Health Profile AI Upload Review"
Cohesion: 0.13
Nodes (28): DocThumb(), AiField(), ActionBar(), makeBatch(), Issue, MedForm, allergyClash(), Bottle() (+20 more)

### Community 26 - "Dashboard Alerts & Fall Alarm"
Cohesion: 0.14
Nodes (24): AlertCard(), TIER_STYLE, FallAlarm(), useAlarmSound(), AiBox(), CameraFeed(), Marker(), Person() (+16 more)

### Community 27 - "Admin Area Guards & Shells"
Cohesion: 0.20
Nodes (24): LockScreen(), RequireArea(), RootFrame(), RootRedirect(), ConsoleShell(), HospitalShell(), MedguardShell(), NavItem (+16 more)

### Community 28 - "Health Profile Gates & Layout"
Cohesion: 0.14
Nodes (25): Gates(), AppLayout(), BareLayout(), BottomNav(), HighBanner(), MoreMenu(), ProfileSwitcher(), relationLabel() (+17 more)

### Community 29 - "Portal Care-Loop Scrollytelling"
Cohesion: 0.10
Nodes (22): BADGE_STYLE, CareLoopScrolly(), CareLoopScrollyProps, StepDef, STEPS, TransitionableElement, DemoSwitcher(), DemoSwitcherProps (+14 more)

### Community 30 - "Admin Form Fields"
Cohesion: 0.26
Nodes (17): Field, FieldProps, SelectField(), SelectFieldProps, TextareaField(), TextareaFieldProps, FormPage(), Props (+9 more)

### Community 31 - "Health Profile Dev Dependencies"
Cohesion: 0.12
Nodes (23): devDependencies, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, @types/three@^0.187.0, typescript@^7.0.2, vite@^8.3.8 (+15 more)

### Community 32 - "Admin App & Platform Sync"
Cohesion: 0.15
Nodes (17): App(), router, applyPlatformToAdminSlice(), makeInitialState(), reducer(), StoreProvider(), withAudit(), App() (+9 more)

### Community 33 - "Health Profile Status & Format"
Cohesion: 0.16
Nodes (19): AllergyStrip(), ItemTags(), Status, STATUS, BN_M, EN_M, fmtHHMM(), fmtTime() (+11 more)

### Community 34 - "Portal Pointer Trail & Proofs"
Cohesion: 0.15
Nodes (15): CentralAuthModalProps, ClinicalPointerTrail(), isInteractiveTarget(), PulseRipple, INITIAL_QUEUE, InteractiveProofs(), PHRASES, VoicePhrase (+7 more)

### Community 35 - "Portal Hero Clinical Canvas"
Cohesion: 0.16
Nodes (20): drawClinicalBackdrop(), drawClinicalCallout(), drawMedGuardShieldCore(), drawOrbitEcosystem(), drawVitalsHorizon(), ecgAmplitude(), HeroClinicalCanvas(), HeroClinicalCanvasProps (+12 more)

### Community 36 - "Dashboard Shift Planning"
Cohesion: 0.21
Nodes (18): CELL_TONE, ShiftPlanEmpty(), checkPlan(), dayDate(), MIN_REST_HOURS, nursesNeeded(), PATIENTS_PER_NURSE, proposePlan() (+10 more)

### Community 37 - "Central Auth & Demo Accounts"
Cohesion: 0.22
Nodes (18): APP_NAMES, CentralAuthModal(), QUICK_DEMO_ACCOUNTS, SIGNUP_ROLES, buildSeedAccounts(), CentralRole, CentralUser, normaliseIdentifier() (+10 more)

### Community 38 - "Admin TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 39 - "Health Profile TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 40 - "Portal TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 41 - "Dashboard TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 42 - "Ward TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 43 - "Admin State Boxes & Stats"
Cohesion: 0.27
Nodes (12): ErrorState(), PageSkeleton(), StateBox(), Props, StatTile(), BedType, A2Overview(), M2Hospitals() (+4 more)

### Community 44 - "Health Profile Dependencies"
Cohesion: 0.12
Nodes (17): dependencies, animejs@^4.5.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.80.0, qrcode.react@^4.2.0, react@^19.3.1, react-dom@^19.3.1 (+9 more)

### Community 45 - "Ward Auto-Lock & States"
Cohesion: 0.15
Nodes (11): useAutoLock(), ErrorState(), FullMessage(), NoAccess(), BN, translate(), Vars, warned (+3 more)

### Community 46 - "Dashboard Queue Ranking"
Cohesion: 0.19
Nodes (12): hoursWaiting(), MAX_BOOKING_POINTS, MAX_WAIT_POINTS, PRIORITY_POINTS, rankQueue(), ScoreParts, Priority, ECG (+4 more)

### Community 47 - "Ward i18n Check"
Cohesion: 0.14
Nodes (12): bad, bn, en, files, KEEP, keys, missing, patterns (+4 more)

### Community 49 - "Portal i18n Check"
Cohesion: 0.15
Nodes (11): bad, bn, bnMatches, files, i18nSrc, keys, missing, patterns (+3 more)

### Community 50 - "Health Profile 3D Record Scene"
Cohesion: 0.22
Nodes (10): three@^0.187.0, BLUE, BLUE_SOFT, initRecordScene(), apply(), render(), Pose, pose() (+2 more)

### Community 51 - "Health Profile i18n Check"
Cohesion: 0.18
Nodes (10): bn, en, files, keys, missing, patterns, root, str (+2 more)

### Community 52 - "Health Profile 3D Case Scene"
Cohesion: 0.22
Nodes (10): ANCHORS, BLUE, CaseCardText, CaseScene, drawCard(), GREEN, HOT, initCaseScene() (+2 more)

### Community 53 - "Health Profile Platform Sync"
Cohesion: 0.33
Nodes (10): applyPlatformToHealthProfileState(), matchesProfile(), ago(), hhmm(), makeSeed(), now(), AppProvider(), initial() (+2 more)

### Community 54 - "Root Package Scripts"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, check, dev, preview, type (+1 more)

### Community 55 - "Platform Dev & Check Scripts"
Cohesion: 0.22
Nodes (5): checks, root, children, root, services

### Community 56 - "Platform Preview Server"
Cohesion: 0.29
Nodes (6): MIME, port, root, sendFile(), server, SUBPATHS

### Community 57 - "Health Profile npm Scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, i18n, preview

### Community 58 - "Platform Build Script"
Cohesion: 0.40
Nodes (3): apps, outDir, root

### Community 59 - "Health Profile 3D Body Scene"
Cohesion: 0.83
Nodes (4): initBodyScene(), frame(), kick(), project()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 484 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `qrcode.react` connect `Health Profile Doses & Dev Panel` to `Health Profile Routes`, `Health Profile Dependencies`, `Health Profile Motion & Art`, `Health Profile Dev Dependencies`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Ward Self-Check & Fall Logic` be split into smaller, more focused modules?**
  _Cohesion score 0.041025641025641026 - nodes in this community are weakly interconnected._
- **Should `Ward Routing & Auth Gates` be split into smaller, more focused modules?**
  _Cohesion score 0.10525437864887406 - nodes in this community are weakly interconnected._
- **Should `Dashboard Component Gallery` be split into smaller, more focused modules?**
  _Cohesion score 0.0477043673012318 - nodes in this community are weakly interconnected._
- **Should `Health Profile UI Kit` be split into smaller, more focused modules?**
  _Cohesion score 0.14856361149110808 - nodes in this community are weakly interconnected._
- **Should `Dashboard Bed & Priority Chips` be split into smaller, more focused modules?**
  _Cohesion score 0.1417993335801555 - nodes in this community are weakly interconnected._