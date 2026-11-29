// A drawn "photo" of a paper prescription for the mock (no real images in the repo).
// Numbered lines match the extracted lines beside it; the active line is highlighted on the paper.
// It shows what the doctor wrote (asWritten), which can differ from what the AI read.
import { HOSPITAL } from '../../mock/data';
import type { MedOrder, Patient } from '../../mock/types';
import { formatDate } from '../../utils/format';

const HAND = "'Segoe Script', 'Bradley Hand', 'Comic Sans MS', cursive";
const LINE_Y = (i: number) => 214 + i * 64;

export function PrescriptionImage({ order, patient, active, label }: { order: MedOrder; patient?: Patient; active?: string; label: string }) {
  const height = Math.max(470, LINE_Y(order.lines.length) + 110);
  return (
    <svg viewBox={`0 0 400 ${height}`} role="img" aria-label={label} className="block w-full">
      {/* Table under the paper, so it reads as a photo. */}
      <rect width="400" height={height} fill="#D9DEE5" />
      <g transform="rotate(-1.2 200 240)">
        <rect x="22" y="16" width="356" height={height - 34} rx="3" fill="#00000014" transform="translate(3 4)" />
        <rect x="22" y="16" width="356" height={height - 34} rx="3" fill="#FFFEF9" />
        {/* Printed letterhead */}
        <text x="40" y="48" fontSize="17" fontWeight="700" fill="#1D3A6B" fontFamily="Inter, sans-serif">{HOSPITAL}</text>
        <text x="40" y="66" fontSize="11" fill="#475467" fontFamily="Inter, sans-serif">Neuro Ward B · Dhaka</text>
        <line x1="40" y1="78" x2="360" y2="78" stroke="#1D3A6B" strokeWidth="1.5" />
        <text x="40" y="100" fontSize="11" fill="#7B8BA1" fontFamily="Inter, sans-serif">Name</text>
        <text x="40" y="124" fontSize="11" fill="#7B8BA1" fontFamily="Inter, sans-serif">Bed</text>
        <text x="200" y="124" fontSize="11" fill="#7B8BA1" fontFamily="Inter, sans-serif">Date</text>
        <line x1="80" y1="104" x2="360" y2="104" stroke="#D0D5DD" strokeDasharray="2 3" />
        <line x1="80" y1="128" x2="180" y2="128" stroke="#D0D5DD" strokeDasharray="2 3" />
        <line x1="236" y1="128" x2="360" y2="128" stroke="#D0D5DD" strokeDasharray="2 3" />
        {/* Handwriting */}
        <text x="86" y="101" fontSize="16" fill="#1F2A60" fontFamily={HAND}>{patient?.name ?? ''}{patient ? `, ${patient.age}${patient.sex}` : ''}</text>
        <text x="90" y="125" fontSize="16" fill="#1F2A60" fontFamily={HAND}>{order.bedId}</text>
        <text x="242" y="125" fontSize="15" fill="#1F2A60" fontFamily={HAND}>{formatDate(order.submittedAt)}</text>
        <text x="40" y="180" fontSize="34" fontWeight="700" fill="#1F2A60" fontFamily="Georgia, serif">℞</text>

        {order.lines.map((l, i) => {
          const y = LINE_Y(i);
          const unsure = l.confidence !== undefined && l.confidence < 0.75;
          return (
            <g key={l.id}>
              {active === l.id && <rect x="32" y={y - 26} width="336" height="56" rx="6" fill="#D1E3FF" stroke="#1D5FBF" strokeWidth="2" />}
              <circle cx="50" cy={y - 6} r="10" fill="#1D5FBF" />
              <text x="50" y={y - 2} fontSize="12" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Inter, sans-serif">{i + 1}</text>
              <text
                x="70" y={y} fontSize="18" fill="#1F2A60" fontFamily={HAND}
                // A messier hand where the AI was unsure.
                transform={unsure ? `skewX(-8) translate(${y * 0.14} 0)` : undefined}
                opacity={unsure ? 0.8 : 1}
              >
                {l.drug} {l.asWritten ?? l.dose}
              </text>
              <text x="86" y={y + 22} fontSize="14" fill="#1F2A60" fontFamily={HAND}>{l.frequency}</text>
            </g>
          );
        })}

        {/* Signature */}
        <path d={`M240 ${height - 78} c 10 -24, 22 10, 30 -6 s 14 -18, 20 2 s 12 10, 30 -10`} stroke="#1F2A60" strokeWidth="1.8" fill="none" />
        <line x1="230" y1={height - 66} x2="360" y2={height - 66} stroke="#98A2B3" />
        <text x="232" y={height - 50} fontSize="11" fill="#475467" fontFamily="Inter, sans-serif">{order.prescriber}</text>
      </g>
    </svg>
  );
}
