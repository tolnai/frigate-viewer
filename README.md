# Frigate Viewer CE

Android client for [Frigate NVR](https://frigate.video). Community fork of [sp-engineering/frigate-viewer](https://github.com/sp-engineering/frigate-viewer), which has received no public code changes since v14.3.0 (October 2024). The app installs next to the Play Store version.

## Changes compared to the original

| Feature | Author |
| --- | --- |
| No Firebase or Crashlytics, no Google services needed to build | [joshjryan](https://github.com/joshjryan/frigate-viewer) |
| Recent events strip on the camera list | joshjryan |
| Pinch zoom that keeps its position | joshjryan |
| Event playback streams the recording, with 5 minutes before and after the event, and shows the time | joshjryan |
| Failed requests are retried, with clearer error messages | joshjryan |
| Client certificates (mTLS), for example behind Cloudflare | [m2teusz](https://github.com/m2teusz/frigate-viewer) |
| Better dropdown dialogs and Frigate update check | m2teusz |
| Bounding boxes can be turned off | [thenatog](https://github.com/thenatog/frigate-viewer) |
| RTSP live view with sound, stream selection per camera | this fork |
| Recording history in the camera preview, by day, hour and camera | this fork |
| Image preview while dragging the player slider, larger player controls | this fork |
| Camera list views: Frigate camera groups and your own, with order, hidden cameras and columns | this fork |
| Other address and login on your home Wi-Fi | this fork |
| Hungarian translation, separate language, date and time format settings | this fork |
| Exports and timelapses menu | this fork |
| Home screen shortcuts to the live view of a camera | this fork |
| Logs work with Frigate 0.14 and newer | this fork |
| Server certificates are verified; self-signed ones can be allowed per server | this fork |
| APK built by GitHub Actions | m2teusz, this fork |

## Install

1. Download the APK from the [latest release](https://github.com/tolnai/frigate-viewer/releases/latest).
2. Open it on your phone and allow installation from this source.

You need a 64-bit ARM device (arm64-v8a) with Android 6 or newer. To get updates automatically, add this repository to [Obtainium](https://github.com/ImranR98/Obtainium).

### Server address

You can paste the whole address from your browser in the **Host** field. Port 5000 of Frigate uses `http`, port 8971 uses `https` and Frigate login.

### Local network

Turn on **Settings → Server → Use other settings at home** to use another address, for example without login, on the Wi-Fi networks you list. Android gives the name of the Wi-Fi only to apps with location permission, and only while location is turned on. Without it the app always uses the main address.

### RTSP live view

1. Configure [go2rtc streams](https://docs.frigate.video/configuration/live) in Frigate, and make port 8554 reachable from your phone.
2. Turn on **Settings → Server → RTSP camera preview**.
3. Set **Settings → Cameras → Action when pressed** to **Camera preview**, then tap a camera.

The app reads the cameras and their streams from Frigate. If a camera has more streams (for example `garden` and `garden_sub`), tap the stream name in the preview to switch. Sound is off until you tap the speaker. Refreshed images are shown until the video starts, or when the stream is not available. The video starts with the next keyframe: if that takes long, set a shorter keyframe (I-frame) interval in the camera.

### Recording history

Tap the clock icon in the camera preview, then select a day and an hour. Hours with detected objects have an orange mark, hours with motion a gray one. Hours without recordings are disabled. Select **Live** to return to live view.

### Camera list views

The camera groups of Frigate appear as tabs above the camera list. Tap the pencil icon to set the order, the hidden cameras and the number of columns of the selected view. Tap **+** there to create your own view. These settings are stored on your phone and do not change Frigate.

### Home screen shortcuts

Tap the pin icon in the camera preview to add a shortcut to your home screen. It opens the live view of that camera.

### Self-signed certificates

The original app accepts any HTTPS certificate. This fork does not. If your server uses a self-signed certificate (Frigate does this by default on port 8971), turn on **Settings → Server → Allow self-signed certificate**.

## Known limitations

- RTSP is used only in the camera preview. The camera list refreshes still images.
- RTSP is not encrypted. Outside your home network, use it through a VPN.
- With Frigate login, a self-signed certificate or a client certificate, event clips are downloaded before playback instead of being streamed, and the recording history is not available.
- iOS code is inherited from the original and is not tested.

## Build

You need Node 18 or newer, JDK 17 or 21 and the Android SDK.

```sh
npm ci
npm test
cd android && ./gradlew assembleRelease
```

The APK is created in `android/app/build/outputs/apk/release/`. It is signed with the debug key, unless you set these Gradle properties: `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_STORE_PASSWORD`, `MYAPP_UPLOAD_KEY_ALIAS`, `MYAPP_UPLOAD_KEY_PASSWORD`.

### Release

Set the version with `npm version <x.y.z>`, then push the commit and the tag. GitHub Actions builds the APK and creates the release. To sign with your own key, set these repository secrets: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.

## License

[GPL-3.0](LICENSE), same as the original by SP engineering.

Icons: [Lucide](https://lucide.dev) (ISC), [Font Awesome Free](https://fontawesome.com) (CC BY 4.0), [Material Icons](https://fonts.google.com/icons) (Apache 2.0) and [Ant Design](https://ant.design) (MIT).

*This is an unofficial app. It is not affiliated with the Frigate project.*
