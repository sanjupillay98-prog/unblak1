See ROADMAP.md for the current First Drop settings. The guide below describes the earlier Museum 13 release.

# Museum 13 · Private acceptance record

## Verified during packaging

The source was the saved 27 December Museum 13 ZIP. All 505 original image, video, audio and font files checked against that archive match byte for byte. Existing product records, IDs and test amounts were preserved. The website uses the original gallery renderer with updated room details, directional light, return views, camera movement and gestures.

- **Build and access** — The locked Next.js build and TypeScript checks ran on Linux with Node.js 24.24.0. Both the source launcher and packaged runtime accepted a freshly generated owner password. Signed-out owner requests and protected Museum layout requests returned 403. A valid visitor code worked, an invalid one failed and changing the code invalidated prior tickets.
- **Storefront** — VOID, size selection, the catalogue countdown and hidden cards passed in Chromium. An incomplete address was rejected and a fictional checkout succeeded. Contact submission, editor draft isolation, preview, local publication and restart persistence were checked.
- **Visit** — Headless Chromium 158.0.8127.0 at 1440 × 900 and touch-emulated 390 × 844 completed 13 outward and 13 return stops each. The checks sampled rendered pixels, verified framing, opened each work and matched its title and loaded photo. They also checked SOFT LANDING at bay 3 and seven reserved positions.
- **Controls** — Browser input covered scrolling, floor double-click, keyboard movement, looking, zoom, reset, the index, ten double-tap walks, cancelled touch, separate room and photo pinch, browser Back and portrait/landscape resizing. Programmatic checks exercised wall and plinth clearance and movement in both directions.
- **Owner workspace** — Order search, detail, filters, status changes, inventory filters, invalid entries, save and sign-out were exercised. Separate API checks covered stale edits, invalid dates, duplicate requests, old totals, non-integer quantities, order persistence and one-time cancellation restoring stock across two sizes.
- **Data** — A test store created with the December runtime was copied to this release. Its source hash stayed unchanged. Attempting to reuse the migration destination was rejected. A separate recovery server reopened a stripped dashboard backup with the packed order, reserved stock and published content intact.
- **Staging** — Local Node tests covered service credential checks, loopback health, session invalidation, snapshots, rotation and independent restore. The older regression scripts exercise several historical fixture catalogues. The current Windows launcher enables both the drop and invitation flags.

## Before relying on a new installation

1. Open **Start-Private.cmd** on Windows with Node 24. Confirm the browser opens on 127.0.0.1 port 3030. Recheck a personal password, authenticator if enabled and the visitor code after migration.
2. Compare local records with the original using [MIGRATION.md](MIGRATION.md). Keep the original store and a protected backup. Only disposable test data was available for packaging.
3. Try a complete walk on the intended phone and PC, including low light, zoom, landscape, keyboard focus and browser Back. Confirm comfort, readability and frame rate on those devices.
4. If private staging is needed, review [HOSTINGER.md](HOSTINGER.md) against the actual hosting plan. Test access and recovery there before relying on it.

Native Windows batch and PowerShell execution, physical phones, Safari, device frame rate and the actual Hostinger account remain unverified. No domain, public hosting, live payment or dispatch changes were made.
