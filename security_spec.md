# Security Specification — FF Diamonds Store

## 1. Data Invariants
1. **No Customer Accounts**: Customers never authenticate. Customer order creation is restricted strictly to `status == 'Pending'`, `paymentVerified == false`, `deliveryVerified == false`, `adminNote == ''`, and server-enforced `request.time` timestamps.
2. **Order Tracking Privacy**: Customers can only `get` a single order by its exact unique `orderId` (`^FF-[A-Z0-9]{6,10}$`). `list` access on `/orders` is strictly restricted to verified admins (`isAdmin()`).
3. **Payment & Delivery Verification Gate**: An order cannot be marked `Completed` unless `paymentVerified == true`, `deliveryVerified == true`, and the prior status was `Processing` (or `Completed` for note updates).
4. **Immutable Order Facts**: Once created, `orderId`, `playerUid`, `playerName`, `packageId`, `diamonds`, `pricePkr`, `paymentMethod`, `screenshotUrl`, and `createdAt` are immutable.
5. **Payment Method Allowlist**: Only `JazzCash` and `Bank Transfer` are accepted.
6. **Verified Admin Gate**: Admin privileges require `request.auth != null && request.auth.token.email_verified == true` and either the configured admin email or membership in `/admins/{uid}`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Shadow Field Injection on Order Create**: Including extra key `isAdmin: true` in `orders/FF-ABC123`. Expected: `PERMISSION_DENIED` (`hasOnly` rejects).
2. **Premature Completed Status on Order Create**: Creating `orders/FF-ABC123` with `status: 'Completed'`. Expected: `PERMISSION_DENIED`.
3. **Unverified Payment Bypass on Order Update**: Admin updating `orders/FF-ABC123` from `Pending` directly to `Completed` with `paymentVerified: false`. Expected: `PERMISSION_DENIED`.
4. **Delivery Unverified Bypass**: Admin updating `orders/FF-ABC123` from `Processing` to `Completed` with `deliveryVerified: false`. Expected: `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: Creating `orders/FF-ABC123` with a backdated `createdAt`. Expected: `PERMISSION_DENIED` (`request.time` mismatch).
6. **Unauthorized Order List Scraping**: Unauthenticated or non-admin user executing `list` on `/orders`. Expected: `PERMISSION_DENIED`.
7. **Invalid Payment Method (Easypaisa)**: Creating order with `paymentMethod: 'Easypaisa'`. Expected: `PERMISSION_DENIED`.
8. **Invalid Player UID Format**: Creating order with `playerUid: 'password123'` or non-digits. Expected: `PERMISSION_DENIED`.
9. **Screenshot Path Traversal**: Creating order with `screenshotUrl: '/api/screenshots/../../etc/passwd'`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Admin or attacker attempting to change `pricePkr` or `playerUid` during order update. Expected: `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: User with `email_verified: false` attempting admin write on `/packages` or `/settings/payment`. Expected: `PERMISSION_DENIED`.
12. **Resource Exhaustion / Oversized ID**: Creating `/orders/` with a 500-character document ID. Expected: `PERMISSION_DENIED`.
