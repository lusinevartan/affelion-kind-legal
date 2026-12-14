# Affelion Halo: what is the latest version

This file is the one place that says which version of each file is current. When something new is made, the old one moves to the archive and this file is updated in the same step.

Last updated: December 14, 2026. The Drive folders were made empty on December 14. The files listed below were sent to Lusine in chat but still need to be copied into Drive.

## How files are named

`<name>_v<number>_<date>.<ext>`, for example `reel-app-only_v1_2026-12-06.mp4`. A higher number is newer. The date is the day it was made.

`_PRIVATE` in a name means it contains Lusine's personal photos or video. Never post those files to a public place, including this repo.

`_old-name-Aura` means it was made before the app was renamed to Affelion Halo on November 20, 2026. Do not use those files for anything public.

## Where the files live

The media files are too large for this repo, and the repo is public, so they are stored outside it in Lusine's private Google Drive folder **Affelion Halo library** (https://drive.google.com/drive/folders/1DrLIlHz14SAU6h96eoKrPD5oBu6iZghS), with two subfolders:

1. **LATEST**: the current version of each file. There is only ever one version of each file here.
2. **archive**: every older version, kept in case it is needed again.

The fingerprint column is the start of each file's SHA-256 checksum. Use it to check that a copy is exactly the version listed here: run `shasum -a 256 <file>` on a Mac and compare the first 12 characters.

## LATEST

| File | What it is | Size | Fingerprint |
|---|---|---|---|
| `reel-app-only_v1_2026-12-06.mp4` | 26-second app-only promo with Sasha. 1080x1920, silent, so add a sound in Instagram. | 14 MB | `9e5074b228e8` |
| `reel-i-made-an-app-again_v1_2026-12-06_PRIVATE.mp4` | 33-second "I made an app. Again." story reel. It includes Lusine's photos. | 13 MB | `39dcbc749b1a` |
| `app-store-upload-kit_v2_2026-11-20.zip` | App Store and Google Play screenshots, ready to upload. | 25 MB | `3a12e7f3df89` |
| `selling-assets_v1_2026-11-20.zip` | App previews, the 15-second reel, header and search videos, event card, and static art. | 127 MB | `ebb6506483f9` |
| `raw-app-screens_v2_2026-11-20.zip` | Unframed app screens for design work. | 88 MB | `49719d21bff5` |
| `investor-overview_v1_2026-11-20.pdf` | Investor overview deck. | 5 MB | `ca5fe824bdf9` |

## archive

| File | Replaced by |
|---|---|
| `app-store-upload-kit_v1_2026-11-19_old-name-Aura.zip` | `app-store-upload-kit_v2` |
| `raw-app-screens_v1_2026-11-19_old-name-Aura.zip` | `raw-app-screens_v2` |
| `family-store-kit_v1_2026-11-19_old-name-Aura.zip` | `app-store-upload-kit_v2` and `selling-assets_v1` |
| `handoff_v1_2026-11-19_old-name-Aura.zip` | This repo and `selling-assets_v1` |
| `aura-and-kind-kit_v1_2026-11-20_old-name-Aura.zip` | `selling-assets_v1` |
| `reel-kit-i-have-a-color_v3_2026-11-19.zip` | `reel-app-only_v1` |
| `reel-i-have-a-color_v1_2026-11-19.mp4` and `_v2` | `reel-kit-i-have-a-color_v3`, then `reel-app-only_v1` |
| `reel-deadpan_v1_2026-11-19.mp4` and `_v2` | Early test, not used |
| `reel-heartbeat_v1_2026-11-19.mp4` | Early test, not used |
| `reel-opinions_v1_2026-11-19.mp4` | Early test, not used |
| `reel-first-test_v0_2026-11-19.mp4` | Early test, not used |
| `reel-coming-soon-original_2026-11-19_PRIVATE.mp4` | Lusine's original coming-soon video, the source for `reel-i-made-an-app-again_v1` |

## Source code for the videos

The code that renders the two newest reels is in `video-source/` in this folder, so either one can be rebuilt or edited later. The photos and app frames they use are not in the repo.

1. `video-source/app-only/`: `reel.html` draws every frame, and `render.mjs` records it to MP4. Serve the folder that holds `reel.html` and its `assets/` folder with `node serve.mjs <folder> 8100`, then run `node render.mjs http://localhost:8100/reel.html out.mp4`. `capsasha.mjs` records the Sasha chat screens from the web build of the app.
2. `video-source/i-made-an-app-again/build.py`: run `python3 build.py <work folder> <family sheet png> <app icon png> <app preview mp4>`. The work folder needs a `src/` folder with the personal photos.

## When something new is made

1. Give the new file the next version number.
2. Put it in LATEST and move the old one to the archive.
3. Update the tables above, with its fingerprint, and commit this file.
