export type AppView = 'landing' | 'dashboard';

export type DashboardModule =
  | 'overview'
  | 'crm'
  | 'erp'
  | 'hrms'
  | 'accounting'
  | 'inventory'
  | 'projects'
  | 'marketing'
  | 'analytics'
  | 'settings';

export interface OrganizationWorkspace {
  id: string;
  name: string;
  currency: 'USD' | 'EUR' | 'GBP';
  fiscalStart: 'January' | 'April' | 'July' | 'October';
  ownerId: string;
  seeded: boolean;
}

export interface UserWorkspaceLink {
  orgId: string;
  orgName: string;
  role: 'owner' | 'admin' | 'member';
}

export interface OrgMember {
  uid: string;
  displayName: string;
  email: string;
  role: 'owner' | 'admin' | 'member';
}

export interface OrgInvite {
  id: string;
  orgId: string;
  orgName: string;
  role: 'admin' | 'member';
  label: string;
  createdByUid: string;
  createdByName: string;
  status: 'pending' | 'accepted' | 'revoked';
  acceptedByUid: string;
}

export interface RevenuePoint {
  month: string;
  actual: number;
  target: number;
  expenses: number;
  bookings: number;
}

export interface RegionalBreakdown {
  region: string;
  revenue: number;
  share: number;
  growth: string;
}

export type DealStage = 'Discovery' | 'Evaluation' | 'Proposal' | 'Negotiation' | 'Closed Won';

export interface DealItem {
  id: string;
  code?: string;
  account: string;
  contact: string;
  stage: DealStage;
  value: number;
  probability: number;
  owner: string;
  region: 'North America' | 'EMEA' | 'APAC' | 'LATAM';
  closeDate: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue' | 'Scheduled';

export interface InvoiceItem {
  id: string;
  code?: string;
  entity: string;
  category: string;
  amount: number;
  status: InvoiceStatus;
  dueDate: string;
  issuedDate: string;
}

export type EmployeeStatus = 'Active' | 'Remote' | 'On Leave';

export interface EmployeeItem {
  id: string;
  code?: string;
  name: string;
  role: string;
  department: 'Engineering' | 'Revenue' | 'Operations' | 'Finance' | 'Product';
  location: string;
  status: EmployeeStatus;
  utilization: number;
  tenureYears: number;
}

export type ProjectStatus = 'On Track' | 'At Risk' | 'Completed' | 'Review';

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  department: string;
  lead: string;
  progress: number;
  budgetUsed: number;
  budgetTotal: number;
  deadline: string;
  status: ProjectStatus;
  deliverablesDone: number;
  deliverablesTotal: number;
}

export type StockStatus = 'Optimal' | 'Low Stock' | 'Reorder Required';

export interface InventoryItem {
  id?: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
  unitCost: number;
  status: StockStatus;
}

export type CampaignStatus = 'Active' | 'Optimizing' | 'Scheduled';

export interface CampaignItem {
  id: string;
  code?: string;
  name: string;
  channel: string;
  spend: number;
  attributedPipeline: number;
  leads: number;
  conversionRate: number;
  status: CampaignStatus;
}

export type ErpStatus = 'Cleared' | 'In Transit' | 'Customs Hold' | 'Approved';

export interface ErpOrderItem {
  id: string;
  code?: string;
  counterparty: string;
  type: 'Procurement' | 'Intercompany' | 'Fulfillment';
  region: string;
  amount: number;
  status: ErpStatus;
  eta: string;
}

export interface ActivityItem {
  id: string;
  module: Exclude<DashboardModule, 'overview' | 'settings'>;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  metric?: string;
}

export interface ModuleNavItem {
  id: DashboardModule;
  label: string;
  shortDesc: string;
}
