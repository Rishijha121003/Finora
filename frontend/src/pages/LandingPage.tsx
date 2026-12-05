import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  FileBarChart2,
  Landmark,
  ListOrdered,
  Lock,
  Menu,
  PieChart,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  CsvPipelineIllustration,
  MoneyFlowIllustration,
  SpendingAnalyticsIllustration,
  TransactionLedgerIllustration,
} from '../components/landing/FinoraIllustrations';

type ShowcaseKey = 'dashboard' | 'transactions' | 'accounts' | 'analytics' | 'csv';

const SHOWCASE_DATA: Record<
  ShowcaseKey,
  {
    tab: string;
    heading: string;
    description: string;
    highlights: string[];
  }
> = {
  dashboard: {
    tab: 'Dashboard',
    heading: 'Monthly overview without spreadsheet clutter',
    description:
      'Review your combined balance, monthly income, savings rate, net remaining cashflow, account distribution donut, category bars, and recent transactions in one place.',
    highlights: [
      'Switch months seamlessly using the Month Picker',
      'Quick-launch Add Income or Add Expense from the hero',
      'Drill straight into any category or account',
    ],
  },
  transactions: {
    tab: 'Transactions',
    heading: 'Filterable ledger with inline editing',
    description:
      'Search and filter every transaction by month, type, account, category, or payment method (UPI, Card, Bank Transfer, Cash).',
    highlights: [
      'Edit details inside a slide-over drawer without losing context',
      'Link refunds to original expenses so net category spend stays accurate',
      'Export filtered results to CSV anytime',
    ],
  },
  accounts: {
    tab: 'Accounts',
    heading: 'Bank and Cash wallets tracked separately',
    description:
      'Keep individual Bank accounts and Cash wallets organized while tracking combined net worth and internal transfers.',
    highlights: [
      'Create, rename, and archive accounts safely',
      'Preview post-transfer balances before confirming a move',
      'Open account-specific transaction history in one click',
    ],
  },
  analytics: {
    tab: 'Analytics & Reports',
    heading: 'Compare months and understand spending shifts',
    description:
      'Inspect 3, 6, or 12-month cashflow trends, Cash vs. Bank spending splits, and month-over-month category changes.',
    highlights: [
      'Category breakdown donut with center total',
      'Dedicated Cash vs. Bank breakdown bar',
      'Download monthly report CSVs with one click',
    ],
  },
  csv: {
    tab: 'Smart CSV Import',
    heading: 'Preview, classify, and verify statements first',
    description:
      'Upload .csv or .txt exports, inspect a client-side preview, review merchant suggestions and duplicate flags, and confirm in bulk.',
    highlights: [
      'Adjust type, payment method, and category per row',
      'Filter by Needs Review, Ready, or Duplicates',
      'Teach merchant rules from your category edits',
    ],
  },
};

function RevealBlock({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseKey>('dashboard');

  const currentShowcase = SHOWCASE_DATA[activeShowcase];

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-[#0F172A]"
      style={{
        background: 'linear-gradient(145deg, #E4F0FC 0%, #F2F8F1 48%, #EAF3FC 100%)',
      }}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* 1. Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#B8F35B] text-white shadow-2xs">
              <span className="font-display text-[15px] font-extrabold tracking-tight">F</span>
            </span>
            <span className="font-display text-[18px] font-bold tracking-tight text-[#0F172A]">
              Finora
            </span>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-[14px] font-medium text-[#334155] transition-colors hover:text-[#0F172A]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-[14px] font-medium text-[#334155] transition-colors hover:text-[#0F172A]"
            >
              How it works
            </a>
            <a
              href="#benefits"
              className="text-[14px] font-medium text-[#334155] transition-colors hover:text-[#0F172A]"
            >
              Benefits
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              to="/login"
              className="inline-flex min-h-[38px] items-center rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#2563EB] px-5 py-1.5 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#1D4ED8]"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#0F172A] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-5 py-4 md:hidden">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-2">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                How it works
              </a>
              <a
                href="#benefits"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                Benefits
              </a>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#F1F5F9] pt-3">
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[13px] font-semibold text-[#0F172A]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#2563EB] text-[13px] font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* 2. Hero Section */}
        <section className="mx-auto max-w-7xl px-5 pt-14 pb-16 sm:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <h1 className="font-display text-[38px] font-bold leading-[1.06] tracking-[-0.03em] text-[#0F172A] sm:text-[54px]">
                Your Money. Your Clarity. Your Finora.
              </h1>

              <p className="max-w-xl text-[16px] leading-relaxed text-[#475569] sm:text-[18px]">
                Track your income, manage your expenses and understand where every rupee goes —
                all in one place.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/register"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#2563EB] px-7 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-all hover:bg-[#1D4ED8] hover:shadow-md"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex min-h-[46px] items-center rounded-full border border-[#CBD5E1] bg-white/90 px-6 py-2.5 text-[14px] font-semibold text-[#0F172A] transition-colors hover:bg-white"
                >
                  Explore Features
                </a>
              </div>

              <p className="flex items-center gap-2 pt-1 text-[13px] text-[#64748B]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <span>Private by design — no UPI PINs, OTPs, or bank logins required.</span>
              </p>
            </div>

            {/* Original Vector Composition */}
            <div className="relative lg:col-span-6">
              <div className="rounded-[28px] border border-white/90 bg-white/85 p-5 shadow-[0_24px_60px_-20px_rgba(37,99,235,0.18)] backdrop-blur-md sm:p-6">
                <MoneyFlowIllustration className="h-auto w-full" />
              </div>
              <div className="mt-4 rounded-2xl border border-white/90 bg-white/95 p-3 shadow-md backdrop-blur-sm sm:ml-auto sm:max-w-[300px] lg:-mt-10 lg:mr-6">
                <TransactionLedgerIllustration className="h-auto w-full" />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Feature Storytelling (Varied Compositions) */}
        <section id="features" className="mx-auto max-w-7xl space-y-12 px-5 py-12 sm:px-8">
          <RevealBlock>
            <div className="max-w-2xl">
              <h2 className="font-display text-[30px] font-bold tracking-tight text-[#0F172A] sm:text-[36px]">
                Designed around how real personal finances work
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#475569]">
                Every workflow in Finora keeps your balances accurate—from everyday UPI expenses to
                bank-to-cash transfers and statement imports.
              </p>
            </div>
          </RevealBlock>

          {/* Story 1: Track Income & Expenses + Manage Bank and Cash Accounts */}
          <RevealBlock className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-[28px] border border-white/85 bg-white/92 p-6 shadow-2xs sm:p-8 lg:col-span-6">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
                  <ListOrdered className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[22px] font-bold text-[#0F172A]">
                  Track Income &amp; Expenses
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                  Record income, expenses, and refunds with categories, dates, accounts, payment
                  methods, and notes. Linked refunds offset the original expense category so your
                  net spending totals remain accurate.
                </p>
              </div>
              <div className="mt-6">
                <TransactionLedgerIllustration className="h-auto w-full" />
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[28px] border border-white/85 bg-white/92 p-6 shadow-2xs sm:p-8 lg:col-span-6">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B8F35B] text-[#0F172A]">
                  <Landmark className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[22px] font-bold text-[#0F172A]">
                  Manage Bank and Cash Accounts
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                  Keep your Bank accounts and Cash wallets organized separately with individual
                  balances, combined net worth, and internal transfers that never inflate spending.
                </p>
              </div>
              <div className="mt-6">
                <MoneyFlowIllustration className="h-auto w-full" />
              </div>
            </div>
          </RevealBlock>

          {/* Story 2: Smart CSV Import Full-Width Spotlight */}
          <RevealBlock>
            <div className="grid grid-cols-1 items-center gap-8 rounded-[28px] border border-[#BFDBFE] bg-white/95 p-6 shadow-2xs sm:p-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] px-3 py-1 text-[12px] font-semibold text-[#2563EB]">
                  Smart CSV Import
                </span>
                <h3 className="font-display text-[24px] font-bold text-[#0F172A]">
                  Import statements and verify every row before saving
                </h3>
                <p className="text-[14px] leading-relaxed text-[#475569]">
                  Upload `.csv` or `.txt` bank exports, preview rows client-side, review automatic
                  category suggestions and duplicate flags, and confirm in bulk.
                </p>
              </div>
              <div className="lg:col-span-7">
                <CsvPipelineIllustration className="h-auto w-full" />
              </div>
            </div>
          </RevealBlock>

          {/* Story 3: Spending Patterns, Reports, Transaction History (Structural Split) */}
          <RevealBlock>
            <div className="grid grid-cols-1 items-center gap-8 rounded-[28px] border border-white/85 bg-white/92 p-6 shadow-2xs sm:p-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <SpendingAnalyticsIllustration className="h-auto w-full" />
              </div>

              <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] lg:col-span-7">
                <div className="pb-4">
                  <div className="flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <h3 className="font-display text-[16px] font-bold text-[#0F172A]">
                      Understand Spending Patterns
                    </h3>
                  </div>
                  <p className="mt-1 text-[13px] text-[#475569]">
                    Inspect category-wise expenses, Cash vs. Bank spending splits, and multi-month
                    trends.
                  </p>
                </div>

                <div className="py-4">
                  <div className="flex items-center gap-2">
                    <FileBarChart2 className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <h3 className="font-display text-[16px] font-bold text-[#0F172A]">
                      Analytics &amp; Reports
                    </h3>
                  </div>
                  <p className="mt-1 text-[13px] text-[#475569]">
                    Track monthly income, expenses, savings rate, and month-over-month category
                    changes with CSV export.
                  </p>
                </div>

                <div className="pt-4">
                  <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <h3 className="font-display text-[16px] font-bold text-[#0F172A]">
                      Organized Transaction History
                    </h3>
                  </div>
                  <p className="mt-1 text-[13px] text-[#475569]">
                    Search, filter by account, category, or payment method, edit in a slide-over
                    drawer, and manage every record.
                  </p>
                </div>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* 4. Product Showcase (Honest Workspace Explorer) */}
        <section id="showcase" className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <RevealBlock>
            <div className="rounded-[28px] border border-white/85 bg-white/95 p-6 shadow-2xs sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
                <div>
                  <h2 className="font-display text-[24px] font-bold text-[#0F172A]">
                    Inside the Finora Application
                  </h2>
                  <p className="mt-1 text-[13px] text-[#64748B]">
                    Explore each implemented workspace before you create an account.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Finora workspace walkthrough"
                  className="flex flex-wrap gap-1.5"
                >
                  {(Object.keys(SHOWCASE_DATA) as ShowcaseKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={activeShowcase === key}
                      onClick={() => setActiveShowcase(key)}
                      className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition-colors ${
                        activeShowcase === key
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {SHOWCASE_DATA[key].tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-6">
                  <h3 className="font-display text-[20px] font-bold text-[#0F172A]">
                    {currentShowcase.heading}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#475569]">
                    {currentShowcase.description}
                  </p>
                </div>

                <ul className="space-y-2.5 lg:col-span-6">
                  {currentShowcase.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-medium text-[#0F172A]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* 5. How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <RevealBlock>
            <div className="text-center">
              <h2 className="font-display text-[28px] font-bold tracking-tight text-[#0F172A] sm:text-[32px]">
                How Finora works
              </h2>
              <p className="mt-2 text-[14px] text-[#64748B]">
                Three straightforward steps from raw entries to monthly clarity.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  step: '1',
                  icon: Wallet,
                  title: 'Add your accounts and transactions',
                  desc: 'Set up your Bank and Cash accounts, then record entries manually or upload a CSV bank statement.',
                },
                {
                  step: '2',
                  icon: ListOrdered,
                  title: 'Organize and track your finances',
                  desc: 'Assign categories, keep internal transfers separate from expenses, and link refunds cleanly.',
                },
                {
                  step: '3',
                  icon: BarChart3,
                  title: 'Understand your money through analytics',
                  desc: 'Review spending patterns, savings rate, and monthly comparisons with clean CSV exports.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-[24px] border border-white/85 bg-white/92 p-6 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#B8F35B] text-xs font-bold text-[#0F172A]">
                        {item.step}
                      </span>
                      <Icon className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-[16px] font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#475569]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </RevealBlock>
        </section>

        {/* Benefits (#benefits) */}
        <section id="benefits" className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <RevealBlock>
            <div className="grid grid-cols-1 items-center gap-8 rounded-[28px] border border-white/85 bg-white/92 p-6 shadow-2xs sm:p-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <h2 className="font-display text-[26px] font-bold tracking-tight text-[#0F172A] sm:text-[32px]">
                  Why Finora?
                </h2>
                <p className="text-[14px] leading-relaxed text-[#475569]">
                  Built to give you calm, accurate visibility over your everyday finances without
                  credential sharing or cluttered dashboards.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                {[
                  'Know where your money goes',
                  'Keep Bank and Cash balances organized',
                  'Understand monthly spending patterns',
                  'Review your financial activity cleanly',
                  'Make more informed everyday financial decisions',
                ].map((benefit) => (
                  <div
                    key={benefit}
                    className="flex items-start gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-medium text-[#0F172A]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* 6. Closing CTA */}
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="rounded-[28px] bg-[#0F172A] px-6 py-12 text-center text-white sm:px-10">
            <h2 className="font-display text-[28px] font-bold tracking-tight sm:text-[38px]">
              Make Every Rupee Count.
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-[15px] text-[#CBD5E1]">
              Start building a clearer picture of your finances with Finora.
            </p>
            <div className="mt-6">
              <Link
                to="/register"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#B8F35B] px-7 py-2.5 text-[14px] font-semibold text-[#0F172A] transition-transform hover:scale-[1.02]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="border-t border-white/70 bg-white/75 py-10 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-xs font-bold text-white">
                F
              </span>
              <span className="font-display text-[15px] font-bold text-[#0F172A]">Finora</span>
            </div>
            <p className="text-[12px] text-[#64748B]">
              Personal finance tracking for Bank, Cash, transactions, CSV imports, and reports.
            </p>
            <p className="text-[11px] text-[#94A3B8]">© {new Date().getFullYear()} Finora.</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[13px] font-medium text-[#475569]">
            <a href="#features" className="hover:text-[#0F172A]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#0F172A]">
              How it works
            </a>
            <a href="#benefits" className="hover:text-[#0F172A]">
              Benefits
            </a>
            <Link to="/login" className="text-[#0F172A] hover:underline">
              Login
            </Link>
            <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
