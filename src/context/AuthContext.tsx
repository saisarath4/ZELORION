import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  acceptWorkspaceInvite,
  createOrganizationWorkspace,
  ensureUserProfile,
  fetchOrganization,
  fetchUserWorkspaces,
  setActiveOrgForUser,
} from '../services/firestoreService';
import type { OrganizationWorkspace, UserWorkspaceLink } from '../types/zelorion';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  workspaces: UserWorkspaceLink[];
  activeOrg: OrganizationWorkspace | null;
  orgLoading: boolean;
  authError: string;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  selectOrganization: (orgId: string) => Promise<void>;
  createWorkspace: (
    name: string,
    currency: 'USD' | 'EUR' | 'GBP',
    fiscalStart: 'January' | 'April' | 'July' | 'October'
  ) => Promise<OrganizationWorkspace>;
  acceptInvite: (
    orgId: string,
    inviteId: string
  ) => Promise<{ status: 'joined' | 'already_member'; orgName: string }>;
  refreshActiveOrg: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaces, setWorkspaces] = useState<UserWorkspaceLink[]>([]);
  const [activeOrg, setActiveOrg] = useState<OrganizationWorkspace | null>(null);
  const [orgLoading, setOrgLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const hydrateUserWorkspaces = useCallback(async (currentUser: User) => {
    setOrgLoading(true);
    try {
      const preferredOrgId = await ensureUserProfile(currentUser);
      const links = await fetchUserWorkspaces(currentUser.uid);
      setWorkspaces(links);

      const targetOrgId =
        preferredOrgId && links.some((l) => l.orgId === preferredOrgId)
          ? preferredOrgId
          : links[0]?.orgId || '';

      if (targetOrgId) {
        const org = await fetchOrganization(targetOrgId);
        setActiveOrg(org);
      } else {
        setActiveOrg(null);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load workspace session.');
    } finally {
      setOrgLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (nextUser) {
        await hydrateUserWorkspaces(nextUser);
      } else {
        setWorkspaces([]);
        setActiveOrg(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [hydrateUserWorkspaces]);

  const signInWithGoogle = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const selectOrganization = async (orgId: string) => {
    if (!user) return;
    setOrgLoading(true);
    try {
      await setActiveOrgForUser(user.uid, orgId);
      const org = await fetchOrganization(orgId);
      setActiveOrg(org);
    } finally {
      setOrgLoading(false);
    }
  };

  const createWorkspace = async (
    name: string,
    currency: 'USD' | 'EUR' | 'GBP',
    fiscalStart: 'January' | 'April' | 'July' | 'October'
  ) => {
    if (!user) {
      throw new Error('Authentication required before creating a workspace.');
    }
    setOrgLoading(true);
    try {
      const org = await createOrganizationWorkspace(user, name, currency, fiscalStart);
      const links = await fetchUserWorkspaces(user.uid);
      setWorkspaces(links);
      setActiveOrg(org);
      return org;
    } finally {
      setOrgLoading(false);
    }
  };

  const acceptInvite = async (orgId: string, inviteId: string) => {
    if (!user) {
      throw new Error('Authentication required before joining a workspace.');
    }
    setOrgLoading(true);
    try {
      const result = await acceptWorkspaceInvite(user, orgId, inviteId);
      const [links, org] = await Promise.all([
        fetchUserWorkspaces(user.uid),
        fetchOrganization(orgId),
      ]);
      setWorkspaces(links);
      if (org) setActiveOrg(org);
      return result;
    } finally {
      setOrgLoading(false);
    }
  };

  const refreshActiveOrg = async () => {
    if (!user || !activeOrg) return;
    const [links, org] = await Promise.all([
      fetchUserWorkspaces(user.uid),
      fetchOrganization(activeOrg.id),
    ]);
    setWorkspaces(links);
    if (org) setActiveOrg(org);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        workspaces,
        activeOrg,
        orgLoading,
        authError,
        signInWithGoogle,
        logout,
        selectOrganization,
        createWorkspace,
        acceptInvite,
        refreshActiveOrg,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
