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
| Server certificates are verified; self-signed ones can be allowed per server | this fork |
| APK built by GitHub Actions | m2teusz, this fork |

## Install

1. Download the APK from the [latest release](https://github.com/tolnai/frigate-viewer/releases/latest).
2. Open it on your phone and allow installation from this source.

You need a 64-bit ARM device (arm64-v8a) with Android 6 or newer. To get updates automatically, add this repository to [Obtainium](https://github.com/ImranR98/Obtainium).

### Self-signed certificates

The original app accepts any HTTPS certificate. This fork does not. If your server uses a self-signed certificate (Frigate does this by default on port 8971), turn on **Settings → Server → Allow self-signed certificate**.

## Known limitations

- Live view refreshes a still image. There is no RTSP live view yet.
- With Frigate login, a self-signed certificate or a client certificate, event clips are downloaded before playback instead of being streamed.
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

*This is an unofficial app. It is not affiliated with the Frigate project.*
