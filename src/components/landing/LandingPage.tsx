import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Menu, X } from 'lucide-react';
import {
  ASSETS,
  BUSINESS_SOLUTIONS,
  LANDING_FEATURES,
  PRICING_TIERS,
} from '../../data/mockData';
import type { DashboardModule } from '../../types/zelorion';
import { SafeImage } from '../common/SafeImage';

interface LandingPageProps {
  onOpenDashboard: (initialModule?: DashboardModule) => void;
}

export function LandingPage({ onOpenDashboard }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedSolutionIdx, setSelectedSolutionIdx] = useState(0);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [previewNoticeTier, setPreviewNoticeTier] = useState<string | null>(null);

  const activeSolution = BUSINESS_SOLUTIONS[selectedSolutionIdx];

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-[0.14em] text-white whitespace-nowrap shrink-0"
          >
            ZELORION
          </a>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400"
          >
            <a
              href="#platform"
              className="hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4A853]"
            >
              Platform
            </a>
            <a
              href="#solutions"
              className="hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4A853]"
            >
              Solutions
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4A853]"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => onOpenDashboard('overview')}
              className="hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4A853] cursor-pointer"
            >
              Workspace
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDashboard('overview')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-white/10 text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-white/[0.08] bg-[#111115] px-6 py-4 space-y-3">
            <a
              href="#platform"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-zinc-300 hover:text-white"
            >
              Platform
            </a>
            <a
              href="#solutions"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-zinc-300 hover:text-white"
            >
              Solutions
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-zinc-300 hover:text-white"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDashboard('overview');
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#09090B] bg-white rounded-md cursor-pointer"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-[1360px] mx-auto px-6 lg:px-10 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Hero Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm font-medium tracking-wide text-[#D4A853] mb-5">
                  ZELORION · One World. Every Workflow.
                </p>

                <h1
                  className="font-display font-semibold tracking-tight text-white leading-[1.08] mb-6"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.75rem)',
                    textWrap: 'balance',
                  }}
                >
                  Manage Your Entire Business in One Place.
                </h1>

                <p className="text-base lg:text-lg text-zinc-400 leading-relaxed max-w-[54ch] mb-8">
                  Unify CRM, multi-entity ERP, workforce planning, accounting, inventory, projects,
                  and executive analytics inside a single charcoal workspace built for global
                  clarity.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('overview')}
                    className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Cloud Workspace</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <a
                    href="#platform"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-200 hover:text-white border border-white/15 hover:border-white/30 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <span>Explore Capabilities</span>
                  </a>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500">
                <span>Google Workspace Sign-In</span>
                <span aria-hidden="true">·</span>
                <span>9 Integrated Business Modules</span>
                <span aria-hidden="true">·</span>
                <span>Isolated Cloud Workspaces</span>
              </div>
            </div>

            {/* Hero Visual Anchor Column */}
            <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-white/[0.09] bg-[#111115] min-h-[300px] lg:min-h-[440px]">
              <SafeImage
                src={ASSETS.heroCommand}
                alt="ZELORION dark obsidian architectural global operations headquarters"
                className="w-full h-full object-cover lg:h-full"
                fallbackLabel="ZELORION Global Command Workspace"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/35 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-0 inset-x-0 p-6 lg:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#D4A853] mb-1">UNIFIED WORKSPACE</p>
                  <p className="text-base font-medium text-white">
                    Live cross-module executive visibility across 24 regional entities
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDashboard('analytics')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Analytics</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Operational Benchmark Strip Below Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#111115] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            <div className="p-6">
              <p className="text-xs text-zinc-500 mb-2">Illustrative Run Rate</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">$22.36M</p>
              <p className="text-xs text-emerald-400 mt-1 tabular-nums">+18.4% YoY across 4 regions</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 mb-2">Unified Operational Modules</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">9 Suites</p>
              <p className="text-xs text-zinc-400 mt-1">CRM, ERP, HRMS, Finance & Ops</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 mb-2">Consolidated Month-End Close</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">3.5 Days</p>
              <p className="text-xs text-zinc-400 mt-1">Benchmark automated reconciliation</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 mb-2">Global Fulfillment Accuracy</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">99.4%</p>
              <p className="text-xs text-zinc-400 mt-1">Across 4 regional warehouse hubs</p>
            </div>
          </div>
        </section>

        {/* Product Features Section: Asymmetric Bento Grid */}
        <section id="platform" className="border-t border-white/[0.08] py-20 lg:py-24">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-[#D4A853] mb-3">Platform Capabilities</p>
                <h2
                  className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Nine enterprise workflows engineered on one shared data model.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenDashboard('overview')}
                className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open interactive workspace</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {LANDING_FEATURES.map((feature) => (
                <button
                  key={feature.index}
                  type="button"
                  onClick={() => onOpenDashboard(feature.module as DashboardModule)}
                  className={`group text-left bg-[#111115] hover:bg-[#16161C] border border-white/[0.08] hover:border-[#D4A853]/40 rounded-xl p-7 transition-colors duration-150 flex flex-col justify-between cursor-pointer ${feature.span}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <span className="font-mono text-xs text-zinc-500">
                        {feature.index}. {feature.module.toUpperCase()}
                      </span>
                      <ArrowUpRight
                        className="w-4 h-4 text-zinc-500 group-hover:text-[#D4A853] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-white mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed max-w-[52ch]">
                      {feature.summary}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-4">
                    <span className="text-xs text-zinc-300">{feature.outcome}</span>
                    <span className="text-xs font-medium text-[#D4A853] whitespace-nowrap shrink-0">
                      Preview module
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Business Solutions + Adjacent Proof */}
        <section id="solutions" className="border-t border-white/[0.08] py-20 lg:py-24 bg-[#0C0C0F]">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-[#D4A853] mb-3">Business Solutions</p>
              <h2
                className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Designed for the operators, finance leads, and revenue teams running global scale.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left: Interactive Division Selector & Solution Copy */}
              <div className="lg:col-span-6 flex flex-col justify-between bg-[#111115] border border-white/[0.08] rounded-xl p-7 lg:p-9">
                <div>
                  <div
                    className="flex flex-wrap gap-2 pb-6 border-b border-white/[0.08]"
                    role="tablist"
                    aria-label="Business solutions by division"
                  >
                    {BUSINESS_SOLUTIONS.map((item, idx) => (
                      <button
                        key={item.audience}
                        type="button"
                        role="tab"
                        aria-selected={selectedSolutionIdx === idx}
                        onClick={() => setSelectedSolutionIdx(idx)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedSolutionIdx === idx
                            ? 'bg-white text-[#09090B]'
                            : 'bg-[#18181E] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {item.audience}
                      </button>
                    ))}
                  </div>

                  <div className="pt-7">
                    <h3 className="font-display text-2xl font-semibold text-white leading-snug mb-4">
                      {activeSolution.headline}
                    </h3>
                    <p className="text-sm lg:text-base text-zinc-400 leading-relaxed mb-8">
                      {activeSolution.description}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-white/[0.08]">
                  {activeSolution.metrics.map((metric) => (
                    <div key={metric.label}>
                      <p className="text-xs text-zinc-500 mb-1">{metric.label}</p>
                      <p className="font-mono text-2xl font-semibold text-[#D4A853] tabular-nums">
                        {metric.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Operations Architectural Photograph */}
              <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#111115] min-h-[320px]">
                <SafeImage
                  src={ASSETS.solutionOperations}
                  alt="Global enterprise operations center running unified logistics and finance"
                  className="w-full h-full object-cover lg:h-full"
                  fallbackLabel="Global Operations Center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/20 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-0 inset-x-0 p-7">
                  <p className="text-xs text-zinc-400 mb-1">Cross-Regional Coordination</p>
                  <p className="text-sm text-zinc-200 max-w-md">
                    Rotterdam, Singapore, Chicago, and Zurich operations share one real-time inventory
                    and settlement ledger.
                  </p>
                </div>
              </div>
            </div>

            {/* Adjacent Attributable Executive Perspectives */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex items-start gap-5">
                <SafeImage
                  src={ASSETS.avatarElena}
                  alt="Elena Rostova, Chief Operating Officer"
                  className="w-14 h-14 rounded-lg object-cover shrink-0 border border-white/10"
                  fallbackLabel="ER"
                />
                <div>
                  <p className="text-sm text-zinc-200 leading-relaxed mb-3">
                    &ldquo;Before consolidating onto one workflow model, our regional warehouses and
                    finance team reconciled spreadsheets for two weeks every month. Now purchase orders
                    and stock thresholds update the ledger in real time.&rdquo;
                  </p>
                  <p className="text-xs font-medium text-white">Elena Rostova</p>
                  <p className="text-xs text-zinc-500">
                    Chief Operating Officer · Nordik Freight Group (Illustrative Case Study)
                  </p>
                </div>
              </div>

              <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex items-start gap-5">
                <SafeImage
                  src={ASSETS.avatarMarcus}
                  alt="Marcus Vance, VP of Global Revenue"
                  className="w-14 h-14 rounded-lg object-cover shrink-0 border border-white/10"
                  fallbackLabel="MV"
                />
                <div>
                  <p className="text-sm text-zinc-200 leading-relaxed mb-3">
                    &ldquo;Having CRM deal velocity, project staffing utilization, and multi-currency
                    receivables in a single charcoal console removed four separate point tools from our
                    Monday executive review.&rdquo;
                  </p>
                  <p className="text-xs font-medium text-white">Marcus Vance</p>
                  <p className="text-xs text-zinc-500">
                    VP of Global Revenue · Meridian Precision (Illustrative Case Study)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Illustrative Pricing Preview Section */}
        <section id="pricing" className="border-t border-white/[0.08] py-20 lg:py-24">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-[#D4A853] mb-3">
                  Pricing Preview · Illustrative Only
                </p>
                <h2
                  className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Transparent workspace tiers scaled to organizational complexity.
                </h2>
                <p className="text-sm text-zinc-400 mt-3">
                  Figures shown below are illustrative tiers for planning reference only. Live
                  subscription billing and checkout are not enabled.
                </p>
              </div>

              {/* Billing Cadence Segmented Control inside Pricing Section */}
              <div
                className="inline-flex items-center p-1 bg-[#141419] border border-white/[0.08] rounded-lg shrink-0"
                role="group"
                aria-label="Billing cadence"
              >
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-[#09090B]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    billingCycle === 'annual'
                      ? 'bg-white text-[#09090B]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Annual (Save 18%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {PRICING_TIERS.map((tier) => {
                const displayPrice =
                  tier.monthlyPrice === null
                    ? 'Custom'
                    : `$${billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice}`;

                return (
                  <div
                    key={tier.name}
                    className={`rounded-xl p-7 flex flex-col justify-between border ${
                      tier.featured
                        ? 'bg-[#15151B] border-[#D4A853]/50'
                        : 'bg-[#111115] border-white/[0.08]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <h3 className="font-display text-xl font-semibold text-white">{tier.name}</h3>
                        {tier.featured ? (
                          <span className="text-xs font-medium text-[#D4A853]">Recommended</span>
                        ) : null}
                      </div>
                      <p className="text-xs text-zinc-400 mb-6">{tier.audience}</p>

                      <div className="pb-6 mb-6 border-b border-white/[0.08]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                            {displayPrice}
                          </span>
                          <span className="text-xs text-zinc-500">{tier.unit}</span>
                        </div>
                        <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
                          {tier.description}
                        </p>
                      </div>

                      <ul className="space-y-3 mb-8">
                        {tier.limits.map((limit) => (
                          <li key={limit} className="flex items-start gap-2.5 text-sm text-zinc-300">
                            <Check
                              className="w-4 h-4 text-[#D4A853] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{limit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewNoticeTier(tier.name)}
                      className={`w-full py-2.5 px-4 rounded-md text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        tier.featured
                          ? 'bg-white text-[#09090B] hover:bg-zinc-200'
                          : 'bg-[#1B1B22] text-zinc-100 hover:bg-[#23232C] border border-white/10'
                      }`}
                    >
                      Preview {tier.name} Scope
                    </button>
                  </div>
                );
              })}
            </div>

            {previewNoticeTier ? (
              <div
                role="status"
                className="mt-6 rounded-xl border border-[#D4A853]/35 bg-[#141419] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {previewNoticeTier} Tier Selected (Illustrative Only)
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Live payment processing and subscription billing are not enabled. Open your cloud
                    workspace to use all 9 integrated modules.
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('overview')}
                    className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    Explore Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewNoticeTier(null)}
                    className="px-3 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {/* Quiet Enterprise Footer */}
      <footer className="border-t border-white/[0.08] bg-[#09090B] py-12">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div>
              <p className="font-display text-base font-bold tracking-[0.14em] text-white">ZELORION</p>
              <p className="text-xs text-zinc-500 mt-1.5">
                One World. Every Workflow. · Multi-tenant cloud workspaces.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
              <a href="#platform" className="hover:text-white transition-colors">
                Platform
              </a>
              <a href="#solutions" className="hover:text-white transition-colors">
                Solutions
              </a>
              <a href="#pricing" className="hover:text-white transition-colors">
                Pricing Preview
              </a>
              <button
                type="button"
                onClick={() => onOpenDashboard('overview')}
                className="text-[#D4A853] hover:text-[#E5C17B] font-medium cursor-pointer"
              >
                Open Cloud Workspace
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500">
            <p>&copy; {new Date().getFullYear()} ZELORION. All rights reserved.</p>
            <p>Global Enterprise Business Platform</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
