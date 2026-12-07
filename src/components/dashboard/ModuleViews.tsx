import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Plus, Search, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { REGIONAL_REVENUE } from '../../data/mockData';
import {
  createOrgInvite,
  fetchOrgInvites,
  fetchOrgMembers,
  revokeOrgInvite,
  updateOrganizationSettings,
} from '../../services/firestoreService';
import type {
  CampaignItem,
  DashboardModule,
  DealItem,
  EmployeeItem,
  ErpOrderItem,
  InventoryItem,
  InvoiceItem,
  OrgInvite,
  OrgMember,
  ProjectItem,
} from '../../types/zelorion';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { StatusLabel } from '../common/StatusLabel';
import type { RecordKind } from './CreateRecordModal';
import { RevenueChart } from './RevenueChart';

interface ModuleViewProps {
  module: Exclude<DashboardModule, 'overview'>;
  externalSearch?: string;
  isCloudMode: boolean;
  deals: DealItem[];
  erpOrders: ErpOrderItem[];
  employees: EmployeeItem[];
  invoices: InvoiceItem[];
  inventory: InventoryItem[];
  campaigns: CampaignItem[];
  projects: ProjectItem[];
  onOpenLaunchProject: () => void;
  onOpenCreateRecord: (kind: RecordKind) => void;
  onAdvanceDeliverable: (project: ProjectItem) => void;
  onAdvanceDealStage: (deal: DealItem) => void;
  onMarkErpCleared: (order: ErpOrderItem) => void;
  onMarkInvoicePaid: (inv: InvoiceItem) => void;
  onRestockInventory: (item: InventoryItem) => void;
}

export function ModuleView({
  module,
  externalSearch = '',
  isCloudMode,
  deals,
  erpOrders,
  employees,
  invoices,
  inventory,
  campaigns,
  projects,
  onOpenLaunchProject,
  onOpenCreateRecord,
  onAdvanceDeliverable,
  onAdvanceDealStage,
  onMarkErpCleared,
  onMarkInvoicePaid,
  onRestockInventory,
}: ModuleViewProps) {
  switch (module) {
    case 'crm':
      return (
        <CrmModule
          initialQuery={externalSearch}
          deals={deals}
          onCreate={() => onOpenCreateRecord('deal')}
          onAdvance={onAdvanceDealStage}
        />
      );
    case 'erp':
      return (
        <ErpModule
          initialQuery={externalSearch}
          orders={erpOrders}
          onCreate={() => onOpenCreateRecord('erpOrder')}
          onMarkCleared={onMarkErpCleared}
        />
      );
    case 'hrms':
      return (
        <HrmsModule
          initialQuery={externalSearch}
          employees={employees}
          onCreate={() => onOpenCreateRecord('employee')}
        />
      );
    case 'accounting':
      return (
        <AccountingModule
          initialQuery={externalSearch}
          invoices={invoices}
          onCreate={() => onOpenCreateRecord('invoice')}
          onMarkPaid={onMarkInvoicePaid}
        />
      );
    case 'inventory':
      return (
        <InventoryModule
          initialQuery={externalSearch}
          items={inventory}
          onCreate={() => onOpenCreateRecord('inventorySku')}
          onRestock={onRestockInventory}
        />
      );
    case 'projects':
      return (
        <ProjectsModule
          initialQuery={externalSearch}
          projects={projects}
          onOpenLaunchProject={onOpenLaunchProject}
          onAdvanceDeliverable={onAdvanceDeliverable}
        />
      );
    case 'marketing':
      return (
        <MarketingModule
          initialQuery={externalSearch}
          campaigns={campaigns}
          onCreate={() => onOpenCreateRecord('campaign')}
        />
      );
    case 'analytics':
      return <AnalyticsModule />;
    case 'settings':
      return <SettingsModule isCloudMode={isCloudMode} />;
  }
}

function ModuleHeaderBar({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="font-display text-base font-semibold text-white">{title}</h2>
        <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{actionLabel}</span>
        </button>
      ) : null}
    </div>
  );
}

function SearchFilterBar({
  query,
  onQueryChange,
  placeholder,
  tabs,
  activeTab,
  onTabChange,
}: {
  query: string;
  onQueryChange: (val: string) => void;
  placeholder: string;
  tabs: string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
      <div className="relative w-full lg:max-w-xs">
        <Search
          className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-[#141419] border border-white/[0.09] rounded-md pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#141419] border border-white/[0.08] rounded-lg">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
    </div>
  );
}

function CrmModule({
  initialQuery,
  deals,
  onCreate,
  onAdvance,
}: {
  initialQuery: string;
  deals: DealItem[];
  onCreate: () => void;
  onAdvance: (deal: DealItem) => void;
}) {
  const [stageFilter, setStageFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);
  const [selectedDealId, setSelectedDealId] = useState<string>(deals[0]?.id ?? '');

  const stages = ['All', 'Discovery', 'Evaluation', 'Proposal', 'Negotiation', 'Closed Won'];

  const filtered = deals.filter((d) => {
    const matchesStage = stageFilter === 'All' || d.stage === stageFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.account.toLowerCase().includes(q) ||
      d.contact.toLowerCase().includes(q) ||
      d.owner.toLowerCase().includes(q) ||
      (d.code ?? d.id).toLowerCase().includes(q);
    return matchesStage && matchesQuery;
  });

  const selectedDeal = deals.find((d) => d.id === selectedDealId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Total Pipeline Coverage</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-2">
            {formatCurrency(
              deals.reduce((s, d) => s + d.value, 0),
              true
            )}
          </p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Weighted Forecast</p>
          <p className="font-mono text-2xl font-semibold text-[#D4A853] tabular-nums mt-2">
            {formatCurrency(
              deals.reduce((s, d) => s + d.value * (d.probability / 100), 0),
              true
            )}
          </p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Closed Won</p>
          <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums mt-2">
            {formatCurrency(
              deals.filter((d) => d.stage === 'Closed Won').reduce((s, d) => s + d.value, 0),
              true
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <ModuleHeaderBar
            title="Enterprise Pipeline Accounts"
            subtitle="Manage active opportunities and stage progression"
            actionLabel="New Opportunity"
            onAction={onCreate}
          />

          <SearchFilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Filter accounts, contacts, or owners..."
            tabs={stages}
            activeTab={stageFilter}
            onTabChange={setStageFilter}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 pr-4">Account</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-3">Region</th>
                  <th className="py-2.5 px-3 text-right">Prob.</th>
                  <th className="py-2.5 pl-3 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-zinc-400">
                      No matching deals found. Create a new opportunity to get started.
                    </td>
                  </tr>
                ) : (
                  filtered.map((deal) => (
                    <tr
                      key={deal.id}
                      onClick={() => setSelectedDealId(deal.id)}
                      className={`cursor-pointer transition-colors ${
                        selectedDeal?.id === deal.id
                          ? 'bg-white/[0.05]'
                          : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">{deal.account}</p>
                        <p className="text-[11px] text-zinc-500">
                          {deal.code ?? deal.id} · {deal.contact}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <StatusLabel status={deal.stage} />
                      </td>
                      <td className="py-3 px-3 text-zinc-300">{deal.region}</td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300 tabular-nums">
                        {deal.probability}%
                      </td>
                      <td className="py-3 pl-3 text-right font-mono font-medium text-white tabular-nums">
                        {formatCurrency(deal.value)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between">
          {selectedDeal ? (
            <div>
              <p className="font-mono text-xs text-[#D4A853] mb-1">
                {selectedDeal.code ?? selectedDeal.id}
              </p>
              <h3 className="font-display text-lg font-semibold text-white">
                {selectedDeal.account}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Primary Contact: {selectedDeal.contact}
              </p>

              <div className="mt-6 space-y-4 pt-5 border-t border-white/[0.08] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Current Stage</span>
                  <StatusLabel status={selectedDeal.stage} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Contract Value</span>
                  <span className="font-mono text-white font-medium tabular-nums">
                    {formatCurrency(selectedDeal.value)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Win Probability</span>
                  <span className="font-mono text-zinc-200 tabular-nums">
                    {selectedDeal.probability}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Account Owner</span>
                  <span className="text-zinc-200">{selectedDeal.owner}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Target Close</span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {selectedDeal.closeDate}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">Select an account row to inspect details.</p>
          )}

          {selectedDeal ? (
            <div className="mt-6 pt-5 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={selectedDeal.stage === 'Closed Won'}
                onClick={() => onAdvance(selectedDeal)}
                className="w-full py-2.5 px-4 rounded-md text-xs font-semibold bg-white text-[#09090B] hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {selectedDeal.stage === 'Closed Won' ? 'Deal Closed Won' : 'Advance Deal Stage'}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ErpModule({
  initialQuery,
  orders,
  onCreate,
  onMarkCleared,
}: {
  initialQuery: string;
  orders: ErpOrderItem[];
  onCreate: () => void;
  onMarkCleared: (order: ErpOrderItem) => void;
}) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = orders.filter((o) => {
    const matchesTab = filter === 'All' || o.type === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.counterparty.toLowerCase().includes(q) ||
      (o.code ?? o.id).toLowerCase().includes(q) ||
      o.region.toLowerCase().includes(q);
    return matchesTab && matchesQuery;
  });

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
      <ModuleHeaderBar
        title="Global Procurement & Intercompany Orders"
        subtitle="Track purchase orders, regional entities, and logistics clearance"
        actionLabel="New ERP Order"
        onAction={onCreate}
      />

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search PO number, vendor, or hub..."
        tabs={['All', 'Procurement', 'Intercompany', 'Fulfillment']}
        activeTab={filter}
        onTabChange={setFilter}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
              <th className="py-2.5 pr-4">Order ID</th>
              <th className="py-2.5 px-3">Counterparty</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Region</th>
              <th className="py-2.5 px-3">ETA</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Amount</th>
              <th className="py-2.5 pl-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-zinc-400">
                  No ERP orders recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((order) => (
                <tr key={order.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4 font-mono text-[#D4A853]">
                    {order.code ?? order.id}
                  </td>
                  <td className="py-3.5 px-3 font-medium text-white">{order.counterparty}</td>
                  <td className="py-3.5 px-3 text-zinc-300">{order.type}</td>
                  <td className="py-3.5 px-3 text-zinc-400">{order.region}</td>
                  <td className="py-3.5 px-3 font-mono text-zinc-400 tabular-nums">{order.eta}</td>
                  <td className="py-3.5 px-3">
                    <StatusLabel status={order.status} />
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-white tabular-nums">
                    {formatCurrency(order.amount)}
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    {order.status !== 'Cleared' ? (
                      <button
                        type="button"
                        onClick={() => onMarkCleared(order)}
                        className="text-xs font-medium text-[#D4A853] hover:text-white cursor-pointer"
                      >
                        Mark Cleared
                      </button>
                    ) : (
                      <span className="text-zinc-600">Settled</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HrmsModule({
  initialQuery,
  employees,
  onCreate,
}: {
  initialQuery: string;
  employees: EmployeeItem[];
  onCreate: () => void;
}) {
  const [deptFilter, setDeptFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = employees.filter((emp) => {
    const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      emp.name.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q) ||
      emp.location.toLowerCase().includes(q);
    return matchesDept && matchesQuery;
  });

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
      <ModuleHeaderBar
        title="Workforce Directory & Capacity"
        subtitle="Track team roles, regional hubs, and utilization"
        actionLabel="Add Team Member"
        onAction={onCreate}
      />

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search employee name, role, or city..."
        tabs={['All', 'Engineering', 'Revenue', 'Operations', 'Finance', 'Product']}
        activeTab={deptFilter}
        onTabChange={setDeptFilter}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
              <th className="py-2.5 pr-4">Employee</th>
              <th className="py-2.5 px-3">Department</th>
              <th className="py-2.5 px-3">Location</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Tenure</th>
              <th className="py-2.5 pl-3 text-right">Utilization</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-zinc-400">
                  No team members match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-white">{emp.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      {emp.code ?? emp.id} · {emp.role}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-zinc-300">{emp.department}</td>
                  <td className="py-3.5 px-3 text-zinc-400">{emp.location}</td>
                  <td className="py-3.5 px-3">
                    <StatusLabel status={emp.status} />
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-400 tabular-nums">
                    {emp.tenureYears.toFixed(1)} yrs
                  </td>
                  <td className="py-3.5 pl-3 text-right font-mono text-white tabular-nums">
                    {emp.utilization}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AccountingModule({
  initialQuery,
  invoices,
  onCreate,
  onMarkPaid,
}: {
  initialQuery: string;
  invoices: InvoiceItem[];
  onCreate: () => void;
  onMarkPaid: (inv: InvoiceItem) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = invoices.filter((inv) => {
    const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      inv.entity.toLowerCase().includes(q) ||
      (inv.code ?? inv.id).toLowerCase().includes(q) ||
      inv.category.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const paidTotal = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + i.amount, 0);
  const openTotal = invoices
    .filter((i) => i.status !== 'Paid')
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Settled Receivables</p>
          <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums mt-2">
            {formatCurrency(paidTotal)}
          </p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Open & Scheduled Invoices</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-2">
            {formatCurrency(openTotal)}
          </p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Reconciliation Cadence</p>
          <p className="font-mono text-2xl font-semibold text-[#D4A853] tabular-nums mt-2">
            3.5 Days
          </p>
        </div>
      </div>

      <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
        <ModuleHeaderBar
          title="General Ledger & Receivables"
          subtitle="Issue customer invoices and reconcile settled balances"
          actionLabel="Issue Invoice"
          onAction={onCreate}
        />

        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search invoice ID, entity, or category..."
          tabs={['All', 'Paid', 'Pending', 'Overdue', 'Scheduled']}
          activeTab={statusFilter}
          onTabChange={setStatusFilter}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
                <th className="py-2.5 pr-4">Invoice</th>
                <th className="py-2.5 px-3">Entity</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4 font-mono text-[#D4A853]">
                      {inv.code ?? inv.id}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-white">{inv.entity}</td>
                    <td className="py-3.5 px-3 text-zinc-400">{inv.category}</td>
                    <td className="py-3.5 px-3 font-mono text-zinc-400 tabular-nums">
                      {inv.dueDate}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusLabel status={inv.status} />
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-white tabular-nums">
                      {formatCurrency(inv.amount)}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      {inv.status !== 'Paid' ? (
                        <button
                          type="button"
                          onClick={() => onMarkPaid(inv)}
                          className="text-xs font-medium text-[#D4A853] hover:text-white cursor-pointer"
                        >
                          Mark Settled
                        </button>
                      ) : (
                        <span className="text-zinc-600">Reconciled</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InventoryModule({
  initialQuery,
  items,
  onCreate,
  onRestock,
}: {
  initialQuery: string;
  items: InventoryItem[];
  onCreate: () => void;
  onRestock: (item: InventoryItem) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = items.filter((item) => {
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.sku.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.warehouse.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
      <ModuleHeaderBar
        title="Warehouse SKUs & Stock Levels"
        subtitle="Monitor inventory availability and trigger depot replenishment"
        actionLabel="Register SKU"
        onAction={onCreate}
      />

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search SKU, hardware name, or depot..."
        tabs={['All', 'Optimal', 'Low Stock', 'Reorder Required']}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
              <th className="py-2.5 pr-4">SKU & Product</th>
              <th className="py-2.5 px-3">Warehouse</th>
              <th className="py-2.5 px-3 text-right">On Hand</th>
              <th className="py-2.5 px-3 text-right">Reserved</th>
              <th className="py-2.5 px-3 text-right">Unit Cost</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 pl-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-zinc-400">
                  No inventory SKUs found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id ?? item.sku} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-white">{item.name}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {item.sku} · {item.category}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-zinc-300">{item.warehouse}</td>
                  <td className="py-3.5 px-3 text-right font-mono text-white tabular-nums">
                    {formatNumber(item.onHand)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-400 tabular-nums">
                    {formatNumber(item.reserved)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-300 tabular-nums">
                    {formatCurrency(item.unitCost)}
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusLabel status={item.status} />
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    {item.status !== 'Optimal' ? (
                      <button
                        type="button"
                        onClick={() => onRestock(item)}
                        className="text-xs font-medium text-[#D4A853] hover:text-white cursor-pointer"
                      >
                        Restock +250
                      </button>
                    ) : (
                      <span className="text-zinc-600">Balanced</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProjectsModule({
  initialQuery,
  projects,
  onOpenLaunchProject,
  onAdvanceDeliverable,
}: {
  initialQuery: string;
  projects: ProjectItem[];
  onOpenLaunchProject: () => void;
  onAdvanceDeliverable: (project: ProjectItem) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = projects.filter((p) => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.lead.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-6">
      <ModuleHeaderBar
        title="Active Cross-Functional Initiatives"
        subtitle="Track milestones, deliverables, and allocated budgets across global departments"
        actionLabel="Launch New Project"
        onAction={onOpenLaunchProject}
      />

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search project code, initiative, or lead..."
        tabs={['All', 'On Track', 'At Risk', 'Review', 'Completed']}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
      />

      {filtered.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-white/10 rounded-xl">
          <p className="text-sm text-zinc-300 mb-2">No matching projects found</p>
          <p className="text-xs text-zinc-500 mb-4">
            Clear your filters or launch a new initiative in this workspace.
          </p>
          <button
            type="button"
            onClick={onOpenLaunchProject}
            className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md cursor-pointer"
          >
            Launch Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((prj) => (
            <div
              key={prj.id}
              className="bg-[#16161B] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="font-mono text-xs text-[#D4A853]">{prj.code}</span>
                  <StatusLabel status={prj.status} />
                </div>
                <h3 className="font-display text-base font-semibold text-white mb-1">{prj.name}</h3>
                <p className="text-xs text-zinc-400">
                  {prj.department} · Lead: {prj.lead} · Due {prj.deadline}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">
                    Deliverables: {prj.deliverablesDone}/{prj.deliverablesTotal}
                  </span>
                  <span className="font-mono text-white tabular-nums">{prj.progress}%</span>
                </div>
                <div className="h-1.5 bg-[#09090B] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      prj.status === 'At Risk' ? 'bg-amber-400' : 'bg-[#D4A853]'
                    }`}
                    style={{ width: `${prj.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 text-[11px] font-mono text-zinc-400 tabular-nums">
                  <span>
                    Budget: {formatCurrency(prj.budgetUsed)} / {formatCurrency(prj.budgetTotal)}
                  </span>
                  {prj.deliverablesDone < prj.deliverablesTotal ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceDeliverable(prj)}
                      className="font-sans text-xs font-medium text-[#D4A853] hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      Complete Deliverable
                    </button>
                  ) : (
                    <span className="font-sans text-emerald-400">All Delivered</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MarketingModule({
  initialQuery,
  campaigns,
  onCreate,
}: {
  initialQuery: string;
  campaigns: CampaignItem[];
  onCreate: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(initialQuery);

  const filtered = campaigns.filter((c) => {
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || c.name.toLowerCase().includes(q) || c.channel.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
      <ModuleHeaderBar
        title="Demand Generation & Attribution"
        subtitle="Track campaign budgets, leads, and pipeline attribution"
        actionLabel="New Campaign"
        onAction={onCreate}
      />

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search campaign or channel..."
        tabs={['All', 'Active', 'Optimizing', 'Scheduled']}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
              <th className="py-2.5 pr-4">Campaign</th>
              <th className="py-2.5 px-3">Channel</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Spend</th>
              <th className="py-2.5 px-3 text-right">Leads</th>
              <th className="py-2.5 px-3 text-right">Conv. Rate</th>
              <th className="py-2.5 pl-3 text-right">Attributed Pipeline</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-zinc-400">
                  No campaigns found.
                </td>
              </tr>
            ) : (
              filtered.map((cmp) => (
                <tr key={cmp.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-white">{cmp.name}</p>
                    <p className="font-mono text-[11px] text-zinc-500">{cmp.code ?? cmp.id}</p>
                  </td>
                  <td className="py-3.5 px-3 text-zinc-300">{cmp.channel}</td>
                  <td className="py-3.5 px-3">
                    <StatusLabel status={cmp.status} />
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-300 tabular-nums">
                    {formatCurrency(cmp.spend)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-white tabular-nums">
                    {formatNumber(cmp.leads)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-300 tabular-nums">
                    {cmp.conversionRate}%
                  </td>
                  <td className="py-3.5 pl-3 text-right font-mono font-medium text-[#D4A853] tabular-nums">
                    {formatCurrency(cmp.attributedPipeline)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AnalyticsModule() {
  return (
    <div className="space-y-6">
      <RevenueChart />

      <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Regional Revenue & YoY Expansion Matrix
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
                <th className="py-2.5 pr-4">Region</th>
                <th className="py-2.5 px-3 text-right">Annualized Revenue</th>
                <th className="py-2.5 px-3 text-right">Revenue Share</th>
                <th className="py-2.5 pl-3 text-right">YoY Growth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {REGIONAL_REVENUE.map((row) => (
                <tr key={row.region}>
                  <td className="py-3.5 pr-4 font-medium text-white">{row.region}</td>
                  <td className="py-3.5 px-3 text-right font-mono text-white tabular-nums">
                    {formatCurrency(row.revenue)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-zinc-300 tabular-nums">
                    {row.share}%
                  </td>
                  <td className="py-3.5 pl-3 text-right font-mono text-emerald-400 tabular-nums">
                    {row.growth}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SettingsModule({ isCloudMode }: { isCloudMode: boolean }) {
  const { user, workspaces, activeOrg, createWorkspace, refreshActiveOrg, logout } = useAuth();

  const currentRole =
    workspaces.find((w) => w.orgId === activeOrg?.id)?.role ??
    (activeOrg?.ownerId === user?.uid ? 'owner' : 'member');
  const isAdmin = currentRole === 'owner' || currentRole === 'admin';

  const [orgName, setOrgName] = useState(
    activeOrg?.name || 'ZELORION Global Holdings (Demo)'
  );
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>(activeOrg?.currency || 'USD');
  const [fiscalStart, setFiscalStart] = useState<'January' | 'April' | 'July' | 'October'>(
    activeOrg?.fiscalStart || 'January'
  );
  const [savedFeedback, setSavedFeedback] = useState('');

  const [members, setMembers] = useState<OrgMember[]>([]);
  const [invites, setInvites] = useState<OrgInvite[]>([]);
  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [latestInviteUrl, setLatestInviteUrl] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');

  const [newOrgName, setNewOrgName] = useState('');
  const [creatingOrg, setCreatingOrg] = useState(false);

  const buildInviteUrl = (orgId: string, inviteId: string) => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/?org=${encodeURIComponent(orgId)}&invite=${encodeURIComponent(inviteId)}`;
  };

  useEffect(() => {
    if (activeOrg) {
      setOrgName(activeOrg.name);
      setCurrency(activeOrg.currency);
      setFiscalStart(activeOrg.fiscalStart);
    }
  }, [activeOrg]);

  useEffect(() => {
    if (!isCloudMode || !activeOrg?.id) return;
    let active = true;
    void fetchOrgMembers(activeOrg.id).then((list) => {
      if (active) setMembers(list);
    });
    if (isAdmin) {
      void fetchOrgInvites(activeOrg.id).then((list) => {
        if (active) setInvites(list);
      });
    } else {
      setInvites([]);
    }
    return () => {
      active = false;
    };
  }, [isCloudMode, activeOrg?.id, isAdmin]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCloudMode && activeOrg && user) {
      if (!isAdmin) return;
      await updateOrganizationSettings(activeOrg.id, user.uid, orgName, currency, fiscalStart);
      await refreshActiveOrg();
      setSavedFeedback('Organization settings saved to Firestore.');
    } else {
      setSavedFeedback('Local preview preferences updated.');
    }
    window.setTimeout(() => setSavedFeedback(''), 3000);
  };

  const handleCreateInviteLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudMode || !activeOrg || !user || !isAdmin) return;
    setCreatingInvite(true);
    setInviteMsg('');
    try {
      const created = await createOrgInvite(
        activeOrg.id,
        activeOrg.name,
        user,
        inviteRole,
        inviteLabel
      );
      const url = buildInviteUrl(activeOrg.id, created.id);
      setLatestInviteUrl(url);
      setInvites((prev) => [created, ...prev]);
      setInviteLabel('');
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => {});
        setCopiedId('latest');
        window.setTimeout(() => setCopiedId(''), 2500);
      }
      setInviteMsg('Single-use invite link generated and ready to share.');
    } catch (err) {
      setInviteMsg(err instanceof Error ? err.message : 'Unable to create invite link.');
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyInvite = async (url: string, key: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url).catch(() => {});
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(''), 2000);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    if (!activeOrg || !isAdmin) return;
    await revokeOrgInvite(activeOrg.id, inviteId);
    setInvites((prev) =>
      prev.map((inv) => (inv.id === inviteId ? { ...inv, status: 'revoked' } : inv))
    );
  };

  const handleCreateAnotherOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim() || !isCloudMode) return;
    setCreatingOrg(true);
    try {
      await createWorkspace(newOrgName.trim(), 'USD', 'January');
      setNewOrgName('');
    } finally {
      setCreatingOrg(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-white mb-1">
            {isCloudMode ? 'Stage 2 Cloud Workspace Active' : 'Read-Only Demo Mode'}
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {isCloudMode
              ? `Signed in as ${user?.email} (${currentRole}). Organization records are stored in Cloud Firestore and isolated by RBAC membership rules.`
              : 'You are exploring local demonstration data. Sign in with Google to save company data in your own isolated workspace.'}
          </p>
        </div>
        {isCloudMode ? (
          <button
            type="button"
            onClick={() => void logout()}
            className="px-4 py-2 text-xs font-medium text-zinc-200 hover:text-white border border-white/15 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign Out
          </button>
        ) : null}
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <h3 className="font-display text-base font-semibold text-white">
            Organization Preferences
          </h3>
          {isCloudMode && !isAdmin ? (
            <span className="text-[11px] text-zinc-500">Admin access required to edit</span>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="org-name" className="block text-xs font-medium text-zinc-300">
            Organization Display Name
          </label>
          <input
            id="org-name"
            type="text"
            disabled={isCloudMode && !isAdmin}
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white disabled:opacity-60 focus:border-[#D4A853] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="base-currency" className="block text-xs font-medium text-zinc-300">
              Reporting Currency
            </label>
            <select
              id="base-currency"
              disabled={isCloudMode && !isAdmin}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP')}
              className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white disabled:opacity-60 focus:border-[#D4A853] focus:outline-none"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="fiscal-start" className="block text-xs font-medium text-zinc-300">
              Fiscal Year Start
            </label>
            <select
              id="fiscal-start"
              disabled={isCloudMode && !isAdmin}
              value={fiscalStart}
              onChange={(e) =>
                setFiscalStart(e.target.value as 'January' | 'April' | 'July' | 'October')
              }
              className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white disabled:opacity-60 focus:border-[#D4A853] focus:outline-none"
            >
              <option value="January">January</option>
              <option value="April">April</option>
              <option value="July">July</option>
              <option value="October">October</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <span className="text-xs text-emerald-400">{savedFeedback}</span>
          {(!isCloudMode || isAdmin) ? (
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
            >
              Save Preferences
            </button>
          ) : null}
        </div>
      </form>

      {isCloudMode && activeOrg ? (
        <>
          {/* Shareable Invite Link Generator & Roster */}
          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Team Access & Shareable Invite Links
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Invite coworkers by sharing a single-use workspace link. They sign in with Google
                  and join automatically.
                </p>
              </div>
            </div>

            {isAdmin ? (
              <form onSubmit={handleCreateInviteLink} className="space-y-3">
                <p className="text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#D4A853]" aria-hidden="true" />
                  <span>Generate Single-Use Invite Link</span>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={inviteLabel}
                    onChange={(e) => setInviteLabel(e.target.value)}
                    placeholder="Teammate or team note (optional)"
                    className="sm:col-span-2 bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member')}
                    className="bg-[#16161C] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:border-[#D4A853] focus:outline-none"
                  >
                    <option value="member">Member (Standard)</option>
                    <option value="admin">Admin (Full Manage)</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-emerald-400">{inviteMsg}</span>
                  <button
                    type="submit"
                    disabled={creatingInvite}
                    className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md cursor-pointer"
                  >
                    {creatingInvite ? 'Generating...' : 'Create Invite Link'}
                  </button>
                </div>

                {latestInviteUrl ? (
                  <div className="p-3 rounded-lg bg-[#16161C] border border-[#D4A853]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <input
                      type="text"
                      readOnly
                      value={latestInviteUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="flex-1 bg-transparent text-xs font-mono text-zinc-200 focus:outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyInvite(latestInviteUrl, 'latest')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#D4A853] text-[#09090B] text-xs font-semibold hover:bg-[#e1b766] cursor-pointer shrink-0"
                    >
                      {copiedId === 'latest' ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </form>
            ) : null}

            {/* Active Invites List (Admins only) */}
            {isAdmin && invites.length > 0 ? (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <p className="text-xs font-medium text-zinc-400">Issued Invitation Links</p>
                <div className="divide-y divide-white/[0.06]">
                  {invites.map((inv) => {
                    const url = buildInviteUrl(activeOrg.id, inv.id);
                    return (
                      <div
                        key={inv.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-200 truncate">
                            {inv.label || 'Workspace Invitation'}{' '}
                            <span className="font-mono text-[11px] text-[#D4A853] uppercase">
                              ({inv.role})
                            </span>
                          </p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            {inv.id} · Status: {inv.status}
                          </p>
                        </div>

                        {inv.status === 'pending' ? (
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopyInvite(url, inv.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#D4A853] hover:text-white cursor-pointer"
                            >
                              {copiedId === inv.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Copy Link</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRevokeInvite(inv.id)}
                              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-400 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Revoke</span>
                            </button>
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] uppercase text-zinc-500 shrink-0">
                            {inv.status}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Current Members Roster */}
            <div className="pt-4 border-t border-white/[0.08] space-y-2">
              <p className="text-xs font-medium text-zinc-400">Active Workspace Members</p>
              <div className="divide-y divide-white/[0.06]">
                {members.map((m) => (
                  <div key={m.uid} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-medium text-white">{m.displayName}</p>
                      <p className="text-zinc-500">{m.email}</p>
                    </div>
                    <span className="font-mono text-[#D4A853] uppercase">{m.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Create Additional Organization Workspace */}
          <form
            onSubmit={handleCreateAnotherOrg}
            className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-white">
              Create Additional Company Workspace
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="New subsidiary or company name..."
                className="flex-1 bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
              />
              <button
                type="submit"
                disabled={creatingOrg}
                className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer"
              >
                {creatingOrg ? 'Creating...' : 'Create Workspace'}
              </button>
            </div>
          </form>
        </>
      ) : null}
    </div>
  );
}
