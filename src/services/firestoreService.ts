import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CampaignItem,
  DealItem,
  DealStage,
  EmployeeItem,
  ErpOrderItem,
  InventoryItem,
  InvoiceItem,
  OrganizationWorkspace,
  OrgInvite,
  OrgMember,
  ProjectItem,
  UserWorkspaceLink,
} from '../types/zelorion';

function sanitizeStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export async function ensureUserProfile(user: User): Promise<string> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: sanitizeStr(user.displayName || user.email || 'Workspace User', 120),
        email: sanitizeStr(user.email || 'user@zelorion.app', 200),
        photoURL: sanitizeStr(user.photoURL || '', 500),
        activeOrgId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return '';
    }
    const data = snap.data();
    return typeof data.activeOrgId === 'string' ? data.activeOrgId : '';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function setActiveOrgForUser(uid: string, orgId: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeOrgId: sanitizeStr(orgId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function fetchUserWorkspaces(uid: string): Promise<UserWorkspaceLink[]> {
  const path = `users/${uid}/workspaces`;
  try {
    const snap = await getDocs(queryLimit(collection(db, 'users', uid, 'workspaces')));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        orgId: String(data.orgId),
        orgName: String(data.orgName),
        role: data.role as 'owner' | 'admin' | 'member',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function queryLimit(colRef: ReturnType<typeof collection>) {
  return colRef;
}

export async function fetchOrganization(orgId: string): Promise<OrganizationWorkspace | null> {
  const path = `organizations/${orgId}`;
  try {
    const snap = await getDoc(doc(db, 'organizations', orgId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: String(d.id),
      name: String(d.name),
      currency: d.currency as 'USD' | 'EUR' | 'GBP',
      fiscalStart: d.fiscalStart as 'January' | 'April' | 'July' | 'October',
      ownerId: String(d.ownerId),
      seeded: Boolean(d.seeded),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrganizationWorkspace(
  user: User,
  name: string,
  currency: 'USD' | 'EUR' | 'GBP',
  fiscalStart: 'January' | 'April' | 'July' | 'October'
): Promise<OrganizationWorkspace> {
  const orgId = makeDocId('org');
  const cleanName = sanitizeStr(name, 120) || 'My Organization';
  const batchPath = `organizations/${orgId}`;

  try {
    const batch = writeBatch(db);
    const orgRef = doc(db, 'organizations', orgId);
    const memberRef = doc(db, 'organizations', orgId, 'members', user.uid);
    const linkRef = doc(db, 'users', user.uid, 'workspaces', orgId);
    const userRef = doc(db, 'users', user.uid);

    batch.set(orgRef, {
      id: orgId,
      name: cleanName,
      currency,
      fiscalStart,
      ownerId: user.uid,
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(memberRef, {
      uid: user.uid,
      displayName: sanitizeStr(user.displayName || user.email || 'Owner', 120),
      email: sanitizeStr(user.email || '', 200),
      role: 'owner',
      createdAt: serverTimestamp(),
    });

    batch.set(linkRef, {
      orgId,
      orgName: cleanName,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });

    batch.update(userRef, {
      activeOrgId: orgId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: orgId,
      name: cleanName,
      currency,
      fiscalStart,
      ownerId: user.uid,
      seeded: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}

export async function updateOrganizationSettings(
  orgId: string,
  uid: string,
  name: string,
  currency: 'USD' | 'EUR' | 'GBP',
  fiscalStart: 'January' | 'April' | 'July' | 'October'
): Promise<void> {
  const cleanName = sanitizeStr(name, 120);
  const path = `organizations/${orgId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId), {
      name: cleanName,
      currency,
      fiscalStart,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'workspaces', orgId), {
      orgName: cleanName,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function inviteOrgMember(
  orgId: string,
  memberUid: string,
  displayName: string,
  email: string,
  role: 'admin' | 'member'
): Promise<void> {
  const cleanUid = sanitizeStr(memberUid, 128);
  const path = `organizations/${orgId}/members/${cleanUid}`;
  try {
    await setDoc(doc(db, 'organizations', orgId, 'members', cleanUid), {
      uid: cleanUid,
      displayName: sanitizeStr(displayName, 120),
      email: sanitizeStr(email, 200),
      role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrgMembers(orgId: string): Promise<OrgMember[]> {
  const path = `organizations/${orgId}/members`;
  try {
    const snap = await getDocs(collection(db, 'organizations', orgId, 'members'));
    return snap.docs.slice(0, 50).map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid),
        displayName: String(data.displayName),
        email: String(data.email),
        role: data.role as 'owner' | 'admin' | 'member',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function makeSecureInviteId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(20);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = '';
  for (let i = 0; i < bytes.length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return `zinv_${token}`;
}

export async function createOrgInvite(
  orgId: string,
  orgName: string,
  creator: User,
  role: 'admin' | 'member',
  label: string
): Promise<OrgInvite> {
  const inviteId = makeSecureInviteId();
  const path = `organizations/${orgId}/invites/${inviteId}`;
  const cleanOrgName = sanitizeStr(orgName, 120) || 'Workspace';
  const cleanLabel = sanitizeStr(label, 120);
  const cleanCreatorName =
    sanitizeStr(creator.displayName || creator.email || 'Workspace Admin', 120) ||
    'Workspace Admin';

  try {
    await setDoc(doc(db, 'organizations', orgId, 'invites', inviteId), {
      id: inviteId,
      orgId,
      orgName: cleanOrgName,
      role,
      label: cleanLabel,
      createdByUid: creator.uid,
      createdByName: cleanCreatorName,
      status: 'pending',
      acceptedByUid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: inviteId,
      orgId,
      orgName: cleanOrgName,
      role,
      label: cleanLabel,
      createdByUid: creator.uid,
      createdByName: cleanCreatorName,
      status: 'pending',
      acceptedByUid: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrgInvites(orgId: string): Promise<OrgInvite[]> {
  const path = `organizations/${orgId}/invites`;
  try {
    const q = query(
      collection(db, 'organizations', orgId, 'invites'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        orgId: String(data.orgId),
        orgName: String(data.orgName),
        role: data.role as 'admin' | 'member',
        label: String(data.label || ''),
        createdByUid: String(data.createdByUid),
        createdByName: String(data.createdByName),
        status: data.status as 'pending' | 'accepted' | 'revoked',
        acceptedByUid: String(data.acceptedByUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeOrgInvite(orgId: string, inviteId: string): Promise<void> {
  const path = `organizations/${orgId}/invites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'organizations', orgId, 'invites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOrgInvite(orgId: string, inviteId: string): Promise<OrgInvite | null> {
  const cleanOrgId = sanitizeStr(orgId, 128);
  const cleanInviteId = sanitizeStr(inviteId, 128);
  if (!cleanOrgId || !cleanInviteId) return null;
  const path = `organizations/${cleanOrgId}/invites/${cleanInviteId}`;
  try {
    const snap = await getDoc(doc(db, 'organizations', cleanOrgId, 'invites', cleanInviteId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id),
      orgId: String(data.orgId),
      orgName: String(data.orgName),
      role: data.role as 'admin' | 'member',
      label: String(data.label || ''),
      createdByUid: String(data.createdByUid),
      createdByName: String(data.createdByName),
      status: data.status as 'pending' | 'accepted' | 'revoked',
      acceptedByUid: String(data.acceptedByUid || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function acceptWorkspaceInvite(
  user: User,
  orgId: string,
  inviteId: string
): Promise<{ status: 'joined' | 'already_member'; orgName: string }> {
  const path = `organizations/${orgId}/invites/${inviteId}`;
  try {
    const memberRef = doc(db, 'organizations', orgId, 'members', user.uid);
    const existingMember = await getDoc(memberRef);
    const inviteRef = doc(db, 'organizations', orgId, 'invites', inviteId);
    const inviteSnap = await getDoc(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('This workspace invitation was not found or has been deleted.');
    }
    const inviteData = inviteSnap.data();

    if (existingMember.exists()) {
      const existingRole = String(existingMember.data().role) as 'owner' | 'admin' | 'member';
      const linkRef = doc(db, 'users', user.uid, 'workspaces', orgId);
      const linkSnap = await getDoc(linkRef);
      const batch = writeBatch(db);
      if (!linkSnap.exists()) {
        batch.set(linkRef, {
          orgId,
          orgName: sanitizeStr(String(inviteData.orgName || 'Workspace'), 120),
          role: existingRole,
          joinedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', user.uid), {
        activeOrgId: orgId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return {
        status: 'already_member',
        orgName: String(inviteData.orgName || 'Workspace'),
      };
    }

    if (inviteData.status !== 'pending') {
      throw new Error(
        inviteData.status === 'accepted'
          ? 'This invitation link has already been redeemed.'
          : 'This invitation link has been revoked by an administrator.'
      );
    }

    const invitedRole = inviteData.role === 'admin' ? 'admin' : 'member';
    const cleanOrgName = sanitizeStr(String(inviteData.orgName || 'Workspace'), 120) || 'Workspace';
    const cleanActorName =
      sanitizeStr(user.displayName || user.email || 'Team Member', 120) || 'Team Member';

    const batch = writeBatch(db);
    batch.update(inviteRef, {
      status: 'accepted',
      acceptedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(memberRef, {
      uid: user.uid,
      displayName: cleanActorName,
      email: sanitizeStr(user.email || 'member@zelorion.app', 200),
      role: invitedRole,
      inviteId,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'workspaces', orgId), {
      orgId,
      orgName: cleanOrgName,
      role: invitedRole,
      joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      activeOrgId: orgId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    // Log onboarding activity now that membership exists
    await setDoc(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'hrms',
      actor: cleanActorName,
      action: 'joined organization workspace as',
      target: invitedRole === 'admin' ? 'Administrator' : 'Member',
      metric: sanitizeStr(inviteData.label || 'Invite link redeemed', 80),
      ownerId: user.uid,
      createdAt: serverTimestamp(),
    });

    return { status: 'joined', orgName: cleanOrgName };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('already been') || error.message.includes('revoked') || error.message.includes('not found'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterWorkspaceData(
  orgId: string,
  uid: string,
  actorName: string
): Promise<void> {
  const path = `organizations/${orgId}`;
  try {
    const batch = writeBatch(db);

    batch.update(doc(db, 'organizations', orgId), {
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    const p1 = doc(db, 'organizations', orgId, 'projects', makeDocId('prj'));
    batch.set(p1, {
      code: 'ZLR-OPS-01',
      name: 'Global Multi-Entity Consolidation Rollout',
      department: 'Operations',
      lead: sanitizeStr(actorName, 100),
      progress: 60,
      budgetUsed: 120000,
      budgetTotal: 200000,
      deadline: '2027-01-30',
      status: 'On Track',
      deliverablesDone: 6,
      deliverablesTotal: 10,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const p2 = doc(db, 'organizations', orgId, 'projects', makeDocId('prj'));
    batch.set(p2, {
      code: 'ZLR-FIN-02',
      name: 'Automated Treasury Close Pipeline',
      department: 'Finance',
      lead: sanitizeStr(actorName, 100),
      progress: 33,
      budgetUsed: 45000,
      budgetTotal: 150000,
      deadline: '2027-02-18',
      status: 'On Track',
      deliverablesDone: 4,
      deliverablesTotal: 12,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const d1 = doc(db, 'organizations', orgId, 'deals', makeDocId('dl'));
    batch.set(d1, {
      code: 'DL-1001',
      account: 'Kestrel Precision Robotics',
      contact: 'Henrik Lindqvist',
      stage: 'Negotiation',
      value: 320000,
      probability: 85,
      owner: sanitizeStr(actorName, 100),
      region: 'EMEA',
      closeDate: '2027-01-20',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const d2 = doc(db, 'organizations', orgId, 'deals', makeDocId('dl'));
    batch.set(d2, {
      code: 'DL-1002',
      account: 'Meridian Freight Holdings',
      contact: 'David Chen',
      stage: 'Proposal',
      value: 215000,
      probability: 65,
      owner: sanitizeStr(actorName, 100),
      region: 'North America',
      closeDate: '2027-01-28',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const erp1 = doc(db, 'organizations', orgId, 'erpOrders', makeDocId('po'));
    batch.set(erp1, {
      code: 'PO-77410',
      counterparty: 'Nordic Silicon Foundry AB',
      type: 'Procurement',
      region: 'EMEA · Stockholm',
      amount: 186000,
      status: 'Approved',
      eta: '2027-01-12',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const emp1 = doc(db, 'organizations', orgId, 'employees', makeDocId('emp'));
    batch.set(emp1, {
      code: 'EMP-101',
      name: sanitizeStr(actorName, 120),
      role: 'Workspace Administrator',
      department: 'Operations',
      location: 'Global HQ',
      status: 'Active',
      utilization: 92,
      tenureYears: 1.0,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const inv1 = doc(db, 'organizations', orgId, 'invoices', makeDocId('inv'));
    batch.set(inv1, {
      code: 'INV-8820',
      entity: 'Caldera Logistics Corp',
      category: 'Enterprise Suite Subscription',
      amount: 148500,
      status: 'Pending',
      dueDate: '2027-01-15',
      issuedDate: '2026-12-06',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const sku1 = doc(db, 'organizations', orgId, 'inventory', makeDocId('sku'));
    batch.set(sku1, {
      sku: 'SKU-Z901',
      name: 'Edge Telemetry Gateway G4',
      category: 'Hardware Infrastructure',
      warehouse: 'Rotterdam Hub A',
      onHand: 420,
      reserved: 80,
      reorderPoint: 150,
      unitCost: 340,
      status: 'Optimal',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const cmp1 = doc(db, 'organizations', orgId, 'campaigns', makeDocId('cmp'));
    batch.set(cmp1, {
      code: 'CMP-71',
      name: 'Q1 Global CFO Consolidation Briefing',
      channel: 'Executive Events & ABM',
      spend: 42000,
      attributedPipeline: 535000,
      leads: 184,
      conversionRate: 7.2,
      status: 'Active',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const act1 = doc(db, 'organizations', orgId, 'activities', makeDocId('act'));
    batch.set(act1, {
      module: 'projects',
      actor: sanitizeStr(actorName, 120),
      action: 'initialized starter dataset for',
      target: 'Organization Workspace',
      metric: '9 starter records created',
      ownerId: uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createProjectInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<ProjectItem, 'id'>
): Promise<void> {
  const projectId = makeDocId('prj');
  const path = `organizations/${orgId}/projects/${projectId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'projects', projectId), {
      code: sanitizeStr(input.code, 40),
      name: sanitizeStr(input.name, 140),
      department: sanitizeStr(input.department, 60),
      lead: sanitizeStr(input.lead, 100),
      progress: input.progress,
      budgetUsed: input.budgetUsed,
      budgetTotal: input.budgetTotal,
      deadline: sanitizeStr(input.deadline, 30),
      status: input.status,
      deliverablesDone: input.deliverablesDone,
      deliverablesTotal: input.deliverablesTotal,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'projects',
      actor: sanitizeStr(actorName, 120),
      action: 'launched new project',
      target: sanitizeStr(input.name, 160),
      metric: sanitizeStr(`${input.code} · $${Math.round(input.budgetTotal / 1000)}K cap`, 80),
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function advanceProjectDeliverableInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  project: ProjectItem
): Promise<void> {
  if (project.deliverablesDone >= project.deliverablesTotal) return;
  const path = `organizations/${orgId}/projects/${project.id}`;
  const nextDone = project.deliverablesDone + 1;
  const nextProgress = Math.round((nextDone / project.deliverablesTotal) * 100);
  const nextStatus =
    nextProgress === 100 ? 'Completed' : nextProgress >= 85 ? 'Review' : 'On Track';

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'projects', project.id), {
      deliverablesDone: nextDone,
      progress: nextProgress,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'projects',
      actor: sanitizeStr(actorName, 120),
      action: 'completed deliverable on',
      target: sanitizeStr(project.name, 160),
      metric: `${nextDone}/${project.deliverablesTotal} (${nextProgress}%)`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createDealInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<DealItem, 'id'>
): Promise<void> {
  const dealId = makeDocId('dl');
  const path = `organizations/${orgId}/deals/${dealId}`;
  const dealCode = sanitizeStr(input.code || 'DL-NEW', 40) || 'DL-NEW';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'deals', dealId), {
      code: dealCode,
      account: sanitizeStr(input.account, 140),
      contact: sanitizeStr(input.contact, 100),
      stage: input.stage,
      value: input.value,
      probability: input.probability,
      owner: sanitizeStr(input.owner, 100),
      region: input.region,
      closeDate: sanitizeStr(input.closeDate, 30),
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'crm',
      actor: sanitizeStr(actorName, 120),
      action: 'created enterprise opportunity for',
      target: sanitizeStr(input.account, 160),
      metric: `$${Math.round(input.value / 1000)}K · ${input.stage}`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function advanceDealStageInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  deal: DealItem
): Promise<void> {
  const order: DealStage[] = ['Discovery', 'Evaluation', 'Proposal', 'Negotiation', 'Closed Won'];
  const idx = order.indexOf(deal.stage);
  if (idx === -1 || idx >= order.length - 1) return;
  const nextStage = order[idx + 1];
  const probMap: Record<DealStage, number> = {
    Discovery: 25,
    Evaluation: 45,
    Proposal: 65,
    Negotiation: 85,
    'Closed Won': 100,
  };
  const path = `organizations/${orgId}/deals/${deal.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'deals', deal.id), {
      stage: nextStage,
      probability: probMap[nextStage],
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'crm',
      actor: sanitizeStr(actorName, 120),
      action: `moved deal to ${nextStage} for`,
      target: sanitizeStr(deal.account, 160),
      metric: `$${Math.round(deal.value / 1000)}K`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createErpOrderInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<ErpOrderItem, 'id'>
): Promise<void> {
  const orderId = makeDocId('po');
  const path = `organizations/${orgId}/erpOrders/${orderId}`;
  const orderCode = sanitizeStr(input.code || 'PO-NEW', 40) || 'PO-NEW';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'erpOrders', orderId), {
      code: orderCode,
      counterparty: sanitizeStr(input.counterparty, 140),
      type: input.type,
      region: sanitizeStr(input.region, 80),
      amount: input.amount,
      status: input.status,
      eta: sanitizeStr(input.eta, 30),
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'erp',
      actor: sanitizeStr(actorName, 120),
      action: 'created ERP order with',
      target: sanitizeStr(input.counterparty, 160),
      metric: `${orderCode} · $${Math.round(input.amount / 1000)}K`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markErpOrderClearedInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  order: ErpOrderItem
): Promise<void> {
  if (order.status === 'Cleared') return;
  const path = `organizations/${orgId}/erpOrders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'erpOrders', order.id), {
      status: 'Cleared',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'erp',
      actor: sanitizeStr(actorName, 120),
      action: 'cleared ERP order with',
      target: sanitizeStr(order.counterparty, 160),
      metric: sanitizeStr(order.code || order.id, 40) || order.id,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createEmployeeInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<EmployeeItem, 'id'>
): Promise<void> {
  const empId = makeDocId('emp');
  const path = `organizations/${orgId}/employees/${empId}`;
  const empCode = sanitizeStr(input.code || 'EMP-NEW', 40) || 'EMP-NEW';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'employees', empId), {
      code: empCode,
      name: sanitizeStr(input.name, 120),
      role: sanitizeStr(input.role, 120),
      department: input.department,
      location: sanitizeStr(input.location, 100),
      status: input.status,
      utilization: input.utilization,
      tenureYears: input.tenureYears,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'hrms',
      actor: sanitizeStr(actorName, 120),
      action: 'added team member',
      target: sanitizeStr(input.name, 160),
      metric: `${input.department} · ${input.location}`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createInvoiceInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<InvoiceItem, 'id'>
): Promise<void> {
  const invId = makeDocId('inv');
  const path = `organizations/${orgId}/invoices/${invId}`;
  const invCode = sanitizeStr(input.code || 'INV-NEW', 40) || 'INV-NEW';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'invoices', invId), {
      code: invCode,
      entity: sanitizeStr(input.entity, 140),
      category: sanitizeStr(input.category, 100),
      amount: input.amount,
      status: input.status,
      dueDate: sanitizeStr(input.dueDate, 30),
      issuedDate: sanitizeStr(input.issuedDate, 30),
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'accounting',
      actor: sanitizeStr(actorName, 120),
      action: 'issued invoice for',
      target: sanitizeStr(input.entity, 160),
      metric: `${invCode} · $${Math.round(input.amount / 1000)}K`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markInvoicePaidInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  invoice: InvoiceItem
): Promise<void> {
  if (invoice.status === 'Paid') return;
  const path = `organizations/${orgId}/invoices/${invoice.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'invoices', invoice.id), {
      status: 'Paid',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'accounting',
      actor: sanitizeStr(actorName, 120),
      action: 'reconciled invoice for',
      target: sanitizeStr(invoice.entity, 160),
      metric: `${invoice.code || invoice.id} settled`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createInventorySkuInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: InventoryItem
): Promise<void> {
  const skuId = makeDocId('sku');
  const path = `organizations/${orgId}/inventory/${skuId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'inventory', skuId), {
      sku: sanitizeStr(input.sku, 40),
      name: sanitizeStr(input.name, 140),
      category: sanitizeStr(input.category, 80),
      warehouse: sanitizeStr(input.warehouse, 100),
      onHand: input.onHand,
      reserved: input.reserved,
      reorderPoint: input.reorderPoint,
      unitCost: input.unitCost,
      status: input.status,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'inventory',
      actor: sanitizeStr(actorName, 120),
      action: 'registered inventory SKU',
      target: sanitizeStr(`${input.sku} ${input.name}`, 160),
      metric: `${input.onHand} units · ${input.warehouse}`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function restockInventorySkuInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  item: InventoryItem
): Promise<void> {
  const docId = item.id || item.sku;
  const path = `organizations/${orgId}/inventory/${docId}`;
  const nextOnHand = item.onHand + 250;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'inventory', docId), {
      onHand: nextOnHand,
      status: 'Optimal',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'inventory',
      actor: sanitizeStr(actorName, 120),
      action: 'restocked +250 units for',
      target: sanitizeStr(item.name, 160),
      metric: `${nextOnHand} on hand`,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCampaignInOrg(
  orgId: string,
  uid: string,
  actorName: string,
  input: Omit<CampaignItem, 'id'>
): Promise<void> {
  const cmpId = makeDocId('cmp');
  const path = `organizations/${orgId}/campaigns/${cmpId}`;
  const cmpCode = sanitizeStr(input.code || 'CMP-NEW', 40) || 'CMP-NEW';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, 'campaigns', cmpId), {
      code: cmpCode,
      name: sanitizeStr(input.name, 140),
      channel: sanitizeStr(input.channel, 100),
      spend: input.spend,
      attributedPipeline: input.attributedPipeline,
      leads: input.leads,
      conversionRate: input.conversionRate,
      status: input.status,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'activities', makeDocId('act')), {
      module: 'marketing',
      actor: sanitizeStr(actorName, 120),
      action: 'launched campaign',
      target: sanitizeStr(input.name, 160),
      metric: input.channel,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export { limit };
