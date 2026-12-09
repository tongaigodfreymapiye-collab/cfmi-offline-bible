# CFMI Bible App — Analytics Setup (v12.9.4)

## Why the first test showed no rows

The earlier app used a cross-origin `no-cors` POST and treated the browser's network completion as proof that Apps Script had saved the event. That was not a reliable acknowledgement. The v12.9.4 app keeps events in its offline queue until it can verify the exact event IDs in the `Events` sheet.

## A. Update the existing Apps Script deployment

You have already created the spreadsheet and the Web App deployment. Do not create another project or spreadsheet.

1. Open your existing **CFMI Bible App Anonymous Statistics** Apps Script project.
2. Open `Code.gs`, press Ctrl+A, and replace it with the complete contents of `backend/GoogleAppsScript.gs` from this v12.9.4 package. Paste only JavaScript, not Markdown fences.
3. Click Save.
4. Click **Deploy → Manage deployments**.
5. Select the existing CFMI Analytics Web App deployment and click the pencil (Edit) icon.
6. Under **Version**, select **New version**.
7. Keep **Execute as: Me** and **Who has access: Anyone**.
8. Click **Deploy**. Continue using the same `/exec` URL already configured in the app.

Google's deployment guide explains that a versioned deployment continues using its previous saved version until you edit the deployment and select a new version. See https://developers.google.com/apps-script/concepts/deployments

## B. Update the GitHub app

1. Extract the complete `CFMI-Offline-Bible-v12.9.4-Analytics-Acknowledgement-Fix.zip` package.
2. Back up your GitHub repository.
3. Replace its contents with the extracted `cfmi-offline-bible-main` contents.
4. Commit and push to GitHub Pages.
5. Open the published app while connected to the internet. Wait for the app to load the new service-worker cache `v37`.

The configured analytics endpoint is already present in `assets/analytics-config.js`; do not change it unless you create a different Apps Script deployment.

## C. Test the connection and consent

1. Enter CFMI Bible.
2. Open **Privacy & usage statistics settings** near the bottom of the reader.
3. Press **Test connection**. It should report: `CFMI statistics server is reachable`.
4. Choose **Allow usage statistics** if you have not already opted in.
5. Keep the app online for a few seconds. The footer status should report that events were verified in the CFMI statistics sheet.

Existing opted-in browser profiles without a confirmed installation record will retry their registration after the update. If you previously chose **No thanks**, the app will not record that profile until you explicitly opt in.

## D. Where to look

The private Google spreadsheet has two tabs:

- `Installations`: one row per opted-in browser profile, with first seen, last seen, and whether the app was detected as installed (PWA).
- `Events`: installation registration, visits, foreground active minutes, and PWA install events.

`new_installation` registers a browser profile after consent. It is not a hardware serial number. `PWA Installed = Yes` is recorded only where the browser exposes the installed-app state/event. Clearing site data or using a different browser profile creates a different ID.

The public `/exec` URL returns only an endpoint health response and read-only verification results. Aggregate counts remain in the private Google Sheet.

## E. Offline behaviour and privacy

- Analytics are off until a user chooses **Allow usage statistics**.
- When offline, events are stored locally. They are POSTed and verified after connectivity returns.
- A batch remains queued if Apps Script cannot confirm that its event IDs are in the Events sheet.
- No names, phone numbers, Bible references, search history, device fingerprints or precise location are included in app analytics events.
- The user can withdraw consent in **Privacy & usage statistics settings**. The app queues an erase request for the browser profile and syncs it when online.
