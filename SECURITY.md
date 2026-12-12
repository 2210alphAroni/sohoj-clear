# Security policy — MintKeeper

MintKeeper deletes files and (on Linux) installs/uninstalls
applications and system updates, so its security design is
deliberately strict. This document describes what the app does and
does not do on Linux Mint, Ubuntu, Windows and macOS.

## No data leaves the computer

- **No telemetry, no analytics, no accounts, no crash reporting.**
- The app makes **no network calls of its own**. The only network
  traffic happens when the user presses a button that needs it
  (Linux only): installing an app (`apt`/`flatpak`) or installing
  system updates. Those tools talk to the normal Linux Mint /
  Ubuntu / Flathub repositories, exactly as the Software Manager
  would. On Windows/macOS the app makes no network calls at all.
- The activity log and Trash records are plain JSON files in the
  app's local config folder. They are never uploaded anywhere.
- No secrets, tokens or credentials exist in this repository.
  The app never asks for, sees, or stores the user's password:
  elevation happens only through the system's own `pkexec`/polkit
  password window.

## Renderer isolation

- Electron `contextIsolation: true`, `nodeIntegration: false`,
  `sandbox: true`, `webviewTag: false`.
- Strict Content-Security-Policy (`default-src 'self'`,
  `connect-src 'none'`, `object-src 'none'`, `form-action 'none'`).
- Navigation away from the local page, new windows, webviews and
  all web permission requests (camera, microphone, notifications…)
  are denied.
- The preload bridge exposes a fixed API only. Every IPC channel
  validates its arguments in the main process
  (`src/core/validate.js`) and only answers the app's own window.

## Filesystem safety

- The renderer refers to folders by id. Real paths are built in the
  main process from fixed allowlists or the native file picker.
- Protected paths — the home directory itself, system directories,
  other users' homes, the app's own folders — can never be deleted.
  Checks resolve symlinks (realpath) and run immediately before
  deletion (`src/core/safety.js`, rules per OS in
  `src/core/platform.js`): Windows system folders, Program Files,
  credentials/registry hives and AppData containers; macOS /System,
  system /Library, Keychains and Preferences; Linux system dirs,
  keyrings and shell startup files.
- Preview first, always. Permanent deletion requires a backup
  checklist and typing **মুছো**. Trash is the default.
- Deletion uses filesystem APIs and Electron's `shell.trashItem`
  (Trash on Linux/macOS, Recycle Bin on Windows). No `sudo`, no
  shell, no `rm` command. Restore-from-app exists only on Linux,
  where the freedesktop Trash layout is a reliable contract; on
  Windows/macOS the app only tracks records.

## Package safety (install / uninstall / updates — Linux)

On Windows/macOS there is no in-app install, uninstall or system
update: installed apps are listed read-only (Windows registry
uninstall entries via fixed `reg.exe query` argument arrays; macOS
/Applications bundles) and the app points to the OS's own tools.

- Fixed command allowlists, spawned with argument arrays
  (`shell: false`). Nothing from the renderer reaches a command
  line: install requests are resolved from the curated catalog by
  id, uninstall requests from the last installed-apps scan, and
  every package name / app id is re-validated with a strict pattern.
- Essential and system-critical packages can never be uninstalled
  from the app (`Essential: yes`, `Priority: required/important`,
  and a curated blocklist: desktop, kernel, package manager,
  network, boot…). Uninstall simulates first
  (`apt-get -s remove`) so the user sees exactly what else would go.
- No `purge`, no `autoremove`, no `dist-upgrade`, no force options.
  Mint's own `mintupdate-cli` is preferred for updates so Mint's
  update policy and blacklist are respected.

## Honest limits

- Strong hardening is not a guarantee: no software can be promised
  100% unbreakable. Keep your operating system itself updated.
- Windows/macOS builds are unsigned (no paid certificates yet), so
  SmartScreen/Gatekeeper warn on first run. Download only from the
  official GitHub Releases page.
- Permanent delete is not secure erase. On SSDs, old data may
  linger; see the full-disk guide for selling/giving away a laptop.
- The install catalog is curated and names are verified, but
  repositories change over time; a package that disappears upstream
  will fail with a clear message, not silently.

## Reporting a problem

If you find a security problem, please open an issue in this
repository describing it (without posting anyone's personal data).
