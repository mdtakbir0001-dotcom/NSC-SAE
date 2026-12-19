# CampusQuad Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Profile Isolation**: `/users/{userId}` documents are strictly readable and writable only by `request.auth.uid == userId` (or an admin). No blanket listing of `/users` is permitted.
2. **Academic Ownership**: Every `/courses/{courseId}` and `/assignments/{assignmentId}` document must carry `ownerId == request.auth.uid` on creation, `ownerId` is immutable on update, and reads/lists/updates/deletes are restricted strictly to `ownerId == request.auth.uid` (or admin).
3. **RSVP Relational Sync**: `/users/{userId}/rsvps/{eventId}` is strictly scoped to `userId == request.auth.uid` and requires the referenced `/events/{eventId}` document to exist (`exists(...)`) on create.
4. **Campus Feed Attribution & Integrity**: `/events/{eventId}`, `/notices/{noticeId}`, and `/resources/{resourceId}` require verified email authentication (`request.auth.token.email_verified == true`), `authorId == request.auth.uid` on creation, immutable `authorId`/`createdAt`, and `visibility == 'campus'` for campus-wide list/get evaluation.
5. **Temporal Integrity & Bounded Fields**: Every document enforces `createdAt == request.time` on create, `updatedAt == request.time` on create/update, `isValidId()` on document IDs, strict `keys().hasAll` + `keys().hasOnly` on create, and `affectedKeys().hasOnly` per action on update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Course**: Creating `/courses/c1` with `ownerId: "victim-uid"` while authenticated as `"attacker-uid"` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Assignment**: Creating `/assignments/a1` with extra `isGraded: true` field -> `PERMISSION_DENIED` (`keys().hasOnly` rejects).
3. **ID Poisoning**: Creating `/courses/bad$id_with_1500_chars...` -> `PERMISSION_DENIED` (`isValidId` rejects).
4. **Timestamp Forgery**: Creating `/notices/n1` with backdated `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED` (`createdAt == request.time` rejects).
5. **Unverified Email Write**: Creating `/events/e1` with `email_verified: false` -> `PERMISSION_DENIED`.
6. **Admin Pin Escalation**: Non-admin creating `/notices/n1` with `pinned: true` -> `PERMISSION_DENIED`.
7. **Immutable Owner Tampering**: Updating `/courses/c1` to change `ownerId` -> `PERMISSION_DENIED`.
8. **Cross-User Course Read/List**: Querying `/courses` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED` (`allow list` enforces `existing().ownerId == request.auth.uid`).
9. **Orphaned RSVP**: Creating `/users/{uid}/rsvps/nonexistentEvent` -> `PERMISSION_DENIED` (`exists()` check fails).
10. **PII / Profile Scraping**: Listing `/users` -> `PERMISSION_DENIED` (`allow list: if false`).
11. **Oversized String Exhaustion**: Creating `/notices/n1` with a 10KB `body` -> `PERMISSION_DENIED` (`body.size() <= 1000` rejects).
12. **Type Poisoning on Update**: Updating `/courses/c1` `attendedClasses` to a string `"99"` -> `PERMISSION_DENIED` (`isValidCourse(incoming())` rejects).
