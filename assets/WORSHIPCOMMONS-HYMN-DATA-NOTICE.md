# CFMI Offline Bible — Public-domain hymn import notice

CFMI v13.4.8 adds a one-click importer for the WorshipCommonsContent JSON catalogue. The importer downloads the catalogue only after a user action and imports up to 100 approved English entries whose individual catalogue licence is exactly `PD`. It does not import WorshipCommons `WC`, `CC-BY`, `CC-BY-SA`, `CC-BY-NC`, or other non-PD entries.

## Source
- Repository: https://github.com/ChurchApps/WorshipCommonsContent
- Catalogue JSON: https://raw.githubusercontent.com/ChurchApps/WorshipCommonsContent/main/catalog.json
- Per-song licensing index: https://github.com/ChurchApps/WorshipCommonsContent/blob/main/LICENSE.md
- Library guide: https://github.com/ChurchApps/WorshipCommonsContent/blob/main/LIBRARY.md

WorshipCommons defines `PD` as public domain / CC0, with words, music, and files free for every purpose. Some sources request attribution; the importer preserves catalogue writer/attribution fields and links back to each song folder where a path is available. The upstream project states its licence determinations are best-effort and that copyright laws vary by country. CFMI should review entries against local law before commercial redistribution or wider distribution.

## Import and offline use
1. Deploy CFMI v13.4.8.
2. Open the Offline Hymn & Worship Library while connected to the internet.
3. Click **Import free public-domain English hymns**.
4. The app filters, removes chord symbols while retaining verse/chorus labels, skips duplicates, and saves the lyrics to the local songbook.
5. The imported songs are then available offline on that browser/device.

If the in-app GitHub request is blocked by a browser/network policy, download the source `catalog.json` from the URL above and use **Import songbook JSON**. The app recognises the WorshipCommons catalogue format and applies the same PD-English filter.

## Shona songs
The selected WorshipCommons catalogue contains no Shona entries. No Shona lyrics are bundled or imported in this release. Another Zimbabwean site, Bhaibheri, offers Shona hymns for free reading, but describes the words as reproduced from church hymnals and does not provide an explicit open redistribution licence on its About page. CFMI should only import those texts after obtaining permission or confirming a separate public-domain/CC licence.
