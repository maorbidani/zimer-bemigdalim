# Security Specification — HaTsimer BaMigdalim

## 1. Data Invariants
1. **PII Isolation**: Guest personal details (`guestName`, `guestPhone`, `guestEmail`, `guestNotes`) reside exclusively in `/bookings/{bookingId}` and can ONLY be read, listed, updated, or deleted by verified admins (`isAdmin()`). Unauthenticated guests can only `create` a new booking with `status == 'pending'`.
2. **Non-PII Public Availability**: `/availability/{dateId}` stores only date strings (`YYYY-MM-DD`), status (`booked | blocked | custom_price`), optional `customPrice`, and non-PII labels. Only admins can mutate `/availability/{dateId}`.
3. **Immutable Booking Creation Contract**: Guests cannot create pre-confirmed bookings (`status` must equal `'pending'`), cannot inject shadow fields (`keys().hasOnly(...)`), and cannot forge timestamps (`createdAt == request.time && updatedAt == request.time`).
4. **Moderation Gate for Reviews**: Guests can submit reviews only with `approved == false`. Public `get` and `list` queries on `/reviews` are enforced at the rule layer (`resource.data.approved == true || isAdmin()`).
5. **Admin Verification**: `isAdmin()` strictly requires `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped owner email (`m0533113505@gmail.com`) or an explicit document in `/admins/{request.auth.uid}` or `/admins/{email}`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated guest attempts `list` on `/bookings` -> **PERMISSION_DENIED**.
2. Unauthenticated guest attempts `get` on `/bookings/any-id` -> **PERMISSION_DENIED**.
3. Guest creates booking with `status: 'confirmed'` -> **PERMISSION_DENIED**.
4. Guest creates booking with extra shadow field `isPaid: true` -> **PERMISSION_DENIED**.
5. Guest creates booking with forged `createdAt` in the past -> **PERMISSION_DENIED**.
6. Guest creates booking with oversized `guestName` (> 80 chars) or `guestNotes` (> 600 chars) -> **PERMISSION_DENIED**.
7. Guest attempts to update or delete `/availability/2026-12-20` -> **PERMISSION_DENIED**.
8. Guest attempts to mutate `/siteContent/main` -> **PERMISSION_DENIED**.
9. Guest submits review with `approved: true` -> **PERMISSION_DENIED**.
10. Non-admin authenticated user with unverified email attempts admin action -> **PERMISSION_DENIED**.
11. Non-admin authenticated user attempts to add themselves to `/admins/{uid}` -> **PERMISSION_DENIED**.
12. Guest uses malformed >128 char or special-character document ID on `/bookings/{id}` -> **PERMISSION_DENIED**.
