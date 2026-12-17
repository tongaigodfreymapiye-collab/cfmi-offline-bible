# CFMI Analytics backend update required

The app now sends one small consented event at a time through the Apps Script JSONP
`action=ingest` route. This provides a direct acknowledgement to mobile browsers,
instead of relying on an opaque `no-cors` POST followed by a separate verification
request.

To activate the mobile analytics fix:
1. Open the Google Apps Script project attached to the existing CFMI analytics web app.
2. Replace the contents of `Code.gs` with the updated `GoogleAppsScript.gs` in this package.
3. Save the project.
4. Choose Deploy → Manage deployments → Edit the existing Web app deployment.
5. Set Version to New version, keep the same access settings as the existing deployment,
   and deploy.
6. Keep the existing `/exec` URL in `assets/analytics-config.js`; do not create a new URL
   unless Apps Script gives you a different deployment URL, in which case update that
   config file too.

The client will retain queued events until the Apps Script endpoint acknowledges them.
Analytics remain optional and are only sent after the user opts in.
