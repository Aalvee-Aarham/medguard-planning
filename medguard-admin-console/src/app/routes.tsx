import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { LockScreen } from './LockScreen';
import { RequireArea } from './RequireArea';
import { HospitalShell, MedguardShell } from './Shells';
import { ForcedUpdate, Maintenance } from './SystemStates';
import { useIdleLock } from './useIdleLock';
import { Toasts } from '../components/Toasts';
import { DevPanel } from '../dev/DevPanel';
import { ScreenIndex } from '../dev/ScreenIndex';
import { AreaLogin } from '../screens/auth/AreaLogin';
import { A2Overview } from '../screens/hospital/A2Overview';
import { A3Staff } from '../screens/hospital/A3Staff';
import { A4StaffForm } from '../screens/hospital/A4StaffForm';
import { A6Beds } from '../screens/hospital/A6Beds';
import { A7ShiftRules } from '../screens/hospital/A7ShiftRules';
import { A8Vitals } from '../screens/hospital/A8Vitals';
import { A9Formulary } from '../screens/hospital/A9Formulary';
import { A10EmergencyAccess } from '../screens/hospital/A10EmergencyAccess';
import { A11Audit } from '../screens/hospital/A11Audit';
import { A12Subscription } from '../screens/hospital/A12Subscription';
import { A13Settings } from '../screens/hospital/A13Settings';
import { M2Hospitals } from '../screens/medguard/M2Hospitals';
import { M3Onboard } from '../screens/medguard/M3Onboard';
import { M4Structure } from '../screens/medguard/M4Structure';
import { M5Cameras } from '../screens/medguard/M5Cameras';
import { M6Mapping } from '../screens/medguard/M6Mapping';
import { M7Infra } from '../screens/medguard/M7Infra';
import { M8Billing } from '../screens/medguard/M8Billing';
import { M9Formulary } from '../screens/medguard/M9Formulary';
import { M10Bmdc } from '../screens/medguard/M10Bmdc';
import { M11Support } from '../screens/medguard/M11Support';
import { M12Audit } from '../screens/medguard/M12Audit';
import { useStore } from '../state/store';

function RootFrame() {
  const { session, forceUpdate, maintenance } = useStore();
  useIdleLock();

  const locked = session === 'locked';
  return (
    <>
      <div inert={locked}>
        {forceUpdate ? <ForcedUpdate /> : maintenance.mode === 'now' ? <Maintenance /> : <Outlet />}
      </div>
      {locked && <LockScreen />}
      <Toasts />
      {import.meta.env.DEV && <DevPanel />}
    </>
  );
}

function RootRedirect() {
  const { session, user } = useStore();
  if (session === 'out') return <Navigate to="/login" replace />;
  return <Navigate to={user.area === 'hospital' ? '/hospital' : '/medguard'} replace />;
}

export const router = createBrowserRouter(
  [
  {
    element: <RootFrame />,
    children: [
      { path: '/', element: <RootRedirect /> },
      { path: '/login', element: <AreaLogin area="hospital" /> },
      { path: '/medguard/login', element: <AreaLogin area="medguard" /> },
      ...(import.meta.env.DEV ? [{ path: '/dev/screens', element: <ScreenIndex /> }] : []),

      {
        element: <RequireArea area="hospital" />,
        children: [
          {
            path: '/hospital',
            element: <HospitalShell />,
            children: [
              { index: true, element: <A2Overview /> },
              { path: 'staff', element: <A3Staff /> },
              { path: 'staff/new', element: <A4StaffForm /> },
              { path: 'staff/:id', element: <A4StaffForm /> },
              { path: 'beds', element: <A6Beds /> },
              { path: 'shift-rules', element: <A7ShiftRules /> },
              { path: 'vitals', element: <A8Vitals /> },
              { path: 'formulary', element: <A9Formulary /> },
              { path: 'emergency-access', element: <A10EmergencyAccess /> },
              { path: 'audit', element: <A11Audit /> },
              { path: 'subscription', element: <A12Subscription /> },
              { path: 'settings', element: <A13Settings /> },
            ],
          },
        ],
      },

      {
        element: <RequireArea area="medguard" />,
        children: [
          {
            path: '/medguard',
            element: <MedguardShell />,
            children: [
              { index: true, element: <M2Hospitals /> },
              { path: 'onboard', element: <M3Onboard /> },
              { path: 'hospitals/:id/structure', element: <M4Structure /> },
              { path: 'hospitals/:id/cameras', element: <M5Cameras /> },
              { path: 'cameras/:camId/mapping', element: <M6Mapping /> },
              { path: 'hospitals/:id/infra', element: <M7Infra /> },
              { path: 'billing', element: <M8Billing /> },
              { path: 'formulary', element: <M9Formulary /> },
              { path: 'bmdc', element: <M10Bmdc /> },
              { path: 'support', element: <M11Support /> },
              { path: 'audit', element: <M12Audit /> },
            ],
          },
        ],
      },

      { path: '*', element: <RootRedirect /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
