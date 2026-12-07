# ZELORION Stage 2 Security Specification (Phase 0)

## 1. Data Invariants
1. **Tenant Isolation (Master Gate)**: No user may read, list, create, update, or delete any document under `/organizations/{orgId}/...` unless a corresponding membership record exists at `/organizations/{orgId}/members/{request.auth.uid}`.
2. **PII Isolation**: User profile documents at `/users/{userId}` (containing `email`) and `/users/{userId}/workspaces/{orgId}` are strictly readable and writable only by `request.auth.uid == userId`.
3. **Role Integrity & Atomic Org Bootstrap**: Users cannot self-assign `owner` or `admin` roles on existing organizations. An `owner` membership record for `memberId == request.auth.uid` can only be created atomically alongside a new `/organizations/{orgId}` document where `ownerId == request.auth.uid` (enforced via `existsAfter` and `getAfter`).
4. **Immutable Ownership & Creation Timestamps**: `ownerId`, `uid`, and `createdAt` are immutable once written; `createdAt` and `updatedAt` must match `request.time`.
5. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
6. **Terminal State Locking**: Once a Project reaches `status == 'Completed'`, a Deal reaches `stage == 'Closed Won'`, an ERP Order reaches `status == 'Cleared'`, an Invoice reaches `status == 'Paid'`, or an OrgInvite transitions away from `status == 'pending'` (`'accepted'` or `'revoked'`), it cannot transition again.
7. **Atomic Invite Redemption**: A user may join `/organizations/{orgId}/members/{uid}` only with a `pending` `/organizations/{orgId}/invites/{inviteId}` document whose `role` matches (`admin` or `member`) and only in an atomic batch that simultaneously transitions the invite to `accepted` (`acceptedByUid == request.auth.uid`) and creates the user's `/users/{uid}/workspaces/{orgId}` pointer.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get(/organizations/orgA/deals/deal1)` without `/organizations/orgA/members/userB` -> DENIED.
2. **Blanket User List**: User A attempts `list(/users)` -> DENIED.
3. **Unverified Email Write**: User A with `email_verified: false` attempts `create(/organizations/orgA/projects/p1)` -> DENIED.
4. **Self-Assigned Role Escalation**: User B attempts `create(/organizations/orgA/members/userB, { role: 'owner' })` on an existing org, or attempts to claim `role: 'admin'` with a `role: 'member'` invite -> DENIED.
5. **Shadow / Ghost Field Injection**: User A attempts `create(/organizations/orgA/deals/d1, { ..., isVerified: true })` -> DENIED by `keys().hasOnly(...)`.
6. **Owner Spoofing**: User B attempts `create(/organizations/orgA/projects/p1, { ..., ownerId: 'userA' })` -> DENIED.
7. **Timestamp Forgery**: User A attempts `create(/organizations/orgA/invoices/i1, { ..., createdAt: '2020-01-01T00:00:00Z' })` -> DENIED by `== request.time`.
8. **ID Poisoning**: User A attempts `create(/organizations/orgA/projects/invalid$$$id_150chars..., ...)` -> DENIED by `isValidId()`.
9. **String Resource Exhaustion**: User A attempts `update(/organizations/orgA/projects/p1, { name: '<10KB string>' })` -> DENIED by `.size() <= 140`.
10. **Terminal State Bypass**: Non-admin member attempts `update(/organizations/orgA/invoices/inv1, { status: 'Pending' })` when `existing().status == 'Paid'`, or User C attempts to reuse an `'accepted'` or `'revoked'` invite -> DENIED.
11. **Immutable Field Mutation**: User A attempts `update(/organizations/orgA/projects/p1, { createdAt: request.time, ownerId: 'other' })` -> DENIED by `affectedKeys().hasOnly(...)` and immutability checks.
12. **Client-Delegated List Query / Invite Scraping**: User B attempts `list(/organizations)` without `where('ownerId', '==', 'userB')` or attempts `list(/organizations/orgA/invites)` as a non-admin -> DENIED.
