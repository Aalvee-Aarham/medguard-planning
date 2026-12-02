import { Link, useNavigate } from 'react-router-dom';
import { Card, PageHeader } from '../components/PageHeader';
import { HOSPITAL_ADMIN_USER, MEDGUARD_TEAM_USERS } from '../mock/auth';
import { useStore } from '../state/store';

const HOSPITAL_SCREENS = [
  { id: 'A1', route: '/login', name: 'Hospital Login (2-step + OTP)' },
  { id: 'A2', route: '/hospital', name: 'Hospital overview' },
  { id: 'A3', route: '/hospital/staff', name: 'Staff directory' },
  { id: 'A4', route: '/hospital/staff/new', name: 'Invite / edit staff' },
  { id: 'A5', route: '/hospital/staff', name: 'Deactivate staff (dialog on A3/A4)' },
  { id: 'A6', route: '/hospital/beds', name: 'Beds' },
  { id: 'A7', route: '/hospital/shift-rules', name: 'Shift rules' },
  { id: 'A8', route: '/hospital/vitals', name: 'Vitals setup' },
  { id: 'A9', route: '/hospital/formulary', name: 'Formulary additions' },
  { id: 'A10', route: '/hospital/emergency-access', name: 'Emergency access review' },
  { id: 'A11', route: '/hospital/audit', name: 'Audit log + CSV export' },
  { id: 'A12', route: '/hospital/subscription', name: 'Subscription & invoices' },
  { id: 'A13', route: '/hospital/settings', name: 'Hospital settings & consent' },
];

const MEDGUARD_SCREENS = [
  { id: 'M1', route: '/medguard/login', name: 'MedGuard Team Login (2-step + OTP)' },
  { id: 'M2', route: '/medguard', name: 'Hospitals' },
  { id: 'M3', route: '/medguard/onboard', name: 'Onboard hospital stepper' },
  { id: 'M4', route: '/medguard/hospitals/H-1/structure', name: 'Wards, rooms & beds tree' },
  { id: 'M5', route: '/medguard/hospitals/H-1/cameras', name: 'Cameras' },
  { id: 'M6', route: '/medguard/cameras/CAM-02/mapping', name: 'Bed-zone mapping (SVG draw + test)' },
  { id: 'M7', route: '/medguard/hospitals/H-1/infra', name: 'Servers & registered devices' },
  { id: 'M8', route: '/medguard/billing', name: 'Plans & billing' },
  { id: 'M9', route: '/medguard/formulary', name: 'Base formulary' },
  { id: 'M10', route: '/medguard/bmdc', name: 'BMDC check log' },
  { id: 'M11', route: '/medguard/support', name: 'Support lookup (no health data)' },
  { id: 'M12', route: '/medguard/audit', name: 'Team audit log + CSV export' },
];

export function ScreenIndex() {
  const { dispatch } = useStore();
  const navigate = useNavigate();

  const openAs = (area: 'hospital' | 'medguard', route: string) => {
    if (route === '/login' || route === '/medguard/login') {
      dispatch({ type: 'logout' });
      navigate(route);
      return;
    }
    dispatch({
      type: 'login',
      user: area === 'hospital' ? HOSPITAL_ADMIN_USER : MEDGUARD_TEAM_USERS[0],
    });
    navigate(route);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-8">
      <PageHeader
        screenId="DEV"
        title="All 25 screens (A1–A13, M1–M12)"
        subtitle="Developer QA index. Clicking any screen signs in as that area's demo user and navigates directly."
        actions={
          <Link to="/login" className="btn-secondary">
            Back to login
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card title="Hospital Admin (A1–A13)">
          <ul className="divide-y divide-border-subtle">
            {HOSPITAL_SCREENS.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <span className="mr-2 font-bold tabular-nums text-primary-700">{s.id}</span>
                  <span>{s.name}</span>
                </div>
                <button type="button" onClick={() => openAs('hospital', s.route)} className="btn-tertiary h-8 px-2.5 text-xs">
                  Open →
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="MedGuard Team (M1–M12)">
          <ul className="divide-y divide-border-subtle">
            {MEDGUARD_SCREENS.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <span className="mr-2 font-bold tabular-nums text-primary-700">{s.id}</span>
                  <span>{s.name}</span>
                </div>
                <button type="button" onClick={() => openAs('medguard', s.route)} className="btn-tertiary h-8 px-2.5 text-xs">
                  Open →
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
