<!-- source: docs/AUDIT_2026-12-22.json · Session 434 -->
# Website release and rollback checks

1. **Preserve the observed rollback build** Read predecessor seals for the newest installs and protect their actual source, archived pair and prepared tree. An older sealed predecessor survives a simulated cleanup while unrelated old builds remain eligible. Recovery keeps account pages available after a failed install.

2. **Report missing staging archives** Count only the archive payload for presence and distinguish incomplete pairs. A lone file list reports a missing payload and a lone payload reports an incomplete pair. Operators can tell which builds they can restore.

3. **Verify the current site on both hosts** Reinstall staging, verify both account journeys, promote the tested application and check production. Hosted tests pass on the exact candidate, both hosts serve the intended release and member and investor checks pass. Visitors can reach current stories and use the right account pages.
