/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { WorkspaceAuthGate } from './components/auth/WorkspaceAuthGate';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { LandingPage } from './components/landing/LandingPage';
import { useAuth } from './context/AuthContext';
import type { AppView, DashboardModule } from './types/zelorion';

interface PendingInvite {
  orgId: string;
  inviteId: string;
}

function readInitialInviteFromUrl(): PendingInvite | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const orgId = params.get('org')?.trim() || '';
  const inviteId = params.get('invite')?.trim() || '';
  const idPattern = /^[a-zA-Z0-9_-]{1,128}$/;
  if (idPattern.test(orgId) && idPattern.test(inviteId)) {
    return { orgId, inviteId };
  }
  return null;
}

export default function App() {
  const { user, activeOrg, authReady } = useAuth();
  const [pendingInvite, setPendingInvite] = useState<PendingInvite | null>(() =>
    readInitialInviteFromUrl()
  );
  const [view, setView] = useState<AppView>(() =>
    readInitialInviteFromUrl() ? 'dashboard' : 'landing'
  );
  const [activeModule, setActiveModule] = useState<DashboardModule>('overview');
  const [demoMode, setDemoMode] = useState(false);

  const handleDismissInvite = () => {
    setPendingInvite(null);
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleOpenDashboard = (initialModule: DashboardModule = 'overview') => {
    setActiveModule(initialModule);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleExitToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (view === 'dashboard') {
    const canEnterWorkspace =
      !pendingInvite && (demoMode || (authReady && Boolean(user && activeOrg)));
    if (!canEnterWorkspace) {
      return (
        <WorkspaceAuthGate
          pendingInvite={pendingInvite}
          onDismissInvite={handleDismissInvite}
          onBackToLanding={handleExitToLanding}
          onEnterDemoMode={() => setDemoMode(true)}
        />
      );
    }

    return (
      <DashboardLayout
        activeModule={activeModule}
        demoMode={demoMode}
        onSelectModule={setActiveModule}
        onExitToLanding={handleExitToLanding}
        onRequestSignIn={() => setDemoMode(false)}
      />
    );
  }

  return <LandingPage onOpenDashboard={handleOpenDashboard} />;
}
