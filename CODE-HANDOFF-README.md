# UNBLAK Launch Final V3 — code-only AI handoff

Original: UNBLAK-Launch-Final-V3(2).zip, 3,979 files.
This is a filtered copy, not a new software release. 287 original files are included byte-for-byte. No edits were made to the source. The original archive was not modified.

## Where to look
- Source/app/: Next.js storefront, catalogue, product pages, account, checkout, Museum and admin APIs/UI.
- Source/server/: gateway, owner office, login, invitation, collector, backup and database initialization.
- Source/drizzle/ and Source/scripts/: database migrations and catalogue seed logic.
- Source/package.json, package-lock.json and configs: dependency manifest, build and TypeScript configuration.
- Run/public/earth-museum/, Run/public/office/, Run/public/studio/: essential standalone browser-side HTML, CSS and JavaScript. Do not overlook these: they are NOT reproduced in Source/app.
- Run/: runtime-specific launcher, server.js, package manifest and copied server/migration code.
- deploy/: Linux/Hostinger-oriented private staging scripts.
- tools/: original media-rendering scripts (image inputs omitted).
- Root: existing guides, launch notes, roadmap, tests, Windows scripts, original full-release checksum list.

## Omitted deliberately
- 226 files: Generated Next.js output.
- 519 files: Media or font.
- 2,947 files: Installed dependencies.

CODE-ONLY, NOT A RUNNABLE INSTALLER. Media files, installed packages, generated build output, fonts and any private runtime data are not included. No live payment or public launch is enabled or confirmed. To reproduce the full appearance, provide the original media separately and restore the original Run/public tree (plus Source/assets master and tools input files where needed). Build dependencies with the included Source/package-lock.json using Node 24+ and follow SOURCE.md. The original full Windows launcher and tests rely on the complete release; do not expect them or the original SHA256SUMS.txt to validate this filtered archive without restoring the omitted files.

ASSET-PATHS-OMITTED.txt lists original paths for all omitted media and fonts.
EXTRACTED-FILES-SHA256.txt records the hashes of every included original file.

Use the included V3 launch notes as the current release context. Existing runtime data, real orders, live payment credentials and production hosting settings must not be invented or shared with another AI.
