// Every screen by its PLAN.md ID. W36 (stop/hold), W40, W46 and S17 are dialogs/sheets inside their parent screens;
// W42 is the global overlay in Shell. W37 Give dose opens as a sheet over the current screen (background location).
import { BrowserRouter, Navigate, Route, Routes, useLocation, type Location } from 'react-router-dom'
import { Shell } from './Shell'
import { Gate, RequireAuth, SystemGate } from './Gates'
import { DevPanel } from '../dev/DevPanel'
import { AuthLayout, ChooseWard, Connect, ForgotPin, Language, Login, Otp, SetPin, Splash, UnlockPage } from '../screens/auth/Auth'
import { Home } from '../screens/home/Home'
import { PatientsShell } from '../screens/patients/List'
import { BedCamera, DocumentViewer, HealthRecord, Meds, Notes, PatientLayout, Reports, Similar, Summary, Timeline, Vitals, WardCameras } from '../screens/patients/Profile'
import { AddReport, AdmitBed, AdmitConsent, AdmitDocuments, AdmitDone, AdmitIdentify, AdmitMedicines, AdmitReview, EmergencyAccess } from '../screens/admit/Admit'
import { ApprovalQueue, ApproveMeds, GiveDose, MedicineOrder, OverdueDose } from '../screens/meds/Meds'
import { RecordVitals } from '../screens/vitals/RecordVitals'
import { AlertDetail, AlertsInbox, FallOutcome } from '../screens/alerts/Alerts'
import { Command } from '../screens/command/Command'
import { BedTransfer, DischargeConfirm, DischargeMeds, DischargeSummary } from '../screens/discharge/Discharge'
import { Handover, MyShifts, StartShift, SwapRequest } from '../screens/shifts/Shifts'
import { BedBoard, Queue, ShiftPlan, WardOverview } from '../screens/manager/Manager'
import { ResolveConflict, SyncStatus } from '../screens/sync/Sync'
import { About, ContactSupport, Help, MyProfile, NotifSettings, PhotoSettings, Security, SettingsIndex, SettingsLanguage, SettingsShell, TextSize } from '../screens/me/Me'

function AppRoutes() {
  const loc = useLocation()
  const bg = (loc.state as { bg?: Location } | null)?.bg
  return (
    <>
      <Routes location={bg ?? loc}>
        {/* A. Sign-in and session: one layout, so the blue panel stays mounted and can narrow */}
        <Route element={<AuthLayout />}>
          <Route path="/" element={<Splash />} />
          <Route path="/language" element={<Language />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login/otp" element={<Otp />} />
          <Route path="/login/pin" element={<SetPin />} />
          <Route path="/unlock" element={<UnlockPage />} />
          <Route path="/ward" element={<ChooseWard />} />
          <Route path="/forgot-pin" element={<ForgotPin />} />
        </Route>

        <Route element={<RequireAuth><Shell /></RequireAuth>}>
          {/* B. Home by role */}
          <Route path="/home" element={<Home />} />
          {/* W37 opened by URL: sheet over Home */}
          <Route path="/doses/:doseId" element={<><Home /><Gate a="giveDose"><GiveDose /></Gate></>} />
          <Route path="/doses/:doseId/overdue" element={<Gate a="giveDose"><OverdueDose /></Gate>} />

          {/* C. Patients (list left, profile right on PC) */}
          <Route path="/patients" element={<PatientsShell />}>
            <Route path=":id" element={<PatientLayout />}>
              <Route index element={<Summary />} />
              <Route path="meds" element={<Meds />} />
              <Route path="vitals" element={<Vitals />} />
              <Route path="vitals/new" element={<Gate a="giveDose"><RecordVitals /></Gate>} />
              <Route path="reports" element={<Reports />} />
              <Route path="reports/add" element={<Gate a="admit"><AddReport /></Gate>} />
              <Route path="timeline" element={<Timeline />} />
              <Route path="notes" element={<Notes />} />
              <Route path="similar" element={<Gate a="similar"><Similar /></Gate>} />
              <Route path="record" element={<HealthRecord />} />
              <Route path="camera" element={<Gate a="camera"><BedCamera /></Gate>} />
              <Route path="orders/new" element={<Gate a={['order', 'orderDraft']}><MedicineOrder /></Gate>} />
              <Route path="discharge" element={<Gate a="discharge"><DischargeSummary /></Gate>} />
              <Route path="discharge/meds" element={<Gate a="discharge"><DischargeMeds /></Gate>} />
              <Route path="discharge/confirm" element={<Gate a="discharge"><DischargeConfirm /></Gate>} />
              <Route path="transfer" element={<Gate a="transfer"><BedTransfer /></Gate>} />
            </Route>
          </Route>
          <Route path="/documents/:docId" element={<Gate a="fullProfile"><DocumentViewer /></Gate>} />
          <Route path="/camera" element={<Gate a="camera"><WardCameras /></Gate>} />

          {/* D. Admission */}
          <Route path="/admit" element={<Gate a="admit"><AdmitBed /></Gate>} />
          <Route path="/admit/identify" element={<Gate a="admit"><AdmitIdentify /></Gate>} />
          <Route path="/admit/emergency" element={<Gate a="emergency"><EmergencyAccess /></Gate>} />
          <Route path="/admit/documents" element={<Gate a="admit"><AdmitDocuments /></Gate>} />
          <Route path="/admit/review" element={<Gate a="admit"><AdmitReview /></Gate>} />
          <Route path="/admit/medicines" element={<Gate a="admit"><AdmitMedicines /></Gate>} />
          <Route path="/admit/consent" element={<Gate a="admit"><AdmitConsent /></Gate>} />
          <Route path="/admit/done" element={<Gate a="admit"><AdmitDone /></Gate>} />

          {/* E. Medicines */}
          <Route path="/approvals" element={<Gate a="approve"><ApprovalQueue /></Gate>} />
          <Route path="/approvals/:id" element={<Gate a="approve"><ApproveMeds /></Gate>} />

          {/* G. Alerts */}
          <Route path="/alerts" element={<AlertsInbox />} />
          <Route path="/alerts/:id" element={<AlertDetail />} />
          <Route path="/alerts/:id/outcome" element={<FallOutcome />} />

          {/* H. Command */}
          <Route path="/command" element={<Gate a="command"><Command /></Gate>} />

          {/* J. Shifts (nurses) */}
          <Route path="/shift/start" element={<Gate a="nurseShifts"><StartShift /></Gate>} />
          <Route path="/shift/handover" element={<Gate a="nurseShifts"><Handover /></Gate>} />
          <Route path="/shifts" element={<Gate a="nurseShifts"><MyShifts /></Gate>} />
          <Route path="/shifts/swap" element={<Gate a="nurseShifts"><SwapRequest /></Gate>} />

          {/* K. Ward manager (Bed board read-only for nurses as "Beds") */}
          <Route path="/manager" element={<Gate a="manager"><WardOverview /></Gate>} />
          <Route path="/manager/beds" element={<Gate a="fullProfile"><BedBoard /></Gate>} />
          <Route path="/manager/queue" element={<Gate a={['queueAdd', 'manager']}><Queue /></Gate>} />
          <Route path="/manager/shift-plan" element={<Gate a="planShifts"><ShiftPlan /></Gate>} />

          {/* L. Sync */}
          <Route path="/sync" element={<SyncStatus />} />
          <Route path="/sync/conflicts/:id" element={<ResolveConflict />} />

          {/* M. Me + reused settings */}
          <Route path="/me" element={<MyProfile />} />
          <Route element={<SettingsShell />}>
            <Route path="/settings" element={<SettingsIndex />} />
            <Route path="/settings/photo" element={<PhotoSettings />} />
            <Route path="/settings/security" element={<Security />} />
            <Route path="/settings/language" element={<SettingsLanguage />} />
            <Route path="/settings/text-size" element={<TextSize />} />
            <Route path="/settings/notifications" element={<NotifSettings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/help/contact" element={<ContactSupport />} />
            <Route path="/about" element={<About />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {bg && (
        <Routes>
          <Route path="/doses/:doseId" element={<GiveDose />} />
        </Routes>
      )}
    </>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <SystemGate>
        <AppRoutes />
      </SystemGate>
      <PreSignInDev />
    </BrowserRouter>
  )
}

/** Dev panel is inside the Shell once signed in; before that it floats over the sign-in screens */
function PreSignInDev() {
  const loc = useLocation()
  return ['/', '/language', '/connect', '/login', '/login/otp', '/login/pin', '/ward', '/forgot-pin', '/unlock'].includes(loc.pathname) ? <DevPanel /> : null
}
