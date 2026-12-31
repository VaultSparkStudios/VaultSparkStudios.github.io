<!-- source: docs/AUDIT_2026-12-31.json · Session 438 -->
# Preserve deployment reports when publishing News

1. **Keep the application reports through News updates** (retain-compiled-reports, L3) Verify the immutable deployment against reviewed application and file digests. Preserve all six compiled reports in the Desk candidate, protect the two unchanged identity records and keep the original hold. Require the prior release to match before writing. A clean reconstruction restores six exact original files. A second edition retains them. Changed application evidence, unsafe files and unexpected live versions cannot be used to replace a report.

2. **Check what readers receive after publishing** (verify-report-delivery, L3) Bind the reviewed report set to the retained ledger, verify candidate bytes and require exact served bytes before finalization. Test drift, missing fields and a change during readback. Check both public hosts independently. Automated cases reject a stale report, missing evidence and changed versions. The release check identifies the same application and News edition on both sites while preserving any pending account status.

Check staging first. Verify the exact candidate, rollback source, public files and receipt before reporting delivery. Account confirmation requires its own evidence.
