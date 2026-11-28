# Fluent Immersion — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains `email` and personal study stats; `get` is strictly restricted to the verified owner (`request.auth.uid == userId`) or an authorized `isAdmin()`. Blanket `list` on `/users` is denied for non-admins.
2. **No Self-Assigned Privilege Escalation**: During `/users/{userId}` creation, a non-admin MUST only create `role == 'student'` and `status == 'active'`. On updates, non-admins can never modify `role`, `status`, `uid`, `email`, or `createdAt`.
3. **Master Gate on Subcollections**: Every write to `/users/{userId}/lessonProgress/{lessonId}` and `/users/{userId}/vocabProgress/{vocabId}` requires `exists(/databases/$(database)/documents/users/$(userId))`, verified email, matching `userId == request.auth.uid`, and strict schema validation.
4. **Immutable Certificates**: Once issued in `/certificates/{verificationCode}`, certificates are immutable for non-admins (no client update/delete), publicly readable by exact `verificationCode` via `get`, and `list` is strictly scoped to `resource.data.userId == request.auth.uid || isAdmin()`.
5. **Admin-Only Catalog Mutations**: Only `isAdmin()` (bootstrapped verified admin email or `/admins/{uid}` document) may create/update/delete `/customLessons/{lessonId}` or `/admins/{adminUid}`.
6. **Strict Temporal Integrity & Bounded Sizes**: All `createdAt`/`updatedAt` timestamps must equal `request.time`; every string and array enforces explicit `.size()` ceilings and regex ID validation (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Creating `/users/{uid}` with `role: "admin"` as a regular student.
2. **Role Mutation on Update**: Updating `/users/{uid}` changing `role` from `"student"` to `"admin"`.
3. **Cross-User PII Read**: Reading `/users/{otherUid}` as an authenticated non-admin user.
4. **Shadow Field Injection**: Updating `/users/{uid}` with an undeclared ghost field `{ "isPremium": true }`.
5. **Unverified Email Spoofing**: Admin email claim with `email_verified: false` attempting to write `/customLessons/{id}`.
6. **ID Poisoning**: Writing `/users/{uid}/lessonProgress/../../evil$id` or a 200-char document ID.
7. **Array Exhaustion**: Writing `completedSteps` with 50 items (> 15 max) or `unlockedLevels` with 20 items (> 6 max).
8. **Timestamp Backdating**: Creating a profile with client-supplied `createdAt` not equal to `request.time`.
9. **Orphan Subcollection Write**: Writing `/users/{uid}/lessonProgress/{lessonId}` when parent `/users/{uid}` does not exist.
10. **Owner Spoofing in Subcollection**: Creating `/users/{uid}/vocabProgress/{id}` with `userId: "other-uid"`.
11. **Certificate Forgery / Tampering**: Updating an existing `/certificates/{code}` `examScore` from `80` to `100` as a student.
12. **Blanket Collection Scraping**: Listing `/certificates` without filtering `userId == request.auth.uid` as a non-admin.
