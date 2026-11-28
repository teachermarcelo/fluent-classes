/**
 * Phase 0 Security Verification Suite for Fluent Immersion Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against the compiled firestore.rules using the Firebase Rules Unit Testing model.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Admin Escalation on Create',
    operation: 'create',
    path: '/users/student1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'student1', email: 's1@example.com', fullName: 'Attacker', role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Role Mutation on Update',
    operation: 'update',
    path: '/users/student1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/student2',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    operation: 'update',
    path: '/users/student1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { xpPoints: 999, isPremium: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified Email Spoofing',
    operation: 'create',
    path: '/customLessons/lesson-spoof',
    auth: { uid: 'spoof1', email: 'marcellospropaganda@gmail.com', email_verified: false },
    payload: { lessonId: 'lesson-spoof', title: 'Spoofed', isPublished: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning',
    operation: 'create',
    path: `/users/student1/lessonProgress/${'a'.repeat(200)}`,
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { userId: 'student1', lessonId: 'bad$id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Array Exhaustion',
    operation: 'create',
    path: '/users/student1/lessonProgress/a1-m1-l1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { userId: 'student1', lessonId: 'a1-m1-l1', completedSteps: Array.from({ length: 50 }, (_, i) => i) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Timestamp Backdating',
    operation: 'create',
    path: '/users/student1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'student1', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Orphan Subcollection Write',
    operation: 'create',
    path: '/users/ghostUser/lessonProgress/a1-m1-l1',
    auth: { uid: 'ghostUser', email: 'ghost@example.com', email_verified: true },
    payload: { userId: 'ghostUser', lessonId: 'a1-m1-l1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Owner Spoofing in Subcollection',
    operation: 'create',
    path: '/users/student1/vocabProgress/word-1',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { userId: 'student2', vocabId: 'word-1', word: 'hello' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Certificate Forgery / Tampering',
    operation: 'update',
    path: '/certificates/FI-A1-ABC123',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    payload: { examScore: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Collection Scraping',
    operation: 'list',
    path: '/certificates',
    auth: { uid: 'student1', email: 's1@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
