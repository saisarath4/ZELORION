import { AlertTriangle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';

type Tone = 'positive' | 'warning' | 'danger' | 'neutral';

const TONE_MAP: Record<string, Tone> = {
  Paid: 'positive',
  'Closed Won': 'positive',
  Optimal: 'positive',
  Cleared: 'positive',
  'On Track': 'positive',
  Completed: 'positive',
  Active: 'positive',
  Approved: 'positive',

  Pending: 'warning',
  Negotiation: 'warning',
  Proposal: 'warning',
  'Low Stock': 'warning',
  'In Transit': 'warning',
  'At Risk': 'warning',
  Optimizing: 'warning',
  Review: 'warning',
  Remote: 'neutral',

  Overdue: 'danger',
  'Reorder Required': 'danger',
  'Customs Hold': 'danger',
  'On Leave': 'neutral',

  Discovery: 'neutral',
  Evaluation: 'neutral',
  Scheduled: 'neutral',
};

export function StatusLabel({ status }: { status: string }) {
  const tone: Tone = TONE_MAP[status] ?? 'neutral';

  if (tone === 'positive') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (tone === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (tone === 'danger') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
