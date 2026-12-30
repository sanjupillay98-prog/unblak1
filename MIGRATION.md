# Keep the December copy intact

This upgrade reads a trusted, compatible **Museum 13** SQLite file into an empty installation. It never switches the old launcher to the new store. The ZIP contains no owner database. A fresh preview and a migrated preview have independent records.

## Before the first start

1. Close the old preview with Ctrl+C and wait for the window to finish. Keep the original ZIP and directory. For a full snapshot, run **Backup-Private.cmd** in that older directory. Keep the resulting file in **Backups** protected. It can include credentials and private records.
2. Extract the upgrade to a new directory such as `D:\UNBLAK-13-Upgrade`. Run **Verify-Private.cmd** there with Node.js 24. The tests use temporary stores.
3. Drag the old `D:\UNBLAK-Museum-13\Run\data\atelier-demo.sqlite`, or a trusted full snapshot, onto **Migrate-Private.cmd** in the **new** folder. Choose one input. In PowerShell, the equivalent command is

~~~powershell
Set-Location 'D:\UNBLAK-13-Upgrade'
node .\Migrate-Private.mjs 'D:\UNBLAK-Museum-13\Run\data\atelier-demo.sqlite'
~~~

4. Wait for the copy confirmation and compare the order count. A checked rollback snapshot is kept at `Run\data\migration-…\original.sqlite`. The working file is `Run\data\atelier-demo.sqlite`. Sign-in sessions and failed sign-in counters are cleared on that working file. A configured personal password, authenticator, visitor code, local uploads, drafts, orders, stock and placements travel with the full database.
5. Open **Start-Private.cmd** in the new folder. The first launch applies outstanding database changes. Migration 0021 adds an order revision, a trigger for changes and a date index. Existing product IDs are retained. Fresh test quantities are seeded only in a new store.
6. Sign in and compare the previous draft, live text, Museum positions, visitor access, order references and stock by size. Restart once and repeat. Keep using the original folder until these checks agree.

**If migration stops**, retain both folders. A missing source, incompatible schema or existing destination is a reason to stop. If you already opened a fresh store, extract to another empty directory. Never delete or overwrite a store to make room for a migration. An older non-Museum-13 database needs a separate mapping review.

## Recovery rehearsal

**Backups** in the owner dashboard creates a checked snapshot under `Run\data\office-snapshots` for the default Windows path. Download a copy and keep it private. These snapshots exclude the owner key, sessions and invitation. They still hold business records, uploaded media and potentially personal details. Full command-line backups may include access information. SQLite backups are unencrypted.

Drag a trusted dashboard snapshot onto **Restore-Review.cmd**. It makes a separate file under `Recovered\review-…`, checks it, removes access records and starts a review on [port 3031](http://127.0.0.1:3031/admin). Use a separate browser profile or private window because cookie scope can span ports. Use the newly displayed startup password. Check the regenerated visitor code, a known order, reserved stock and the published page. Stop with Ctrl+C. The original store and the snapshot are left in place. The recovery copy stays on disk. Protect it too.

## Roll back

Stop the new preview, preserve its directory and open the original **Start-Private.cmd** in the older folder. Changes made in the upgrade remain in its database. A rollback does not merge them into the earlier version. Keep databases paired with their own releases.
