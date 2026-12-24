# Security Specification — Kutch Yatra Firestore

## 1. Roles & Authorization Matrix
- **Bootstrap Admin (`akshayrathi203@gmail.com`)**: Verified Google email `akshayrathi203@gmail.com` or `users/{uid}.role == 'admin'`. Can read/write the primary family trip (`kutch-yatra-2026`) and manage invited family emails.
- **Trip Owner (`ownerUid == request.auth.uid`)**: Creator of a trip workspace. Can read, update, manage `memberEmails` / `memberUids`, and delete their trip.
- **Invited Family Member**: Authenticated user with verified Google email (`email_verified == true`) listed in `trips/{tripId}.memberEmails` or UID listed in `memberUids`. Can read and collaborate on trip state, custom stops, reviews, and gallery media; cannot modify `ownerUid` or reassign ownership.
- **Unauthenticated Users**: Zero direct Firestore read/write access (app runs locally offline via bundled route data + `localStorage` until signed in).

## 2. Collection Rules & Validation
- `/users/{userId}`: Strict owner read/write (`request.auth.uid == userId`). Non-admins cannot escalate `role` to `'admin'`.
- `/trips/{tripId}`: Accessible only to trip owner, invited members, or admin. Enforces required keys, size limits (`title <= 160`, `memberEmails <= 25`), and immutable `ownerUid` / `ownerEmail` / `createdAt`.
- `/trips/{tripId}/customStops/{stopId}`: Parent membership verified via `get(/databases/$(database)/documents/trips/$(tripId))`. Creator must set `authorUid == request.auth.uid` and `tripId == tripId`. Day number must be `1..6`.
- `/trips/{tripId}/reviews/{reviewId}`: Parent membership verified. Creator must set `authorUid == request.auth.uid`. `rating` must be `1..5`, `title <= 160`, `content <= 3000`. Delete allowed only for author, trip owner, or admin.
- `/trips/{tripId}/gallery/{itemId}`: Parent membership verified. `mediaType` must be `'photo'` or `'video'`, `dayNumber` in `1..6`, `url <= 600000` (safe under 1 MB doc limit), `caption <= 300`. Delete allowed only for author, trip owner, or admin.
- `/trips/{tripId}/expenses/{expenseId}`: Parent membership verified. Enforces `id` / `expenseId` regex `^[a-zA-Z0-9_-]+$`, `authorUid == request.auth.uid`, `tripId == tripId`, `category` in `['cng', 'petrol', 'toll', 'food', 'stay', 'tickets', 'other']`, `paidBy` in `['me', 'wife', 'fil', 'mil', 'shared']`, `amount > 0 && amount <= 500000`, `dayNumber` in `1..6`, `title` 1..140 chars, optional `stopLabel <= 140`, optional `cngKg` 0..60, optional `odometerKm` 0..999999, and immutable `authorUid`/`tripId`/`createdAt`. Delete allowed for author, trip owner, or admin.
- `/test/connection`: Allows single-document `get` by verified signed-in users for connectivity health checks; `list` and `write` denied.
- Wildcard fallback: `match /{document=**} { allow read, write: if false; }`.
