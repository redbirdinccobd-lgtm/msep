# SOHEL ENTERPRISE ERP — Security Specification & Invariants

## 1. Roles & Authorization Model
- **Admin**: Bootstrapped via verified email `redbird.inc.co.bd@gmail.com` (`request.auth.token.email_verified == true`) OR existence of `/admins/{request.auth.uid}`. Full access across ERP, settings, RBAC assignment, deletions, and audit log reads.
- **Manager**: Projects, contractors, workers, attendance, materials, suppliers, quotations, documents, service requests, read-only finance overview. Cannot change RBAC roles or delete audit logs.
- **Accountant**: Quotations, finance entries (income/expenses/payments/payroll/advances), official documents, read projects/contractors/workers/suppliers.
- **Supervisor**: Projects (progress/daily reports/plumbing tasks), workers (read), attendance (create/update), materials (read/issue), service requests.
- **Worker**: Read own profile (`/users/{uid}`), read assigned basic project/task info, read own attendance. Cannot read financial records, other workers' salaries, or customer PII.
- **Pending**: Newly registered Google users awaiting Admin role approval. Can only read/create their own `/users/{uid}` profile with `role: 'pending'` and `status: 'pending'`.

## 2. Core Data Invariants
1. **Default-Deny Safety Net**: Every unmatched path is denied (`allow read, write: if false`).
2. **Email Verification Required**: All privileged role checks require `request.auth.token.email_verified == true`.
3. **Zero Client Role Escalation**: Non-admins creating `/users/{uid}` MUST set `role == 'pending'` and `status == 'pending'`. Only Admins can modify `role`, `status`, or `/admins/{uid}`.
4. **Strict Public Verification Separation (`/publicDocVerify/{refNo}`)**:
   - Public `get` allowed so anyone scanning a QR code on an official A4 PDF can verify authenticity.
   - Public `list` is DENIED to prevent enumeration of issued document reference numbers.
   - Schema STRICTLY forbids customer name, phone, address, or financial totals (`hasOnly(['refNo', 'docType', 'company', 'issuedAt', 'status', 'checksum'])`).
5. **Append-Only Audit Trail (`/auditLogs/{logId}`)**:
   - Authenticated staff (`admin`, `manager`, `accountant`, `supervisor`) can `create` logs where `actorUid == request.auth.uid` and `createdAt == request.time`.
   - `update` and `delete` are ALWAYS `false` (immutable history).
   - Only `admin` and `manager` can read audit logs.
6. **Public Service Request Intake (`/serviceRequests/{requestId}`)**:
   - Anyone can submit (`create`) a valid request with `status == 'Pending'` and bounded string lengths.
   - Only authorized staff (`admin`, `manager`, `supervisor`) can `read`, `list`, `update`, or `delete` requests to protect customer phone numbers and addresses.
7. **Server Timestamps & Bounded Collections**:
   - `createdAt == request.time` on creation (and immutable on update).
   - `updatedAt == request.time` on updates.
   - All string fields capped with strict `.size()` bounds; numeric amounts/quantities bounded `>= 0` (except `quantityDelta` in inventory transactions which is bounded within `[-1000000, 1000000]`).
8. **AI Safety & Role Gating**:
   - Server-side `GEMINI_API_KEY` only.
   - Mutating / financial / delete actions triggered by the AI Assistant always require an explicit in-app confirmation modal before execution.
   - Never fabricate live database numbers.

## 3. Dirty Dozen Adversarial Payloads (Must All Be Denied)
1. Unauthenticated `list` on `/users`, `/customers`, `/financeEntries`, `/workers`, `/serviceRequests`, `/publicDocVerify`.
2. Pending user attempting to `create` `/users/{uid}` with `role: 'admin'`.
3. Manager attempting to `update` `/users/{otherUid}` to `role: 'admin'`.
4. Unverified email token matching admin email attempting to access `/admins/{uid}`.
5. Authenticated worker attempting to read `/financeEntries` or `/quotations`.
6. Staff attempting to `create` `/publicDocVerify/{refNo}` with extra fields (`customerPhone`, `grandTotal`).
7. Anyone attempting to `update` or `delete` `/auditLogs/{logId}`.
8. Anonymous caller attempting `create` on `/serviceRequests` with `status: 'Resolved'` or 50KB description.
9. Updating `/projects/{id}` with tampered `createdAt` or negative `budget: -500`.
10. Creating `/materials/{id}` with `stockQty: -10` or unvalidated extra field `__proto__`/`isAdmin`.
11. Creating `/financeEntries/{id}` as `supervisor` (unauthorized role).
12. Creating `/auditLogs/{id}` with spoofed `actorUid` different from `request.auth.uid`.
