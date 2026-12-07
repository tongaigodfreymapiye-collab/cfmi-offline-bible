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

## Resource Library (v2 — Bible commentaries)
- Open **Library** from the reader toolbar. The original KJV remains bundled and available offline.
- The Berean Standard Bible (BSB) can be downloaded from the Free Use Bible API and stored in IndexedDB. Once installed, select **Open Bible** to read it offline on that device.
- The Library refreshes the available commentary catalogue from the Free Use Bible API when online. It includes the provider's actual commentary IDs, coverage counts and licence links.
- Users can download an individual commentary. The app retrieves its book list and chapter JSON, then stores each chapter in a separate IndexedDB object-store record. Commentary text can then be read offline in the **Bible Commentary** panel for the current book and chapter.
- Installed commentary metadata and chapters are stored locally on the device. Removing a commentary deletes its metadata and downloaded chapter records.
- Commentary coverage varies. A resource may not contain all 66 books; the Library displays the provider's coverage counts. A commentary is not labelled complete unless the source data supports that claim.
- Downloading resources requires an internet connection and device storage. Keep the page open until installation finishes. A failed/incomplete download can be retried while online.
- Easton’s Bible Dictionary and Smith’s Bible Dictionary can be downloaded as JSONL, converted to searchable records, and stored in IndexedDB for offline use. The NEUU dataset is CC BY 4.0; preserve attribution. The historical dictionary texts are public domain.
- Resource licences remain specific to each translation or work. The app links to the provider's licence information; check those terms before copying or redistributing material. Free access to an API does not itself grant redistribution rights.

## Resource Library v2 implementation notes
- `assets/resource-manager.js` manages the catalogue, retrieves commentary book/chapter JSON, and stores content in IndexedDB.
- `app-core.js` renders the library and current-chapter commentary reader, and switches between the bundled KJV and installed BSB.
- `service-worker.js` caches the application shell and resource-manager code. Downloaded Bible/commentary content is persisted separately in IndexedDB.
- Commentary API reference: https://bible.helloao.org/docs/reference/commentaries/


## Resource Library v4 — installer and offline fixes

- Bible translations and commentary chapters download from the Free Use Bible API and are stored in IndexedDB for offline use.
- The commentary installer uses the API's documented `available_commentaries`, commentary-books, and chapter endpoints. It supports partial progress and retries the regular chapter endpoint if a simplified chapter is unavailable.
- Treasury of Scripture Knowledge is available as the `tsk` commentary. Open Cross References is a separate downloadable dataset.
- STEPBible Brief Lexicons can be installed from the API lexicon dataset. The dataset contains the lexicon index; individual Strong's entries are fetched on demand when online unless separately cached by a future update.
- Easton's and Smith's dictionaries can be installed using **Import dictionary JSON**. Use `assets/dictionary-import-template.json` as the required format. This release does not claim that those two works are fetched automatically from CCEL; the source pages provide downloadable editions, but a verified JSON conversion is required before importing.
- Resource licences differ. Preserve attribution and comply with each source's licence, especially CC BY 4.0 datasets.

### Publishing update
Upload the contents of this folder to the existing GitHub Pages repository, replacing the older files. Then hard-refresh the site (Ctrl+F5). Existing IndexedDB resources are retained unless the browser's site data is cleared.

- Fixed stale service-worker caching by advancing the offline cache to v8 and versioning the resource-manager and reader scripts. This addresses mixed cached script versions that could leave `CFMIResources.installCommentary` undefined.
- Commentary installs resume by skipping chapters already saved in IndexedDB; incomplete resources are not displayed as fully installed.
- Easton and Smith dictionaries now have direct JSONL download/install actions and offline dictionary search.
- Dictionary source: NEUU Bible Dictionary Dataset / JWBickel BibleDictionaries. Dataset attribution: CC BY 4.0; historical dictionary text is public domain.
