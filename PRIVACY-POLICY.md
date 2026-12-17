# Privacy Policy

This policy applies to Frigate Viewer CE, a community fork of Viewer for Frigate. It does not apply to the original app in the Play Store.

- **No data collection.** The app has no analytics, crash reporting, ads or in-app purchases. Nothing is sent to the developers.
- **Connections.** The app connects only to the Frigate server you configure. If you select a login page (SSO), it also opens the pages your proxy uses for the login, in a browser inside the app. Links to external websites (for example GitHub) open in your browser.
- **Location permission.** Android requires it to read the name of the Wi-Fi. The app asks for it only if you set up a local network, and uses it only to choose the server address. It does not read, store or send your location.
- **Stored data.** The server address, credentials and settings are stored in the private storage of the app on your device. They are not encrypted by the app. Session cookies of the server and the login page are stored there too. **Log out** or removing the server deletes the cookies, uninstalling the app deletes everything.
- **Snapshots and clips.** Files you play or share are kept temporarily in the cache of the app. They leave the device only if you share them.
- **Client certificate (mTLS).** If you select one, the app stores only its name. The key stays in the Android KeyChain.

Questions: please open a [GitHub issue](https://github.com/tolnai/frigate-viewer/issues).
