# Yasheikh Express — Firestore Security Specification

## 1. Data Invariants
1. Only verified Admins (`isAdmin()`) may create, update, or delete `/listings/{listingId}` and `/tokens/{tokenId}`.
2. User registration records (`/users/{userId}`), payment notices (`/payments/{paymentId}`), and agent applications (`/agents/{agentId}`) contain PII and are readable only by their owner (`uid == request.auth.uid`) or verified Admin (`isAdmin()`).
3. Non-admin users cannot self-approve their registration or agent application (`status` must equal `'Pending'` on create, and only Admins may modify `status`).
4. Chat messages (`/chatMessages/{messageId}`) can only be read/queried when `resource.data.sessionUid == request.auth.uid` or `isAdmin()`; non-admins can only create messages with `sender == 'User'`, `sessionUid == request.auth.uid`, and `authorUid == request.auth.uid`.
5. All timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`.
6. All strings have explicit `.size()` bounds and all IDs match `^[a-zA-Z0-9_\\-]+$` (max 128 chars).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated user attempts to create a listing in `/listings/lst_1` -> `PERMISSION_DENIED`.
2. Non-admin authenticated user attempts to create or delete a listing in `/listings/lst_1` -> `PERMISSION_DENIED`.
3. Non-admin user creates `/users/{uid}` with `status: 'Accepted'` -> `PERMISSION_DENIED`.
4. Non-admin user updates `/users/{uid}` to change `status` to `'Accepted'` or inject `isAdmin: true` -> `PERMISSION_DENIED`.
5. Authenticated user reads `/users/{otherUid}` or `/payments/{otherPaymentId}` -> `PERMISSION_DENIED`.
6. Authenticated user lists `/payments` without filtering to `uid == request.auth.uid` -> `PERMISSION_DENIED`.
7. Unverified email user matching admin email attempts Admin write (`email_verified == false`) -> `PERMISSION_DENIED`.
8. User sends spoofed `createdAt` timestamp in the past on `/payments/p1` -> `PERMISSION_DENIED`.
9. User injects 1.5KB junk document ID into `/payments/{id}` -> `PERMISSION_DENIED`.
10. Non-admin user creates `/chatMessages/m1` with `sender: 'Admin'` or another user's `sessionUid` -> `PERMISSION_DENIED`.
11. Non-admin user attempts to issue a token in `/tokens/t1` -> `PERMISSION_DENIED`.
12. User attempts to write directly to `/admins/{uid}` -> `PERMISSION_DENIED`.
