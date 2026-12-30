See ROADMAP.md for the current First Drop settings. The guide below describes the earlier Museum 13 release.

# Rebuild the private preview

Use a separate, freshly extracted development copy and Node.js 24. The ready-to-run Windows preview uses **Run** without installing packages. The editable version uses **Source**, the included npm lockfile and the same assets. The two entry points keep different local databases by default.

## Rebuild from source

From the extracted package root in PowerShell or Bash, run

~~~sh
cd Source
node restore-public.mjs
npm ci
npm run build
npm start
~~~

The restore command copies the complete shared **Run/public** tree once. It refuses to overwrite an existing **Source/public**. Keep that directory when editing the Museum, office and storefront scripts. Dependency installation needs registry access. The production build compiles Next.js and runs **scripts/stage.mjs**. **npm start** launches the private gateway at [127.0.0.1 on port 3030](http://127.0.0.1:3030/) and uses **Source/data/atelier-demo.sqlite** by default. Stop the packaged preview before using that port. Use a clean shell with no inherited owner, port or database overrides.

The Node launcher sets up SQLite, applies the ordered SQL migrations, then starts the gateway and its internal application listener. Keep these together. Starting **server.js** directly bypasses the owner workspace, visitor gate and content integration. Do not copy a Linux dependency tree into a Windows build. Keep data, logs, credentials and snapshots outside any release.

## Where the changes live

| Area | Files |
| --- | --- |
| Website and admin APIs | Source/app, including earth-opening.ts and api/admin/customer-orders/route.ts |
| Gateway, invitations, content and snapshots | Source/server/office.mjs, collector.mjs, invite.html and office.html |
| Office, editor and stock filters | Run/public/office |
| Room, navigation and photographs | Run/public/earth-museum/visit.js and its existing assets |
| Database upgrade | Source/drizzle/0021_order_revision.sql and Migrate-Private.mjs |
| Private Linux staging | deploy and HOSTINGER.md |

The browser-side files above are copied to **Source/public** in the first step. The installed runtime also contains matching server and migration files. Rebuild and test on the intended platform after code changes. The included hash manifest describes the original extracted files.

## Repeat the checks

Run the following from a **clean package root** with other previews stopped. The Node tests create and remove disposable databases. The second command runs on Linux only. The VPS check simulates the private service with local processes. It does not provision a host.

~~~sh
node Verify-Private.mjs
node Check-VPS.mjs
~~~

For a cross-version rehearsal, pass the path to the trusted older **Run** directory, for example `node Check-Upgrade.mjs "D:\UNBLAK-Museum-13\Run"`. That command boots the old and new programs with empty temporary databases. Only **Migrate-Private.cmd** performs a user's data transfer into a new installation.

**Optional browser automation** requires Python 3, Playwright for Python, Chromium and httpx. In a separate Python environment with port 3030 free, run

~~~sh
python -m pip install playwright httpx
python -m playwright install chromium
python Check-Browser.py . all
~~~

Choose **store**, **desktop**, **mobile** or **controls** in place of **all** for one group. Set **CHROMIUM_BIN** only to use a compatible browser already on disk. The harness checks the Windows launcher flags and invokes the same Node entry in **Run** with a temporary store and a disposable password. The optional Python dependencies are independent of the website.
