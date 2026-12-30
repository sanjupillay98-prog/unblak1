See ROADMAP.md for the current First Drop settings. The guide below describes the earlier Museum 13 release.

# UNBLAK · Owner guide

Open [the owner dashboard](http://127.0.0.1:3030/admin) on the preview PC. On a fresh store use the startup password from the command window. Set a personal password in **Security**, optionally add an authenticator and store your recovery material privately. Sign out when finished.

## Walk the exhibition

Open **Museum → Visitor access**. **Copy active code** copies the code that currently works. **Generate new code** proposes a replacement. You can also type 6–32 letters, digits or hyphens with at least one letter or digit. Choose **Update code** and confirm to activate it. Tickets last up to one hour. Rotation revokes old tickets for subsequent requests. A restart ends visitor sessions. Content already loaded in a browser can remain visible.

Open the [Museum](http://127.0.0.1:3030/earth-museum/index.html) in a separate private window. The code controls the visit. Never put confidential files in the public media folders.

| Action | Desktop | Phone or touch |
| --- | --- | --- |
| Move | Double-click open floor, scroll over floor, or hold W/A/S/D or the arrow keys | Double-tap open floor or hold the walk controls |
| Look around | Drag, or turn with Q/E | Drag with one finger |
| Zoom in the room | Wheel over a piece, Ctrl/Command + wheel or +/−. Press 0 to reset zoom | Pinch and use the zoom reset |
| Inspect a work | Click the work or its name on the tour. Open a photo to magnify | Tap the work. Pinch a photo, then drag to pan |
| Orient yourself | I opens the index and R resets the view | Use Index and Reset |

At the final guided stop choose **Return walk** to see all 13 from the other direction. **SOFT LANDING** belongs in bay 3. The seven open bays are intentional. In **Museum**, select a bay to edit the placement, note or lighting. Use **Save draft → Preview room → Publish room**. Room publication is separate from website copy. Use **Revert to published** to discard the room draft. Saved visitor favourites are local to that browser.

## Edit the private storefront

**Website editor**, **Marketing** and **Settings & SEO** share one draft. Save before switching sections. Use **Preview draft** and check all three areas before **Publish to private store**. This changes only the running private copy. **Published versions → Load as draft** lets you review earlier content before publishing again. Website history leaves product edits, stock, orders and the Museum layout alone.

- **Website editor** controls the homepage, background still and film, About, invitation wording, contact introduction and section visibility. Keep VOID and The Catalogue visible.
- **Marketing** controls the catalogue heading, announcement dates, countdown, deadline and optional message at zero. Schedules use India time. The original default is 27 January 2027 at midnight IST. The countdown never opens sales. Catalogue cards remain hidden and records retain their IDs.
- **Settings & SEO** holds the page title, description, business contact, Instagram link and policy text. Use approved text. The private review requests no indexing.
- **Products** and **Media library** retain the original collection. Keep approved photography, design names and amounts unchanged during this review. Product publication is independent of website drafts. Uploaded media may be readable even in draft. The original Museum price sheet and test totals are internal references.

## Rehearse an order

Use fictional details only. In a fresh preview, select a size under **VOID**, add it to the bag and complete a private test checkout. Record the reference. No payment is taken and no parcel is sent.

1. In **Orders**, search by reference, customer, city, product or size and filter by status. **Open** shows the address, selections and totals. Page totals exclude cancelled value.
2. Choose **Packed** and **Save status**. To test a dispatch, use a fictional tracking reference for **Shipped**. The next status is **Delivered**. To test cancellation instead, choose **Cancelled** from **New** or **Packed** and confirm. Its units return once to the original sizes.
3. In **Inventory**, search by design, ID or size. Filter for in-stock, low-stock or sold-out variants. Stock and alert thresholds are non-negative whole numbers. Save each design separately. Filters reflect saved quantities. The existing edition limit applies across sizes and reserved units. VOID retains its existing bulk rule.
4. If another window has changed a record, reload the current details and check them before retrying. Unconfirmed or stale edits can be rejected. Review **Order history** and the audit log after changes.

**Returns**, **Customers**, **Enquiries**, **Bidders**, **Ownership**, **Customer service**, **Analytics** and **Reports** remain available for private review. A recorded bid does not reserve stock. Analytics record activity. Repeat visits can count more than once.

For safe data transfer, full backups, stripped dashboard snapshots and recovery on port 3031, see [MIGRATION.md](MIGRATION.md).
