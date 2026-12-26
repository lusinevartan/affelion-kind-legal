# Affelion Halo: quick iPhone test (about 20 minutes, then 5 minutes a day for two days)

Use the TestFlight build made with `--profile testflight`. Purchases in TestFlight are free (Apple's
test environment, your own Apple ID). The full version of this test is `DEVICE-TEST-DETAILED.md`.

**Before you start:** note the build number (TestFlight, under the app name), your iPhone model and
iOS version. Turn on Screen Recording in Control Center. Delete any older copy of the app.

## A. First run: intro, free first scan, paywall

The first scan is free, so you see your own color before the paywall. Everything else is Pro. In
TestFlight you are never charged.

| # | Do this | You should see | Pass |
|---|---|---|---|
| 1 | Open the app and swipe the 3 intro pages ("What color is your heartbeat?", "Face. Fingertip. Voice.", "Breathe. Watch it shift.") | Text is easy to read over the moving color. Last button says **Find my color** | [ ] |
| 2 | Tap **Find my color**, allow **camera** and **microphone** | The scan starts right away: the oval and "Frame your face". No paywall | [ ] |
| 3 | Cover the front camera with your hand for about 25 seconds | "We could not see your face" with **Try again** and **Stop**. Not a black screen, not stuck | [ ] |
| 4 | Tap **Try again**, face the camera until the bar moves on, then cover the **back camera and flash** with one fingertip and **lift it off halfway** | Guidance to cover the camera, then "Let's try that again" with **Try again**. No portrait | [ ] |
| 5 | Tap **Try again**, keep the fingertip still about 40 seconds, then say a few words | A BPM number and waveform, then "Listening", then your portrait. Four soft taps on reveal | [ ] |
| 6 | Wait 2 seconds on the portrait | The paywall slides up: **Start your free week.**, $69.99 a year with "7 days free, then…", $12.99 per month, a **Today / Day 5 / Day 7** timeline, **Restore Purchases**, **Terms of Use**, **Privacy Policy** and **Not now** | [ ] |
| 7 | Tap **Monthly**, then **Annual** again | The timeline hides for Monthly and comes back for Annual | [ ] |
| 8 | Tap **Not now**, then tap **Save**, **Share my color** and **See the full breakdown** in turn (tap **Not now** each time) | You are back on the portrait; each of the three opens the paywall | [ ] |
| 9 | Tap **← Home** | Your color, "1 of 3 scans to unlock your usual numbers", main button **See plans**. **Practice** and **History** open the paywall | [ ] |
| 10 | Close the app fully and open it again | Home, not the intro or the scan | [ ] |
| 11 | Open the portrait → **See the full breakdown** → keep **Annual** → **Start my free week** → confirm with your Apple ID | The full breakdown opens. Then "Want a reminder?" Tap **Remind me**, then **Allow** on the iPhone prompt | [ ] |
| 12 | Back on the portrait, tap **Share my color** | A 9:16 card that says "My color today" at the top and **Affelion Halo** at the bottom | [ ] |
| 13 | Home → **Check in today** or **New scan** | A second scan starts (Pro). Settings shows **Pro · Annual** | [ ] |
| 14 | Settings → turn on **Daily check-in reminder** | The switch stays on (notifications were allowed in step 11) | [ ] |

TestFlight squeezes the free week into minutes, so the day-5 reminder cannot be seen there. It is
scheduled only when there are more than two days left in a real trial.

## B. Restore, cancel and the other plans

While Pro is active the buy button reads "You already have Pro", so each purchase waits for the
one before it to end. TestFlight runs subscriptions on a fast clock (renewals come about once a
day instead of once a year), so section B is spread over two or three days, about 5 minutes each.

| # | Do this | You should see | Pass |
|---|---|---|---|
| 15 | Delete the app, reinstall from TestFlight, swipe the intro, tap **Find my color**, then **Stop** → **Stop**. On Home: **Settings → Restore Purchases** | "Restored" and "Pro is active." | [ ] |
| 16 | Settings → **Manage or cancel** → **Cancel Free Trial** | The app still shows Pro until the trial ends | [ ] |
| 17 | Next day, open the app, then tap **History** | Home with your portraits. **History** still lists them (no trends). Main button says **See plans**, bottom line says **Pro is needed for new scans** | [ ] |
| 18 | Tap **See plans** → **Monthly** → **Continue** → confirm | Pro unlocks. Settings shows **Pro · Monthly** | [ ] |
| 19 | Settings → **Manage or cancel** → **Cancel Subscription**. Next day, open the app | **See plans** again | [ ] |
| 20 | **See plans** → **Prefer to pay once?** → **Lifetime** → **Continue** → confirm | Pro unlocks. Settings shows **Lifetime access. Nothing renews.** | [ ] |
| 21 | Delete, reinstall, then **Settings → Restore Purchases** | "Restored" and "Pro is active." Lifetime is back | [ ] |
| 22 | Turn on Airplane Mode, open **Settings → See plans**  | "We could not load prices" with **Try again**, no crash. Turn it off, tap Try again, prices appear | [ ] |

## C. Permissions

| # | Do this | You should see | Pass |
|---|---|---|---|
| 23 | With Pro active: iPhone Settings → Affelion Halo → turn **Camera** off, open the app, tap the scan button | "Camera access is needed" with **Open Settings**, which opens the right page | [ ] |

## If something fails

1. Stop the screen recording.
2. In the app: **Settings → Debug → Share report** (or the **Debug** link on the scan screen), and share it to Notes or Messages.
3. Send Claude: the step number, what you saw, the debug report, the recording, and your iPhone model, iOS version and build number.

## Results

| Device | iOS | Build | Failed steps | Notes |
|---|---|---|---|---|
| | | | | |
