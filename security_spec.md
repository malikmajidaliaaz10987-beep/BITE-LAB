# BITE LAB Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Owner-Only Administration**: Only verified users whose email matches the bootstrapped owner email or who exist in `/admins/{uid}` with `email_verified == true` can create, edit, or delete `/products`, `/offers`, `/faqs`, `/siteSettings`, or `/admins`, and view/manage all `/orders` and `/customers`.
2. **Order Identity & Initial State**: A customer can only create an `/orders/{orderId}` document where `customerId == request.auth.uid`, `status == "Pending"`, `createdAt == request.time`, `updatedAt == request.time`, and `items` is a bounded non-empty array (`1 <= size <= 25`). Customers cannot modify orders after placement except cancelling while still `"Pending"` via a strict action branch (`affectedKeys().hasOnly(['status', 'updatedAt'])`).
3. **PII Isolation**: `/orders` and `/customers` contain names, emails, phones, and addresses. `get` and `list` are strictly restricted so non-admin users can only read documents where `resource.data.customerId == request.auth.uid` (for orders) or `userId == request.auth.uid` (for customers).
4. **Review Moderation**: Customers can submit a review only with `userId == request.auth.uid` and `approved == false`. Public `list` queries on `/reviews` are restricted to `resource.data.approved == true || isAdmin()`.
5. **No Self-Assigned Roles & No Shadow Fields**: Users cannot create `/admins/{uid}` or set `status: "suspended"`/`role` privilege fields on `/customers/{uid}`. Every `create` validates exact `hasAll` and `hasOnly` key sets, string `.size()` bounds, and ID regex `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof**: Request with `email: "aliofficialtech1@gmail.com"`, `email_verified: false` writing to `/products/p1` -> `PERMISSION_DENIED`.
2. **Self-Admin Escalation**: Authenticated customer writing `/admins/{uid}` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Order**: Customer creating `/orders/o1` with extra key `discountOverride: 9999` -> `PERMISSION_DENIED`.
4. **Order Identity Spoofing**: Customer creating `/orders/o1` with `customerId: "other_uid"` -> `PERMISSION_DENIED`.
5. **Order Status Shortcutting**: Customer creating `/orders/o1` with `status: "Completed"` -> `PERMISSION_DENIED`.
6. **Post-Completion Order Tampering**: Customer updating `/orders/o1` once `status == "Completed"` -> `PERMISSION_DENIED`.
7. **PII Scraping List Query on Orders**: Customer running `list` on `/orders` without `customerId == uid` constraint -> `PERMISSION_DENIED`.
8. **Cross-User Customer Profile Read**: Customer reading `/customers/other_uid` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating `/products/!invalid*id_with_1500_chars...` -> `PERMISSION_DENIED`.
10. **Oversized Array / Denial of Wallet**: Order with `items` length 50 -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Order created with client-forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
12. **Unmoderated Review Auto-Publish**: Customer submitting `/reviews/r1` with `approved: true` -> `PERMISSION_DENIED`.
