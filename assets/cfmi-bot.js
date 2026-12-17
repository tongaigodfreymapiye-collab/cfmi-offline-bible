/* CFMI Bot — offline-first help assistant and WhatsApp support handoff. */
(() => {
  'use strict';
  const SUPPORT_NUMBER = '263772479159';
  const SUPPORT_NAME = 'CFMI Bible App Developer';
  const faqs = [
    {q:"How do I open the Bible reader?",a:"From the app's welcome screen, choose OPEN BIBLE. Wait for the reader to finish loading, then select a translation, book and chapter. Seamless-use tip: allow the reader to finish loading before rapidly changing books or chapters, especially on an older device.",tags:["start", "open bible", "reader", "begin"]},
    {q:"How do I select a book and chapter?",a:"Use the Book and Chapter selectors above the Scripture text. Choose the book first; then choose a chapter from that book. If the chapter list changes after selecting a book, wait for it to refresh before choosing a chapter. Tip: change one selector at a time to avoid selecting a chapter from the previous book.",tags:["book", "chapter", "select"]},
    {q:"How do I move between Bible chapters?",a:"Use the chapter selector to jump to a specific chapter. Select the next or previous chapter using the reader's navigation controls if available in your current view. Tip: confirm the book name as well as the chapter number after navigating, particularly when moving from the last chapter of one book to the next book.",tags:["next chapter", "previous chapter", "navigate chapter"]},
    {q:"How do I find a particular verse?",a:"Select the correct translation, book and chapter, then locate the verse number in the chapter text. For a long chapter, use the browser or device's find feature only if it does not interfere with the reader controls. Tip: verify the verse reference shown before copying or projecting it.",tags:["find verse", "verse number", "locate verse"]},
    {q:"How do I search for a word or Scripture passage?",a:"Enter a word or phrase in the Search words or phrases box and press Search. Review the returned references and open the passage you need. Search results depend on the Bible versions and resources available in the app. Tip: try a shorter distinctive word if a full phrase returns no results.",tags:["search", "find", "word", "phrase", "scripture"]},
    {q:"How do I change Bible translation?",a:"Use the Translation selector in the Bible Reader. The King James Version is included offline. Additional versions in the Resource Library may need to be downloaded while online before they can be used offline. Tip: check the selected translation before reading aloud or sending a verse to the projector.",tags:["translation", "version", "kjv", "shona", "language"]},
    {q:"Can I use the app without internet?",a:"Yes. The KJV Bible and resources already installed on this device are available offline. Additional Bible versions or resources may require an initial download. WhatsApp support, online update checks and the hosted Leadership Training site require internet access. Tip: before travelling or a service, open the resources you need while online and confirm they work after disconnecting.",tags:["offline", "internet", "wifi", "without internet"]},
    {q:"How do I install more Bibles and study resources?",a:"Open Library or Resource Library from the app navigation. Browse the available Bibles, commentaries, dictionaries, cross-references and books, then follow the installation option shown for the resource. Tip: install resources over a reliable connection and allow the download to complete before going offline. Availability depends on the catalogue in the current release.",tags:["install", "download", "library", "resource", "commentary", "dictionary"]},
    {q:"Where are installed resources stored?",a:"Installed resources are stored locally by the app on this device so that supported resources can be used offline. They are not automatically transferred to another phone or computer. Tip: avoid clearing browser/app site data unless you understand that locally stored resources and preferences may be affected.",tags:["storage", "stored", "device", "local", "resources"]},
    {q:"How do I open the Live Projector?",a:"Open Live Projector from the sidebar or the Projector shortcut. Connect the projector, press Windows + P and choose Extend. Use Open Live Screen, move the separate Live Screen window to the projector display and maximise it. Keep the control desk and Preview on the laptop. Tip: test the setup before the congregation arrives.",tags:["projector", "live screen", "display", "windows p", "extend"]},
    {q:"What is the difference between Preview and Live?",a:"Preview is the preparation area where you check content before the congregation sees it. Live is the output displayed on the projector. Prepare and inspect the item in Preview, then use the relevant GO LIVE or publish action when ready. Tip: always check the text, formatting and reference in Preview before publishing.",tags:["preview", "live", "publish", "go live", "output"]},
    {q:"How do I prevent the whole Bible app from appearing on the projector?",a:"Use Windows + P and select Extend, not Duplicate. Open the dedicated Live Screen and move that window to the projector display. Keep the main Bible app on the laptop screen. Do not select Duplicate if you want the congregation to see only the Live output. Tip: test with a sample verse and confirm the laptop still shows the controls while the projector shows only the Live content.",tags:["whole screen", "duplicate", "extend", "projector screen", "controls"]},
    {q:"How do I project one Bible verse?",a:"In Live Projector, open Scripture projection. Choose the Bible version, book, chapter and verse. Preview the selected verse, confirm the reference and wording, then choose GO LIVE – Project verse. Tip: use Preview first so an incorrect reference is not displayed to the congregation.",tags:["project verse", "scripture projection", "bible verse", "go live"]},
    {q:"How do I project a chapter verse by verse?",a:"In Scripture projection, choose the translation, book and chapter. Use Preview chapter (verse-by-verse) to prepare the sequence, then choose GO LIVE – Project chapter. Use the verse navigation controls to advance through the chapter. Tip: advance with a deliberate single click and watch the displayed reference so you do not move past the intended verse.",tags:["chapter projection", "verse by verse", "whole chapter", "next verse"]},
    {q:"Why might verses appear to skip when navigating?",a:"Rapid repeated clicks, a held keyboard key, or delayed rendering can make navigation move more than one verse. Use one click or key press at a time, wait for the displayed reference to update, and then continue. If skipping persists, close and reopen the projection workspace and report the book, chapter, expected verse and actual verse to the developer. Tip: avoid holding down navigation keys during live reading.",tags:["skip", "skipping", "verse navigation", "next verse", "jump"]},
    {q:"How do I project songs and hymns?",a:"Open Worship Library from the workspace tabs. Search for or select a song, or create one in Song Lyrics Editor. Use Preview song to check it, then GO LIVE – Song to publish it. You can also add a selected song to the service playlist. Tip: check the song title, verse order and line breaks in Preview before going Live.",tags:["song", "hymn", "worship", "lyrics"]},
    {q:"How do I upload a PowerPoint, PDF, image or video?",a:"Use the Presentations/media controls in Live Projector to import supported content. The Service Planner can also add supported offline images, PDFs or videos to a service playlist. The exact supported formats depend on the import control and browser/device. Tip: import and test every file before the service; do not assume a file will work simply because it opens on another computer.",tags:["powerpoint", "ppt", "presentation", "upload", "media", "video", "image", "pdf"]},
    {q:"Why is my video or presentation not displaying?",a:"Confirm that the file type is supported by the import control, the file has finished loading, and the Live Screen is open on the projector display. Try previewing the item before publishing it. Large media files may take longer to load. Tip: test media on the actual church laptop and projector before the service, and keep a backup copy of important material.",tags:["video not working", "presentation", "black screen", "media issue"]},
    {q:"How do I create and use a service playlist?",a:"Open Service Planner. Add available items such as Scripture, songs, announcements and supported image/PDF/video content. Reorder items by dragging them, then use Preview selected and GO LIVE – Selected. Playlist changes save on this device. Tip: arrange the service in the order it will be presented and check each item before the service begins.",tags:["service planner", "playlist", "announcement", "order"]},
    {q:"Can I change the order of playlist items?",a:"In Service Planner, drag items into the order you want, where drag-and-drop is available. Review the list from top to bottom before going live. Tip: keep the next item ready and avoid rearranging the playlist while another item is being presented unless necessary.",tags:["reorder", "drag", "playlist order"]},
    {q:"How do I use bookmarks?",a:"Open the chapter and use the Bookmarks panel to save a chapter for quick reference. Return to the Bookmarks panel to find saved entries. Tip: use meaningful, consistent references so you can locate passages quickly during Bible study or a service.",tags:["bookmark", "save chapter"]},
    {q:"How do I highlight or copy a verse?",a:"Select a verse to open the selection tools, including Copy and Highlight selection. Saved highlights appear in My highlighted verses. Tip: confirm that you selected the intended verse before copying or highlighting, especially when verses are displayed close together.",tags:["highlight", "copy verse", "selection"]},
    {q:"How do I use the Reading Plan?",a:"Open Reading Plan from the sidebar. The CFMI plan provides a 66-book schedule with one chapter Monday to Saturday and Sundays as rest days. Follow the listed day and chapter, and mark progress using the controls provided in the plan. Tip: return to the plan after reading so your progress remains consistent.",tags:["reading plan", "daily reading", "schedule"]},
    {q:"How do I use the Study Desk?",a:"Open Study Desk to access the study workspace and its available study tools. The workspace includes theme and font controls; other panels and tools depend on the current app release. Tip: keep your Bible reference visible and use the Study Desk to organise your study rather than opening many unrelated panels at once.",tags:["study desk", "workspace", "study"]},
    {q:"How do I use the Ebook Reader?",a:"Open an installed book or ebook through the Resource Library/Ebook Reader. Choose the resource you want to read and use the reader controls available for that file. Tip: install or import the book before going offline and allow it to finish loading before navigating.",tags:["ebook", "reader", "book"]},
    {q:"How do I adjust text size and appearance?",a:"Use A− and A+ in the top bar to adjust Bible reading text size. Use the theme control to switch the reading theme. The Study Desk also has workspace theme and font controls. Tip: choose a comfortable size before a service and avoid changing display settings while a verse is live unless necessary.",tags:["font", "text size", "theme", "dark", "light"]},
    {q:"How do I use the Leadership Training link?",a:"Open the Leadership Training option or promotional button inside the Bible app. It opens the CFMI Leadership Training website. An internet connection is required to access the hosted training site. Tip: if it does not open, check the device's internet connection and try again in the browser.",tags:["leadership", "training", "course", "enrol"]},
    {q:"How do I know when an app update is available?",a:"The app checks for a newer release when it opens, periodically while online, and when connectivity returns. If a new service-worker update is downloaded, the Update Centre can offer Install Update or Remind Me Later. Tip: connect to reliable internet, install updates when convenient, and allow the app to reload before starting a service.",tags:["update", "new version", "install update", "remind me"]},
    {q:"Will an update delete my Bible notes or resources?",a:"The update process is designed to replace the application files while preserving local app data. However, browser storage can be cleared by device settings or manual site-data deletion. Tip: do not clear site data as a troubleshooting shortcut; if important local data is involved, contact support before resetting the browser.",tags:["update data", "lose data", "notes", "storage"]},
    {q:"How do I troubleshoot if the app is slow or stuck?",a:"First wait briefly in case a large resource is loading. Check available device storage and close unnecessary browser tabs. If the app remains unresponsive, reload it once. If the problem continues, send feedback with the screen/feature, steps taken, what you expected and what happened. Tip: avoid repeatedly clicking controls while the app is responding slowly.",tags:["slow", "stuck", "freeze", "loading", "not responding"]},
    {q:"What should I do if the Bible app does not open?",a:"Check that you are opening the correct GitHub Pages app address and that the browser is up to date. If online, refresh the page once. If the app was previously installed for offline use, reconnect to the internet so the browser can retrieve missing files. Tip: avoid deleting site data until you have contacted support if you rely on locally stored resources.",tags:["not opening", "blank page", "loading", "launch"]},
    {q:"Can I use the app on a phone or tablet?",a:"The app is web-based and can be opened in a supported modern browser on a phone or tablet. Some projection and media workflows are designed primarily for a computer connected to a projector. Tip: use a laptop for church projection and a phone/tablet mainly for reading and study.",tags:["phone", "tablet", "mobile", "android"]},
    {q:"How do I send feedback or report a bug?",a:"Choose Feedback to the Developer in CFMI Bot. Describe the feature, the steps you took, what you expected and what actually happened. Press Send Feedback to WhatsApp to open a prepared message to the developer. You can add further details in WhatsApp before sending. Tip: include the app version, device and browser when possible. The app does not attach screenshots automatically.",tags:["feedback", "bug", "report", "developer", "whatsapp"]},
    {q:"What details should I include in a bug report?",a:"Include: (1) the feature or screen, (2) the Bible book/chapter/verse if relevant, (3) the steps just before the problem, (4) what you expected, (5) what happened instead, and (6) device/browser details. Tip: describe one problem per report and include exact wording of any error message.",tags:["bug details", "problem", "error", "report"]},
    {q:"Does WhatsApp support reveal my phone number inside the app?",a:"No. The app opens WhatsApp using the developer's support destination. The developer's number is not printed as contact text in the app interface. When you send a WhatsApp message, WhatsApp may show your own WhatsApp account identity to the recipient as part of normal WhatsApp messaging.",tags:["privacy", "phone number", "number", "whatsapp privacy"]},
    {q:"Does the app stream services to YouTube or Facebook?",a:"The current release provides offline-first local projection and recording. The Live streaming configuration panel is a setup placeholder; internet streaming is not connected in this release. Do not enter or share stream keys with anyone. Tip: use the Live Projector for local display and confirm streaming availability before planning a broadcast.",tags:["stream", "youtube", "facebook", "streaming", "broadcast"]},
    {q:"How can I prepare the app for a smooth Sunday service?",a:"Before the service: connect and test the projector; choose Extend display; open the dedicated Live Screen; check the Bible version; prepare the service playlist; preview verses, songs and media; confirm that offline resources are installed; and test the next/previous verse controls. Keep the laptop plugged into power and close unnecessary applications. Tip: have a backup copy of presentations and a printed or separate Scripture reference list.",tags:["sunday service", "prepare service", "smooth", "seamless", "checklist"]},
    {q:"What is the best way to use the app without interrupting a live service?",a:"Prepare the service content in advance, keep the control screen separate from the Live output, and use Preview before publishing. Avoid changing translations, installing resources or downloading large files during the service. Use single, deliberate navigation actions and confirm each reference on the Live screen. Tip: assign one operator to manage projection where possible.",tags:["seamless", "live service", "operator", "best practice"]},
    {q:"How do I contact the developer for personalised assistance?",a:"Use the Personalised Assistance or Feedback to the Developer option in CFMI Bot. It opens WhatsApp with a prepared message addressed to the developer. Add any extra context and send the message from WhatsApp. Tip: state whether your question is about using a feature or reporting a software fault.",tags:["personalised", "assistance", "contact", "help"]},
    {q:"What equipment do I need for Bible projection?",a:"You need a computer running CFMI Offline Bible, a projector or external display, and a suitable HDMI/VGA/USB-C connection or adapter. For a two-screen setup, select Extend in Windows display settings. Tip: test the cable, adapter, resolution and projector before the service starts.",tags:["projector equipment", "hdmi", "cable", "adapter"]},
    {q:"How do I set Windows to use two screens?",a:"Connect the projector, press Windows + P and choose Extend. Open Display settings if you need to arrange the screens so the pointer moves naturally between them. Tip: identify which screen is the laptop and which is the projector before moving the Live Screen window.",tags:["two screens", "windows display", "extend"]},
    {q:"What should the congregation see?",a:"The congregation should see only the dedicated Live Screen content: the verse, song, announcement, image, PDF or video that the operator has published. The Bible reader, menus and Preview workspace should remain on the operator's laptop. Tip: ask someone seated in the congregation to confirm the projected output during rehearsal.",tags:["congregation", "live output", "projector"]},
    {q:"Can I prepare the next verse without showing it to the congregation?",a:"Yes. Use the Preview or control workspace to select and inspect content before publishing it. The congregation should continue seeing the current Live item until you choose the relevant Go Live action. Tip: prepare the next verse in advance and publish it only when the speaker is ready.",tags:["prepare next verse", "preview next", "live verse"]},
    {q:"Can I show Bible verses and songs in the same service?",a:"Yes. Use Scripture projection for Bible passages and Worship Library/Song Lyrics Editor for songs. Add items to Service Planner when you want to organise the order of service. Tip: preview each item and confirm its position in the playlist before the service.",tags:["songs and bible", "mixed content", "service"]},
    {q:"Can I project announcements?",a:"The Service Planner includes announcement items where available in this release. Prepare the announcement, preview it and use the selected-item live action. Tip: keep announcements concise and check spelling, dates and names before publishing.",tags:["announcement", "notices"]},
    {q:"Can I project pictures?",a:"Supported image files can be imported through the presentation/media or Service Planner workflow. Preview the image before sending it Live. Tip: use a high-resolution image in the correct orientation and test it on the actual projector because screen proportions may crop or letterbox content.",tags:["pictures", "images"]},
    {q:"Can I project PDF documents?",a:"The app's presentation/media and Service Planner workflows support PDF content where the relevant import control is available. Import the file, allow it to load, preview the page and then publish it. Tip: test multi-page PDFs beforehand and check that the required page is selected.",tags:["pdf", "documents", "pages"]},
    {q:"Can I project PowerPoint files?",a:"Use the Presentations/media import control for supported presentation files. Support depends on the import workflow and file format in the current build; not every PowerPoint animation, font or transition is guaranteed to render exactly as it does in Microsoft PowerPoint. Tip: test the entire presentation on the church computer before the service and keep a PDF backup.",tags:["powerpoint", "pptx", "slides"]},
    {q:"Can I project videos with sound?",a:"The media workflow supports video projection where the selected file format is supported by the browser. Audio playback also depends on the computer's sound output, browser permissions and connection to the sound system. Tip: test both picture and sound, set the correct audio output, and keep the laptop awake during playback.",tags:["video sound", "audio", "sound system"]},
    {q:"Can I control the projector from my phone?",a:"The current workflow is designed around the Bible app running on the computer connected to the projector. A dedicated phone-based remote-control feature is not confirmed in this release. Tip: operate projection from the connected computer rather than relying on an unsupported remote workflow.",tags:["phone control", "remote", "mobile projector"]},
    {q:"Can I project while offline?",a:"Yes, if the Bible version, resources and media files you need have already been installed or imported on that device. Internet is not required for local projection of cached content. Tip: open and test every required resource while online before the service, then verify offline operation.",tags:["offline projector", "internet projector"]},
    {q:"Can I stream the projector output to YouTube or Facebook?",a:"No. The current release supports local projection to a connected display. Its streaming configuration area is a placeholder and does not provide a working YouTube or Facebook broadcast connection. Tip: do not plan a livestream using this app until a streaming feature is explicitly released and tested.",tags:["streaming", "youtube live", "facebook live"]},
    {q:"Can I project two different live screens at once?",a:"The current workflow provides a dedicated Live output window for the connected projector. Multiple independent live output channels are not confirmed as a supported feature. Tip: use one designated projector output and avoid opening multiple Live windows unless the app explicitly supports that workflow.",tags:["multiple projectors", "two live screens", "multiple outputs"]},
    {q:"Why is the projector showing a black screen?",a:"Check that the projector is connected and detected by Windows, that Extend is selected, and that the Live Screen window is on the projector display. Confirm that an item has actually been sent Live. Try moving the Live Screen back to the laptop and reopening it if necessary. Tip: test a simple Bible verse before troubleshooting complex media.",tags:["black screen", "blank projector", "no display"]},
    {q:"Why is the projector showing the whole app?",a:"Windows may be set to Duplicate, or the main application window may have been moved to the projector. Select Extend using Windows + P, keep the main app on the laptop, and move only the dedicated Live Screen window to the projector. Tip: verify the two screens separately before starting the service.",tags:["whole app", "whole screen", "duplicate"]},
    {q:"Why is the projected text too large or too small?",a:"Check the projector's display resolution and the app's projection layout. Some projectors use a different aspect ratio or scaling setting. Adjust the projector/display settings and preview the result. Tip: avoid changing the laptop's reading font size as a substitute for adjusting the Live output layout.",tags:["text size projector", "resolution", "scaling"]},
    {q:"Why is the projector output cut off?",a:"The projector may use a different aspect ratio, overscan setting or resolution than the laptop. Check Windows display resolution and the projector's picture-size/overscan settings. Tip: use a standard resolution supported by the projector and test text near the edges of the screen.",tags:["cut off", "cropped", "aspect ratio", "overscan"]},
    {q:"Why is there no sound from a projected video?",a:"Check the computer's selected audio output, volume, mute state and connection to the church sound system. Confirm the video file itself contains audio and that the browser can play its format. Tip: play a short test clip before the service and verify sound from the actual speakers.",tags:["no sound", "video audio", "sound"]},
    {q:"Can I use the projector while downloading resources?",a:"It is better to install or download resources before the service. Large downloads can consume device resources or depend on an unstable connection. Tip: complete downloads, reload the app if requested, and test the projector before the congregation arrives.",tags:["download during service", "resources while projecting"]},
    {q:"What should I do if the Live screen freezes?",a:"Wait briefly, then check whether the control screen is still responding. Avoid repeated clicks. If safe, stop the current item and reopen the Live Screen. If it persists, record the exact action and content that caused the freeze and send feedback to the developer. Tip: keep a backup Scripture or presentation method ready.",tags:["live freeze", "projector frozen", "stuck live"]},
    {q:"Can I use the app with a TV instead of a projector?",a:"Yes. A TV connected as an external display can be used in the same way, provided the computer detects it as a second screen. Select Extend and move the Live Screen to the TV. Tip: check TV input selection, resolution and overscan settings.",tags:["tv", "television", "external display"]},
    {q:"What are the current projector limitations?",a:"The current app is intended for local projection from the computer to one connected external display. Live internet streaming, confirmed phone remote control, and multiple independent Live output channels are not available as established features in this release. Some presentation formats and media features depend on browser support. Tip: test all files and equipment before the service.",tags:["limitations", "cannot do", "projector features"]},
    {q:"How do I safely close the projector after a service?",a:"Stop or clear the current Live item using the controls provided, close the dedicated Live Screen window, then disconnect or power down the projector as appropriate. Leave the main Bible app open if you still need to save or review work. Tip: avoid shutting down the computer while media is still playing or resources are being saved.",tags:["close projector", "end service", "shutdown"]}
  ];

  const css = `
  html body #cfmiBotLauncher{position:fixed!important;right:22px!important;bottom:22px!important;left:auto!important;top:auto!important;z-index:2147483000!important;display:flex!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;transform:none!important;contain:none!important;border:0;border-radius:999px;padding:12px 18px;background:linear-gradient(135deg,#a51d20,#e33a2f);color:#fff;font:700 15px/1.1 system-ui,sans-serif;box-shadow:0 8px 28px #0005;align-items:center;gap:10px;cursor:pointer}
  #cfmiBotLauncher .bot-android{width:25px;height:25px;display:inline-grid;place-items:center;background:#fff;color:#b51e25;border-radius:50%;font-size:17px}
  .cfmi-bot-answer-dialog[hidden]{display:none!important}
  html body .cfmi-bot-answer-dialog{position:fixed!important;inset:0!important;z-index:2147483002!important;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(8,12,20,.72);backdrop-filter:blur(3px);border:0;box-sizing:border-box}
  html body .cfmi-bot-answer-dialog.is-open{display:flex!important}
  .cfmi-bot-answer-content{width:min(560px,calc(100vw - 36px));max-height:min(78vh,720px);overflow:auto;border-radius:18px;background:var(--card,#fff);color:var(--text,#222);box-shadow:0 20px 70px #0007;padding:24px 22px 22px}
  .cfmi-bot-answer-content{position:relative;padding:24px 22px 22px}
  .cfmi-bot-answer-content h3{margin:0 44px 14px 0;color:#b52026;font-size:19px;line-height:1.3}
  .cfmi-bot-answer-text{font-size:14px;line-height:1.7;white-space:pre-wrap}
  .cfmi-bot-answer-close{position:absolute;right:13px;top:12px;width:34px;height:34px;border:0;border-radius:50%;background:#eee;color:#222;font-size:24px;cursor:pointer}
  html body #cfmiBotPanel{position:fixed;right:22px;bottom:84px;z-index:2147483001;width:min(410px,calc(100vw - 24px));height:min(650px,calc(100dvh - 112px));background:var(--card,#fff);color:var(--text,#222);border:1px solid #d6d6d6;border-radius:18px;box-shadow:0 18px 60px #0005;display:none;overflow:hidden;font-family:system-ui,sans-serif}
  #cfmiBotPanel.open{display:flex;flex-direction:column}
  .cfmi-bot-head{background:linear-gradient(120deg,#8f171d,#d92f2b);color:white;padding:15px 16px;display:flex;align-items:center;gap:11px}
  .cfmi-bot-avatar{width:42px;height:42px;border-radius:13px;background:#fff;color:#b21e24;display:grid;place-items:center;font-size:25px}
  .cfmi-bot-head strong{display:block;font-size:16px}.cfmi-bot-head small{opacity:.88}.cfmi-bot-close{margin-left:auto;border:0;background:#ffffff24;color:#fff;border-radius:9px;font-size:23px;width:34px;height:34px;cursor:pointer}
  .cfmi-bot-body{padding:14px;overflow:auto;flex:1;background:var(--surface,#f7f7f7)}
  .cfmi-bot-welcome{background:var(--card,#fff);border:1px solid #e4e4e4;border-radius:13px;padding:12px;margin-bottom:12px;font-size:13px;line-height:1.5}
  .cfmi-bot-search{width:100%;padding:11px 12px;border:1px solid #c9c9c9;border-radius:11px;background:var(--card,#fff);color:inherit;font:inherit;box-sizing:border-box;margin-bottom:10px}
  .cfmi-bot-faq-heading{display:block!important;margin:4px 0 8px;padding:8px 10px;border-radius:8px;background:#272727;color:#ffe500!important;font:700 12px/1.4 system-ui,sans-serif;letter-spacing:.02em}
  html body #cfmiBotPanel .cfmi-bot-body{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain}
  html body #cfmiBotPanel .cfmi-bot-faq-heading{flex:0 0 auto!important;display:block!important}
  html body #cfmiBotPanel .cfmi-bot-questions{display:flex!important;flex:0 0 auto!important;flex-direction:column!important;align-items:stretch!important;gap:7px!important;min-height:120px!important;max-height:280px!important;height:auto!important;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain!important;padding:2px 3px 8px!important;box-sizing:border-box!important;visibility:visible!important;opacity:1!important;background:#f7f7f7!important}
  html body #cfmiBotPanel .cfmi-bot-faq-count{display:inline-block!important;margin-left:5px;padding:2px 7px;border-radius:20px;background:#ffe500;color:#171717!important;font-size:10px!important;white-space:nowrap}
  html body #cfmiBotPanel .cfmi-bot-question{display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;flex:0 0 auto!important;width:100%!important;height:auto!important;min-height:42px!important;min-height:38px!important;box-sizing:border-box!important;text-align:left!important;border:1px solid #c9c9c9!important;border-radius:10px!important;padding:10px 12px!important;background:#fff!important;color:#202020!important;font:600 13px/1.4 system-ui,sans-serif!important;cursor:pointer!important;white-space:normal!important;text-align:left!important}
  html body #cfmiBotPanel .cfmi-bot-question:hover{background:#fff8cc!important;border-color:#c5a900!important}
  .cfmi-bot-answer{margin-top:12px;padding:13px;border-radius:12px;background:var(--card,#fff);border-left:4px solid #c72b2b;font-size:13px;line-height:1.55;white-space:pre-wrap}
  .cfmi-bot-answer strong{display:block;margin-bottom:5px;color:#b52026}
  .cfmi-bot-foot{padding:12px;border-top:1px solid #ddd;background:var(--card,#fff);display:grid;gap:8px}
  .cfmi-bot-support{display:flex;justify-content:center;align-items:center;gap:8px;text-decoration:none;background:#168b51;color:white;padding:12px;border-radius:11px;font-weight:750;font-size:13px}
  .cfmi-bot-note{font-size:11px;color:var(--muted,#666);text-align:center;line-height:1.4}
  .cfmi-bot-problem{display:grid;gap:7px}.cfmi-bot-problem input,.cfmi-bot-problem textarea{width:100%;box-sizing:border-box;border:1px solid #ccc;border-radius:9px;padding:9px;background:var(--card,#fff);color:inherit;font:13px system-ui}.cfmi-bot-problem textarea{min-height:65px;resize:vertical}.cfmi-bot-problem label{font-size:12px;font-weight:650}
  .cfmi-bot-send{display:block!important;text-align:center!important;text-decoration:none!important;border:0;border-radius:9px;background:#168b51;color:#fff!important;padding:12px 10px;font-weight:700;cursor:pointer;box-sizing:border-box;width:100%}
  @media(max-width:520px){#cfmiBotLauncher{right:13px;bottom:14px;padding:11px 14px}#cfmiBotPanel{right:8px;bottom:70px;width:calc(100vw - 16px);height:min(690px,calc(100dvh - 82px))}}
  `;
  const style=document.createElement('style'); style.textContent=css; document.head.appendChild(style);
  const launcher=document.getElementById('cfmiBotLauncher') || document.createElement('button');
  launcher.id='cfmiBotLauncher'; launcher.type='button'; launcher.setAttribute('aria-label','Open CFMI Bot help');
  launcher.innerHTML='<span class="bot-android" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" role="img" aria-label="Android robot"><path fill="#168b51" d="M7.2 4.1 5.8 1.8a.55.55 0 0 1 .95-.56l1.48 2.4a8.1 8.1 0 0 1 7.54 0l1.48-2.4a.55.55 0 1 1 .95.56l-1.4 2.3A7.4 7.4 0 0 1 20 10H4a7.4 7.4 0 0 1 3.2-5.9ZM8 7.1a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Zm8 0a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6ZM4 11h16v6.2a2 2 0 0 1-2 2h-.8v2a.8.8 0 0 1-1.6 0v-2H8.4v2a.8.8 0 0 1-1.6 0v-2H6a2 2 0 0 1-2-2V11Z"/></svg></span><span>CFMI Bot</span>';
  const panel=document.createElement('section'); panel.id='cfmiBotPanel'; panel.setAttribute('aria-label','CFMI Bot help assistant'); panel.setAttribute('aria-modal','false');
  panel.innerHTML=`<header class="cfmi-bot-head"><div class="cfmi-bot-avatar" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path fill="#168b51" d="M7.2 4.1 5.8 1.8a.55.55 0 0 1 .95-.56l1.48 2.4a8.1 8.1 0 0 1 7.54 0l1.48-2.4a.55.55 0 1 1 .95.56l-1.4 2.3A7.4 7.4 0 0 1 20 10H4a7.4 7.4 0 0 1 3.2-5.9ZM8 7.1a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Zm8 0a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6ZM4 11h16v6.2a2 2 0 0 1-2 2h-.8v2a.8.8 0 0 1-1.6 0v-2H8.4v2a.8.8 0 0 1-1.6 0v-2H6a2 2 0 0 1-2-2V11Z"/></svg></div><div><strong>CFMI Bot</strong><small>Bible App Help & Support</small></div><button class="cfmi-bot-close" type="button" aria-label="Close CFMI Bot">×</button></header>
  <div class="cfmi-bot-body"><div class="cfmi-bot-welcome"><strong>Welcome to CFMI Bot!</strong><br>Search the help topics or choose a question. Answers include practical tips for using the app smoothly. For suggestions or problems, use Feedback to the Developer below.</div><input class="cfmi-bot-search" type="search" placeholder="Search help topics…" aria-label="Search help topics"><div class="cfmi-bot-faq-heading">Frequently Asked Questions <span class="cfmi-bot-faq-count" aria-live="polite">63 topics</span> — select a question to view its answer</div><div class="cfmi-bot-questions" role="list" aria-label="Frequently asked questions"></div></div>
  <div class="cfmi-bot-answer-dialog" role="dialog" aria-modal="true" aria-labelledby="cfmiBotAnswerTitle" hidden><div class="cfmi-bot-answer-content"><button type="button" class="cfmi-bot-answer-close" aria-label="Close answer">×</button><h3 id="cfmiBotAnswerTitle"></h3><div class="cfmi-bot-answer-text"></div></div></div>
  <footer class="cfmi-bot-foot"><div class="cfmi-bot-note">Need help beyond these FAQs? Send feedback or a bug report directly to the developer on WhatsApp. Your message opens in WhatsApp for you to review and send.</div><div class="cfmi-bot-problem"><label for="cfmiBotProblem">Feedback to the Developer</label><textarea id="cfmiBotProblem" placeholder="Describe your suggestion, question or software problem…"></textarea></div><a class="cfmi-bot-send" id="cfmiBotSendFeedback" href="https://wa.me/263772479159" target="_blank" rel="noopener noreferrer">Send Feedback to Developer on WhatsApp</a></footer>`;
  // Keep the launcher outside <main> so desktop overflow/transform/stacking
  // contexts cannot clip or hide this fixed-position control.
  if (launcher.parentElement !== document.body) document.body.append(launcher);
  document.body.append(panel);
  const answerDialog=panel.querySelector('.cfmi-bot-answer-dialog');
  document.body.append(answerDialog);
  const list=panel.querySelector('.cfmi-bot-questions'), search=panel.querySelector('.cfmi-bot-search');
  const answerTitle=answerDialog.querySelector('#cfmiBotAnswerTitle');
  const answerText=answerDialog.querySelector('.cfmi-bot-answer-text');
  if(!list||!search||!answerTitle||!answerText){
    console.error('CFMI Bot: required FAQ interface elements are missing.');
    return;
  }
  function playAnswerSound(){
    try{
      const AudioCtx=window.AudioContext||window.webkitAudioContext;
      if(!AudioCtx)return;
      const ctx=new AudioCtx(), osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.type='sine'; osc.frequency.setValueAtTime(740,ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980,ctx.currentTime+0.09);
      gain.gain.setValueAtTime(0.0001,ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.18);
      osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+0.19);
      osc.onended=()=>ctx.close();
    }catch(_){}
  }
  function showAnswer(item){
    answerTitle.textContent=item.q;
    answerText.textContent=item.a;
    answerDialog.hidden=false;
    answerDialog.classList.add('is-open');
    document.body.classList.add('cfmi-bot-answer-open');
    playAnswerSound();
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function render(query=''){
    const q=String(query||'').trim().toLocaleLowerCase();
    const found=faqs.filter(f=>{
      const question=String(f?.q||'').toLocaleLowerCase();
      const answer=String(f?.a||'').toLocaleLowerCase();
      const tags=Array.isArray(f?.tags)?f.tags:[];
      return !q||question.includes(q)||answer.includes(q)||tags.some(t=>String(t).toLocaleLowerCase().includes(q));
    });
    list.replaceChildren();
    const count=panel.querySelector('.cfmi-bot-faq-count');
    if(count)count.textContent=found.length+' topics';
    if(!found.length){
      const p=document.createElement('p');p.className='cfmi-bot-note';p.textContent='No matching help topic. Try another word or contact personalised support.';
      p.style.cssText='display:block!important;visibility:visible!important;color:#202020!important;background:#fff;padding:12px;border:1px solid #ccc;border-radius:9px;margin:0';
      list.appendChild(p);return;
    }
    found.forEach(item=>{
      const b=document.createElement('button');
      b.type='button';b.className='cfmi-bot-question';
      b.setAttribute('aria-label','Show answer: '+item.q);
      b.textContent=item.q;
      b.style.setProperty('display','block','important');
      b.style.setProperty('visibility','visible','important');
      b.style.setProperty('opacity','1','important');
      b.style.setProperty('width','100%','important');
      b.style.setProperty('min-height','42px','important');
      b.style.setProperty('height','auto','important');
      b.style.setProperty('flex','0 0 auto','important');
      b.style.setProperty('background','#ffffff','important');
      b.style.setProperty('color','#202020','important');
      b.style.setProperty('text-align','left','important');
      b.style.setProperty('white-space','normal','important');
      b.addEventListener('click',()=>showAnswer(item));
      list.appendChild(b);
    });
  }
  function openPanel(){panel.classList.add('open');launcher.setAttribute('aria-expanded','true');search.focus();}
  function closePanel(){panel.classList.remove('open');launcher.setAttribute('aria-expanded','false');}
  function whatsappUrl(message){return 'https://wa.me/'+SUPPORT_NUMBER+'?text='+encodeURIComponent(message);}
  function supportMessage(){const problem=panel.querySelector('#cfmiBotProblem').value.trim();return `Hello ${SUPPORT_NAME}, I would like to send feedback about the CFMI Offline Bible app.\n\n${problem||'I would like personalised assistance using the Bible app.'}\n\nPlease assist me.\nApp: CFMI Offline Bible`; }
  launcher.addEventListener('click',()=>panel.classList.contains('open')?closePanel():openPanel());
  panel.querySelector('.cfmi-bot-close').addEventListener('click',closePanel);
  function closeAnswer(){
    answerDialog.classList.remove('is-open');
    answerDialog.hidden=true;
    document.body.classList.remove('cfmi-bot-answer-open');
  }
  const answerCloseButton=answerDialog.querySelector('.cfmi-bot-answer-close');
  if(answerCloseButton) answerCloseButton.addEventListener('click',closeAnswer);
  answerDialog.addEventListener('click',event=>{if(event.target===answerDialog)closeAnswer();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!answerDialog.hidden)closeAnswer();});
  search.addEventListener('input',()=>render(search.value));
  panel.querySelector('.cfmi-bot-send').addEventListener('click',event=>{
    const anchor=event.currentTarget;
    const message=supportMessage();
    anchor.href='https://wa.me/263772479159?text='+encodeURIComponent(message);
    anchor.target='_blank';
    anchor.rel='noopener noreferrer';
    // Let the browser follow the real anchor from the user's direct click.
  });
  render('');
  // Re-apply visibility after the panel is attached to the document.
  list.style.setProperty('display','flex','important');
  list.style.setProperty('flex-direction','column','important');
  list.style.setProperty('gap','7px','important');
  // Defensive second render after insertion: protects against late layout/style changes.
  window.setTimeout(()=>{if(!list.childElementCount)render(search.value||'');},250);
})();
