# CFMI Bible App — anonymous usage statistics setup

The app is fully usable without analytics. Analytics are **off by default** and only begin after a user chooses **Allow anonymous statistics**.

## What is recorded

After consent, the app creates a random pseudonymous installation ID for that browser profile and queues:

- `new_installation`: first recorded use after the user opts in (one event per stored browser profile).
- `visit`: a new browser session.
- `active_minute`: one event per minute while the Bible reader is visible and the app tab is in the foreground.
- `pwa_installed`: when the browser reports a PWA installation, or a supported installed-app display mode is detected.

The app does not include names, telephone numbers, Bible references, search history, device fingerprints, precise location or IP addresses in the analytics payload. Google infrastructure may still process ordinary network request metadata as part of providing the Apps Script service. The random ID is pseudonymous, not a physical hardware serial number: clearing browser storage or using another browser/profile creates a new ID. Users who decline analytics are not tracked by this feature.

Offline events are stored on that device and queued. They are sent after the device reconnects, provided the user has opted in and the endpoint is configured.

## Deploy the Google Sheets backend

1. Open [Google Apps Script](https://script.google.com/).
2. Create a new standalone project.
3. Open `backend/GoogleAppsScript.gs` from this package in a plain-text editor, copy only the JavaScript source (from the opening `/*` comment to the final `}`), then paste it into the Apps Script editor's `Code.gs`. Do not copy this Markdown setup guide, ZIP filenames, or ``` code fences into `Code.gs`.
4. Save the project.
5. Select the `setup` function and click **Run** once. Authorise it. The execution log shows the private Google Sheet link created for CFMI.
6. Select **Deploy → New deployment → Web app**.
7. Set **Execute as** to **Me**. Set **Who has access** to **Anyone** so the opted-in app clients can submit anonymous statistics. The sheet itself remains private unless you separately share it.
8. Deploy and copy the Web app URL ending in `/exec`.
9. Open `assets/analytics-config.js` in the repository and paste that URL into `endpoint`:

```js
window.CFMI_ANALYTICS_CONFIG = {
  endpoint: "https://script.google.com/macros/s/PASTE_DEPLOYMENT_ID/exec",
  appVersion: "12.9"
};
```

10. Commit and push that one config change to GitHub Pages. New and returning opted-in clients will sync queued events when online.

## View counts

Open the Web app URL in a browser to see aggregate JSON counts:
- total pseudonymous browser-profile installations,
- visits,
- active users in the last 24 hours,
- active minutes, and
- PWA installation events.

The private Google Sheet contains two tabs: `Installations` and `Events`. The script deletes event and installation rows older than 365 days when its cleanup runs.

## User choice and withdrawal

The app presents an explicit opt-in choice and allows people to stop future analytics in **Privacy & anonymous statistics settings**. When the endpoint is available, stopping analytics queues a request to erase that browser profile's rows from the CFMI sheet. If the device is offline, the erasure request stays queued until it reconnects.

## Important limits

- Central totals cannot change while a device is offline. The app can queue events locally, then sync them after connection returns.
- Browser storage identifies an app/browser profile, not a guaranteed unique physical device. No fingerprinting is used.
- `new_installation` means first recorded browser-profile use after consent. `pwa_installed` is the browser's install signal where supported. Some browsers do not expose a PWA install event.
- The web app endpoint is public so opted-in app copies can write to it. Keep the spreadsheet private, review activity periodically, and redeploy if the endpoint is abused.


## Troubleshooting: "SyntaxError: Invalid or unexpected token line: 1"

This is commonly caused by pasting the Markdown setup guide (which begins with `#`) or Markdown code fences into `Code.gs`. `Code.gs` must contain only JavaScript.

Use the standalone `CFMI-Analytics-Code.gs` file provided with the release. Its first line is `/*`, it is plain ASCII text without a byte-order mark or Markdown fences, and it has been checked with a JavaScript syntax parser. In Apps Script, select all existing `Code.gs` content, delete it, and paste only the contents of this `.gs` file.
