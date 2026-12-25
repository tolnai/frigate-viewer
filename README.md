# Frigate Viewer CE

Android client for [Frigate NVR](https://frigate.video). Community fork of [sp-engineering/frigate-viewer](https://github.com/sp-engineering/frigate-viewer), which has received no public code changes since v14.3.0 (October 2024). The app installs next to the Play Store version. Only Android is supported.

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
| Login page of a proxy in front of Frigate (SSO) | this fork |
| Frigate icons and colors, compact settings that are saved immediately | this fork |
| Hungarian translation, separate language, date and time format settings | this fork |
| Exports and timelapses menu | this fork |
| Home screen shortcuts to the live view of a camera | this fork |
| Live view status, reconnection and an alarm when the picture stops; motion and sound notifications | this fork |
| Picture-in-picture for the live view and recordings | this fork |
| Live view of 2 to 4 cameras together, with their sound and alarms | this fork |
| Logs work with Frigate 0.14 and newer | this fork |
| Server certificates are verified; self-signed ones can be allowed per server | this fork |
| Event clips are streamed with every type of login and certificate | this fork |
| React Native 0.85 with the New Architecture (the original uses 0.73) | this fork |
| APK built by GitHub Actions | m2teusz, this fork |

## Install

1. Download the APK from the [latest release](https://github.com/tolnai/frigate-viewer/releases/latest).
2. Open it on your phone and allow installation from this source.

You need a 64-bit ARM device (arm64-v8a) with Android 7 or newer. To get updates automatically, add this repository to [Obtainium](https://github.com/ImranR98/Obtainium).

The version numbers of this fork are independent of the Play Store version. Version 15.0.0 follows 14.4.0, the first release of the fork.

### Server address

You can paste the whole address from your browser in the **Host** field. Port 5000 of Frigate uses `http`, port 8971 uses `https` and Frigate login.

### Local network

Turn on **Settings → Server → Use other settings at home** to use another address, for example without login, on the Wi-Fi networks you list. Android gives the name of the Wi-Fi only to apps with location permission, and only while location is turned on. Without it the app always uses the main address.

### Public address with a login page (SSO)

If a proxy in front of Frigate has its own login page (for example Authelia, Authentik, Keycloak or Pocket ID behind Caddy, nginx or Traefik), select **Type of authorization → Login page (SSO)**. The app opens the page when a login is needed, and keeps the session. With **Use other settings at home** you can use it only for the public address. If your proxy asks for a user name and password in a browser dialog (Caddy `basic_auth`), select **BasicAuth** instead.

Example for Caddy and Authelia:

```caddyfile
cam.example.com {
	forward_auth authelia:9091 {
		uri /api/authz/forward-auth
		copy_headers Remote-User Remote-Groups
	}
	reverse_proxy https://frigate:8971 {
		header_up X-Proxy-Secret {env.FRIGATE_PROXY_SECRET}
		transport http {
			tls_insecure_skip_verify
		}
	}
}
```

```yaml
# Frigate config
auth:
  enabled: false
proxy:
  auth_secret: <the same long random text>
  header_map:
    user: remote-user
  default_role: viewer
```

- Send the proxy to port **8971**. Port 5000 gives admin rights to everyone who can reach it. Never open the ports 5000, 1984 and 8554 to the internet.
- Google does not allow login in embedded browsers, so "Sign in with Google" does not work in the app. Passkeys may not work either.
- RTSP needs its own port, so it is usually not available on a public address. Turn on **Only on the local network**; elsewhere the app shows refreshed images. The recording history works everywhere.

### RTSP live view

1. Configure [go2rtc streams](https://docs.frigate.video/configuration/live) in Frigate, and make port 8554 reachable from your phone.
2. Turn on **Settings → Server → RTSP camera preview**.
3. Set **Settings → Cameras → Action when pressed** to **Camera preview**, then tap a camera.

The app reads the cameras and their streams from Frigate. If a camera has more streams (for example `garden` and `garden_sub`), tap the stream name in the preview to switch. Sound is off until you tap the speaker. Refreshed images are shown until the video starts, or when the stream is not available. The video starts with the next keyframe: if that takes long, set a shorter keyframe (I-frame) interval in the camera.

The badge in the corner shows if the picture is live. It turns yellow after 5 seconds without a new picture and red after 10 seconds. The app reconnects every 15 seconds while there is no picture. After 30 seconds it sends a notification, and again every minute until the picture returns: the phone plays the notification sound or only vibrates, as set by its ringer mode. The screen stays on while the live view is open. The app watches the picture only while it is open on the screen.

The ⋮ menu of the camera preview can also turn on notifications for motion and, on cameras with audio detection, for detected sounds such as speech. They come from Frigate while the live view of that camera is open, at most once a minute of each kind. Frigate detects only the sounds listed in its audio configuration.

### Recording history

Tap the clock icon in the camera preview, then select a day and an hour. Hours with detected objects have an orange mark, hours with motion a gray one. Hours without recordings are disabled. Select **Live** to return to live view.

The slider shows the real time of the hour. Where the camera recorded nothing, the playback jumps forward, and longer missing parts are shown as holes in the slider.

### Picture-in-picture

Tap the picture-in-picture button next to the speaker in the live view, or at the top of a recording, to continue in a small window over other apps. With **Settings → Cameras → Picture-in-picture when leaving the app**, it starts when you leave the app from the camera preview. The alarms of the live view work in the small window too. Closing the window stops the live view and pauses a recording.

### Several cameras together

Open the ⋮ menu of the camera list and select **Watch several cameras**, then choose 2 to 4 cameras. Their live views play together with sound, for example as a baby monitor for two rooms. Each camera has its own status, mute button and zoom; the arrows button opens it on the full screen. One notification tells when the picture of any camera stops, and the ⋮ menu turns on motion and sound notifications for all of them. The screen also works in picture-in-picture and as a home screen shortcut.

**Smaller streams** in the ⋮ menu plays the smaller stream of each camera, for example `garden_sub`, to save bandwidth. These streams often have no sound.

### Camera list views

The camera groups of Frigate appear as tabs above the camera list. Open the ⋮ menu and select **Edit view** to set the order, the hidden cameras and the number of columns of the selected view. Tap **+** there to create your own view. These settings are stored on your phone and do not change Frigate.

### Home screen shortcuts

Open the ⋮ menu in the camera preview and select **Add to home screen**. The shortcut opens the live view of that camera. The same menu item of the view of several cameras adds a shortcut to those cameras.

### Self-signed certificates

The original app accepts any HTTPS certificate. This fork does not. If your server uses a self-signed certificate (Frigate does this by default on port 8971), turn on **Settings → Server → Allow self-signed certificate**.

## Known limitations

- RTSP is used only in the camera preview. The camera list refreshes still images.
- RTSP is not encrypted. Outside your home network, use it through a VPN.
- Login pages (SSO) can't be used together with a client certificate or a self-signed certificate.
- Only Android is supported. The iOS version of the original was removed, because the new features need native code that exists only for Android, and the fork has no way to test and distribute an iOS app.

## Security

- Server certificates are verified. Self-signed certificates are accepted only from the server you allow.
- The client certificate and the password are sent only to your server.
- The password is stored in the private storage of the app, without additional encryption. Use a separate Frigate user with the viewer role.
- Certificate authorities installed on the phone are trusted, so you can use your own.
- VLC plays recordings through a small proxy inside the app. It listens only on the phone, needs a random token, and can reach only your server.
- Please report vulnerabilities in a [GitHub issue](https://github.com/tolnai/frigate-viewer/issues) without details, and ask for a private contact.

## Build

You need Node 22.11 or newer, JDK 17 and the Android SDK. Gradle downloads the needed SDK platform and NDK.

```sh
npm ci
npm test
cd android && ./gradlew assembleRelease
```

The APK is created in `android/app/build/outputs/apk/release/`. It is signed with the debug key, unless you set these Gradle properties: `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_STORE_PASSWORD`, `MYAPP_UPLOAD_KEY_ALIAS`, `MYAPP_UPLOAD_KEY_PASSWORD`.

### Release

Set the version with `npm version <x.y.z>`, then push the commit and the tag. GitHub Actions builds the APK, signs it in a separate job and creates the release. To sign with your own key, set these repository secrets: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.

## License

[GPL-3.0](LICENSE), same as the original by SP engineering.

Icons: [Lucide](https://lucide.dev) (ISC), [Font Awesome Free](https://fontawesome.com) (CC BY 4.0) and [Material Icons](https://fonts.google.com/icons) (Apache 2.0).

*This is an unofficial app. It is not affiliated with the Frigate project.*
