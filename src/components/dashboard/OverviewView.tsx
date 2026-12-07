import { useState } from 'react';
import { ArrowUpRight, Plus, Sparkles } from 'lucide-react';
import { REVENUE_SERIES_12M } from '../../data/mockData';
import type {
  ActivityItem,
  DashboardModule,
  DealItem,
  EmployeeItem,
  InvoiceItem,
  ProjectItem,
} from '../../types/zelorion';
import { formatCurrency } from '../../utils/formatters';
import { StatusLabel } from '../common/StatusLabel';
import { RevenueChart } from './RevenueChart';

interface OverviewViewProps {
  deals: DealItem[];
  employees: EmployeeItem[];
  projects: ProjectItem[];
  invoices: InvoiceItem[];
  activities: ActivityItem[];
  isCloudMode: boolean;
  isSeeded: boolean;
  seeding: boolean;
  onSeedStarterData: () => Promise<void>;
  onNavigateModule: (module: DashboardModule) => void;
  onOpenLaunchProject: () => void;
}

export function OverviewView({
  deals,
  employees,
  projects,
  invoices,
  activities,
  isCloudMode,
  isSeeded,
  seeding,
  onSeedStarterData,
  onNavigateModule,
  onOpenLaunchProject,
}: OverviewViewProps) {
  const [activityFilter, setActivityFilter] = useState<'all' | 'revenue' | 'operations'>('all');

  const openDeals = deals.filter((d) => d.stage !== 'Closed Won');
  const openPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const closedWonValue = deals
    .filter((d) => d.stage === 'Closed Won')
    .reduce((sum, d) => sum + d.value, 0);

  const settledInvoicesTotal = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const activeEmployees = employees.filter((e) => e.status !== 'On Leave');
  const avgUtilization =
    activeEmployees.length > 0
      ? Math.round(
          activeEmployees.reduce((sum, e) => sum + e.utilization, 0) / activeEmployees.length
        )
      : 0;

  const avgProjectProgress =
    projects.length > 0
      ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
      : 0;
  const totalDeliverablesDone = projects.reduce((sum, p) => sum + p.deliverablesDone, 0);
  const totalDeliverablesAll = projects.reduce((sum, p) => sum + p.deliverablesTotal, 0);

  const latestBookings = REVENUE_SERIES_12M[REVENUE_SERIES_12M.length - 1].bookings;

  const filteredActivities = activities.filter((act) => {
    if (activityFilter === 'all') return true;
    if (activityFilter === 'revenue') {
      return act.module === 'crm' || act.module === 'marketing' || act.module === 'accounting';
    }
    return (
      act.module === 'erp' ||
      act.module === 'inventory' ||
      act.module === 'projects' ||
      act.module === 'hrms'
    );
  });

  const stageCounts = [
    { stage: 'Discovery', count: deals.filter((d) => d.stage === 'Discovery').length },
    { stage: 'Evaluation', count: deals.filter((d) => d.stage === 'Evaluation').length },
    { stage: 'Proposal', count: deals.filter((d) => d.stage === 'Proposal').length },
    { stage: 'Negotiation', count: deals.filter((d) => d.stage === 'Negotiation').length },
    { stage: 'Closed Won', count: deals.filter((d) => d.stage === 'Closed Won').length },
  ];

  const departments = ['Engineering', 'Revenue', 'Operations', 'Finance', 'Product'] as const;

  return (
    <div className="space-y-6">
      {/* Explicit One-Time Starter Dataset Banner for Fresh Cloud Workspaces */}
      {isCloudMode && !isSeeded ? (
        <div className="bg-[#14141A] border border-[#D4A853]/35 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">
              Your persistent organization workspace is ready
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Add your own records in any module, or load a starter 10-record business dataset once
              to explore live multi-tenant persistence.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedStarterData()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#B48327]" aria-hidden="true" />
            <span>{seeding ? 'Populating Starter Data...' : 'Load Starter Dataset'}</span>
          </button>
        </div>
      ) : null}

      {/* Top 4 Interactive Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateModule('accounting')}
          className="group text-left bg-[#111115] hover:bg-[#16161C] border border-white/[0.08] hover:border-[#D4A853]/40 rounded-xl p-5 transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-zinc-400">
              {isCloudMode ? 'Settled Ledger Revenue' : 'December Revenue (Demo)'}
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-zinc-500 group-hover:text-[#D4A853]"
              aria-hidden="true"
            />
          </div>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums">
            {isCloudMode ? formatCurrency(settledInvoicesTotal, true) : '$2.48M'}
          </p>
          <p className="text-xs text-emerald-400 mt-1.5 tabular-nums">
            {isCloudMode
              ? `${invoices.length} invoices tracked in ledger`
              : '+6.9% above $2.32M target'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('crm')}
          className="group text-left bg-[#111115] hover:bg-[#16161C] border border-white/[0.08] hover:border-[#D4A853]/40 rounded-xl p-5 transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-zinc-400">Active CRM Pipeline</span>
            <ArrowUpRight
              className="w-4 h-4 text-zinc-500 group-hover:text-[#D4A853]"
              aria-hidden="true"
            />
          </div>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(openPipelineValue, true)}
          </p>
          <p className="text-xs text-zinc-400 mt-1.5 tabular-nums">
            {openDeals.length} active deals · {formatCurrency(closedWonValue, true)} closed won
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('hrms')}
          className="group text-left bg-[#111115] hover:bg-[#16161C] border border-white/[0.08] hover:border-[#D4A853]/40 rounded-xl p-5 transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-zinc-400">Workforce Utilization</span>
            <ArrowUpRight
              className="w-4 h-4 text-zinc-500 group-hover:text-[#D4A853]"
              aria-hidden="true"
            />
          </div>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums">
            {avgUtilization}%
          </p>
          <p className="text-xs text-zinc-400 mt-1.5 tabular-nums">
            {employees.length} team records · {activeEmployees.length} active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('projects')}
          className="group text-left bg-[#111115] hover:bg-[#16161C] border border-white/[0.08] hover:border-[#D4A853]/40 rounded-xl p-5 transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-zinc-400">Project Delivery Pace</span>
            <ArrowUpRight
              className="w-4 h-4 text-zinc-500 group-hover:text-[#D4A853]"
              aria-hidden="true"
            />
          </div>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums">
            {avgProjectProgress}%
          </p>
          <p className="text-xs text-zinc-400 mt-1.5 tabular-nums">
            {projects.length} initiatives · {totalDeliverablesDone}/{totalDeliverablesAll}{' '}
            deliverables
          </p>
        </button>
      </div>

      {/* Main Analytics + Recent Activities Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8">
          <RevenueChart />
        </div>

        {/* Recent Activities Feed */}
        <div className="xl:col-span-4 bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <h2 className="font-display text-base font-semibold text-white">Recent Activities</h2>

              <div className="inline-flex items-center p-0.5 bg-[#18181E] border border-white/[0.08] rounded-md">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'revenue', label: 'Finance' },
                    { id: 'operations', label: 'Ops' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivityFilter(tab.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      activityFilter === tab.id
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                No activity recorded yet. Create a project, deal, or invoice to start your audit log.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] mt-1">
                {filteredActivities.slice(0, 6).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onNavigateModule(act.module)}
                    className="w-full text-left py-3.5 hover:bg-white/[0.02] transition-colors rounded px-1 -mx-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 mb-1">
                      <span className="font-mono text-[#D4A853]">{act.module.toUpperCase()}</span>
                      <span>{act.timestamp}</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      <span className="font-medium text-white">{act.actor}</span> {act.action}{' '}
                      <span className="font-medium text-zinc-100">{act.target}</span>
                    </p>
                    {act.metric ? (
                      <p className="font-mono text-[11px] text-zinc-400 mt-1 tabular-nums">
                        {act.metric}
                      </p>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateModule('analytics')}
            className="mt-4 pt-3 border-t border-white/[0.07] text-xs font-medium text-zinc-300 hover:text-white inline-flex items-center justify-between w-full cursor-pointer"
          >
            <span>Open full cross-module telemetry</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4 Dedicated Functional Overviews: CRM, Sales, Employee, Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CRM Overview */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">CRM Overview</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Enterprise account pipeline distribution by stage
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('crm')}
              className="text-xs font-medium text-[#D4A853] hover:text-[#E5C17B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View CRM</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2 py-4 border-b border-white/[0.06]">
            {stageCounts.map((s) => (
              <div key={s.stage}>
                <p className="text-[11px] text-zinc-500 truncate">{s.stage}</p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                  {s.count}
                </p>
              </div>
            ))}
          </div>

          {deals.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No CRM opportunities yet. Open CRM to add your first account.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] mt-1">
              {deals.slice(0, 4).map((deal) => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => onNavigateModule('crm')}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] px-1 -mx-1 rounded cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{deal.account}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {deal.contact} · {deal.region}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-medium text-white tabular-nums">
                      {formatCurrency(deal.value)}
                    </p>
                    <StatusLabel status={deal.stage} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sales Overview */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Sales Overview</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Bookings momentum, win rate, and commercial deal velocity
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('analytics')}
              className="text-xs font-medium text-[#D4A853] hover:text-[#E5C17B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Sales Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-b border-white/[0.06]">
            <div>
              <p className="text-xs text-zinc-500">Closed + Pipeline</p>
              <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                {isCloudMode
                  ? formatCurrency(openPipelineValue + closedWonValue, true)
                  : formatCurrency(latestBookings, true)}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Win Rate</p>
              <p className="font-mono text-lg font-semibold text-emerald-400 tabular-nums mt-0.5">
                {deals.length > 0
                  ? `${Math.round((deals.filter((d) => d.stage === 'Closed Won').length / deals.length) * 100)}%`
                  : '0%'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Avg Deal Value</p>
              <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                {deals.length > 0
                  ? formatCurrency(
                      Math.round(deals.reduce((s, d) => s + d.value, 0) / deals.length),
                      true
                    )
                  : '$0'}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium text-zinc-400">
              Benchmark Quarterly Bookings Curve
            </p>
            {REVENUE_SERIES_12M.slice(8).map((point) => {
              const pct = Math.min(100, Math.round((point.bookings / 2900000) * 100));
              return (
                <div key={point.month} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-300">{point.month} 2026</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {formatCurrency(point.bookings)}
                    </span>
                  </div>
                  <div className="h-2 bg-[#1A1A22] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white/85 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Employee Overview */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Employee Overview</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Department allocation and team utilization
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('hrms')}
              className="text-xs font-medium text-[#D4A853] hover:text-[#E5C17B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View HRMS</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4 border-b border-white/[0.06] text-xs">
            {departments.map((dept) => {
              const count = employees.filter((e) => e.department === dept).length;
              return (
                <div key={dept} className="flex items-center gap-1.5">
                  <span className="text-zinc-400">{dept}</span>
                  <span className="font-mono text-white tabular-nums">{count}</span>
                </div>
              );
            })}
          </div>

          {employees.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No team members added yet. Open HRMS to add your directory.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] mt-1">
              {employees.slice(0, 4).map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onNavigateModule('hrms')}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] px-1 -mx-1 rounded cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{emp.name}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {emp.role} · {emp.location}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs text-zinc-200 tabular-nums mb-0.5">
                      {emp.utilization}% util
                    </p>
                    <StatusLabel status={emp.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Projects Overview */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Projects Overview</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Cross-departmental milestones, deliverables, and budget burn
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenLaunchProject}
                className="text-xs font-medium text-white bg-[#1B1B22] hover:bg-[#24242E] border border-white/10 px-2.5 py-1 rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>Launch</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('projects')}
                className="text-xs font-medium text-[#D4A853] hover:text-[#E5C17B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>View Projects</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {projects.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No active projects yet. Click Launch to create your first initiative.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] mt-1">
              {projects.slice(0, 4).map((prj) => (
                <button
                  key={prj.id}
                  type="button"
                  onClick={() => onNavigateModule('projects')}
                  className="w-full py-3.5 text-left hover:bg-white/[0.02] px-1 -mx-1 rounded cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-4 mb-1.5">
                    <p className="text-sm font-medium text-white truncate">{prj.name}</p>
                    <StatusLabel status={prj.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                    <span>
                      {prj.code} · Lead: {prj.lead}
                    </span>
                    <span className="font-mono text-zinc-300 tabular-nums">
                      {prj.deliverablesDone}/{prj.deliverablesTotal} deliverables · {prj.progress}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#1A1A22] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        prj.status === 'At Risk' ? 'bg-amber-400' : 'bg-[#D4A853]'
                      }`}
                      style={{ width: `${prj.progress}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
