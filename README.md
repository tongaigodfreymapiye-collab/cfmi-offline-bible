# Consuming Fire Ministries International — Online & Offline Bible

**Developed by Engineer Tongai Godfrey Mapiye (2026).**

**The Word of God, Anytime, Anywhere.**

CFMI Bible is a free, browser-based Bible website for phones, tablets and computers. Anyone with the public GitHub Pages link can open it in a web browser. **No app installation, APK, account or sign-in is required.**

The CFMI welcome screen remains the first screen, with the original supplied logo and sequential flame-like C → F → M → I letter animation. Visitors select **OPEN THE BIBLE** to enter the Bible reader.

## Features
- Public website: share one link with anyone.
- Original supplied CFMI logo used unchanged.
- CFMI welcome screen with sequential flame-like letter animation.
- Complete King James Version Bible bundled in the repository (66 books, 31,102 verses).
- Easy book directory, book/chapter selectors and previous/next navigation.
- Search Bible words and phrases.
- Copy individual verses and selected text.
- Highlight whole verses and selected passages; saved locally in the visitor's browser.
- Chapter bookmarks, adjustable text size and light/dark reading theme.
- Official CFMI 66-book reading order, with a scheduled chapter calculated from Numbers 14 on Monday, 30 November 2026.
- Daily reading reminder automatically announces the chapter scheduled by the CFMI plan; Sundays are skipped as rest days.
- In-app ringing tone, vibration where supported, and notifications when permitted.
- Offline reading after the first successful online visit and successful caching.

## Publish the public website using GitHub Pages
1. Create a GitHub repository, for example `cfmi-offline-bible`.
2. Extract this ZIP and upload **all files and folders inside `CFMI_Offline_Bible`** to the repository root. Do not upload only the ZIP.
3. Commit the files to the `main` branch.
4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch `main`, folder `/(root)`, and click **Save**.
7. Wait for GitHub Pages to publish. Copy the HTTPS website URL shown in Settings → Pages.
8. Share that link. Visitors can open it directly in Chrome, Safari, Firefox or another modern browser; they do not have to install the app.

## How the Bible loads
- The KJV data is stored in this repository at `assets/kjv.json`.
- When someone opens the website, the page fetches the Bible JSON from the same GitHub Pages website and loads it in the reader.
- The first visit requires an internet connection to retrieve the app files and Bible database.
- The service worker caches the app shell and Bible database for later offline visits on that same browser/device.
- Visitors should keep the page open until the page reports **“Offline Bible files cached successfully on this device.”** Then reload once and test by turning off internet.
- Clearing browser data or using a different phone/browser removes that device's local cache and saved personal highlights/bookmarks.

## Alarm limitation
The PWA alarm can ring and show notifications while its page is running, and it checks again when the visitor returns to the app. Browsers and mobile operating systems may suspend a website when it is closed or in the background. Therefore this browser version cannot guarantee an exact alarm when the website is fully closed. Reliable background alarms require a native Android/iOS application with the appropriate operating-system permissions.

## Technical details
- Static HTML, CSS and JavaScript. No build command, npm packages, API keys, database server or backend.
- Relative paths support GitHub Pages repository subpaths.
- No account or personal data is sent to a server by the app. Bookmarks, highlights, font size, theme and alarm settings are stored locally in the visitor's browser.
- The KJV text is bundled in `assets/kjv.json`.
- The original supplied logo is `assets/cfmi-logo.png`; it is included byte-for-byte unchanged.

## Package contents
- `index.html` — CFMI welcome screen and Bible reader page
- `styles.css` — responsive design and sequential flame animation
- `app.js`, `app-core.js` — service worker registration and Bible reader functionality
- `assets/kjv.json` — complete bundled KJV Bible
- `assets/kjv-loader.js` — loads the Bible database from GitHub Pages
- `assets/reading-plan.js` — CFMI 66-book reading order and schedule anchor
- `assets/cfmi-logo.png` — original supplied CFMI logo
- `manifest.webmanifest` — optional home-screen installation metadata
- `service-worker.js` — offline cache

## Resource Library (v1)
- Open **Library** from the reader toolbar.
- The original KJV remains bundled and available offline.
- The Berean Standard Bible (BSB) can be downloaded from the Free Use Bible API and stored in the browser's IndexedDB. Once installed, select **Open Bible** to read it offline on that device.
- Downloading a translation requires an internet connection. Keep the page open until the library reports that installation succeeded.
- Installed translations are stored separately from the service-worker app cache, so large Bible datasets do not need to be loaded into memory on every visit.
- Commentary, dictionary and cross-reference entries are currently catalogue placeholders. Their installation/import workflows are the next development phase; they are not yet downloadable from this release.
- Resource licences remain specific to each translation or work. Check the linked licence before copying or redistributing any resource. The app does not claim that every resource is public domain.

## Resource Library v1 implementation notes
- `assets/resource-manager.js` manages the resource catalogue and IndexedDB storage.
- `app-core.js` renders the library, installs the BSB and switches between the bundled KJV and installed BSB.
- `service-worker.js` caches the resource manager code; downloaded Bible content is persisted in IndexedDB.
