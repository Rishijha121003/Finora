/**
 * Custom editorial SVG illustrations for Finora's landing page.
 * Uses Finora's palette (#2563EB blue, #B8F35B lime, #0F172A navy, #E2E8F0 slate)
 * with consistent 1.75px stroke weights.
 */

export function MoneyFlowIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      className={className}
      role="img"
      aria-label="Illustration of money flow between Bank and Cash accounts"
    >
      <rect x="8" y="8" width="404" height="244" rx="22" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Bank Account Node */}
      <rect x="34" y="42" width="150" height="86" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.5" />
      <rect x="50" y="58" width="28" height="28" rx="8" fill="#2563EB" />
      <path d="M57 74H71M59 70V74M64 70V74M69 70V74M57 67L64 63L71 67" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="88" y="61" width="70" height="8" rx="4" fill="#0F172A" />
      <rect x="88" y="75" width="46" height="6" rx="3" fill="#64748B" fillOpacity="0.45" />
      <rect x="50" y="100" width="114" height="12" rx="6" fill="#FFFFFF" />
      <rect x="56" y="104" width="64" height="4" rx="2" fill="#2563EB" />

      {/* Cash Wallet Node */}
      <rect x="236" y="132" width="150" height="86" rx="16" fill="#F7FEE7" stroke="#BEF264" strokeWidth="1.5" />
      <rect x="252" y="148" width="28" height="28" rx="8" fill="#B8F35B" />
      <rect x="259" y="156" width="14" height="11" rx="2.5" stroke="#0F172A" strokeWidth="1.5" />
      <circle cx="269" cy="161.5" r="1.5" fill="#0F172A" />
      <rect x="290" y="151" width="68" height="8" rx="4" fill="#0F172A" />
      <rect x="290" y="165" width="44" height="6" rx="3" fill="#475569" fillOpacity="0.45" />
      <rect x="252" y="190" width="114" height="12" rx="6" fill="#FFFFFF" />
      <rect x="258" y="194" width="48" height="4" rx="2" fill="#16A34A" />

      {/* Neutral Transfer Bridge */}
      <path
        d="M184 85 C235 85, 250 105, 260 132"
        stroke="#2563EB"
        strokeWidth="2"
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <circle cx="242" cy="96" r="16" fill="#0F172A" />
      <path
        d="M236 94H248M245 91L248 94L245 97M248 98H236M239 95L236 98L239 101"
        stroke="#B8F35B"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Net Balance Footer Pill */}
      <rect x="34" y="164" width="150" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="50" y="179" width="54" height="6" rx="3" fill="#94A3B8" />
      <rect x="50" y="194" width="94" height="10" rx="5" fill="#0F172A" />
    </svg>
  );
}

export function TransactionLedgerIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 380 220"
      fill="none"
      className={className}
      role="img"
      aria-label="Illustration of categorized income, expense, and refund ledger entries"
    >
      <rect x="6" y="6" width="368" height="208" rx="20" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Row 1: Income */}
      <rect x="24" y="26" width="332" height="48" rx="12" fill="#F8FAFC" />
      <circle cx="48" cy="50" r="12" fill="#ECFDF5" />
      <path d="M52 46L44 54M44 54H50M44 54V48" stroke="#16A34A" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="72" y="42" width="96" height="7" rx="3.5" fill="#0F172A" />
      <rect x="72" y="54" width="56" height="5" rx="2.5" fill="#94A3B8" />
      <rect x="276" y="44" width="64" height="12" rx="6" fill="#DCFCE7" />

      {/* Row 2: Expense */}
      <rect x="24" y="86" width="332" height="48" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
      <circle cx="48" cy="110" r="12" fill="#EFF6FF" />
      <path d="M44 114L52 106M52 106H46M52 106V112" stroke="#2563EB" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="72" y="102" width="112" height="7" rx="3.5" fill="#0F172A" />
      <rect x="72" y="114" width="68" height="5" rx="2.5" fill="#94A3B8" />
      <rect x="284" y="104" width="56" height="12" rx="6" fill="#E2E8F0" />

      {/* Row 3: Refund linked */}
      <rect x="24" y="146" width="332" height="48" rx="12" fill="#F7FEE7" stroke="#D9F99D" strokeWidth="1.2" />
      <circle cx="48" cy="170" r="12" fill="#B8F35B" />
      <path d="M44 168C45.5 165.5 48.5 164.5 51 166C53.5 167.5 54 171 52 173.5C50 176 46 176 44 173" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="72" y="162" width="88" height="7" rx="3.5" fill="#0F172A" />
      <rect x="72" y="174" width="74" height="5" rx="2.5" fill="#475569" fillOpacity="0.6" />
      <rect x="276" y="164" width="64" height="12" rx="6" fill="#B8F35B" />
    </svg>
  );
}

export function CsvPipelineIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 200"
      fill="none"
      className={className}
      role="img"
      aria-label="Illustration of CSV statement rows being classified and deduplicated"
    >
      {/* Source CSV Sheet */}
      <rect x="12" y="28" width="124" height="144" rx="16" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="28" y="46" width="52" height="8" rx="4" fill="#2563EB" />
      <rect x="28" y="68" width="92" height="6" rx="3" fill="#CBD5E1" />
      <rect x="28" y="84" width="76" height="6" rx="3" fill="#CBD5E1" />
      <rect x="28" y="100" width="88" height="6" rx="3" fill="#CBD5E1" />
      <rect x="28" y="116" width="66" height="6" rx="3" fill="#CBD5E1" />
      <rect x="28" y="136" width="92" height="16" rx="8" fill="#EFF6FF" />

      {/* Connector Arrows */}
      <path d="M142 100H174" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
      <path d="M168 94L174 100L168 106" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Classifier Engine Node */}
      <rect x="180" y="54" width="74" height="92" rx="18" fill="#0F172A" />
      <circle cx="217" cy="88" r="14" fill="#B8F35B" />
      <path d="M212 88L215.5 91.5L223 84" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="196" y="114" width="42" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.85" />
      <rect x="202" y="126" width="30" height="5" rx="2.5" fill="#94A3B8" />

      <path d="M260 100H292" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
      <path d="M286 94L292 100L286 106" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Verified Output Rows */}
      <rect x="298" y="28" width="110" height="144" rx="16" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
      <rect x="312" y="44" width="82" height="28" rx="8" fill="#ECFDF5" />
      <circle cx="324" cy="58" r="4" fill="#16A34A" />
      <rect x="334" y="55" width="48" height="6" rx="3" fill="#0F172A" />

      <rect x="312" y="84" width="82" height="28" rx="8" fill="#EFF6FF" />
      <circle cx="324" cy="98" r="4" fill="#2563EB" />
      <rect x="334" y="95" width="48" height="6" rx="3" fill="#0F172A" />

      <rect x="312" y="124" width="82" height="28" rx="8" fill="#FFFBEB" />
      <circle cx="324" cy="138" r="4" fill="#D97706" />
      <rect x="334" y="135" width="40" height="6" rx="3" fill="#92400E" />
    </svg>
  );
}

export function SpendingAnalyticsIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 380 200"
      fill="none"
      className={className}
      role="img"
      aria-label="Illustration of monthly spending trends and category bars"
    >
      <rect x="8" y="8" width="364" height="184" rx="20" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Subtle gridlines */}
      <line x1="34" y1="54" x2="346" y2="54" stroke="#F1F5F9" strokeWidth="1.2" />
      <line x1="34" y1="94" x2="346" y2="94" stroke="#F1F5F9" strokeWidth="1.2" />
      <line x1="34" y1="134" x2="346" y2="134" stroke="#F1F5F9" strokeWidth="1.2" />

      {/* Category Bars */}
      <rect x="44" y="92" width="28" height="68" rx="8" fill="#DBEAFE" />
      <rect x="88" y="68" width="28" height="92" rx="8" fill="#93C5FD" />
      <rect x="132" y="80" width="28" height="80" rx="8" fill="#60A5FA" />
      <rect x="176" y="48" width="28" height="112" rx="8" fill="#2563EB" />
      <rect x="220" y="64" width="28" height="96" rx="8" fill="#B8F35B" />
      <rect x="264" y="76" width="28" height="84" rx="8" fill="#2563EB" fillOpacity="0.75" />
      <rect x="308" y="56" width="28" height="104" rx="8" fill="#0F172A" />

      {/* Trend Line */}
      <path
        d="M58 84 C95 60, 145 74, 190 42 C232 48, 272 68, 322 46"
        stroke="#0F172A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="190" cy="42" r="5.5" fill="#B8F35B" stroke="#0F172A" strokeWidth="2" />
      <circle cx="322" cy="46" r="5.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}
