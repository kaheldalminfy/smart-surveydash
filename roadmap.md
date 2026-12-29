# Annual report AI
- [x] Generate analysis, proposed recommendations and improvement plan from report results.
- [x] Verify program access with three role tests and live successful generation; display service errors without retries.

# Public survey link
- [x] Restore manually active survey visibility and submission regardless of dates, without changing stored data.
- [x] Verify the shared published link anonymously and add regression tests; transactional submission and inactive-status tests passed with no retained data.

# Accreditation reports and comparison
- [x] Add scoped PDF/Excel reports, gaps and evidence completeness.
- [x] Link editable improvement actions to central recommendations without duplicates.
- [x] Add authenticated aggregate-only accreditation AI analysis.
- [x] Integrate accreditation heatmap, radar, evidence and plan progress into comparison.
- [x] Test calculations, permissions and signed-in flows.

# Selected security findings
- [x] Pin search paths for the four selected email queue functions.
- [x] Limit survey-course reads to visible parent surveys.
- [x] Verify transactional email and reader/owner access tests; basic security re-scan passed; update only the five selected findings.

# Official program coordinator accounts
- [x] Create six official coordinator accounts and verify their seven program assignments in the admin screen and stored roles; healthcare uses one account for both degrees. Manager roles remain unchanged.
- [ ] Create the English program account after the user supplies its correct email; preserve current English coordinator access meanwhile.
- [x] Create the six approved personal representative accounts and verify coordinator assignments; preserve Nairoz, Esaad and all official accounts.
- [x] Revoke only the approved old coordinator assignments after verifying the new accounts; preserve admin, dean, manager and English assignments specified in the approved plan.
- [x] Verify exact before/after role differences, admin display, all six real temporary-password logins and program-scope checks; deliver supervisor letter and separate password file. Old-account logins were not exercised; existing creator/public access policies remain unchanged.
# Departed coordinator accounts
- [x] Add admin disable/enable for accounts (sign-in blocked, data kept); verified with a throwaway account: login, blocked, re-enabled from the screen, self-disable refused.
- [x] Transfer the 55 surveys created by the five departed coordinators to each program's personal representative; official program accounts keep full access through their coordinator role. Before/after comparison showed no other change.
- [x] Disable sign-in for the five departed coordinator accounts; Huda, Estabraq and Khaled stay enabled. Their private survey templates were not moved.

# Faculty complaints
- [x] Add isolated confidential records, capability tracking, scoped permissions and audited transitions.
- [x] Add submission, tracking, management, private files, event emails and Huda-only archive/export.
- [x] Verify public pages, real Huda management/CSV download, global-admin exclusion and student faculty-option redirect; 20 unit tests passed. Transactional live-data checks covered submission/tracking, deadlines, lists/export, decisions, joint/name exclusions, file declarations/retries and immutable history, with all test data rolled back. Authorized Ahmed email has a sent record. Full browser submission with actual attachment transfer and every real-account screen were not exercised.

# Dean handover 2026-12-29
- [x] Create dean account mikael.elrefady@limu.edu.ly with dean role
- [x] Transfer faculty_complaint_permissions dean row to the new account
- [x] Remove all roles from mohammed.benseleem@limu.edu.ly and disable his sign-in
- [x] Verify the new dean can sign in and reach the faculty complaints screen
- [x] Assign يحي الجويفي (yahya.aljuwaifi@limu.edu.ly) as program_manager for برنامج القانون only
- [x] Verify real sign-in with the temporary password: forced password change, dashboard shows مدير البرنامج, faculty-complaints access returns manager=true, no console errors
