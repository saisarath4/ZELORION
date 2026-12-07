import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EMPLOYEES_DATA } from '../../data/mockData';
import type { ProjectItem } from '../../types/zelorion';

interface LaunchProjectModalProps {
  open: boolean;
  existingCount: number;
  onClose: () => void;
  onLaunch: (project: ProjectItem) => void;
}

const DEPARTMENTS = ['Engineering', 'Operations', 'Finance', 'Revenue', 'Product'] as const;

export function LaunchProjectModal({
  open,
  existingCount,
  onClose,
  onLaunch,
}: LaunchProjectModalProps) {
  const defaultCode = `ZLR-PRJ-${String(existingCount + 15).padStart(2, '0')}`;

  const [name, setName] = useState('');
  const [code, setCode] = useState(defaultCode);
  const [department, setDepartment] = useState<string>('Engineering');
  const [lead, setLead] = useState<string>(EMPLOYEES_DATA[0].name);
  const [budgetTotal, setBudgetTotal] = useState('250000');
  const [deadline, setDeadline] = useState('2027-02-15');
  const [deliverablesTotal, setDeliverablesTotal] = useState('12');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCode(`ZLR-PRJ-${String(existingCount + 15).padStart(2, '0')}`);
    setError('');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, existingCount, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    const parsedBudget = Number(budgetTotal);
    const parsedDeliverables = Number(deliverablesTotal);

    if (!trimmedName) {
      setError('Enter a project name to continue.');
      return;
    }
    if (!trimmedCode) {
      setError('Enter a project code.');
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setError('Budget must be greater than zero.');
      return;
    }
    if (!Number.isInteger(parsedDeliverables) || parsedDeliverables < 1) {
      setError('Deliverables count must be at least 1.');
      return;
    }

    const newProject: ProjectItem = {
      id: `PRJ-${201 + existingCount}`,
      code: trimmedCode,
      name: trimmedName,
      department,
      lead,
      progress: 0,
      budgetUsed: 0,
      budgetTotal: parsedBudget,
      deadline: deadline || '2027-02-15',
      status: 'On Track',
      deliverablesDone: 0,
      deliverablesTotal: parsedDeliverables,
    };

    onLaunch(newProject);
    setName('');
    setBudgetTotal('250000');
    setDeliverablesTotal('12');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#111115] border border-white/15 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <h2 id="launch-project-title" className="font-display text-lg font-semibold text-white">
              Launch New Project
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Initialize a cross-functional initiative in the prototype workspace
            </p>
          </div>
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

          <div className="space-y-1.5">
            <label htmlFor="prj-name" className="block text-xs font-medium text-zinc-300">
              Project Name
            </label>
            <input
              id="prj-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., EMEA Treasury Ledger Rollout"
              className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prj-code" className="block text-xs font-medium text-zinc-300">
                Project Code
              </label>
              <input
                id="prj-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm font-mono text-white focus:border-[#D4A853] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prj-dept" className="block text-xs font-medium text-zinc-300">
                Department
              </label>
              <select
                id="prj-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white focus:border-[#D4A853] focus:outline-none"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prj-lead" className="block text-xs font-medium text-zinc-300">
                Project Lead
              </label>
              <select
                id="prj-lead"
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white focus:border-[#D4A853] focus:outline-none"
              >
                {EMPLOYEES_DATA.map((emp) => (
                  <option key={emp.id} value={emp.name}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prj-deadline" className="block text-xs font-medium text-zinc-300">
                Target Deadline
              </label>
              <input
                id="prj-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm font-mono text-white focus:border-[#D4A853] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prj-budget" className="block text-xs font-medium text-zinc-300">
                Allocated Budget (USD)
              </label>
              <input
                id="prj-budget"
                type="number"
                min={1000}
                step={5000}
                value={budgetTotal}
                onChange={(e) => setBudgetTotal(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm font-mono text-white tabular-nums focus:border-[#D4A853] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prj-deliv" className="block text-xs font-medium text-zinc-300">
                Total Deliverables
              </label>
              <input
                id="prj-deliv"
                type="number"
                min={1}
                max={100}
                value={deliverablesTotal}
                onChange={(e) => setDeliverablesTotal(e.target.value)}
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm font-mono text-white tabular-nums focus:border-[#D4A853] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/10 rounded-md transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
            >
              Launch Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
