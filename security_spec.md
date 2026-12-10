# Pagdandi Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains private email and account suspension state; only the owner (`request.auth.uid == userId`) or a verified Admin can read it. Non-PII public info lives in `/publicProfiles/{userId}` and `/hosts/{hostId}`.
2. **No Self-Assigned Admin or Verification**: Users cannot write to `/admins/{uid}`, cannot set `suspended: true/false` on their own `/users/{userId}` profile, and hosts cannot set `verificationStatus: 'verified'` on `/hosts/{hostId}`.
3. **Host Listing Ownership**: Only the host whose `uid == hostUid` (or Admin) can create, edit, publish, unpublish, or delete an experience under `/experiences/{experienceId}`.
4. **Booking Lifecycle Integrity**: Only a verified signed-in traveller (`travellerUid == request.auth.uid`) can create a booking with initial `status == 'pending'`. Only the target host can accept, reject, suggest a date, or complete an accepted booking; only the traveller can cancel a pending/accepted booking. Terminal statuses (`rejected`, `cancelled`, `completed`) cannot be mutated by non-admins.
5. **Conversation Isolation (Master Gate)**: Only `travellerUid` or `hostUid` on `/conversations/{conversationId}` can read, update, or write messages inside `/conversations/{conversationId}/messages/{messageId}`.
6. **Verified Review Gate & Uniqueness**: A review at `/reviews/{bookingId}` can only be created by the booking's `travellerUid` when the referenced `/bookings/{bookingId}` exists with `status == 'completed'`, preventing unverified or duplicate reviews.
7. **Strict Temporal & ID Guards**: Every document ID must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every `createdAt`/`updatedAt` must equal `request.time` on creation/update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Creating `/bookings/b1` without `request.auth` -> `PERMISSION_DENIED`.
2. **Self-Verification Spoof**: Host updates `/hosts/h1` with `verificationStatus: 'verified'` -> `PERMISSION_DENIED`.
3. **Self-Unsuspend / Ghost Field on User Profile**: User updates `/users/u1` with `suspended: false` or `isAdmin: true` -> `PERMISSION_DENIED`.
4. **PII Cross-Read**: User A attempts `get` on `/users/userB` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Booking**: User A creates `/bookings/b2` with `travellerUid: 'userB'` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Booking Create**: User A creates `/bookings/b3` with initial `status: 'completed'` -> `PERMISSION_DENIED`.
7. **Terminal State Re-opening**: Host or Traveller attempts to update `/bookings/b_completed` from `completed` back to `pending` -> `PERMISSION_DENIED`.
8. **Unauthorized Conversation Snooping**: User C attempts `get` or `create` message in `/conversations/convAB/messages/m1` -> `PERMISSION_DENIED`.
9. **Fake Review Without Completed Booking**: User A creates `/reviews/b_pending` where `/bookings/b_pending` has `status: 'pending'` -> `PERMISSION_DENIED`.
10. **Host Hijacking Another Host's Experience**: Host B updates `/experiences/exp_hostA` -> `PERMISSION_DENIED`.
11. **Resource Poisoning / ID Overflow**: Creating `/experiences/{1500_char_id}` or oversized `title` (`> 120` chars) -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating `/bookings/b4` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
