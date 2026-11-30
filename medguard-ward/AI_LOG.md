# AI Log: MedGuard Ward frontend

A running record of how the Ward app (App 2 of 4, GitHub issue #3) is being built: what was read, each decision and deviation from the plan, what each file does, how it was tested, and what is still open. Newest steps are at the bottom of section 3.

- **Started:** 26 Nov 2026
- **Folder:** `medguard-ward/`
- **Branch:** `issue-3-ward-frontend`
- **Spec:** [PLAN.md](PLAN.md) + [WARD_APP_UIUX.md](WARD_APP_UIUX.md) (UIUX wins where it records a later decision, e.g. consent W30 is required, fall alarm has 3 buttons)

---

## 1. Sources read before building

| File | What I took from it |
|---|---|
| GitHub issue #3 | Scope: 71 screens, mock data only, same mock cast as other apps, name routes by plan IDs, PR says `Closes #3`. "Be extra careful" list (allergy strip, AI meds need approval, fall alarm with sound off, confirm card for voice, offline conflicts, roles) |
| `PLAN.md` | Screens and routes, components, roles table (section 8), mock cast and Dev panel (section 9), defaults, build order, Done-when list |
| `WARD_APP_UIUX.md` | Decisions 1–8 (section 14), manager screen list (section 9), state list (section 6), alert tiers, design system (flat: no glass, no gradients) |
| `../README.md` | Stack, GSAP rules (150–250 ms, never animate Give dose / fall alarm / allergy strip / confirm dialogs, `gsap.matchMedia` for reduced motion), PWA manifest values |
| `../medguard-health-profile/` | Sister app with the same stack and tokens. Reused its theme CSS base, UI kit pattern, i18n hook (English text is the key, `bn.json` maps it) and `i18n-check.mjs` script |

## 2. Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Flat design only (no glass/neumorphism that the Health Profile redesign added) | WARD_APP_UIUX section 11: "Flat design... No gradients, glass effects" |
| D2 | Self-checks run with Node 24's built-in TypeScript support (`npm run check`), no test framework | PLAN.md allows only listed libraries |
| D3 | Seed times are relative to *now*. Saved data older than 6 h is re-seeded (device, settings, sign-in kept) | Keeps Overdue / Now / Next visible on any day. First tried shifting every timestamp forward, dropped it: HH:MM schedules and shift kinds drift out of step |
| D4 | Motion and effects (asked for by the user mid-build): micro-transitions, 3D parallax on splash/sign-in/empty states, scroll-triggered reveals, a calm particle background on splash/sign-in, kinetic splash title, count-up stats, 3D hover tilt on patient/bed cards (PC), frosted top bar, arrow-key spatial navigation on the bed board. Skipped: Three.js/Babylon, Lottie, cursor effects, auto-scroll strips | "Medical app, nothing funky." Effects never touch Give dose, fall alarm, allergy strip or confirm dialogs (README safety rule), and all switch off under reduce motion. Glass and particles go a little past WARD_APP_UIUX's "flat" rule, so they stay on the top bar and pre-sign-in screens only |
| D5 | Alert text is stored as an English i18n key + `vars` (e.g. `'Fall: Bed {bed}'`, `{bed: 7}`) | Alerts must show in Bangla too; drug names travel as vars so they are never translated |
| D6 | State types + `initial()` live in `state/init.ts` (no JSX); a 10-line resolve hook (`scripts/ts-resolve.mjs`) lets Node run the self-check on extensionless imports | Node can't load `.tsx` or resolve extensionless TS imports on its own |

## 3. Build steps

1. Read issue #3, PLAN.md, WARD_APP_UIUX.md, README, sister app code.
2. Created branch `issue-3-ward-frontend`.
3. Scaffolded Vite project by hand (`package.json`, `vite.config.ts` with PWA manifest, `tsconfig.json`, `index.html`, icons copied from sister app). Installed: react, react-dom, react-router-dom, lucide-react, recharts, gsap, @gsap/react; dev: vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite, typescript, vite-plugin-pwa.
4. `src/index.css`: theme tokens + base copied from sister app, decorative styles dropped; added fall-alarm pulse (1/s), face blur, paper look for mock prescription photos.
5. `src/mock/types.ts`: all data types from PLAN.md section 9.
6. `src/lib/`: `format.ts` (dates, 12 h times, English digits), `perms.ts` (`can()` from section 8 table, intern = doctor + tier, manager approves only with senior flag), `clinical.ts` (dose groups Overdue >30 min late / Now ±30 min / Next 12 h, schedules, allergy-class + duplicate check, vitals ranges, shift pattern, formulary), `parse.ts` (command parser, Bangla words + digits), `sound.ts` (Web Audio beeps + vibration), `motion.ts` (copied).
7. `src/mock/seed.ts`: mock cast from PLAN.md section 9, doses relative to now, 2 approval requests, 3 queue entries, handover from Nurse Mitu, shifts for 14 days (week 2 unpublished for W58). Admission fixtures: QR patient Sufia Khatun (penicillin allergy) whose AI-read prescription includes amoxicillin, so W34/W29 shows the allergy warning.
8. `src/state/`: `init.ts` (types + initial state), `store.tsx` (context, `write()` = apply + audit + queue when server unreachable, replay on reconnect, app-wide 60 s fall escalation, re-seed when stale), `actions.ts` (pure mutators), `select.ts` (read helpers).
9. `scripts/selfcheck.ts` (`npm run check`): parser EN/BN, allergy check, roles, seed groups, no dose before approval, dose never overwritten, fall escalation at 60 s + one responder, offline replay creates a conflict without overwriting. **Passed first run.**
10. Components: `ui.tsx`, `overlays.tsx` (Sheet gets `instant` so Give dose isn't delayed), `art.tsx` copied/adapted from sister app; new `status.tsx` (StatusChip colour+icon+word, SourceLabel, AiField), `patient.tsx` (PatientHeader, AllergyStrip with 3 states: list / none / not recorded), `DoseRow.tsx`, `media.tsx` (Paper original, CameraView with blurred faces, VitalsChart, useSpeech), `states.tsx`.
11. App shell: `Shell.tsx` (top bar, sidebar ≥768 px, bottom bar, offline/server/conflict/fall/high-alert banners), `FallAlarm.tsx` (W42 overlay), `Gates.tsx` (RequireAuth, role Gate, lock overlay keeps the page mounted, auto-lock, forced update, maintenance).
12. Sign-in screens W1–W9 (`screens/auth/Auth.tsx`).

13. Effects module `components/fx.tsx` (ParticleField, Reveal, KineticTitle, useTilt) + CSS (tilt, frosted top bar, 180 ms page transition). Used on splash/sign-in, lists, patient rows, bed board, manager stats.
14. All screens written: `screens/home`, `patients` (List + Profile: W13–W23 + ward cameras), `admit` (W24–W32), `meds` (W33–W38, shared `ApproveLines`), `vitals` (W39–W40), `alerts` (W41, W43, W44), `command` (W45–W46, shared `ConfirmCard`), `discharge` (W47–W50), `shifts` (W51–W54), `manager` (W55–W58), `sync` (W59–W60), `me` (W61, S1, S2, S7–S10, S14–S17). Router `app/routes.tsx` (W37 opens as a sheet over the current screen), Dev panel `dev/DevPanel.tsx`.
15. `tsc -b` clean, `vite build` + PWA pass (main bundle 206 kB gzip, charts split).
16. **Bug found in testing:** `useEffect(() => window.scrollTo(0, 0))` crashed every signed-in page. Recent Chromium makes `scrollTo` return a Promise, and React treats the return value as a cleanup. Fixed with a block body (also in FallAlarm).
17. **Behaviour found in testing:** at 8 PM the fall alarm for Bed 7 went to the night nurse (Joba), not Rina. That's correct (the assigned nurse is whoever is on duty), but the top bar still showed Rina's time left. Added `onDutyIds` / `myShiftEnd`: the top bar says "Off shift" and Home says who now gets alarms for your beds.
18. Dev button moved to a left-edge tab (it covered the alarm's Resolved button, then the banner's Open link). Dev sheet sits above the fall alarm so "Fast-forward 60 s" works during it.

## 4. Testing (headless Edge + playwright-core, run from the session scratchpad, not added to the project)

- `npm run check`: all self-check assertions pass.
- Key flows (PLAN.md section 7), on the dev server at 390 px, all **PASS**, 0 console errors: sign-in W1→W6 (incl. uninvited number rejected) · W37 Give dose (allergy strip, "Visit seen by camera", 2 taps) · Flow 1 admission → consent → approval with allergy warning (Approve locked until acknowledged) → first dose · Flow 2 fall → fast-forward → escalated → I am going → W43 · Flow 3 command "Bed 7 BP 120 by 80" → confirm card → W16 · Flow 4 offline 2 doses → banner "2 actions waiting" → conflict → W60 · Flow 5 discharge Bed 2 → Cleaning · Flow 6 handover → incoming acknowledges · manager bottom bar.
- Route sweep: 55 routes × 6 roles at phone (390), tablet (820), PC (1366): **0 console errors** at all three widths. Role gates show "Your role can't see this" where expected (manager on Similar cases and Command, admission desk on a full profile).

## 5. Session 2 (29 Nov 2026): Bangla, layouts, states

1. **Bangla:** copied the 125 overlapping strings from the Health Profile app's `bn.json` (same terms across apps), then translated the remaining ~790 in two batches, including strings the extractor can't see (status-chip words, role/frequency/shift labels, inline label maps, ternary alert titles, alert text written in `seed.ts` and the Dev panel). Clinical staff tone; English digits; drug names, route codes and sample document text stay as written (`KEEP` list in `scripts/i18n-check.mjs`).
2. **i18n check hardened:** `npm run i18n -- --strict` now also fails if a Bangla entry drops or changes a `{placeholder}` (a dose or count would vanish from the screen) or uses Bangla digits. Verified by planting both faults: it caught them.
3. **Runtime check:** swept all 55 routes in Bangla mode, collecting the dev build's `[i18n] missing bn:` warnings. 4 found (Prescriptions, Tests, days, the no-access message), fixed; re-sweep: none missing. The command placeholder is now plain text (an example command, not UI copy). Alerts tab reads "Open alerts (n)" so the Bangla is natural.
4. **Layouts:** reviewed the sweep screenshots. Phone Bangla fits (bottom bar, top bar, dose rows, header + allergy strip); tablet sidebar and PC two-pane patient view are correct. PC patient tabs scroll sideways at 1366 px, which is acceptable.
5. **States clicked through** (`pw/states.mjs`): W7 lock keeps a half-written note and rejects a wrong PIN · forced update blocks until updated · maintenance → continue offline → server banner · camera and mic permission denied · forced load error → error state → recovers. All pass, 0 page errors.
6. Dev server note: Vite binds `localhost` (IPv6 on this machine), so the tests start it with `--host 127.0.0.1`.
7. **Regression:** self-check, `tsc -b`, `vite build`, strict i18n and all 6 key flows pass again; 0 console errors.

## 6. Done when (PLAN.md section 14)

- [x] All 61 + 10 screens reachable at phone, tablet and PC widths (route sweep at 390 / 820 / 1366 px; W36, W40, W42, W46 and S17 are dialogs/sheets, covered by the flows)
- [x] Patient header + allergy strip on every patient screen (incl. Give dose sheet, confirm cards, approval, discharge, conflict)
- [x] Give dose and acknowledge alarm ≤ 2 taps from Home (Give → Given; the alarm appears by itself → I am going)
- [x] Fall alarm works with sound off (vibration + full-screen visual + 1/s pulse), escalates at 60 s (self-check + Flow 2)
- [x] No AI-read med reaches a dose list without approval (self-check + Flow 1)
- [x] Every command/voice action goes through a confirm card (W46, W40)
- [x] Offline: actions queue, banner counts them, conflicts never auto-overwrite (self-check + Flow 4)
- [x] Every dangerous action has confirm + reason (stop, hold, reject line, discharge, transfer, queue priority, emergency access, decline urgency/swap, conflict resolution)
- [x] Bangla + English complete (strict check + runtime sweep); status always colour + icon + word (`StatusChip`)

## 7. Still open

- Not done: copying the Playwright scripts into the repo (they need `playwright-core` and a local Edge, so they stay in the session scratchpad); 200% text-size check by eye; the `min`/`h` units in durations stay English (digits default).
- Push and PR: waiting for the user. `PLAN.md` (their edits) and `WARD_APP_UIUX.md` are not in the commit; ask before including them.
