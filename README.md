# CFMI Offline Bible — v5 Expanded Library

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
