# Architecture
- Annual report AI runs in an authenticated Edge Function with program-role checks; only aggregate survey results are sent to the model to avoid exposing individual responses.
- Keep AI-proposed annual recommendations separate from tracked recommendations so proposals do not imply approved or completed actions.
- Public survey reads, question reads, and atomic submissions use the same manual-status gate in the database, so access and submission cannot diverge.- Accreditation compliance, evidence coverage and plan progress share one calculation module used by the app and AI function, so reports, comparisons and analysis cannot diverge.
- Accreditation improvement actions live in central recommendations with source_type 'accreditation' and a unique indicator/program/year scope, so plans stay tracked without duplicates.

- Faculty complaints use isolated tables and module-only permissions; all access, files and event recipients must exclude accused parties even when they have global admin roles. This prevents student-complaint policies from exposing confidential records.
- Faculty complaint operations run through a capability/JWT-validated Edge Function and audited atomic database RPC; only hashes of public tracking capabilities are stored. This keeps public tracking private and workflow decisions authoritative.
