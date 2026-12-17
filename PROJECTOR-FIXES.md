# CFMI Offline Bible – Projector fixes

## Changes in this package

- Live verse navigation is now built from the exact Bible book, chapter and verse being published, rather than relying on whichever book/chapter is currently selected in the producer controls.
- Live navigation advances by one verse/slide per deliberate keyboard press. Browser/OS key auto-repeat is ignored so holding an arrow key cannot rapidly skip through verses.
- The projector setup instructions now explicitly require an extended desktop and distinguish the dedicated Live Screen window from the Controls/Preview workspace.
- Updated script/style query versions to prevent stale cached projector code from being reused.

## Correct physical projector setup (Windows)

1. Connect the projector to the laptop.
2. Press **Windows + P** and choose **Extend** (not Duplicate).
3. In CFMI, open **Live Projector → Open Live Screen**.
4. Move the separate **CFMI Live Projector** window to the projector display. Use **Move live screen to display** if display detection is available; otherwise drag the window manually.
5. Maximise the Live Screen window and click its **Full screen** control.
6. Keep the CFMI Controls/Preview window on the laptop. The congregation should see only the dedicated Live Screen window.

A browser application cannot override Windows display mode. If Windows is set to **Duplicate**, it mirrors the laptop desktop; choose **Extend** to show only the Live Screen on the projector.

## Navigation

- **Preview previous/next verse** changes Preview only.
- **Previous/Next LIVE verse** changes the congregation's Live output only.
- While the dedicated Live Screen is active, a single Right Arrow/Page Down advances one item; Left Arrow/Page Up goes back one item. Holding a key does not repeat navigation.
