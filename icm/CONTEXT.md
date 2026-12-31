# Codex handoff for JT

## Start here

Continue the existing Vermont Wastewater Discharge Accountability Registry. When asked to take over, first build and verify the working copy, show JT the local dashboard and report any problems. No redesign, new schedule or production changes were requested in this handoff.

Use Node.js 24 from the extracted project root. No package installation or credentials are needed for local testing.

1. Run `node build.mjs` to regenerate the deployment files.
2. Run `node tools/check.mjs`. Investigate any failure and rerun after fixing it.
3. Run `node tools/preview.mjs` and open http://127.0.0.1:4173/ in a browser. Stop with Ctrl+C. Rebuild and restart after edits. This read-only preview uses the bundled December 2026 sample of real DEC reports. The timestamp indicates backup mode.
4. Verify the category filters, date range, location links, detail dialogs and CSV export. Test a narrow phone screen and a desktop. Report which checks ran, any unresolved issues and changed files.

## Source and operations

The source is version 4, commit 00f351fbf42ab69068e3ee0b15baa47611e7b7a2, from https://vermont-discharge-registry-jt.deluxemallard8.chatgpt.site on December 31, 2026. This export excludes Git metadata, credentials and the hosted storage contents. The tools and handoff documents are local additions.

- Edit ui/index.html for layout, ui/app.js for filters, details and CSV, and ui/maps.js for Google Maps and Street View. ui/data.js is the fallback dataset.
- worker.mjs reads Vermont DEC at https://anrweb.vt.gov/DEC/WWInventory/SewageOverflows.aspx and stores registry-v1.json in R2 under BUCKET. build.mjs combines the source into dist/server/index.js. Preserve .openai/hosting.json. Avoid hand edits in dist.
- Production is private. Its existing linked task runs daily at 03:00 America/New_York, including daylight saving transitions. It calls POST /refresh with X-Registry set to refresh via authenticated service access, then compares GET /status against the response. This schedule stays on the hosted site. Local files do not activate it.
- If JT later requests deployment, reconcile with the latest hosted revision first. Use the existing project, access policy, storage and schedule. Confirm the prior version and data backup before migration. Never put tokens in code or logs. A separate deployment needs its own authenticated write protection.

## Data and acceptance criteria

- Preserve the registry from December 1, 2026 forward. Separate alerts from reports. Deduplicate by alert ID and report submission number. Prefer reviewed versions. Retain history when the source window moves. Never replace good records after a failed import.
- Show 🗑️💩 for explicit untreated sewage. Separate mixed runoff and sewage, runoff only, treated or partially treated wastewater, and other reports. Never estimate a sewage fraction for a combined overflow. Missing runoff reports do not establish zero runoff. Keep unknown quantities distinct from zero.
- A report is not proof of a violation. Keep the source link, location, treatment description and review status available. Exclude releases without a named receiving water from waterway totals.
- Every listed location should link to Google Maps. Split multi-site alerts when identifiable. Label address, road and town searches honestly. Offer nearby Street View for known coordinates. Imagery and exact camera positions cannot be guaranteed. Do not assign every incident to the treatment plant.
- December seed checks only: 22 reports, 15 alerts, 7,538,765 gallons to named waters, 3 untreated reports totaling 11,050 gallons and 14 mixed overflows totaling 4,142,715 gallons. Live totals will change.

## Known limits for future work

The importer captures the current listing, not a complete historical backfill. It depends on DEC table layouts. Some locations use manually matched coordinates. Review new unknown descriptions, multi-location alerts and missing-volume handling before extending coverage. If the site becomes public, review write authorization and external text rendering before changing access.
