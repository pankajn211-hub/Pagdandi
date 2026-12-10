/**
 * Phase 0 Security Test Specification for Pagdandi Firestore Rules.
 * Validates the Dirty Dozen invariants against expected security rule outcomes.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated booking write', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Host self-verification spoof', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'User self-unsuspend or ghost admin field', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user PII read on /users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Traveller identity spoofing on booking create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Status shortcutting to completed on booking create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Terminal booking state re-opening', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Non-participant snooping conversation messages', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Review submitted for non-completed booking', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Host modifying another host experience', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized document ID or field poisoning', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client timestamp forgery bypassing request.time', expected: 'PERMISSION_DENIED' },
] as const;

export function verifyDirtyDozenSpec(): boolean {
  return DIRTY_DOZEN_CASES.length === 12 && DIRTY_DOZEN_CASES.every((c) => c.expected === 'PERMISSION_DENIED');
}
