import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchOrgInvite } from '../../services/firestoreService';
import type { OrgInvite } from '../../types/zelorion';

interface PendingInvite {
  orgId: string;
  inviteId: string;
}

interface WorkspaceAuthGateProps {
  pendingInvite?: PendingInvite | null;
  onDismissInvite?: () => void;
  onBackToLanding: () => void;
  onEnterDemoMode: () => void;
}

export function WorkspaceAuthGate({
  pendingInvite = null,
  onDismissInvite,
  onBackToLanding,
  onEnterDemoMode,
}: WorkspaceAuthGateProps) {
  const {
    user,
    authReady,
    workspaces,
    activeOrg,
    orgLoading,
    authError,
    signInWithGoogle,
    createWorkspace,
    acceptInvite,
  } = useAuth();

  const [companyName, setCompanyName] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [fiscalStart, setFiscalStart] = useState<'January' | 'April' | 'July' | 'October'>(
    'January'
  );
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const [invitePreview, setInvitePreview] = useState<OrgInvite | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [joiningInvite, setJoiningInvite] = useState(false);

  useEffect(() => {
    if (!pendingInvite || !authReady || !user) {
      setInvitePreview(null);
      setInviteError('');
      return;
    }

    let active = true;
    setInviteLoading(true);
    setInviteError('');

    void fetchOrgInvite(pendingInvite.orgId, pendingInvite.inviteId)
      .then((inv) => {
        if (!active) return;
        if (!inv) {
          setInviteError('This invitation link is invalid or has been removed.');
        } else {
          setInvitePreview(inv);
        }
      })
      .catch((err) => {
        if (!active) return;
        setInviteError(err instanceof Error ? err.message : 'Unable to load workspace invitation.');
      })
      .finally(() => {
        if (active) setInviteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pendingInvite, authReady, user]);

  if (!authReady || (user && orgLoading && !activeOrg && !pendingInvite)) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#111115] border border-white/[0.08] rounded-xl p-8 space-y-4">
          <div className="h-5 w-32 bg-white/10 rounded animate-pulse" />
          <div className="h-4 w-full bg-white/[0.06] rounded animate-pulse" />
          <div className="h-10 w-full bg-white/[0.08] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  // Signed-in user redeeming a workspace invitation link
  if (user && pendingInvite) {
    const alreadyMember = workspaces.some((w) => w.orgId === pendingInvite.orgId);

    const handleAcceptInvite = async () => {
      setInviteError('');
      setJoiningInvite(true);
      try {
        await acceptInvite(pendingInvite.orgId, pendingInvite.inviteId);
        onDismissInvite?.();
      } catch (err) {
        setInviteError(err instanceof Error ? err.message : 'Unable to join this workspace.');
      } finally {
        setJoiningInvite(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#111115] border border-white/[0.1] rounded-xl p-8">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
            <div>
              <p className="font-mono text-xs text-[#D4A853] mb-1">WORKSPACE INVITATION</p>
              <h1 className="font-display text-xl font-semibold text-white">
                Join Organization Workspace
              </h1>
            </div>
            <UserCheck className="w-6 h-6 text-[#D4A853] shrink-0" aria-hidden="true" />
          </div>

          {inviteLoading ? (
            <div className="py-8 space-y-3">
              <div className="h-4 w-48 bg-white/10 rounded animate-pulse" />
              <div className="h-4 w-full bg-white/[0.06] rounded animate-pulse" />
            </div>
          ) : inviteError ? (
            <div className="mt-6 space-y-5">
              <div
                role="alert"
                className="px-4 py-3 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
              >
                {inviteError}
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => onDismissInvite?.()}
                  className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md cursor-pointer"
                >
                  Continue to My Workspaces
                </button>
              </div>
            </div>
          ) : invitePreview ? (
            <div className="mt-5 space-y-5">
              <div className="bg-[#16161C] border border-white/[0.08] rounded-lg p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-400">Organization</span>
                  <span className="font-semibold text-white">{invitePreview.orgName}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-400">Assigned Role</span>
                  <span className="font-mono text-[#D4A853] uppercase">{invitePreview.role}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-400">Invited By</span>
                  <span className="text-zinc-200">{invitePreview.createdByName}</span>
                </div>
                {invitePreview.label ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-zinc-400">Note</span>
                    <span className="text-zinc-300">{invitePreview.label}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-400">Signed in as</span>
                  <span className="text-zinc-200">{user.email}</span>
                </div>
              </div>

              {invitePreview.status !== 'pending' && !alreadyMember ? (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300"
                >
                  {invitePreview.status === 'accepted'
                    ? 'This single-use invitation link has already been accepted.'
                    : 'This invitation link has been revoked by a workspace administrator.'}
                </div>
              ) : null}

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onDismissInvite?.()}
                  className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Dismiss Invitation
                </button>

                {invitePreview.status === 'pending' || alreadyMember ? (
                  <button
                    type="button"
                    disabled={joiningInvite}
                    onClick={() => void handleAcceptInvite()}
                    className="px-5 py-2.5 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                  >
                    {joiningInvite
                      ? 'Joining Workspace...'
                      : alreadyMember
                        ? 'Open Workspace'
                        : 'Accept & Join Workspace'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDismissInvite?.()}
                    className="px-5 py-2.5 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 rounded-md cursor-pointer"
                  >
                    Continue
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // Signed-in user needs to create their first organization workspace
  if (user && !activeOrg) {
    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!companyName.trim()) {
        setFormError('Enter your company or organization name.');
        return;
      }
      setFormError('');
      setCreating(true);
      try {
        await createWorkspace(companyName.trim(), currency, fiscalStart);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Could not create workspace.');
      } finally {
        setCreating(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#111115] border border-white/[0.1] rounded-xl p-8">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
            <div>
              <p className="font-mono text-xs text-[#D4A853] mb-1">STAGE 2 WORKSPACE SETUP</p>
              <h1 className="font-display text-xl font-semibold text-white">
                Create Your Organization Workspace
              </h1>
            </div>
            <Building2 className="w-6 h-6 text-[#D4A853] shrink-0" aria-hidden="true" />
          </div>

          <p className="text-xs text-zinc-400 mt-4 leading-relaxed">
            Signed in as <span className="text-zinc-200 font-medium">{user.email}</span>. Your
            workspace data is isolated in Cloud Firestore and accessible only to authorized members
            of your organization.
          </p>

          <form onSubmit={handleCreate} className="mt-6 space-y-4">
            {formError ? (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
              >
                {formError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="ws-name" className="block text-xs font-medium text-zinc-300">
                Company / Organization Name
              </label>
              <input
                id="ws-name"
                type="text"
                autoFocus
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Meridian Precision Group"
                className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#D4A853] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="ws-currency" className="block text-xs font-medium text-zinc-300">
                  Reporting Currency
                </label>
                <select
                  id="ws-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP')}
                  className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white focus:border-[#D4A853] focus:outline-none"
                >
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ws-fiscal" className="block text-xs font-medium text-zinc-300">
                  Fiscal Year Start
                </label>
                <select
                  id="ws-fiscal"
                  value={fiscalStart}
                  onChange={(e) =>
                    setFiscalStart(
                      e.target.value as 'January' | 'April' | 'July' | 'October'
                    )
                  }
                  className="w-full bg-[#16161C] border border-white/10 rounded-md px-3.5 py-2 text-sm text-white focus:border-[#D4A853] focus:outline-none"
                >
                  <option value="January">January</option>
                  <option value="April">April</option>
                  <option value="July">July</option>
                  <option value="October">October</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBackToLanding}
                className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Site</span>
              </button>

              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 text-xs font-semibold text-[#09090B] bg-white hover:bg-zinc-200 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {creating ? 'Creating Workspace...' : 'Create Organization Workspace'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Unauthenticated gate (standard or invite link recipient)
  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#111115] border border-white/[0.1] rounded-xl p-8">
        <div className="flex items-center justify-between mb-6">
          <span className="font-display text-base font-bold tracking-[0.14em] text-white">
            ZELORION
          </span>
          <button
            type="button"
            onClick={() => {
              onDismissInvite?.();
              onBackToLanding();
            }}
            className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Landing Page</span>
          </button>
        </div>

        <h1 className="font-display text-2xl font-semibold text-white mb-2">
          {pendingInvite
            ? "You've been invited to a workspace"
            : 'Sign in to your business workspace'}
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          {pendingInvite
            ? 'Authenticate with Google to verify your identity, inspect your organization invitation, and join the workspace.'
            : 'Authenticate with Google to create or access your isolated company workspace with live cloud persistence across all 9 ZELORION modules.'}
        </p>

        {authError ? (
          <div
            role="alert"
            className="mb-4 px-3.5 py-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
          >
            {authError}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full py-3 px-4 rounded-md text-sm font-semibold text-[#09090B] bg-white hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Continue with Google</span>
        </button>

        <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-3">
          <div className="flex items-start gap-2.5 text-xs text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-[#D4A853] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Tenant-isolated storage: organization records are protected by Firestore RBAC rules
              and restricted to verified workspace members.
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onDismissInvite?.();
              onEnterDemoMode();
            }}
            className="w-full py-2 px-3 rounded-md text-xs font-medium text-zinc-400 hover:text-white border border-white/[0.08] hover:border-white/20 transition-colors cursor-pointer"
          >
            Explore Read-Only Prototype Demo Instead
          </button>
        </div>

        <p className="mt-6 text-center text-[11px] text-zinc-500">
          &copy; {new Date().getFullYear()} ZELORION. All rights reserved.
        </p>
      </div>
    </div>
  );
}
