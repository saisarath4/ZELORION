import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import {
  ACTIVITIES_DATA,
  ASSETS,
  CAMPAIGNS_DATA,
  DEALS_DATA,
  EMPLOYEES_DATA,
  ERP_ORDERS_DATA,
  INVENTORY_DATA,
  INVOICES_DATA,
  MODULE_NAV,
  PROJECTS_DATA,
} from '../../data/mockData';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  advanceDealStageInOrg,
  advanceProjectDeliverableInOrg,
  createCampaignInOrg,
  createDealInOrg,
  createEmployeeInOrg,
  createErpOrderInOrg,
  createInventorySkuInOrg,
  createInvoiceInOrg,
  createProjectInOrg,
  markErpOrderClearedInOrg,
  markInvoicePaidInOrg,
  restockInventorySkuInOrg,
  seedStarterWorkspaceData,
} from '../../services/firestoreService';
import type {
  ActivityItem,
  CampaignItem,
  DashboardModule,
  DealItem,
  DealStage,
  EmployeeItem,
  ErpOrderItem,
  InventoryItem,
  InvoiceItem,
  ProjectItem,
} from '../../types/zelorion';
import { SafeImage } from '../common/SafeImage';
import { CreateRecordModal, type RecordKind } from './CreateRecordModal';
import { LaunchProjectModal } from './LaunchProjectModal';
import { ModuleView } from './ModuleViews';
import { OverviewView } from './OverviewView';

interface DashboardLayoutProps {
  activeModule: DashboardModule;
  demoMode: boolean;
  onSelectModule: (module: DashboardModule) => void;
  onExitToLanding: () => void;
  onRequestSignIn: () => void;
}

const MODULE_ICONS: Record<DashboardModule, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  crm: Briefcase,
  erp: Layers,
  hrms: Users,
  accounting: Receipt,
  inventory: Package,
  projects: FolderKanban,
  marketing: Megaphone,
  analytics: BarChart3,
  settings: Settings,
};

interface SearchHit {
  id: string;
  label: string;
  meta: string;
  module: DashboardModule;
  queryText: string;
}

function formatTimestampLabel(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return 'Just now';
  const maybeTs = ts as { toDate?: () => Date };
  if (typeof maybeTs.toDate !== 'function') return 'Just now';
  const d = maybeTs.toDate();
  const diffMins = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function DashboardLayout({
  activeModule,
  demoMode,
  onSelectModule,
  onExitToLanding,
  onRequestSignIn,
}: DashboardLayoutProps) {
  const {
    user,
    authReady,
    workspaces,
    activeOrg,
    selectOrganization,
    refreshActiveOrg,
    logout,
  } = useAuth();

  const isCloudMode = Boolean(!demoMode && user && activeOrg);
  const userId = user?.uid ?? '';
  const orgId = activeOrg?.id ?? '';

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [moduleFilterSeed, setModuleFilterSeed] = useState('');

  // Cloud Firestore live collections
  const [cloudProjects, setCloudProjects] = useState<ProjectItem[]>([]);
  const [cloudDeals, setCloudDeals] = useState<DealItem[]>([]);
  const [cloudErpOrders, setCloudErpOrders] = useState<ErpOrderItem[]>([]);
  const [cloudEmployees, setCloudEmployees] = useState<EmployeeItem[]>([]);
  const [cloudInvoices, setCloudInvoices] = useState<InvoiceItem[]>([]);
  const [cloudInventory, setCloudInventory] = useState<InventoryItem[]>([]);
  const [cloudCampaigns, setCloudCampaigns] = useState<CampaignItem[]>([]);
  const [cloudActivities, setCloudActivities] = useState<ActivityItem[]>([]);

  // Local fallback state when exploring Read-Only Demo Mode
  const [demoProjects, setDemoProjects] = useState<ProjectItem[]>(PROJECTS_DATA);
  const [demoDeals, setDemoDeals] = useState<DealItem[]>(DEALS_DATA);
  const [demoErpOrders, setDemoErpOrders] = useState<ErpOrderItem[]>(ERP_ORDERS_DATA);
  const [demoEmployees, setDemoEmployees] = useState<EmployeeItem[]>(EMPLOYEES_DATA);
  const [demoInvoices, setDemoInvoices] = useState<InvoiceItem[]>(INVOICES_DATA);
  const [demoInventory, setDemoInventory] = useState<InventoryItem[]>(INVENTORY_DATA);
  const [demoCampaigns, setDemoCampaigns] = useState<CampaignItem[]>(CAMPAIGNS_DATA);
  const [demoActivities, setDemoActivities] = useState<ActivityItem[]>(ACTIVITIES_DATA);

  const [launchModalOpen, setLaunchModalOpen] = useState(false);
  const [createRecordKind, setCreateRecordKind] = useState<RecordKind | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Bounded real-time listeners gated on authReady && userId && orgId
  useEffect(() => {
    if (!isCloudMode || !authReady || !userId || !orgId) {
      return;
    }

    const base = `organizations/${orgId}`;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'projects'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudProjects(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code),
                name: String(data.name),
                department: String(data.department),
                lead: String(data.lead),
                progress: Number(data.progress),
                budgetUsed: Number(data.budgetUsed),
                budgetTotal: Number(data.budgetTotal),
                deadline: String(data.deadline),
                status: data.status as ProjectItem['status'],
                deliverablesDone: Number(data.deliverablesDone),
                deliverablesTotal: Number(data.deliverablesTotal),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/projects`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'deals'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudDeals(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code || d.id),
                account: String(data.account),
                contact: String(data.contact),
                stage: data.stage as DealItem['stage'],
                value: Number(data.value),
                probability: Number(data.probability),
                owner: String(data.owner),
                region: data.region as DealItem['region'],
                closeDate: String(data.closeDate),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/deals`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'erpOrders'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudErpOrders(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code || d.id),
                counterparty: String(data.counterparty),
                type: data.type as ErpOrderItem['type'],
                region: String(data.region),
                amount: Number(data.amount),
                status: data.status as ErpOrderItem['status'],
                eta: String(data.eta),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/erpOrders`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'employees'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudEmployees(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code || d.id),
                name: String(data.name),
                role: String(data.role),
                department: data.department as EmployeeItem['department'],
                location: String(data.location),
                status: data.status as EmployeeItem['status'],
                utilization: Number(data.utilization),
                tenureYears: Number(data.tenureYears),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/employees`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'invoices'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudInvoices(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code || d.id),
                entity: String(data.entity),
                category: String(data.category),
                amount: Number(data.amount),
                status: data.status as InvoiceItem['status'],
                dueDate: String(data.dueDate),
                issuedDate: String(data.issuedDate),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/invoices`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'inventory'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudInventory(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                sku: String(data.sku),
                name: String(data.name),
                category: String(data.category),
                warehouse: String(data.warehouse),
                onHand: Number(data.onHand),
                reserved: Number(data.reserved),
                reorderPoint: Number(data.reorderPoint),
                unitCost: Number(data.unitCost),
                status: data.status as InventoryItem['status'],
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/inventory`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'campaigns'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          setCloudCampaigns(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: String(data.code || d.id),
                name: String(data.name),
                channel: String(data.channel),
                spend: Number(data.spend),
                attributedPipeline: Number(data.attributedPipeline),
                leads: Number(data.leads),
                conversionRate: Number(data.conversionRate),
                status: data.status as CampaignItem['status'],
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/campaigns`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'activities'), orderBy('createdAt', 'desc'), limit(25)),
        (snap) => {
          setCloudActivities(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                module: data.module as ActivityItem['module'],
                actor: String(data.actor),
                action: String(data.action),
                target: String(data.target),
                timestamp: formatTimestampLabel(data.createdAt),
                metric: data.metric ? String(data.metric) : undefined,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/activities`)
      )
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [isCloudMode, authReady, userId, orgId]);

  const projects = isCloudMode ? cloudProjects : demoProjects;
  const deals = isCloudMode ? cloudDeals : demoDeals;
  const erpOrders = isCloudMode ? cloudErpOrders : demoErpOrders;
  const employees = isCloudMode ? cloudEmployees : demoEmployees;
  const invoices = isCloudMode ? cloudInvoices : demoInvoices;
  const inventory = isCloudMode ? cloudInventory : demoInventory;
  const campaigns = isCloudMode ? cloudCampaigns : demoCampaigns;
  const activities = isCloudMode ? cloudActivities : demoActivities;

  const actorName = user?.displayName || user?.email || 'Elena Rostova';
  const activeMeta = MODULE_NAV.find((m) => m.id === activeModule) ?? MODULE_NAV[0];

  const handleSeedStarterData = async () => {
    if (!isCloudMode || !orgId || !userId || activeOrg?.seeded) return;
    setSeeding(true);
    try {
      await seedStarterWorkspaceData(orgId, userId, actorName);
      await refreshActiveOrg();
    } finally {
      setSeeding(false);
    }
  };

  const handleLaunchProject = async (newProject: ProjectItem) => {
    if (isCloudMode && orgId && userId) {
      const { id: _ignore, ...payload } = newProject;
      await createProjectInOrg(orgId, userId, actorName, payload);
    } else {
      setDemoProjects((prev) => [newProject, ...prev]);
      setDemoActivities((prev) => [
        {
          id: `ACT-${Date.now()}`,
          module: 'projects',
          actor: newProject.lead,
          action: 'launched new project',
          target: newProject.name,
          timestamp: 'Just now',
          metric: `${newProject.code} · $${Math.round(newProject.budgetTotal / 1000)}K cap`,
        },
        ...prev,
      ]);
    }
    onSelectModule('projects');
  };

  const handleAdvanceDeliverable = async (prj: ProjectItem) => {
    if (isCloudMode && orgId && userId) {
      await advanceProjectDeliverableInOrg(orgId, userId, actorName, prj);
    } else {
      setDemoProjects((prev) =>
        prev.map((item) => {
          if (item.id !== prj.id || item.deliverablesDone >= item.deliverablesTotal) return item;
          const nextDone = item.deliverablesDone + 1;
          const nextProgress = Math.round((nextDone / item.deliverablesTotal) * 100);
          return {
            ...item,
            deliverablesDone: nextDone,
            progress: nextProgress,
            status: nextProgress === 100 ? 'Completed' : nextProgress >= 85 ? 'Review' : 'On Track',
          };
        })
      );
    }
  };

  const handleAdvanceDealStage = async (deal: DealItem) => {
    if (isCloudMode && orgId && userId) {
      await advanceDealStageInOrg(orgId, userId, actorName, deal);
    } else {
      const order: DealStage[] = ['Discovery', 'Evaluation', 'Proposal', 'Negotiation', 'Closed Won'];
      const probMap: Record<DealStage, number> = {
        Discovery: 25,
        Evaluation: 45,
        Proposal: 65,
        Negotiation: 85,
        'Closed Won': 100,
      };
      setDemoDeals((prev) =>
        prev.map((d) => {
          if (d.id !== deal.id) return d;
          const nextStage = order[Math.min(order.length - 1, order.indexOf(d.stage) + 1)];
          return { ...d, stage: nextStage, probability: probMap[nextStage] };
        })
      );
    }
  };

  const handleMarkErpCleared = async (order: ErpOrderItem) => {
    if (isCloudMode && orgId && userId) {
      await markErpOrderClearedInOrg(orgId, userId, actorName, order);
    } else {
      setDemoErpOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: 'Cleared' } : o))
      );
    }
  };

  const handleMarkInvoicePaid = async (inv: InvoiceItem) => {
    if (isCloudMode && orgId && userId) {
      await markInvoicePaidInOrg(orgId, userId, actorName, inv);
    } else {
      setDemoInvoices((prev) =>
        prev.map((i) => (i.id === inv.id ? { ...i, status: 'Paid' } : i))
      );
    }
  };

  const handleRestockInventory = async (item: InventoryItem) => {
    if (isCloudMode && orgId && userId) {
      await restockInventorySkuInOrg(orgId, userId, actorName, item);
    } else {
      setDemoInventory((prev) =>
        prev.map((row) =>
          row.sku === item.sku ? { ...row, onHand: row.onHand + 250, status: 'Optimal' } : row
        )
      );
    }
  };

  const searchResults = useMemo<SearchHit[]>(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];

    MODULE_NAV.forEach((mod) => {
      if (mod.label.toLowerCase().includes(q) || mod.shortDesc.toLowerCase().includes(q)) {
        hits.push({
          id: `mod-${mod.id}`,
          label: `${mod.label} Module`,
          meta: mod.shortDesc,
          module: mod.id,
          queryText: '',
        });
      }
    });

    deals.forEach((d) => {
      if (d.account.toLowerCase().includes(q) || d.contact.toLowerCase().includes(q)) {
        hits.push({
          id: d.id,
          label: d.account,
          meta: `CRM · ${d.stage} · ${d.contact}`,
          module: 'crm',
          queryText: d.account,
        });
      }
    });

    employees.forEach((e) => {
      if (e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q)) {
        hits.push({
          id: e.id,
          label: e.name,
          meta: `HRMS · ${e.role} · ${e.location}`,
          module: 'hrms',
          queryText: e.name,
        });
      }
    });

    projects.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)) {
        hits.push({
          id: p.id,
          label: p.name,
          meta: `Projects · ${p.code} · ${p.status}`,
          module: 'projects',
          queryText: p.code,
        });
      }
    });

    inventory.forEach((item) => {
      if (item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q)) {
        hits.push({
          id: item.id ?? item.sku,
          label: item.name,
          meta: `Inventory · ${item.sku} · ${item.warehouse}`,
          module: 'inventory',
          queryText: item.sku,
        });
      }
    });

    invoices.forEach((inv) => {
      if (inv.entity.toLowerCase().includes(q) || (inv.code ?? inv.id).toLowerCase().includes(q)) {
        hits.push({
          id: inv.id,
          label: `${inv.code ?? inv.id} — ${inv.entity}`,
          meta: `Accounting · ${inv.status}`,
          module: 'accounting',
          queryText: inv.entity,
        });
      }
    });

    erpOrders.forEach((po) => {
      if (
        po.counterparty.toLowerCase().includes(q) ||
        (po.code ?? po.id).toLowerCase().includes(q)
      ) {
        hits.push({
          id: po.id,
          label: `${po.code ?? po.id} — ${po.counterparty}`,
          meta: `ERP · ${po.type} · ${po.status}`,
          module: 'erp',
          queryText: po.counterparty,
        });
      }
    });

    campaigns.forEach((cmp) => {
      if (cmp.name.toLowerCase().includes(q)) {
        hits.push({
          id: cmp.id,
          label: cmp.name,
          meta: `Marketing · ${cmp.channel}`,
          module: 'marketing',
          queryText: cmp.name,
        });
      }
    });

    return hits.slice(0, 8);
  }, [globalQuery, deals, employees, projects, inventory, invoices, erpOrders, campaigns]);

  const handleModuleChange = (mod: DashboardModule, seed = '') => {
    setModuleFilterSeed(seed);
    onSelectModule(mod);
    setMobileNavOpen(false);
    setSearchFocused(false);
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full bg-[#0D0D11] border-r border-white/[0.08] w-64">
      <div>
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={onExitToLanding}
            className="font-display text-base font-bold tracking-[0.14em] text-white cursor-pointer"
          >
            ZELORION
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Organization Switcher when Signed In */}
        {isCloudMode && workspaces.length > 0 ? (
          <div className="px-3 pt-3 pb-1">
            <label htmlFor="org-switcher" className="sr-only">
              Active Organization Workspace
            </label>
            <select
              id="org-switcher"
              value={orgId}
              onChange={(e) => void selectOrganization(e.target.value)}
              className="w-full bg-[#15151B] border border-white/[0.09] rounded-md px-3 py-2 text-xs font-medium text-zinc-200 focus:border-[#D4A853] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.orgId} value={ws.orgId}>
                  {ws.orgName}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <nav aria-label="Workspace modules" className="p-3 space-y-0.5">
          {MODULE_NAV.map((item) => {
            const Icon = MODULE_ICONS[item.id];
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModuleChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#1A1A22] text-white border border-white/[0.09]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.03] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D4A853]' : 'text-zinc-500'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/[0.08] space-y-2.5">
        {isCloudMode ? (
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-[#15151B] hover:bg-[#1C1C24] border border-white/[0.08] rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign In for Cloud Save</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExitToLanding}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Landing Page</span>
        </button>

        <p className="text-[11px] text-zinc-500 text-center">
          {isCloudMode ? 'Cloud Firestore · Tenant Isolated' : 'Read-Only Demo Mode'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#09090B]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-white/10 text-zinc-300 hover:bg-white/5 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="hidden sm:inline text-zinc-500 whitespace-nowrap truncate max-w-[180px]">
                {activeOrg?.name || 'Demo Workspace'}
              </span>
              <span className="hidden sm:inline text-zinc-600" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-white truncate">
                {activeMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="relative w-44 sm:w-72 md:w-80">
              <Search
                className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search accounts, SKUs, modules..."
                aria-label="Global workspace search"
                className="w-full bg-[#131318] border border-white/[0.09] rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
              />

              {searchFocused && globalQuery.trim().length > 0 ? (
                <div className="absolute right-0 left-0 mt-1.5 bg-[#15151C] border border-white/15 rounded-lg shadow-xl overflow-hidden z-50">
                  {searchResults.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-zinc-400">
                      No matching records found.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {searchResults.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          onMouseDown={() => {
                            handleModuleChange(hit.module, hit.queryText);
                            setGlobalQuery('');
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-white/[0.05] transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-medium text-white truncate">{hit.label}</p>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">{hit.meta}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-white/[0.08]">
              <SafeImage
                src={user?.photoURL || ASSETS.avatarElena}
                alt={actorName}
                className="w-7 h-7 rounded-md object-cover border border-white/10"
                fallbackLabel={actorName.slice(0, 2).toUpperCase()}
              />
              <div className="text-left">
                <p className="text-xs font-medium text-white leading-none truncate max-w-[140px]">
                  {actorName}
                </p>
                <p className="text-[10px] text-zinc-500 mt-1 leading-none">
                  {isCloudMode ? activeOrg?.currency || 'USD' : 'Demo View'}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
                {activeMeta.label}
              </h1>
              <p className="text-xs text-zinc-400 mt-1">{activeMeta.shortDesc}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500">
                <Building2 className="w-3.5 h-3.5 text-[#D4A853]" aria-hidden="true" />
                <span>
                  {isCloudMode
                    ? `${activeOrg?.name} · Live Cloud`
                    : 'ZELORION Demo Preview'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLaunchModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Launch Project</span>
              </button>
            </div>
          </div>

          {activeModule === 'overview' ? (
            <OverviewView
              deals={deals}
              employees={employees}
              projects={projects}
              invoices={invoices}
              activities={activities}
              isCloudMode={isCloudMode}
              isSeeded={Boolean(activeOrg?.seeded)}
              seeding={seeding}
              onSeedStarterData={handleSeedStarterData}
              onNavigateModule={(mod) => handleModuleChange(mod)}
              onOpenLaunchProject={() => setLaunchModalOpen(true)}
            />
          ) : (
            <ModuleView
              key={`${activeModule}-${moduleFilterSeed}`}
              module={activeModule}
              externalSearch={moduleFilterSeed}
              isCloudMode={isCloudMode}
              deals={deals}
              erpOrders={erpOrders}
              employees={employees}
              invoices={invoices}
              inventory={inventory}
              campaigns={campaigns}
              projects={projects}
              onOpenLaunchProject={() => setLaunchModalOpen(true)}
              onOpenCreateRecord={(kind) => setCreateRecordKind(kind)}
              onAdvanceDeliverable={(prj) => void handleAdvanceDeliverable(prj)}
              onAdvanceDealStage={(deal) => void handleAdvanceDealStage(deal)}
              onMarkErpCleared={(order) => void handleMarkErpCleared(order)}
              onMarkInvoicePaid={(inv) => void handleMarkInvoicePaid(inv)}
              onRestockInventory={(item) => void handleRestockInventory(item)}
            />
          )}

          <footer className="mt-10 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-zinc-500">
            <p>&copy; {new Date().getFullYear()} ZELORION. All rights reserved.</p>
            <p>One World. Every Workflow.</p>
          </footer>
        </main>
      </div>

      <LaunchProjectModal
        open={launchModalOpen}
        existingCount={projects.length}
        onClose={() => setLaunchModalOpen(false)}
        onLaunch={(prj) => void handleLaunchProject(prj)}
      />

      <CreateRecordModal
        kind={createRecordKind}
        onClose={() => setCreateRecordKind(null)}
        onCreateDeal={async (deal) => {
          if (isCloudMode && orgId && userId) {
            await createDealInOrg(orgId, userId, actorName, deal);
          } else {
            setDemoDeals((prev) => [{ ...deal, id: `DL-${Date.now()}` }, ...prev]);
          }
        }}
        onCreateErpOrder={async (order) => {
          if (isCloudMode && orgId && userId) {
            await createErpOrderInOrg(orgId, userId, actorName, order);
          } else {
            setDemoErpOrders((prev) => [{ ...order, id: `PO-${Date.now()}` }, ...prev]);
          }
        }}
        onCreateEmployee={async (emp) => {
          if (isCloudMode && orgId && userId) {
            await createEmployeeInOrg(orgId, userId, actorName, emp);
          } else {
            setDemoEmployees((prev) => [{ ...emp, id: `EMP-${Date.now()}` }, ...prev]);
          }
        }}
        onCreateInvoice={async (inv) => {
          if (isCloudMode && orgId && userId) {
            await createInvoiceInOrg(orgId, userId, actorName, inv);
          } else {
            setDemoInvoices((prev) => [{ ...inv, id: `INV-${Date.now()}` }, ...prev]);
          }
        }}
        onCreateInventorySku={async (sku) => {
          if (isCloudMode && orgId && userId) {
            await createInventorySkuInOrg(orgId, userId, actorName, sku);
          } else {
            setDemoInventory((prev) => [sku, ...prev]);
          }
        }}
        onCreateCampaign={async (cmp) => {
          if (isCloudMode && orgId && userId) {
            await createCampaignInOrg(orgId, userId, actorName, cmp);
          } else {
            setDemoCampaigns((prev) => [{ ...cmp, id: `CMP-${Date.now()}` }, ...prev]);
          }
        }}
      />
    </div>
  );
}
