# Parley server package

One small Node.js server (no dependencies) that stores accounts and messages and delivers them live to every phone,
and also serves the app itself. 10 phones at once is well within its range.

## Files
- `server.js`   the server (accounts, one-to-one messages, live updates)
- `index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icon-*.png`  the app itself
- `package.json` tells hosts to start it with `node server.js` (Node 18 or newer)

## Put it online (no coding)
1. Make a free GitHub account, create a new repository, and upload this folder's contents with "Add file > Upload files".
   All files sit together at the top level of the repository (there are no folders).
2. Make a free account at a Node hosting service such as Render, Railway or Fly.io, choose "New web service from a GitHub repository",
   pick your repository, and set:
   - Build command: leave empty (or `npm install`)
   - Start command: `node server.js`
3. When it finishes, the service gives you an https address. Open it on each phone.

Steps vary by host and I could not test any of them from here, so follow the host's own screens.

## Install on each phone
- Open the https address in Chrome on Android, tap the menu (three dots), then "Install app" (or "Add to Home screen").
- Optional APK: give the same https address to a website-to-APK service such as PWABuilder. Not tested here.

## Encryption (prototype, not independently reviewed)
- Messages are locked on the sender's phone (ECDH P-256 + HKDF + AES-GCM, built-in Web Crypto) and unlocked on the receiver's phone. The server stores only scrambled text and public keys.
- The private key stays on the phone in non-extractable browser storage. Clearing app data deletes it, and messages become unreadable. There is no backup or password reset.
- One device per account. Logging in on a new phone makes a new key there; earlier messages can't be read on it.
- The app remembers each contact's key and warns if it changes. Compare the "security code" screen with the other person to catch a swapped key.
- Not protected: usernames, who talks to whom, timing and message sizes. No forward secrecy.
- Have an independent expert review the code before trusting it with anything sensitive.

## File sharing
- Attach any file up to 10 MB per file (photos, PDFs, documents). Each file is locked on the sender's phone with a random key; the key travels inside the encrypted message. The server stores only an unreadable file, and file names stay hidden.
- Photos (PNG, JPEG, GIF, WebP) show as pictures. Everything else shows as a file card with a Download button.
- Each account can store up to 100 MB of sent files. Deleting a message also deletes its file.
- If a message is never sent after an upload (for example the app is closed mid-send), the unreadable file stays on the server.
- Files live in the `files` folder inside the data folder, so the free-plan disk wipe deletes them too.

## Other limits
- Data is one file (`parley-data.json`). On free hosting plans the disk is usually wiped on restart or redeploy, which
  deletes all accounts, public keys and messages. Use a host plan with a persistent disk and set `DATA_DIR` to its path.
- One server process only. Do not run several copies.
- No password reset, no account deletion, no two-step login.
- Fonts load from Google Fonts when online; otherwise the phone's default font is used.

## What's new: logins, recovery, calls, notifications

**Logins.** Log in / Create account tabs, a Show button on password fields, password confirmation, and a clear "Forgot password?" page.

**Forgot password.** Parley has no email, so it uses a recovery code (20 letters and numbers) shown once when you create the account. Enter your username and that code to set a new password. A reset logs out every phone. A reset does not restore old messages on a new phone, because the encryption key stays on the phone that made it. No code means no recovery. Existing accounts: open Settings > Password and recovery > Create a recovery code. You can also change your password there.

**Calls.** Voice and video buttons are in a chat's top bar. Audio and video go directly between the two phones, and the call setup messages are encrypted with the same prototype encryption as chat. Limits: a call only rings if the other person has Parley open, or has alerts turned on. Calls between some mobile networks and strict Wi-Fi need a relay (TURN) server; none is included, so a few calls may fail with "couldn't connect". You can add one with the environment variables TURN_URLS, TURN_USER and TURN_PASS. Not tested on real phones yet. Call audio and video are protected by standard WebRTC encryption, not by Parley's own keys, and this has not been independently reviewed.

**Notifications.** Settings > Notifications turns on alerts for this phone. Alerts only say "New message" or "Incoming call", never the content or sender. Phone battery savers may delay them. The free Render plan restarts and wipes data, which also removes notification registrations: turn them off and on again if alerts stop.

**Still true.** Free Render forgets everything on restart. The encryption is an unreviewed prototype, one device per account, and the server can see who talks to whom and when.
