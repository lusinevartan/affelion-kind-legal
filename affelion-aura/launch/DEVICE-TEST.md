# Affelion Halo: quick iPhone test (about 20 minutes, then 5 minutes a day for two days)

Use the TestFlight build made with `--profile testflight`. Purchases in TestFlight are free (Apple's
test environment, your own Apple ID). The full version of this test is `DEVICE-TEST-DETAILED.md`.

**Before you start:** note the build number (TestFlight, under the app name), your iPhone model and
iOS version. Turn on Screen Recording in Control Center. Delete any older copy of the app.

## A. First run: intro, paywall, first check-in

Affelion Halo is pay first: the paywall comes right after the intro, before any scan. In TestFlight
you are never charged.

| # | Do this | You should see | Pass |
|---|---|---|---|
| 1 | Open the app and swipe the 3 intro pages ("What color is your heartbeat?", "Face. Fingertip. Voice.", "Breathe. Watch it shift.") | Text is easy to read over the moving color. Last button says **Get started** | [ ] |
| 2 | Tap **Get started** | The paywall: **Start your free week.**, $69.99 a year with "7 days free, then…", $12.99 per month, **Restore Purchases**, **Terms of Use**, **Privacy Policy**. No close button, and swiping down does nothing | [ ] |
| 3 | Close the app fully (swipe it away), then open it again | It opens on the paywall, not the intro | [ ] |
| 4 | Keep **Annual** selected → **Start my free week** → confirm with your Apple ID | Home opens with **See how you are.** and **Begin scan**. Settings shows **Pro · Annual** | [ ] |
| 5 | Tap **Begin scan**, allow **camera** and **microphone** | The oval and "Frame your face" | [ ] |
| 6 | Face the camera until the bar moves on, then cover the **back camera and flash** with one fingertip, and **lift it off halfway** | Guidance to cover the camera, then "Let's try that again" with **Try again**. No portrait | [ ] |
| 7 | Tap **Try again**, keep the fingertip still about 40 seconds, then say a few words | A BPM number and waveform, then "Listening", then a portrait in about a minute. Four soft taps on reveal. No paywall | [ ] |
| 8 | Tap a number on the portrait, then **Share my color** | An explanation of that color; then a 9:16 card with "Affelion Halo" in the share sheet | [ ] |
| 9 | Tap **See the full breakdown** | It opens right away, with no paywall | [ ] |

## B. Restore, cancel and the other plans

While Pro is active the buy button reads "You already have Pro", so each purchase waits for the
one before it to end. TestFlight runs subscriptions on a fast clock (renewals come about once a
day instead of once a year), so section B is spread over two or three days, about 5 minutes each.

| # | Do this | You should see | Pass |
|---|---|---|---|
| 10 | Delete the app, reinstall from TestFlight, swipe the intro, then on the paywall tap **Restore Purchases** | "Restored" and "Pro is active.", then Home | [ ] |
| 11 | Settings → **Manage or cancel** → **Cancel Free Trial** | The app still shows Pro until the trial ends | [ ] |
| 12 | Next day, open the app | Home with your portraits. Main button says **See plans**, bottom line says **Pro is needed for new scans** | [ ] |
| 13 | Tap **See plans** → **Monthly** → **Continue** → confirm | Pro unlocks. Settings shows **Pro · Monthly** | [ ] |
| 14 | Settings → **Manage or cancel** → **Cancel Subscription**. Next day, open the app | **See plans** again | [ ] |
| 15 | **See plans** → **Prefer to pay once?** → **Lifetime** → **Continue** → confirm | Pro unlocks. Settings shows **Lifetime access. Nothing renews.** | [ ] |
| 16 | Delete, reinstall, **Restore Purchases** on the paywall | "Restored" and "Pro is active." Lifetime is back | [ ] |
| 17 | Turn on Airplane Mode, open **Settings → See plans** (or a fresh install's paywall) | "We could not load prices" with **Try again**, no crash. Turn it off, tap Try again, prices appear | [ ] |

## C. Permissions

| # | Do this | You should see | Pass |
|---|---|---|---|
| 18 | With Pro active: iPhone Settings → Affelion Halo → turn **Camera** off, open the app, tap the scan button | "Camera access is needed" with **Open Settings**, which opens the right page | [ ] |

## If something fails

1. Stop the screen recording.
2. In the app: **Settings → Debug → Share report** (or the **Debug** link on the scan screen), and share it to Notes or Messages.
3. Send Claude: the step number, what you saw, the debug report, the recording, and your iPhone model, iOS version and build number.

## Results

| Device | iOS | Build | Failed steps | Notes |
|---|---|---|---|---|
| | | | | |
