# Security Specification for Shared Tickets Firestore Rules

## 1. Data Invariants
- A ticket document at `/users/{userId}/tickets/{ticketId}` can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`.
- On `create`, `ownerId` MUST match both `request.auth.uid` and the path `{userId}`, `createdAt` MUST equal `request.time`, `priceMdl` MUST equal `7`, `boardNumber` MUST match `^[0-9]{4}$`, `ticketNumber` MUST match `^[0-9]{6,16}$`, and no shadow/ghost keys may exist.
- On `update`, only `status` may transition from `'active'` to `'expired'` (`incoming().diff(existing()).affectedKeys().hasOnly(['status'])`), and once `existing().status == 'expired'`, the document is terminal and locked against further updates.
- `list` queries explicitly enforce `existing().ownerId == request.auth.uid` so queries cannot bypass ownership checks.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated read/write (`request.auth == null`) -> `PERMISSION_DENIED`
2. Unverified email write (`request.auth.token.email_verified == false`) -> `PERMISSION_DENIED`
3. Cross-user path read/write (`request.auth.uid != userId`) -> `PERMISSION_DENIED`
4. Identity spoofing (`ownerId != request.auth.uid`) -> `PERMISSION_DENIED`
5. Ghost/shadow field injection (`isAdmin: true`) -> `PERMISSION_DENIED`
6. Forged `createdAt` client timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`
7. Invalid `boardNumber` (e.g., `"21"` or `"abcd"`) -> `PERMISSION_DENIED`
8. Invalid `priceMdl` tampering (e.g., `0` or `-7`) -> `PERMISSION_DENIED`
9. Invalid `source` (e.g., `"admin"`) -> `PERMISSION_DENIED`
10. Oversized `dateTimeLabel` (> 64 chars) or `ticketId` (> 128 chars) -> `PERMISSION_DENIED`
11. Mutating immutable ticket fields (`boardNumber`, `ticketNumber`, `ownerId`, `createdAt`) on update -> `PERMISSION_DENIED`
12. Mutating a terminal ticket (`existing().status == 'expired'`) -> `PERMISSION_DENIED`
