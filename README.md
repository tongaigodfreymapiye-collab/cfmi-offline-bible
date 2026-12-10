# CFMI Offline Bible — v11.9 Presenter Edition

A static, GitHub Pages-compatible Bible reader with locally stored study resources.

## Included
- Existing KJV reader, CFMI reading plan, bookmarks, highlights, theme and font controls.
- Resource manager backed by IndexedDB.
- Dynamic discovery of complete 66-book English and Shona translations whose API metadata explicitly indicates public-domain status or permits derivatives and commercial use. Each translation's own licence notice/link is retained.
- Complete translation downloads and offline switching (only translations with all 66 canonical books are accepted by the current normalizer).
- Existing commentary, dictionary, cross-reference and STEP lexicon installation modules.
- Theological eBook catalogue from Project Gutenberg: Bunyan, Augustine, Calvin, Luther, Thomas à Kempis and Alexander Maclaren.
- Offline import/reading for TXT, HTML, PDF and EPUB files. EPUB text chapters are unpacked locally in supported browsers; PDF uses the browser's built-in PDF viewer.
- eBook section navigation, search, reading-position persistence, remove and re-import.

## Deploy
1. Extract the ZIP.
2. Upload the contents of `cfmi-offline-bible-main` to the root of the GitHub Pages repository.
3. Commit and allow GitHub Pages to publish.
4. Open the HTTPS site and hard-refresh once. The service worker cache has been versioned for v5.

## Use the expanded Bible catalogue
1. Open Library → Bibles.
2. Connect to the internet to refresh the live catalogue.
3. Select a translation and choose Download & Install.
4. Wait for the confirmation that all 66 canonical books were stored.
5. Use the Translation selector above the book/chapter controls to switch between installed Bibles.
6. After installation, the downloaded translation is read from IndexedDB without a network connection.

The catalogue filters to complete 66-book English and Shona translations whose API metadata marks them public domain or permits derivatives and commercial use. Other languages remain excluded; the reader respects the translation text direction. A translation is still subject to its own terms; the app preserves its licence URL and notice. The 66-book requirement means translations with a different canon are not currently installed by this pathway.

## Use the theological bookshelf
1. Open Library → Theological Books.
2. Download a Project Gutenberg title while online.
3. The plain-text edition is saved in IndexedDB and is available offline.
4. Select Read to open it. Use Find, Previous and Next to navigate.
5. To add other books, use Import your own book and select EPUB, PDF, TXT or HTML. Imported files are stored locally on that device.
6. Remove a downloaded book from the library card when no longer needed.

Project Gutenberg records describe their public-domain status in the United States. Users must check the copyright status applicable in their own country, especially for translations/editions. The app downloads books directly to the individual user's device; this project ZIP does not bundle those book texts.

## Offline storage and limitations
- IndexedDB storage is per browser/device. Installing a resource on a desktop does not automatically install it on a phone.
- Browser storage can be cleared by the user or browser. Export/backup is not yet provided.
- The browser must be online for first-time downloads. After a successful install, the resource is local.
- EPUB reading supports text chapters and common markup; embedded images, complex fixed-layout EPUBs, DRM-protected books and unusual compression methods may not render.
- PDF reading uses the browser's native PDF support.
- Project Gutenberg download endpoints are fetched from the browser. If a browser/network blocks cross-origin downloads, download the text from the linked Gutenberg page and import the file manually.
- The Bible API catalogue is fetched online; already installed resources remain available offline. Previously installed Bible records are shown in the library even when the catalogue cannot refresh.

## Technical
- No build step or server-side database required.
- IndexedDB database: `cfmi-bible-resources`, schema version 5.
- Service worker cache: `cfmi-offline-bible-v9`.
- Files are plain HTML, CSS and JavaScript for GitHub Pages.

## v8.2 eBook installation reliability
- Bounded eBook source attempts with per-source timeouts and a CORS fallback route.
- Added IndexedDB save timeout and explicit error reporting.
- Download buttons always recover to a retry state after failures.
- Updated script cache-busting and service-worker cache to v13 so clients fetch the corrected code.

## CFMI Live Projector (v9 projector module)

- Open **Live Projector** from the Study Desk sidebar, then choose **Open Projector Screen**. Allow pop-ups for the site.
- The projector is a separate browser window. Put that window on the sanctuary projector/extended display and press F11 for full screen.
- **Scripture:** open a Bible chapter, then send a selected verse number or the whole chapter from the Live Projector panel.
- **Presentations:** upload PDF for faithful slide layout and use the PDF viewer controls to navigate. Upload `.pptx` to extract and project slide text in order. The lightweight built-in PPTX reader does not reproduce original PowerPoint themes, images, transitions, animations, embedded audio/video or complex layouts; export to PDF for those.
- **Images/videos:** upload a local image or video to send it to the projector.
- **Camera:** choose Switch to camera / Start camera and grant camera permission. Use Stop camera to return to the Bible scene. Camera access requires HTTPS and a supported browser.
- **Recording:** click Start recording, select the CFMI Projector window in the browser's screen-sharing prompt, and grant microphone permission. Choose 720p or 1080p. The recording is downloaded to the controlling device when stopped. Audio is captured from the selected microphone.
- Browser `MediaRecorder` support varies. MP4 is offered only where the browser supports MP4 encoding; WebM is the common fallback. MPG/MPEG recording is not provided by standard browser recording and is intentionally unavailable.
- Recording captures the selected projector window, so keep that window visible and do not minimise it during the service. HD/Full HD is an ideal capture target; the actual resolution depends on browser, display and device capabilities.

## Live projector and service production desk (v10)
- Open **Live Projector** from the app navigation, then open the separate live screen.
- The producer preview mirrors the live output; use **Minimise preview** to reduce its footprint or **Show preview** to restore it.
- Upload a CFMI logo (PNG/JPG/WEBP), set its size, add overlay text, choose a font, size and colour, then select **Update live graphics**. These overlays are part of the live projector image and are included when the projector window is recorded.
- Project Bible verses/chapters, PDF, PPTX text slides, images, video and the camera feed. PDF is recommended for preserving PowerPoint visual layout, embedded media and transitions.
- Start recording by selecting the live projector window in the browser's screen-share prompt and granting microphone permission. Choose 720p or 1080p, adjust microphone gain, and enable the browser's noise suppression/echo cancellation controls where supported.
- Pause/resume recording as needed. Stop to finalise, then replay in the built-in player or select **Download recording** to save the local file.
- Recording output is MP4 only where the browser's MediaRecorder supports it; otherwise WebM is used. Standard browser recording does not create MPG files. Camera/screen capture require HTTPS and explicit browser permissions.

## v11.6 Projector and multi-display update

- The projector no longer displays the placeholder heading “CFMI LIVE PROJECTOR” in the Scripture area.
- The bundled CFMI application logo remains unchanged. A church can upload a different logo from Live Projector > Church branding; this changes only the projector output. Use “Use bundled CFMI logo” to restore the CFMI projector logo.
- The background image/video is sent to both the embedded preview and live projector. If a live or separate preview window is opened after applying a background, the controller re-sends the current background when the window connects. For large video backgrounds, keep the original file reasonably sized to avoid browser memory limits.
- One display: use the embedded Producer Preview and controls on the same screen.
- Two displays: open the separate Preview Screen and Live Screen; place Preview on display 1 and Live on display 2. Use Detect displays when the browser supports the Window Management API; otherwise drag each popup manually.
- Three displays: place Preview on display 1, Live on display 2, and move this main CFMI Bible Preparation & Controls browser window to display 3 manually.
- Full-screen must be activated by clicking the Full screen button inside the Live Screen window. Browsers do not permit a background tab or another window to grant fullscreen without a direct click in that window.


## v11.7 – Scripture preview and background customisation

- Fixed selected-verse preview by resolving the selected verse directly from the open Bible chapter and sending it to the embedded preview with a same-origin message (with BroadcastChannel support retained).
- Added four bundled, offline church/landscape backgrounds: cross at sunrise, mountain dawn, peaceful ocean, and forest light.
- Added solid colour presets and a custom solid-colour picker.
- Added separate verse-text and Scripture-reference colour controls, plus an optional text shadow.
- Background and text-style changes update preview first; GO LIVE publishes the pending visual settings to the live projector.
- Updated the service-worker cache version and precached the new background assets.


## v11.8 — Independent Bible book and chapter selection for projection

The Live Projector Scripture Projection panel now includes its own Bible book and chapter selectors. The projector controller reads directly from the bundled offline KJV data, so presenters can choose any of the 66 books, select a chapter and verse, preview it, and send it live without first opening the Bible Reader. The whole-chapter projection action also uses the projector's own book and chapter selection. The service-worker cache was incremented so deployed clients receive the updated controller and interface.


## Bible translation selector (v11.9)

The Live Projector includes an independent translation selector:
- King James Version (KJV): bundled locally and available offline.
- World English Bible Updated (WEBU): downloaded on first selection and saved in IndexedDB for subsequent offline use.

WEBU text is sourced from the `ringletech/webu-open-bible` dataset, derived from eBible.org and distributed as public-domain CC0 text. Attribution: "Text sourced from the World English Bible Updated (WEBU), maintained by eBible.org." See https://github.com/ringletech/webu-open-bible and https://ebible.org/find/details.php?id=engwebu.

The first WEBU download requires an internet connection. Once downloaded successfully, it is retained on that browser/device. The Bible Reader's default KJV dataset remains unchanged.


## v12.0 projector improvements

- Live Projector translation selector includes KJV, WEBU, ASV, WEB, Douay-Rheims American Edition, and Geneva Bible (1599).
- ASV, WEB, DRA, and Geneva 1599 are downloaded from the Midvash open Bible dataset on first selection and cached in IndexedDB for offline use on that device. Internet access is required for the initial download.
- Translation data is normalized to the application's 66-book / chapter / verse structure.
- CFMI logo restored in preview and live projection. The old text masthead and footer remain hidden for a clean congregation-facing display.
- Live projector arrow keys and Previous/Next controls now route to the current presentation: PPTX text slides, PDF pages, or Bible verses.
- PDF page navigation is controlled by the producer's Previous/Next buttons or the live projector keyboard where focus is on the stage.
- Added service-worker cache version v25.

Translation source: https://github.com/midvash/bible-data (English ASV, WEB, DRA, Geneva 1599; source repository lists the translations and their licensing status). Check the upstream metadata and terms before redistributing any translation updates.


## v12.1 Shona projector translation

- Added Shona Contemporary Bible 2017 (BDRSC) to the independent Live Projector translation selector.
- First selection downloads the complete 66-book JSON translation from the `thiagobodruk/bible` repository, with jsDelivr and GitHub Raw fallbacks.
- The translation is cached in IndexedDB and remains available offline on that browser/device after the first successful download.
- Verse data is normalized to the application's existing English book/chapter/verse structure, preserving the existing English book selectors and reference labels.
- Source text: Biblica® Open Shona Contemporary Bible™ (BDRSC), copyright © 2005, 2018 Biblica, Inc. Licensed CC BY-SA 4.0. Original work available at https://www.biblica.com and https://open.bible. Keep the required attribution and ShareAlike terms when redistributing.
- Data packaging reference: https://github.com/thiagobodruk/bible (file `json/sn_bdrsc.json`).

- Full Shona redistribution notice is included at `assets/shona-attribution.txt` and precached by the service worker.


## v12.2 — Pre-Service Presentation Edition

- Added 12 offline pre-service banners: two supplied CFMI ministry banners, two generated mountain landscapes, three generated sunset/ocean backgrounds, and five custom illustrated Amazon bird backgrounds.
- Banner cards support preview-only display and a separate Set banner LIVE action.
- Setting a banner live starts a fresh two-minute countdown on the live projector. The countdown reaches 00:00, briefly displays SERVICE STARTING, then clears.
- The projector banner view is full-bleed (16:9 cover) and supports the existing projector Full screen control. Scenic banners show the bundled CFMI logo overlay; the two supplied CFMI banners suppress the extra overlay because their branding is already embedded.
- Banner images and bird SVGs are included in the service-worker offline cache.
- Removed WEBU from the selectable list because its former download integration was not reliably validated. The selector now offers KJV (bundled offline), ASV, WEB, DRA, Geneva 1599 (Midvash open dataset), and Shona Contemporary Bible 2017 (first download, then local cache).
- Fixed the Shona data URL to the source repository's `json/sn_bdrsc.json` path.
- Cache version: `cfmi-offline-bible-v27`.

The five Amazon bird banners are original vector illustrations, designed for offline use; they depict a scarlet macaw, toucan, harpy eagle, hummingbird, and resplendent quetzal.


## v12.3 — Photographic Amazon Bird Banners

- Removed all five cartoon/vector bird banner assets from the pre-service gallery.
- Replaced them with photorealistic bird backgrounds: scarlet macaw, toucan, harpy eagle, hummingbird, and the user's supplied resplendent quetzal photograph.
- Kept the five bird cards, selection/preview/live controls, two-minute countdown, full-screen live display, and other seven banners unchanged.
- Bird assets are local JPEGs and included in the offline service-worker cache.
- Cache version: `cfmi-offline-bible-v28`.

Attributions for the supplied wildlife photograph used as the quetzal banner: provided by the user. Other photorealistic bird assets were created for this projector release.


## v12.4 — Scripture Background Photo Gallery

- Added all 12 pre-service banner images to the Scripture backgrounds selector: two CFMI banners, two mountain landscapes, three ocean/sunset backgrounds, and five photographic bird backgrounds.
- Selecting an image previews it behind the verse scene. The existing background darkness control and Scripture text/reference colour controls remain available for readability.
- Use the existing GO LIVE / project verse action to publish the chosen background together with the Scripture.
- The images are bundled locally and remain available offline.
- Service-worker cache: `cfmi-offline-bible-v29`.


## v12.5 — Welcome Worship Chimes

- Added an original, approximately 10-second stereo worship-style chime sequence to the welcome screen.
- The chimes use a gentle celesta/bell-like melody with soft sustained harmony and a gradual fade.
- Sound plays when the user presses OPEN THE BIBLE, respecting browser autoplay restrictions.
- Added a Welcome chimes On/Off control. Users can disable or re-enable the sound before entering.
- Audio is bundled locally and precached for offline use.
- Cache version: `cfmi-offline-bible-v30`.


## v12.6 — CFMI Scroll & Crown Welcome Page

- Replaced the previous dark welcome layout with the user's supplied white-and-gold CFMI artwork featuring the ministry flame, crown, biblical scrolls, open Bible and Gospel motto.
- The artwork is the first prominent element on the app's welcome page, before the developer credit and the OPEN THE BIBLE entry button.
- Kept the 10-second original worship chimes and the accessible On/Off sound toggle.
- Kept the existing Bible loading status and entry action; the button remains disabled until the Bible is ready.
- Added responsive sizing for desktop, tablet and mobile screens.
- The welcome artwork is bundled in the service-worker offline cache.
- Cache version: `cfmi-offline-bible-v31`.


## v12.7 — Welcome Audio & Logo Animation

- Moved the original 10-second worship chimes to the welcome page: playback is attempted immediately when the welcome screen loads.
- Browser autoplay policies may block sound before a user gesture. When blocked, the sound begins on the first interaction with the welcome page (for example, clicking OPEN THE BIBLE); the chime is not restarted by the app-entry handler.
- Retained the Welcome chimes On/Off control.
- Restored a pulsing CFMI wordmark below the supplied artwork.
- Animated the full CFMI scroll/crown artwork into view with a gentle fade, rise and scale.
- When OPEN THE BIBLE is pressed, the artwork and pulsing wordmark animate out slowly before the reader is revealed.
- Added reduced-motion support for accessibility.
- Cache version: `cfmi-offline-bible-v32`.


## v12.8 — Welcome Audio from Sermon Recording

- Removed the original 10-second generated worship chimes and the welcome sound toggle.
- Extracted exactly 18 seconds (00:24:10 to 00:24:28) from the user-supplied “Sweet and bitter word 31_12_2019.mp3”.
- The new clip is configured to start immediately on the first welcome page load.
- Browser autoplay restrictions are respected; when playback is blocked, the welcome page retries on the first user gesture.
- If the user presses OPEN THE BIBLE while the intro is playing, the welcome page remains visible until the 18-second clip finishes, then the logo fades out and the Bible reader opens. The clip is stopped at the end of the transition.
- The clip is bundled locally and precached for offline use.
- Cache version: `cfmi-offline-bible-v33`.


## v12.9 — EcoCash Giving, Reading Reminder and Anonymous Analytics

- Added the supplied CFMI EcoCash giving guide, a local QR code that encodes `tel:*151*2*7*005293%23`, a clickable dialer action for Econet Zimbabwe numbers, a merchant code display (`005293`), and a copy-code action.
- Added a donation prompt after five minutes of foreground, active Bible-reader use. Users can give immediately or choose to be reminded next time. The app does not block Bible use or require a donation.
- Added the CFMI daily reading-plan reminder to the welcome page, calculated from the existing 66-book CFMI sequence. A user can open the scheduled chapter directly.
- Added optional anonymous analytics with an explicit opt-in. The app queues `new_installation`, `visit`, `active_minute`, and supported PWA install events locally while offline; opted-in records sync when online and the endpoint is configured.
- Added a Google Apps Script + private Google Sheets backend at `backend/GoogleAppsScript.gs`, setup instructions at `backend/ANALYTICS-SETUP.md`, and `assets/analytics-config.js`.
- Analytics are disabled until users opt in. No names, phone numbers, exact Bible passages, device fingerprints or precise location are collected by this feature.
- Important: central analytics are not live until the CFMI owner deploys the included Apps Script backend and sets its Web App URL in `assets/analytics-config.js`. Without that URL, events remain local.
- A random installation ID identifies a browser profile, not a physical hardware serial number. Clearing browser storage or using another profile creates another ID. Offline activity syncs only after connectivity returns.
- App version: `12.9`; service-worker cache: `cfmi-offline-bible-v34`.


## v12.9.1 — Google Apps Script Code.gs syntax fix

- Replaced `backend/GoogleAppsScript.gs` with a clean plain-ASCII JavaScript version using conservative Apps Script V8-compatible syntax.
- Added a troubleshooting note explaining that the Markdown setup guide must not be pasted into Code.gs.
- The standalone `CFMI-Analytics-Code.gs` is supplied separately for direct copy/paste.
- Front-end app behaviour and service-worker cache remain v34; this release updates only the analytics backend script and its setup instructions.


## v12.9.2 — EcoCash donation button repair

- Moved donation button handling into a small standalone `assets/donation-ui.js` file, loaded directly by `index.html` rather than relying only on the dynamically loaded Bible-reader core.
- Added delegated click handling for the welcome-page Give a Donation button, reader toolbar Give button, timed-prompt Give button, dialog close buttons, and Copy USSD code button.
- Added a robust modal fallback for browsers where the native HTML `<dialog>.showModal()` method is unavailable or throws.
- The donation info dialog can be opened from both the welcome page and the reader toolbar.
- Kept the EcoCash QR, USSD code, merchant code, instructions and complete giving guide unchanged.
- Updated service-worker cache to `cfmi-offline-bible-v35`.


## v12.9.3 — CFMI Analytics Endpoint Connected

- Configured the Google Apps Script Web App endpoint in `assets/analytics-config.js`.
- Updated analytics event version to `12.9.3`.
- Incremented service-worker cache to `cfmi-offline-bible-v36` so installed clients fetch the non-empty endpoint configuration.
- Analytics remains opt-in; events are queued locally while offline and synchronised when connectivity returns.
- Configured endpoint: https://script.google.com/macros/s/AKfycbyvl46w8GHYSutz7SDsEybzSMpjvaVk7vlMgmUHkK8UDAP4Vec0_GxHHi93uLh2-nOEiw/exec
- The Apps Script deployment itself must remain accessible to app users as a Web App. Check the deployment access setting if requests do not arrive.


## v12.9.4 — Analytics delivery acknowledgement and diagnostics

- Replaced fire-and-forget `fetch(..., mode: "no-cors")` with Apps Script JSONP event submission. The browser removes events from its offline queue only after the backend returns an explicit successful acknowledgement.
- Failed, timed-out or blocked submissions remain queued for a later retry; the app now displays a sync status to the user.
- Added a JSONP `action=health` route and **Test connection** control.
- Added a confirmed-registration marker: `new_installation` is retried for existing opted-in profiles until an acknowledgement is received. PWA-installed status is also marked only after acknowledgement.
- Updated the Apps Script backend to support JSONP collection and health responses.
- App version: `12.9.4`; service-worker cache: `cfmi-offline-bible-v37`.
- The existing `/exec` endpoint URL stays the same when the existing deployment is edited and a new version is deployed.
- Analytics remains opt-in. The app does not register a browser profile or send usage events before the user chooses **Allow usage statistics**.


## v12.9.4 — Reliable analytics event verification

- Uses POST (`doPost`) for event writes. Uses JSONP only for read-only health and event-row verification, following Google's documented JSONP caution.
- The client checks the Events sheet for the submitted event IDs before removing them from local storage. If the POST or read-only verification fails, the events remain queued for retry.
- Added a visible **Test connection** action and a live usage-statistics status in the reader footer.
- Re-attempts the first browser-profile registration until the server confirms the row. PWA-installed status is marked only after confirmation.
- The existing Apps Script Web App deployment must be updated to a new version after replacing `Code.gs`; its `/exec` URL remains the same.
- App version: `12.9.4`; service-worker cache: `cfmi-offline-bible-v37`.
- The registration is consent-based and identifies a browser profile, not a physical hardware serial number. Offline events sync after a connection returns.


### Deployment order for v12.9.4

1. Replace Apps Script `Code.gs` with `backend/GoogleAppsScript.gs`.
2. Edit the existing Web App deployment and select **New version**.
3. Replace GitHub Pages files with this package.
4. In the app, use **Test connection**, then choose **Allow usage statistics** if consent has not yet been granted.


## v12.9.5 — Analytics Web App URL update

- Replaced the previous Apps Script Web App endpoint with the new CFMI deployment URL supplied on 9 December 2026.
- Updated analytics event version to `12.9.5`.
- Bumped the service-worker cache to `cfmi-offline-bible-v38` so clients fetch the updated analytics configuration.
- Analytics remains opt-in. Events are sent only after a user allows usage statistics.
- The endpoint could not be independently opened by the external web inspection tool; use the in-app **Test connection** control after deploying this package to verify the live deployment.


## v13.0 — Professional Projector Production Desk

- Replaced the single producer preview panel with side-by-side, independent Preview and Live Output confidence monitors.
- Preview frames subscribe only to the `cfmi-live-projector-preview` BroadcastChannel; Live popup and Live confidence monitor subscribe only to `cfmi-live-projector`. Preview popups no longer announce themselves as Live projector windows.
- Corrected Live window startup so it restores the last published Live payload rather than sending the selected verse to Preview.
- Added `previewSend()` and separate Live `send()` message paths, with same-origin `postMessage` fallback when BroadcastChannel is unavailable.
- PowerPoint `.pptx`, PDF, image and video uploads are now Preview-first. They do not update the congregation-facing output until **GO LIVE – Present** is pressed.
- PPTX imports extract slide text in order and render it as presentation slides. Export PPTX to PDF to retain full PowerPoint design, embedded images, fonts, charts and animations.
- Added PDF page navigation, PPTX slide navigation, and Previous/Next controls which update Preview and, once published, Live.
- Added remote Live video Play, Pause, Stop, Mute and Volume controls.
- Added Clear selection for presentation preview; clearing a selection does not blank or interrupt the current Live output.
- Added separate Preview and GO LIVE controls for whole-chapter projection.
- Live output supports a mirrored, read-only on-page confidence monitor alongside Preview; a separate Live popup remains available for the physical projector and full-screen output.
- Video and camera streams are stopped when changing to a different presentation scene, avoiding stale background playback/camera tracks.
- Updated cache version to `cfmi-offline-bible-v39`; projector HTML assets now use `projector.css?v=13` and `projector.js?v=13`.


- Analytics event version updated to `13.0.0`; the configured CFMI Web App endpoint remains the supplied `/exec` URL.
- PPTX, PDF, image and video selections are preview-first; the Live output changes only after the explicit publish action.
- Whole-chapter preview now creates verse-by-verse slides with Previous/Next navigation.
- PPTX text size is fitted to the preview/live stage. The PPTX importer remains text-only; use PDF for original slide formatting and embedded media.


### Release summary

**CFMI Offline Bible v13.0.0 — Professional Projector Desk**

The app now has a side-by-side private Preview and mirrored Live monitor, preview-first media uploads, separate publish actions, verse-by-verse chapter presentation, PPTX text extraction, PDF page control, and remote Live video playback controls. The physical projector remains a separate Live window which can be moved to an external display and maximised.


### v13.0.0 — Separate Preview and Live navigation

- Preview slide/page controls (`Preview Previous/Next`) operate only on the private Preview channel and state.
- Live slide/page controls (`Live Previous/Next`) operate only on the published Live snapshot.
- Live verse navigation has dedicated `Previous LIVE verse` and `Next LIVE verse` buttons. Preview verse navigation remains separate.
- Projector-window arrow keys and Page Up/Page Down send Live-only navigation events.
- The Live deck/verse sequence is snapshotted when **GO LIVE** is pressed; later Preview browsing cannot alter the congregation-facing output.
- Updated service-worker cache to `cfmi-offline-bible-v40`.


### Final validation notes — v13.0.0

- Preview and Live have independent state snapshots and separate navigation buttons. Preview verse/slide/page changes do not publish to the Live channel; Live navigation does not change the Preview selection.
- Sending a verse, selecting a camera, stopping the camera or blanking the Live screen does not clear the current Preview selection.
- Preview and Live monitor channels are separate. The actual projector popup and the embedded Live confidence monitor subscribe to the Live channel; only the actual projector popup reports `projector-ready`.
- Browser-side static checks: JavaScript syntax, CSS parse, HTML parse, duplicate IDs, service-worker precache paths, and projector button references.
- Isolated navigation checks: Preview and Live slide indexes advance independently; PDF button states remain separate.
- PPTX import parser tested with a two-slide test package. The browser importer remains text-only; use PDF for original slide layout and embedded content.
- Physical dual-display and real media playback still require rehearsal on the target browser/projector hardware.
- Final service-worker cache: `cfmi-offline-bible-v41`; `styles.css?v=27`, `projector-controller.js?v=18`, `projector.css?v=13`, `projector.js?v=14`.


## v13.1.0 — Offline announcements, overlays, commentary and drawing studio

- Added announcement text/image overlays with editable text/background colours, opacity, font size, width, image size, alignment and placement. Separate Preview, GO LIVE, Clear Preview and Clear Live actions leave the underlying verse/presentation/video scene unchanged.
- Added a transparent offline drawing board with freehand pen, eraser, line, arrow, rectangle, ellipse, text labels, colour, stroke width, fill and simple symbol/Clip-Art stamps. Drawings can be sent independently to Preview or Live and overlaid on current content.
- Added commentary extraction into an editable text area, copy action, Preview action and explicit GO LIVE action. Text may also be pasted or edited before projection.
- Added a direct-gesture **ENABLE VIDEO SOUND** control on the Live projector window. Video begins muted for browser autoplay compatibility; the presenter enables sound directly on the Live output. Remote Play/Pause/Stop/Mute/Volume remain available.
- Announcement overlays and drawings remain above verses, presentations, videos, camera output and are included in projector-window screen recording.
- New functions are local/offline-first and use local images, canvas data URLs and BroadcastChannel messages. No live-stream integration has been added in this release; the streaming connection is a separate subsequent phase.
- Service-worker cache updated to `cfmi-offline-bible-v42`; `styles.css?v=28`, `projector-controller.js?v=19`, `projector.css?v=14`, `projector.js?v=15`.


### v13.1.0 operational notes

- Analytics event version updated to `13.1.0`; the previously configured CFMI Apps Script endpoint is preserved.
- All new announcement, commentary and drawing content is generated locally and delivered to Preview/Live using same-origin broadcast messaging. No streaming provider or cloud media upload is required.
- The video sound-enable button is shown on the actual Live projector window because browsers require a user gesture before unmuted video playback in many autoplay scenarios.
- Internet live-stream integration is intentionally not part of this release and is reserved for the next implementation phase.


## v13.2.0 — Layered Live Production, Display Recovery and Video Transport

### Live compositing and overlays
- The projector uses a persistent base scene with independent top-level Live layers for church branding/text, image overlays, transparent drawings, announcements and the banner countdown.
- Changing the base scene (Scripture, slide, uploaded image, PDF, video or camera) does not remove a published image, drawing or announcement overlay.
- Added a standalone image-overlay studio with local image upload, width, opacity, X/Y position, Preview, GO LIVE and independent clear actions.
- Split church graphics into explicit Preview graphics and Update LIVE graphics actions. Added independent Preview/LIVE clear controls.
- Graphics, image overlays, announcements and drawings are cached independently in the presenter session and replayed to the respective Live or Preview windows after reconnecting.
- The Live output remains the source used by the projector window recording, so its composited layers are included in recordings of that window.

### Video transport and audio
- Added Live video seek-back and seek-forward controls (10 seconds), playback speed options (0.25× to 2×), and remote rate/seek messages.
- Live projector keyboard shortcuts: Left/Right seek by 10 seconds when video is active; Space toggles play/pause; Up/Down adjust volume; [ and ] change playback speed. When video is not active, Left/Right and Page Up/Page Down navigate Live presentation content.
- The projector starts video muted for browser autoplay compatibility. Click **ENABLE VIDEO SOUND** inside the actual Live projector window to unlock audio for that window. Presenter-window mute/volume controls remain available after the Live video is published.

### Display detection and recovery
- Detect displays now calls `window.getScreenDetails()` directly from the user-click action so supporting browsers can request Window Management permission.
- The app listens for the `screenschange` event and refreshes the screen list when a connected display changes.
- Added a manual display fallback when the browser does not support or denies Window Management. The app keeps the embedded side-by-side Preview and Live confidence monitors available and enables the operator to focus/drag separate Preview and Live windows manually.
- The Window Management API is not supported in every browser and requires permission. It returns extended displays; mirrored/duplicated screens may not appear as separate addressable displays. Use the operating system's Extend display setting for independently placeable screens.

### Offline and compatibility
- All new features are local JavaScript/CSS/HTML and use the existing BroadcastChannel and same-origin postMessage transport. No new cloud service or streaming dependency was added.
- The configured CFMI analytics endpoint was preserved unchanged.
- App release: `13.2.0`; service-worker cache: `cfmi-offline-bible-v43`.
- Updated asset URLs: `styles.css?v=29`, `projector-controller.js?v=20`, `projector.css?v=15`, `projector.js?v=17`.

### Validation
- JavaScript syntax, CSS parsing, HTML parsing, duplicate IDs and service-worker cached asset paths were checked.
- The projector's Live and Preview channels remain independent.
- Live browser automation and a physical multi-display/PA-system rehearsal were not available in the build environment; validate actual screen placement, browser permission, sound output and recording on the church computer before service.


- Analytics event version and configured app version updated to `13.2.0`; the existing configured Apps Script `/exec` endpoint is preserved.


## v13.3.0 — Silent Welcome Option and Daily Reading-Plan Popup

- Removed the HTML autoplay attribute from the welcome audio element. The existing welcome extract is still started by the app when the user has not selected silent mode; the saved preference is checked before any JavaScript playback attempt.
- Added a **Welcome sound ON/OFF** toggle on the welcome page and in the reading-plan dialog. Choosing OFF pauses and resets the welcome audio immediately. The choice is stored locally in `cfmi.welcomeSoundMuted.v1` and remains in effect on subsequent launches, including offline use.
- The Enter button now skips the intro wait and opens the Bible immediately while silent mode is selected.
- Replaced the small embedded welcome reading notice with an automatically displayed modal dialog on app startup. It highlights today's CFMI reading (or the next scheduled reading on a Sunday), schedule date and place in the 66-book sequence.
- Added modal actions: **Open today's/next reading**, **View full 66-book plan**, and **Remind me later**.
- Opening today's reading transitions into the Bible and opens the scheduled chapter. Viewing the full programme enters the Bible and opens/scrolls to the full CFMI reading-plan panel.
- The modal is shown again when the user returns to the welcome screen using Home.
- Reading-plan buttons remain disabled until the Bible dataset is ready.
- Offline cache updated to `cfmi-offline-bible-v44`; stylesheet `styles.css?v=30`; KJV loader now loads `app-core.js?v=18`.
- Analytics event version updated to `13.3.0`; the configured CFMI Apps Script endpoint is preserved.


### Deployment notes for v13.3.0
- Replace the existing GitHub Pages repository contents with this release package and push the update.
- The service-worker version is `cfmi-offline-bible-v44`. Close/reopen or refresh the app online once so the new welcome experience is cached.
- No Google Apps Script update is required for this release; the existing analytics endpoint is unchanged.


## v13.4.0 — Dockable Bible Study Desk, Worship Library and Service Planner

- Added an e-Sword-inspired study desk with docked Bible Books, Bible text, Commentaries, Dictionaries/Research and Editors/Notes panes.
- Existing Bible reader, installed commentary renderer and resource library are moved into the dockable study desk; their existing controls are retained rather than duplicated.
- Panels can be dragged to reorder, closed/reopened, minimised/maximised and resized. User layout order, visibility, collapse state and dimensions are stored locally.
- Added six interface themes: Dark, Light, High Contrast, Midnight Blue, Forest Green and Warm Parchment. Added independent study-interface and verse font size controls.
- Added saved Journal, Study, Topic and private Presenter notes. Notes autosave locally per Bible passage (journal notes per date), can be explicitly saved, reopened and exported as JSON.
- Added an offline Scripture Research Assistant searching the currently installed Bible translation, locally installed dictionaries and the current chapter in installed commentaries. It requires no network connection.
- Added an offline Shona/English hymn and worship songbook editor with verse/chorus/bridge markers, song search, language filter, import/export JSON and song projection. Song lyrics are user-provided; the release does not bundle copyrighted song lyrics.
- Added an auto-saved service playlist with Scripture, song and announcement items, drag-and-drop ordering, Preview, Live and previous/next actions.
- Added saved production scenes, countdown timer, emergency blackout shortcut, and a separate Output 2 projector window/channel that can show independent content.
- Added Cut/Fade/Slide scene transitions. Existing primary Live and Preview outputs, projector, commentary, drawing, image overlays, analytics and donation features remain in place.
- Offline cache updated to `cfmi-offline-bible-v45`; styles `styles.css?v=31`; core `app-core.js?v=19`; projector controller `projector-controller.js?v=21`; projector renderer `projector.js?v=18`.
- Analytics endpoint is preserved; event version set to `13.4.0`.

### Notes and limitations
- Notes, songs, scenes and playlists are stored in the browser's local storage on the current device. Export the notes/songbook when you need a portable backup or transfer.
- Multiple displays depend on browser popup permissions and operating-system extended-display mode. Output 2 is a separate projector window/channel; browser/device support should be rehearsed before a service.
- Songbook starts as an empty local library. Import or enter lyrics that CFMI owns or is licensed to project.
- The Research Assistant only searches data already installed on the device. It does not generate doctrinal conclusions or download material while offline.


## v13.4.1 — e-Sword-style Study Workspace & Worship/Service Planner

- Added an e-Sword-inspired multi-pane Study Desk: Bible Books, Bible versions, Commentaries, Dictionaries/Research and Editors/Notes.
- Added draggable dock panels with close/restore, minimise, maximise, resize handles, persisted pane order and persisted dimensions.
- Added six interface themes: Dark, Light, High Contrast, Midnight Blue, Forest Green and Warm Parchment.
- Added adjustable interface and Bible verse font sizing, text wrapping and independently scrollable pane content.
- Added offline notes in Journal, Study, Topic and private Presenter Notes tabs. Notes autosave locally by book/chapter and can be exported.
- Added an offline Scripture Research Assistant searching the installed/current Bible dataset, installed dictionaries and the selected chapter of installed commentaries. It does not call an online AI service.
- Added an editable Shona/English songbook with search, lyric editor, verse/chorus/bridge markers, song playlists, JSON import/export and Preview/Live projection. The library starts empty; users add or import songs. Copyrighted lyrics are not bundled.
- Added an offline Service Planner with autosaved playlist, drag/drop ordering, saved scenes, local countdown, emergency blackout and two-output support.
- Added image/PDF/video import to the service playlist using IndexedDB. Binary files are stored on the current browser/device for offline use.
- Added missing public projector methods for Preview/Live text, backgrounds and locally stored media. Service playlist navigation now previews the selected item before explicit GO LIVE.
- Existing projector, donations, analytics endpoint, translations and reading plan are preserved.
- Analytics event version: `13.4.1`; configured endpoint unchanged.
- Service-worker cache: `cfmi-offline-bible-v46`; styles `v32`; projector controller `v22`; study workspace `v2`.


## v13.4.2 — Parallel Bible comparison and persistence safeguards

- Added an e-Sword-style Compare / Parallel Bible view in the Bible pane. The current book/chapter is compared side by side against other full Bible translations already installed in local IndexedDB. No external API or network request is made by this comparison.
- Added safe initial selection of one additional installed translation; more can be selected in the multi-select list.
- Fixed the projector API used by Worship Library and Service Planner: preview/publish text, backgrounds and locally stored image/PDF/video media are exposed separately.
- Service playlist Previous/Next now sends the selected item to Preview first. A separate GO LIVE action is required to publish it.
- Fixed study-note tab switching so pending edits save before the editor changes tabs. Saved notes retain the book/chapter encoded in their note key, and selecting a saved note can return to its saved Bible passage.
- Named service scenes now snapshot and restore their service playlist as well as visual/layout settings.
- Song lyrics are stored locally and imported/exported as a JSON songbook. The songbook intentionally starts empty; add or import Shona/English lyrics that CFMI owns or is licensed to use.
- Release version: `13.4.2`; analytics endpoint preserved; service-worker cache `cfmi-offline-bible-v49`; styles `v34`; controller `v22`; study workspace `v5`.


## v13.4.3 — Usage Statistics Status and Activation Fix

- Fixed the footer status which previously remained hard-coded as "Usage statistics: not enabled" even when consent had been granted.
- The footer now distinguishes disabled/not opted in, enabled locally, offline with queued events, waiting for verified sync, last server confirmation, and deletion pending.
- Existing consent is resumed on subsequent loads; new visit and active-minute collection continues after a user's prior opt-in.
- The Allow button explicitly enables statistics for that browser profile; it does not silently opt in every visitor. The setting can be withdrawn from Privacy & usage statistics settings, which queues deletion of that profile's server-side rows.
- Test connection now reports whether the Apps Script health endpoint responds. When consent is already enabled, a successful health test also retries collection and queued-event sync.
- Offline events remain in the local queue and are retried on reconnection/when the app becomes visible. They are removed only after the backend verification response confirms them.
- Kept the configured Apps Script URL unchanged because live endpoint reachability could not be verified from the build environment. The bundled backend at `backend/GoogleAppsScript.gs` supports the health and verification actions required by the app. If Test connection fails, deploy that source as a new Apps Script version and retain the `/exec` URL in `assets/analytics-config.js`.
- Analytics app version: `13.4.3`; service-worker cache: `cfmi-offline-bible-v50`; core loader: `app-core.js?v=20`; styles: `styles.css?v=35`.


## v13.4.3 — Usage Statistics Activation and Status Fix

- Corrected the footer analytics status: it now reports not opted in/off, enabled locally, offline with queued events, waiting for verified sync, last server confirmation, or deletion pending.
- The previous footer message was static and did not update after consent; it is now populated from the saved consent, pending queue, network state and last confirmed sync.
- A previously opted-in browser profile resumes collection on subsequent loads. First-time visitors still see the explicit opt-in panel; statistics are not silently enabled for all visitors.
- The footer settings control is now labelled **Enable / manage usage statistics**.
- The Test connection button checks the configured Apps Script `action=health` route. If consent is already enabled, a successful health test retries collection and sync.
- Offline events are queued locally and flushed on reconnect/visibility. Queue items are removed only after the backend's `action=verify` response confirms receipt.
- Keep the existing Apps Script URL in `assets/analytics-config.js` unless a new deployment gives you a different `/exec` URL.
- If the connection test fails, replace Apps Script `Code.gs` with `backend/GoogleAppsScript.gs`, save, then use **Deploy → Manage deployments → Edit → New version → Deploy**. This updates the existing web-app deployment while retaining its URL when editing that deployment. If you create a different deployment, copy its new `/exec` URL into `assets/analytics-config.js`.
- Release: `13.4.3`; service-worker cache `cfmi-offline-bible-v50`; `app-core.js?v=20`; `styles.css?v=35`.


## v13.4.4 — Projector Background, Monitor Actions and Commentary Placement

- Fixed background workflow: selecting a background previews it; **APPLY BACKGROUND – LIVE** explicitly publishes and persists it to the Live projector.
- **REMOVE FROM PREVIEW & LIVE** now sends a clear command to both output channels, stores the clear state for reconnects, and clears the selected gallery item. The old Live background is no longer retained after using Remove.
- Added prominent **GO LIVE – Preview** and **STOP LIVE – Blank output** controls directly below the side-by-side Preview and Live monitors. GO LIVE publishes the currently selected base preview scene; STOP LIVE blanks the congregation output while leaving Preview unchanged.
- The central GO LIVE action handles Scripture, slide/commentary text, image, PDF, video and pre-service banner previews, and updates Live navigation state.
- Moved commentary extraction/copy/Preview/GO LIVE controls out of the Bible Reader commentary panel and into a dedicated Projector workspace card. Bible Reader retains only commentary selection, loading and reading.
- Updated `styles.css?v=36`, `projector-controller.js?v=23` and service-worker cache `cfmi-offline-bible-v51`.
- All changes use existing local projector channels and bundled assets; no streaming dependency or new online service was added.

- Analytics app-version metadata updated to `13.4.4`; existing opt-in and endpoint configuration are unchanged.


## v13.4.5 — Runtime ReferenceError Fixes

- Fixed a missing closing brace after `activateTranslation()`'s translation metadata update. This had accidentally placed all giving-prompt and analytics helper functions, analytics event listeners, and analytics initialisation inside the translation activation function. The resulting scope meant `transitionIntoBible()` could not access `updateAnalyticsConsentUI()`, and analytics setup only ran after the translation activation path.
- Closed `activateTranslation()` at the correct point and kept its book/chapter refresh, translation selector refresh, verse render, library close and toast inside that function.
- Analytics functions and their startup/listener wiring now execute once at app initialization and are available to the welcome-to-reader transition, footer settings and online/offline handlers.
- Removed the undefined `bindChapterRefresh()` call from Study Workspace initialisation. `setupEditors()` already registers the `cfmi:chapter-rendered` event listener for refreshing note context; the undefined call previously aborted the rest of `init()` before songbook, service planner and workspace view setup.
- Release: `13.4.5`; app-core `v21`; study workspace `v6`; service-worker cache `cfmi-offline-bible-v52`.
- No analytics endpoint, consent preference keys, queued events, Bible content or existing user data are changed by this runtime fix.


### Deployment steps — v13.4.5 runtime fixes

1. Back up the current GitHub Pages repository.
2. Replace the repository contents with the files in this release package.
3. Commit and push the update.
4. Open the published app once while online, then refresh it. The new service-worker cache is `cfmi-offline-bible-v52`.
5. Check the browser console. CFMI should no longer report `updateAnalyticsConsentUI is not defined` or `bindChapterRefresh is not defined`.

No Apps Script redeployment is required for this code-scope correction. The configured Apps Script endpoint is unchanged. If this browser already opted into usage statistics, collection resumes with the saved consent. A browser that has not opted in still needs the user to select **Enable / manage usage statistics** and explicitly enable collection.


## v13.4.6 — New Google Apps Script deployment URL

- Replaced the prior analytics endpoint with the new deployment URL supplied by the app owner:
  `https://script.google.com/macros/s/AKfycbxjFX2pt1bXlRh25WvFbh20vcVnSPPAHVz0CEu87yNIsqSY4KU-Z9h1dZHzJ5RhnYOSTQ/exec`
- Updated app and analytics event version to `13.4.6`.
- Updated app-core cache pin to `app-core.js?v=22` and service-worker cache to `cfmi-offline-bible-v53`, ensuring the changed endpoint configuration is loaded after deployment.
- No visitor is silently opted in. A new browser profile must explicitly choose **Enable anonymous usage statistics**. Previously opted-in profiles continue using their saved consent.
- The new endpoint could not be live-health-checked from the build environment. After deploying this package, use **Enable / manage usage statistics → Test connection**. The endpoint must respond to `action=health` and `action=verify`.
- If the connection test fails, deploy the bundled `backend/GoogleAppsScript.gs` source to the new Apps Script project as a Web App (Execute as: Me; access: Anyone), create a new deployment version, and ensure the new `/exec` URL is copied into `assets/analytics-config.js`.


## v13.4.7 — Latest Analytics Deployment URL

- Updated `assets/analytics-config.js` to the latest CFMI Apps Script Web App URL supplied by the app owner:
  `https://script.google.com/macros/s/AKfycbw4XPYGTz6kiEY3ZhycX1mOA7eQmRcEt3G7ZpaBr-Oi1STBp3coXPz43ArSiAB19Pgowg/exec`
- Previous configured endpoint replaced:
  `https://script.google.com/macros/s/AKfycbxjFX2pt1bXlRh25WvFbh20vcVnSPPAHVz0CEu87yNIsqSY4KU-Z9h1dZHzJ5RhnYOSTQ/exec`
- Updated app and analytics event version to `13.4.7`.
- Updated app-core asset pin to `app-core.js?v=23` and service worker cache to `cfmi-offline-bible-v54`.
- Usage statistics remain opt-in for each browser profile. A new endpoint URL does not itself enable tracking for users. Visitors must select **Enable / manage usage statistics**, then **Enable anonymous usage statistics**.
- The endpoint could not be independently health-checked during this build. After deployment, use **Enable / manage usage statistics → Test connection** and check for the server-reachable confirmation.
- If the connection test fails, deploy the bundled `backend/GoogleAppsScript.gs` to this Apps Script project as a Web App with access set to Anyone, and confirm the deployment contains the `health` and `verify` actions.


## v13.4.8 — Public-Domain Hymn Catalogue Import

- Added a one-click **Import free public-domain English hymns** action to the Offline Hymn & Worship Library.
- The importer downloads the WorshipCommonsContent JSON catalogue only after the user clicks the button and the device is online. It filters to `status === approved`, `language === English`, and `license === PD`; no WC, CC-NC, or other restricted songs are imported.
- Imports up to 100 of the most-used entries, removes ChordPro chord symbols while retaining Verse/Chorus/Bridge section markers, skips duplicates by source ID/title, and saves the lyrics and provenance in the existing local song library.
- The imported collection remains available offline after the first successful import. The existing JSON import/export tools are retained.
- The WorshipCommons licence index describes `PD` as public domain/CC0, but also states that licensing is best-effort and territorial copyright laws vary. Verify entries for the countries where CFMI distributes or projects songs.
- The catalogue currently has no Shona entries. No Shona lyrics have been imported; manually add/import Shona texts CFMI owns or has permission to redistribute.
- Source: https://github.com/ChurchApps/WorshipCommonsContent ; catalogue: https://raw.githubusercontent.com/ChurchApps/WorshipCommonsContent/main/catalog.json ; licence index: https://github.com/ChurchApps/WorshipCommonsContent/blob/main/LICENSE.md
- App version `13.4.8`; analytics endpoint preserved; service-worker cache `v55`; styles `v37`; study workspace `v7`.


### Additional import details
- The existing **Import songbook JSON** action also recognises a downloaded WorshipCommons `catalog.json` file and applies the same English + approved + PD filter.
- Per-song attribution text from the source catalogue is included in the song credit, and a source folder link is retained.
- See `assets/WORSHIPCOMMONS-HYMN-DATA-NOTICE.md` for source and licensing notes.


## v13.4.9 — Bilingual Songbook Resource Installer

- Added a Songbook Resource Installer in the Worship Library, following the install/remove pattern used by the Bible and commentary resource library.
- English Public Domain collection: fetches the WorshipCommons catalogue and imports approved English rows marked `PD` with lyrics.
- English Free-for-Worship collection: imports only approved English rows marked `WC`; each imported song carries the WorshipCommons License 1.0 note that permission is limited to worship use and commercial rights remain with the writer.
- Shona Kristu MuNzwiyo collection: retrieves the Rejnac Foundation JSON at install time, validates the Songs array, converts stanza/chorus markers into CFMI song sections, and stores the collection offline. Installation is gated by a confirmation that the church has checked and is permitted to reproduce/project the underlying hymnal content. The repository states MIT licensing; its repository licence is shown alongside the additional underlying-hymnal rights reminder.
- Added local Shona JSON songbook import supporting the CFMI array format, lower/upper-case Songs arrays, and common title/verses JSON structures. It is also gated by rights confirmation and saved under a separate removable collection.
- Added per-collection installed song counts, source attribution, licence metadata, duplicate skipping and collection-level removal. Removing a collection removes only the songs installed under that collection ID; other manually created songs are preserved.
- Every installed song is saved in the existing local song library and remains available offline. Initial installation requires an internet connection.
- No Shona lyric content is bundled in the app ZIP; the source JSON is fetched only when the user explicitly chooses to install that collection.
- Release version `13.4.9`; song workspace `study-workspace.js?v=9`; styles `styles.css?v=38`; service-worker cache `cfmi-offline-bible-v56`.
- Sources checked: WorshipCommonsContent catalogue and WorshipCommons License 1.0; Rejnac Foundation `Kristu MuNzwiyo Lyrics.json` and the repository MIT licence.


## v13.4.9 — Bilingual Songbook Resource Installer

- Added a Songbook Resource Installer in the Worship Library, following the install/remove pattern used by the Bible and commentary resource library.
- English Public Domain collection: fetches the WorshipCommons catalogue and imports approved English rows marked `PD` with lyrics.
- English Free-for-Worship collection: imports only approved English rows marked `WC`; imported songs carry a note that WorshipCommons License 1.0 is limited to worship use and commercial rights remain with the writer.
- Shona Kristu MuNzwiyo collection: retrieves the Rejnac Foundation JSON at install time, validates the Songs array, converts stanza/chorus markers into CFMI song sections, and stores the collection offline. Installation requires the user to confirm that their church has checked and is permitted to reproduce/project the underlying hymnal content. The repository states MIT licensing; the app displays the source and a separate underlying-hymnal rights reminder.
- Added local Shona JSON songbook import supporting the CFMI array format, lower/upper-case Songs arrays, and common title/verses JSON structures. It is also gated by rights confirmation and saved as a separate removable collection.
- Added per-collection installed song counts, source attribution, licence metadata, duplicate skipping and collection-level removal. Removing a collection removes only songs installed under that collection ID; manually created songs are preserved.
- Every installed song is saved in the existing local song library and remains available offline. Initial installation requires an internet connection.
- No Shona lyric content is bundled in the app ZIP; source JSON files are fetched only after the user explicitly chooses to install.
- Sources checked: WorshipCommonsContent catalogue and WorshipCommons License 1.0; Rejnac Foundation `Kristu MuNzwiyo Lyrics.json` and the repository MIT licence.
- Release version `13.4.9`; song workspace `study-workspace.js?v=10`; styles `styles.css?v=38`; service-worker cache `cfmi-offline-bible-v57`.


## v13.5.0 — Central Resource Library Navigation and Licensed Bible Catalogue

### Central Resource Library
- Repaired the top-bar **Library** button. It opens the full CFMI Resource Library, selects the All category and scrolls the panel into view.
- Top-bar Library, sidebar Resource Library and the resource tabs now use the same navigation handler.
- Added a **Licensed add-ons** tab alongside the existing Bible, Commentary, Dictionary, References and My Books categories.
- The resource catalogue lists AMP, The Message (MSG) and NLT with publisher permission links and their licensing status.

### AMP, The Message (MSG) and NLT
- Added clearly labelled catalogue entries for Amplified Bible (AMP), The Message (MSG) and New Living Translation (NLT).
- These are copyrighted translations, not unrestricted free-download/full-offline resources. The current build does **not** download, bundle, proxy, cache or display their text.
- API.Bible lists these editions under publisher-standard copyright/licence terms. Access depends on the selected API.Bible plan and the relevant publisher permissions.
- API.Bible's terms also require effective DRM restrictions covering copying, printing, territory and device access. CFMI's browser app does not yet provide that level of DRM, so no install button is enabled for these translations.
- API.Bible Starter is no-cost only for qualifying strictly non-commercial apps, with limits on selected copyrighted Bibles and monthly requests. Its current terms allow only minor, non-intrusive tithe/donation links; interstitial or disruptive donation prompts are prohibited. CFMI has a timed donation prompt, so Starter suitability must be confirmed in writing by API.Bible before it is considered. A paid/API or separate publisher licence may be required.
- Existing bundled and verified open-licence Bible translations continue to use the current installer and remain available offline. No existing translation or resource has been removed.

### Backend and privacy
- The incomplete API.Bible proxy experiment was removed from the browser app and Apps Script backend. No API.Bible key is requested, stored or exposed by this release.
- The existing CFMI anonymous analytics endpoint is preserved unchanged. No Google Apps Script update is required for this release.

### Technical release
- Repaired the top Library button navigation, active-tab state and scroll-to-library behaviour.
- Added the Licensed add-ons catalogue with publisher links and DRM/licensing notice.
- JavaScript, Apps Script syntax, HTML and CSS validation passed; duplicate HTML IDs and offline cache-path checks passed.
- App/analytics version: `13.5.0`; core `app-core.js?v=25`; resource manager `resource-manager.js?v=13`; styles `styles.css?v=39`; service-worker cache `cfmi-offline-bible-v59`.


## v13.6.0 — Offline Open-Licence Library and Production Projector Workspace

### Bible & commentary catalogue
- Removed the former Licensed add-ons catalogue and its AMP / MSG / NLT entries. No licensed translation installer is shipped in this release.
- The Bibles catalogue retains the bundled King James Version, Berean Standard Bible, and live English/Shona translations from Free Use Bible API only when the source reports a complete 66-book edition and either `publicDomain: true` or both `commercialUse: allowed` and `derivatives: allowed`.
- Every Bible install checks the downloaded translation's own licence metadata again before storing the complete text. If the source no longer verifies the required rights, installation stops and the Bible is not saved.
- The commentary catalogue now filters live metadata to English resources whose licence URL is explicitly Public Domain Mark 1.0, CC BY 4.0, or CC BY-SA 4.0. The curated offline names are Matthew Henry, Jamieson-Fausset-Brown, John Calvin, John Gill, Keil & Delitzsch, and Tyndale Open Study Notes.
- The same commentary licence check is enforced when installing and when displaying installed commentaries, so old or unverified records are hidden from the selectable list.
- On startup, previously installed Bible records whose saved metadata cannot verify public-domain or compatible open-licence status are removed from this device's Bible resource store. KJV and verified open-licence records are retained. Unverified commentary records are hidden from the Library and reader selector.

### Projector production workspace
- Added a projector control shortcut bar that links Scripture, Songs, Commentary, Presentations, Image overlays, Announcements, Drawing, Pre-service banners, Backgrounds, Branding, Camera & audio, and Streaming.
- Added a detachable, draggable and resizable Preview monitor. It can be floated above the controller workspace, docked back into its original grid, minimised/restored and its position/size are remembered on the device.
- Preview remains isolated from Live; docking or detaching it does not change congregation output.
- Added a Projector Songs & Hymns panel that reads `cfmi.worship.songs.v1` (the same offline store as Worship Library), filters by English/Shona and title/lyrics, and sends selected songs to Preview or Live. Preview and Live song navigation are independent.
- Added an automatic same-tab songbook update event so saving, importing or removing a song in the Worship Library refreshes the projector song list immediately; cross-tab storage updates are also supported.
- PowerPoint `.pptx` files continue in editable text-slide mode. The UI explains that direct `.pptx` import extracts slide text and does not reproduce original animations, charts, media or layout faithfully.
- For original PowerPoint appearance, export the deck to PDF in PowerPoint and upload the PDF. The projector sends PDF pages without reformatting, preserving the exported slide appearance.
- Added optional background mode for editable PPTX text slides: keep the current background, select a solid colour, or use the selected Scripture/landscape background. The overlay shade slider applies to these backgrounds. Preview and Live application buttons are separate.
- Existing projector controls for multiple displays, live media, volume/playback, announcements, drawings, overlays, camera, audio, recording, banners, backgrounds and streaming remain in place.

### Validation / compatibility
- Current Free Use Bible API translation and commentary catalogue metadata was reviewed. Commentary IDs and licence URLs were checked against the live API data.
- Commentary language detection now accepts `eng`, `en`, and `English`.
- App version: `13.6.0`; core `app-core.js?v=26`; resource manager `resource-manager.js?v=14`; study workspace `study-workspace.js?v=11`; projector controller `projector-controller.js?v=24`; styles `styles.css?v=40`; service-worker cache `cfmi-offline-bible-v60`.
- The existing CFMI analytics Apps Script endpoint is preserved; no backend redeployment is required.
