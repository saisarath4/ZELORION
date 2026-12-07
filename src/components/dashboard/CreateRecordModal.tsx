import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  CampaignItem,
  DealItem,
  EmployeeItem,
  ErpOrderItem,
  InventoryItem,
  InvoiceItem,
} from '../../types/zelorion';

export type RecordKind = 'deal' | 'erpOrder' | 'employee' | 'invoice' | 'inventorySku' | 'campaign';

interface CreateRecordModalProps {
  kind: RecordKind | null;
  onClose: () => void;
  onCreateDeal: (deal: Omit<DealItem, 'id'>) => Promise<void>;
  onCreateErpOrder: (order: Omit<ErpOrderItem, 'id'>) => Promise<void>;
  onCreateEmployee: (emp: Omit<EmployeeItem, 'id'>) => Promise<void>;
  onCreateInvoice: (inv: Omit<InvoiceItem, 'id'>) => Promise<void>;
  onCreateInventorySku: (sku: InventoryItem) => Promise<void>;
  onCreateCampaign: (cmp: Omit<CampaignItem, 'id'>) => Promise<void>;
}

const TITLES: Record<RecordKind, string> = {
  deal: 'Create CRM Opportunity',
  erpOrder: 'Create ERP Order',
  employee: 'Add Team Member',
  invoice: 'Issue Ledger Invoice',
  inventorySku: 'Register Inventory SKU',
  campaign: 'Create Marketing Campaign',
};

export function CreateRecordModal({
  kind,
  onClose,
  onCreateDeal,
  onCreateErpOrder,
  onCreateEmployee,
  onCreateInvoice,
  onCreateInventorySku,
  onCreateCampaign,
}: CreateRecordModalProps) {
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [num1, setNum1] = useState('100000');
  const [num2, setNum2] = useState('50');
  const [select1, setSelect1] = useState('');
  const [select2, setSelect2] = useState('');
  const [date1, setDate1] = useState('2027-01-30');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!kind) return;
    setF1('');
    setF2('');
    setF3('');
    setF4('');
    setError('');
    setSubmitting(false);

    if (kind === 'deal') {
      setSelect1('Discovery');
      setSelect2('North America');
      setNum1('180000');
    } else if (kind === 'erpOrder') {
      setSelect1('Procurement');
      setSelect2('Approved');
      setNum1('95000');
    } else if (kind === 'employee') {
      setSelect1('Engineering');
      setSelect2('Active');
      setNum1('90');
      setNum2('1.5');
    } else if (kind === 'invoice') {
      setSelect1('Pending');
      setNum1('65000');
    } else if (kind === 'inventorySku') {
      setSelect1('Optimal');
      setNum1('350');
      setNum2('240');
    } else if (kind === 'campaign') {
      setSelect1('Active');
      setNum1('25000');
      setNum2('120');
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kind, onClose]);

  if (!kind) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f1.trim() || !f2.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    const n1 = Number(num1);
    const n2 = Number(num2);
    if (!Number.isFinite(n1) || n1 < 0) {
      setError('Please enter a valid non-negative numeric value.');
      return;
    }

    setSubmitting(true);
    try {
      const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
      if (kind === 'deal') {
        const probMap: Record<DealItem['stage'], number> = {
          Discovery: 25,
          Evaluation: 45,
          Proposal: 65,
          Negotiation: 85,
          'Closed Won': 100,
        };
        const stage = (select1 || 'Discovery') as DealItem['stage'];
        await onCreateDeal({
          code: `DL-${codeSuffix}`,
          account: f1.trim(),
          contact: f2.trim(),
          stage,
          value: n1,
          probability: probMap[stage],
          owner: f3.trim() || 'Workspace Owner',
          region: (select2 || 'North America') as DealItem['region'],
          closeDate: date1,
        });
      } else if (kind === 'erpOrder') {
        await onCreateErpOrder({
          code: `PO-${codeSuffix}`,
          counterparty: f1.trim(),
          type: (select1 || 'Procurement') as ErpOrderItem['type'],
          region: f2.trim(),
          amount: n1,
          status: (select2 || 'Approved') as ErpOrderItem['status'],
          eta: date1,
        });
      } else if (kind === 'employee') {
        await onCreateEmployee({
          code: `EMP-${codeSuffix}`,
          name: f1.trim(),
          role: f2.trim(),
          department: (select1 || 'Engineering') as EmployeeItem['department'],
          location: f3.trim() || 'Remote',
          status: (select2 || 'Active') as EmployeeItem['status'],
          utilization: Math.min(100, Math.max(0, n1)),
          tenureYears: Math.max(0, n2 || 1),
        });
      } else if (kind === 'invoice') {
        const today = new Date().toISOString().slice(0, 10);
        await onCreateInvoice({
          code: `INV-${codeSuffix}`,
          entity: f1.trim(),
          category: f2.trim(),
          amount: n1,
          status: (select1 || 'Pending') as InvoiceItem['status'],
          dueDate: date1,
          issuedDate: today,
        });
      } else if (kind === 'inventorySku') {
        await onCreateInventorySku({
          sku: f1.trim().toUpperCase(),
          name: f2.trim(),
          category: f3.trim() || 'Operations Hardware',
          warehouse: f4.trim() || 'Central Hub',
          onHand: n1,
          reserved: 0,
          reorderPoint: 100,
          unitCost: Math.max(1, n2 || 100),
          status: (select1 || 'Optimal') as InventoryItem['status'],
        });
      } else if (kind === 'campaign') {
        await onCreateCampaign({
          code: `CMP-${codeSuffix}`,
          name: f1.trim(),
          channel: f2.trim(),
          spend: n1,
          attributedPipeline: n1 * 4,
          leads: Math.max(0, n2 || 0),
          conversionRate: 5.5,
          status: (select1 || 'Active') as CampaignItem['status'],
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-record-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#111115] border border-white/15 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <h2 id="create-record-title" className="font-display text-lg font-semibold text-white">
            {TITLES[kind]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error ? (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
            >
              {error}
            </div>
          ) : null}

          {kind === 'deal' ? (
            <>
              <Field label="Account Name" value={f1} onChange={setF1} placeholder="e.g., Apex Robotics" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Primary Contact" value={f2} onChange={setF2} placeholder="e.g., Claire Martin" />
                <Field label="Account Owner" value={f3} onChange={setF3} placeholder="e.g., Marcus Vance" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SelectField
                  label="Stage"
                  value={select1}
                  onChange={setSelect1}
                  options={['Discovery', 'Evaluation', 'Proposal', 'Negotiation', 'Closed Won']}
                />
                <SelectField
                  label="Region"
                  value={select2}
                  onChange={setSelect2}
                  options={['North America', 'EMEA', 'APAC', 'LATAM']}
                />
                <Field label="Deal Value (USD)" type="number" value={num1} onChange={setNum1} />
              </div>
              <Field label="Target Close Date" type="date" value={date1} onChange={setDate1} />
            </>
          ) : null}

          {kind === 'erpOrder' ? (
            <>
              <Field label="Counterparty / Vendor" value={f1} onChange={setF1} placeholder="e.g., Nordic Foundry AB" />
              <Field label="Region / Hub" value={f2} onChange={setF2} placeholder="e.g., EMEA · Rotterdam" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SelectField
                  label="Order Type"
                  value={select1}
                  onChange={setSelect1}
                  options={['Procurement', 'Intercompany', 'Fulfillment']}
                />
                <SelectField
                  label="Status"
                  value={select2}
                  onChange={setSelect2}
                  options={['Approved', 'In Transit', 'Customs Hold', 'Cleared']}
                />
                <Field label="Amount (USD)" type="number" value={num1} onChange={setNum1} />
              </div>
              <Field label="Estimated Arrival" type="date" value={date1} onChange={setDate1} />
            </>
          ) : null}

          {kind === 'employee' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full Name" value={f1} onChange={setF1} placeholder="e.g., Aria Patel" />
                <Field label="Role / Title" value={f2} onChange={setF2} placeholder="e.g., Finance Controller" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SelectField
                  label="Department"
                  value={select1}
                  onChange={setSelect1}
                  options={['Engineering', 'Revenue', 'Operations', 'Finance', 'Product']}
                />
                <SelectField
                  label="Status"
                  value={select2}
                  onChange={setSelect2}
                  options={['Active', 'Remote', 'On Leave']}
                />
                <Field label="Location" value={f3} onChange={setF3} placeholder="e.g., London, UK" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Utilization (%)" type="number" value={num1} onChange={setNum1} />
                <Field label="Tenure (Years)" type="number" value={num2} onChange={setNum2} />
              </div>
            </>
          ) : null}

          {kind === 'invoice' ? (
            <>
              <Field label="Client / Entity" value={f1} onChange={setF1} placeholder="e.g., Boreal Rail Corp" />
              <Field label="Billing Category" value={f2} onChange={setF2} placeholder="e.g., Annual Enterprise Suite" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Amount (USD)" type="number" value={num1} onChange={setNum1} />
                <SelectField
                  label="Status"
                  value={select1}
                  onChange={setSelect1}
                  options={['Pending', 'Scheduled', 'Paid', 'Overdue']}
                />
                <Field label="Due Date" type="date" value={date1} onChange={setDate1} />
              </div>
            </>
          ) : null}

          {kind === 'inventorySku' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="SKU Code" value={f1} onChange={setF1} placeholder="e.g., SKU-Z940" />
                <Field label="Product Name" value={f2} onChange={setF2} placeholder="e.g., Edge Gateway Pro" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Category" value={f3} onChange={setF3} placeholder="e.g., Hardware" />
                <Field label="Warehouse Hub" value={f4} onChange={setF4} placeholder="e.g., Chicago Central" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="On Hand Qty" type="number" value={num1} onChange={setNum1} />
                <Field label="Unit Cost (USD)" type="number" value={num2} onChange={setNum2} />
                <SelectField
                  label="Stock Status"
                  value={select1}
                  onChange={setSelect1}
                  options={['Optimal', 'Low Stock', 'Reorder Required']}
                />
              </div>
            </>
          ) : null}

          {kind === 'campaign' ? (
            <>
              <Field label="Campaign Name" value={f1} onChange={setF1} placeholder="e.g., Q1 CFO Summit" />
              <Field label="Channel" value={f2} onChange={setF2} placeholder="e.g., Executive Events" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Budget Spend (USD)" type="number" value={num1} onChange={setNum1} />
                <Field label="Target Leads" type="number" value={num2} onChange={setNum2} />
                <SelectField
                  label="Status"
                  value={select1}
                  onChange={setSelect1}
                  options={['Active', 'Optimizing', 'Scheduled']}
                />
              </div>
            </>
          ) : null}

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/10 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-zinc-300">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#16161C] border border-white/10 rounded-md px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-zinc-300">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#16161C] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:border-[#D4A853] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}
