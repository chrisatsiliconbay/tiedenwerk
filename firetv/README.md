# Family Board for Fire TV

A thin Android app that shows the family board (this fork's Tiedenwerk web app)
full screen on the living room Fire TV Cube, and can also be the Fire TV
screensaver. It is a WebView wrapper: all features live in the web app.

- Package: `com.siliconbay.familyboard`
- Board address: `http://192.168.1.240:3001` by default. Change it on the TV
  (press **Menu** ☰ on the remote), over adb (below), or at build time
  (`BOARD_URL`, or the "Run workflow" input in GitHub Actions).
- Pairing/login happens once in the app; the screensaver shares it.

## What the app does

- Opens the board full screen, keeps the TV awake while it is open (can be
  turned off in settings), hides system bars.
- If the board can't be reached, shows the address and retries every 15 seconds.
- Recovers if the WebView renderer crashes, and reloads once a night (3:30 AM)
  to keep memory in check.
- Remote: D-pad and OK go to the page, **Back** goes back a page or leaves the
  app, **Menu** opens settings (address, keep awake, screensaver mode).
- Screensaver (`BoardDreamService`): opens the board and switches on the
  board's own photo screensaver (clock, photos, next events). Turn that off in
  settings to show the plain board instead. The picture moves a few pixels
  every 3 minutes against burn-in. Any button ends it.

## Build

GitHub Actions builds it (`.github/workflows/firetv.yml`):

- Every push or pull request that touches `firetv/` builds the APK and keeps it
  as an artifact on the workflow run (`family-board-firetv`).
- A tag `firetv-v<version>` (for example `firetv-v0.1.0`) also publishes the
  APK on a GitHub Release. Easiest from the browser: Releases > Draft a new
  release > "Choose a tag", type `firetv-v0.1.0`, "Create new tag on publish",
  target `main`, then Publish. The build attaches `family-board-firetv.apk`
  to that release a few minutes later. Pushing the tag with git works too.

Actions must be turned on for the fork first: on GitHub, open the repository's
**Actions** tab and press "I understand my workflows, go ahead and enable them".

Local build (needs JDK 17+ and the Android SDK): `cd firetv && gradle assembleRelease`.

### Signing key (do once, before the first real install)

Android only installs an update over an existing app when both are signed by
the same key. Without the secrets below each build is signed with a throwaway
debug key, so each update needs an uninstall first (which also signs the
board out).

On the PC (keytool comes with any JDK or Android Studio):

```powershell
keytool -genkeypair -v -keystore familyboard.jks -alias familyboard -keyalg RSA -keysize 2048 -validity 10000
[Convert]::ToBase64String([IO.File]::ReadAllBytes("familyboard.jks")) | Set-Clipboard
```

Then in GitHub, Settings > Secrets and variables > Actions, add:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | the clipboard from the second command |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password you chose |
| `ANDROID_KEY_ALIAS` | `familyboard` |
| `ANDROID_KEY_PASSWORD` | the key password (same as the keystore one if you pressed Enter) |

Keep `familyboard.jks` somewhere safe and out of git.

## Install on the Fire TV Cube

1. On the TV: Settings > My Fire TV > About, select the device name 7 times to
   unlock Developer options. Then in Developer options turn on
   **Apps from Unknown Sources** (or allow it for Downloader) and
   **ADB debugging** (needed for the screensaver step).
2. Install **Downloader** from the Amazon Appstore.
3. In Downloader, enter
   `https://github.com/chrisatsiliconbay/tiedenwerk/releases/latest/download/family-board-firetv.apk`
   (a short link from any URL shortener saves typing), then Install.
4. Open **Family Board** from Your Apps. Pair or sign in to the board once.
5. The TV is on the IoT network, so OPNsense must allow it to reach
   `192.168.1.240:3001` (Phase 3, step 6 of `docs/BUILD_PLAN.md`).

Set the address without the remote, from a PC with adb:

```sh
adb connect <tv-ip>:5555
adb shell am start -n com.siliconbay.familyboard/.MainActivity --es board_url http://192.168.1.240:3001
```

## Make it the Fire TV screensaver

Fire OS has no menu for third-party screensavers, so set it once over adb from
a PC that can reach the TV (on the IoT network, allow the PC to reach the TV's
port 5555). Accept the "Allow USB debugging" prompt on the TV the first time.

```sh
adb connect <tv-ip>:5555
# note Amazon's screensaver first, to be able to switch back later:
adb shell settings get secure screensaver_components
adb shell settings put secure screensaver_components com.siliconbay.familyboard/.BoardDreamService
adb shell settings put secure screensaver_enabled 1
# check it took:
adb shell settings get secure screensaver_components
```

Then pick when it starts in Settings > Display & Sounds > Screensaver >
Start Time. To go back to Amazon's screensaver, put back the value you
noted with the same `settings put secure screensaver_components` command.

A Fire OS update can reset the screensaver to Amazon's; if so, run the
`screensaver_components` command again. When finished, you can turn ADB
debugging back off.

## Keeping upstream merges easy

Everything for the TV app lives in `firetv/` and `.github/workflows/firetv.yml`;
nothing in the web app changed. The screensaver only uses the web app's
existing `tiedenwerk:preview-screensaver` window event.
