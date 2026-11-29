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

## What's new: no logins, personal ID and QR, delete options

**No logins.** There is no username, password or sign-up. The first time you open Parley, your phone makes a random personal ID (like K7QX9-2MDAB) and keeps it, along with its own secret, on the phone. Nobody types either one.

**Starting a chat.** Tap + to see your QR code, your ID and a link. A friend can scan the QR code inside Parley (Android Chrome), scan it with the phone's camera app (it opens Parley), or type the ID. Lookups need the exact ID: nobody can browse or search for people. Anyone who has your ID can message or call you until you block them.

**Delete.** On any message: Delete, then "Delete for me" (only on your phone) or, for your own messages, "Delete for everyone". In Contact info (the lock icon): "Clear chat for me" and "Delete chat for everyone" (erases the whole chat for both people).

**Notifications and calls.** Settings > Notifications turns on alerts for messages and calls. They only say "New message" or "Incoming call". Calls go directly between phones; some networks need a relay (TURN) server, not included. Set TURN_URLS, TURN_USER and TURN_PASS on Render to add one.

**Limits you should know.** Your ID lives only on your phone: clearing app data, uninstalling, or changing phones means a new ID and lost chats, and there is no recovery. Settings > "Delete my ID and data" erases everything and gives you a new ID. The free Render plan wipes the server's data when it restarts; the app then claims your same ID again automatically, but messages and notification settings are gone. The encryption is an unreviewed prototype; the server can see IDs, who talks to whom, and when.

**Online, typing and last seen.** A chat's top bar shows "Online", "typing…" or "Last seen". The chat list shows a green dot for people who are online and "typing…" in place of the last message. If you turn off "Show last seen" in Privacy, others can't see your online status or last seen (and you can't see theirs). The server can see typing and online status; they are not encrypted. Messages you send appear at once as "Sending…" and settle to "Sent". The app now opens from a saved copy on the phone, so it appears instantly even while a sleeping free server wakes up.
