# MintKeeper

**Your computer, cared for.**

_MintKeeper was formerly সহজ ক্লিয়ার (Sohoj Clear)._

**Linux Mint, Ubuntu, Windows ও macOS-এর জন্য নিরাপদ ডেটা পরিষ্কার ও অ্যাপ সামলানোর অ্যাপ — ১২টি ভাষায়।**

MintKeeper দিয়ে কম্পিউটারের ব্যক্তিগত ফাইল-ফোল্ডার নিরাপদে মুছে ফেলা যায়,
কতটা জায়গা খালি আছে সবসময় দেখা যায়, বসানো অ্যাপের তালিকা আকারসহ দেখা যায়,
আর অ্যাপের জমে থাকা ডেটা (Linux-এ লুকানো ফাইল, Windows-এ AppData,
macOS-এ Library) পরিষ্কার করা যায়। Linux-এ ভুল করে মুছে ফেলা জিনিস
Trash থেকে অ্যাপের ভেতরেই ফেরত আনা যায়, নতুন অ্যাপ এক ক্লিকে বসানো যায়
(সফটওয়্যার ইঞ্জিনিয়ারদের টুলসহ), আর সিস্টেম আপডেটও অ্যাপের ভেতর থেকে
দেওয়া যায়। মুছার আগে সবসময় তালিকা ও আকার দেখানো হয় — তুমি নিশ্চিত না
করলে কিছুই মুছবে না। অপারেটিং সিস্টেম আর বসানো অ্যাপ থেকে যায়;
ব্রাউজারের ইতিহাস বা সংরক্ষিত পাসওয়ার্ড এই অ্যাপ কখনো মোছে না।
**কোনো ডেটা বাইরে যায় না।**

**Downloads:** [GitHub Releases](https://github.com/2210alphAroni/sohoj-clear/releases/latest)
— Linux AppImage/.deb, Windows portable/installer, macOS .dmg (arm64 + x64).

<!-- Screenshot: add docs/screenshot.png with the first GitHub release. -->

## Features

- **Free-space card, always visible** — total / used / free space of the
  laptop with a usage bar. For a ticked selection the app states honestly
  how much space will be freed: Trash frees nothing until it is emptied;
  permanent delete frees immediately.
- **Real-time interface** — when a file or folder is created, deleted or
  renamed, inside the app or in the file manager, folder counts, sizes,
  the free-space card and the restore list update by themselves
  (filesystem watching with debouncing, plus a slow safety poll).
- **Personal data clear (main page)** — Desktop, Documents, Downloads,
  Pictures, Videos, Music. Tick folders, preview item counts and sizes,
  then delete the contents (folders themselves stay). Linux Mint, installed
  apps and browser history/passwords are never touched.
- **Light clean** — Trash contents and rebuildable caches (thumbnails,
  fontconfig, Mesa shader cache, pip cache), with preview and selection.
- **Partial delete** — pick individual files/folders, preview, delete to
  Trash or permanently.
- **Restore (ফেরত আনা)** — everything this app moved to Trash is listed with
  its original location, size and deletion date. On **Linux**, restore it
  back from inside the app (never overwriting: a name clash gets a clear
  " (ফেরত আনা)" suffix), permanently delete single items, or clear the whole
  Trash. On **Windows/macOS** there is no reliable in-app restore contract,
  so the app keeps the list and honestly points you to the Recycle
  Bin/Trash itself — no fake buttons.
- **Installed apps (বসানো অ্যাপ)** — every installed application with its
  size, biggest first so large apps are easy to spot, with search and
  sorting. On **Linux** (APT / Flatpak / Snap badges) uninstall simulates
  first and shows exactly what else would be removed and how much space
  is freed; essential/system-critical packages are locked. On
  **Windows** (registry uninstall entries) and **macOS** (/Applications
  bundles) the list is read-only with honest uninstall guidance
  (Settings → Apps, or move to Trash in Finder).
- **Install catalog (নতুন অ্যাপ বসাও, Linux)** — one-click install, no commands,
  organised by area: code editors & IDEs, programming languages, databases,
  DevOps, API/network tools, design, office, internet, media, system tools,
  security and games. A curated catalog of 90 verified APT/Flatpak entries
  with Bangla descriptions; installed apps are badged as such.
- **Command guide (কমান্ড শেখা)** — the 200 most useful Linux Mint commands,
  searchable, categorised, each explained in simple Bangla with an example
  and a copy button. Destructive commands carry clear danger warnings.
  Learning only: there is deliberately no run button.
- **Hidden files / app data (লুকানো ফাইল / অ্যাপ ডেটা)** — see how much
  space accumulated app data eats (Linux `.cache`/browser profiles/Flatpak
  data, Windows AppData, macOS ~/Library), largest first,
  in four honest categories: safe cache (clearable), app data (caution —
  settings/logins may go), unknown, and protected/locked (SSH/GPG keys,
  keyrings, shell startup files, container folders — no delete button,
  refused again in the main process). Cleaning can never break the OS
  or lock you out of your accounts.
- **System updates (Mint আপডেট / সিস্টেম আপডেট, Linux)** — check for
  system updates (Mint's own tool on Mint, apt on Ubuntu) and
  install them from inside the app, with a live progress log, a clear
  time schedule beside the log (estimated total range and per-stage
  times before starting; current stage, elapsed and estimated remaining
  while running; total time taken at the end), download-size estimate,
  held-back package reporting and reboot detection. The estimate states
  its assumptions — internet speed changes download time.
- **Dark / light mode** — one tap in the top bar, remembered across
  restarts. Same green identity in both.
- **Full-disk guide (Linux)** — a step-by-step Bangla guide for wiping the whole
  disk (including Mint) from a bootable USB. Guide only: an app running
  inside Mint cannot wipe its own disk, and this app does not pretend to.
- **Activity log** — what was deleted/restored/installed/uninstalled/updated
  and when, stored only on this computer.

## Privacy — কোনো ডেটা বাইরে যায় না

- **No telemetry, no analytics, no accounts, no crash reporting.**
- The app makes **no network calls of its own**. The only network traffic
  is `apt`/`flatpak`/Mint-update talking to the normal repositories when
  you press install/update — the same as the Software Manager.
- The activity log and Trash records are local JSON files, never uploaded.
- **The app never asks for, sees, or stores your password.** Elevation
  happens only through the system's own `pkexec`/polkit password window.
- See [SECURITY.md](SECURITY.md) for the full security design.

## Safety design

Deleting data and removing packages are hard to undo, so the app is built
to make mistakes hard:

- **Preview first, always.** Nothing is deleted on scan; uninstall
  simulates before it removes.
- **Protected paths.** Home itself, system directories, other users'
  homes and the app's own folders can never be deleted — checked with
  symlink (realpath) resolution immediately before deletion.
- **Protected packages.** Essential/system-critical packages (desktop,
  kernel, package manager, network, boot…) cannot be uninstalled here.
- **Allowlisted targets only.** The sandboxed renderer refers to folders,
  catalog entries and installed apps by id; real paths and package names
  are resolved and re-validated in the main process. Every IPC argument
  is validated; navigation, new windows, webviews and web permissions
  are denied; CSP is strict with `connect-src 'none'`.
- **Permanent delete is deliberate.** Backup checklist + typing **মুছো**.
  Trash is the default everywhere.
- **Fixed commands only.** Package work uses allowlisted commands spawned
  with argument arrays — no shell, no interpolation, no `purge`, no
  `autoremove`, no `dist-upgrade`, no force options. Mint's own
  `mintupdate-cli` is preferred for updates so Mint's policy is respected.
- **Honest limits, stated in the app.** Permanent delete is not secure
  erase; Trash space is freed only when emptied; a full-disk wipe needs a
  bootable USB; the catalog and command guide are curated essential sets,
  not literally everything in existence.

## Install and run

Download from [GitHub Releases](https://github.com/2210alphAroni/sohoj-clear/releases/latest).

### Linux Mint / Ubuntu — AppImage (no install)

1. Download `MintKeeper-1.5.0-linux-x86_64.AppImage`.
2. Right-click the file → **Properties → Permissions** → tick
   **"Allow executing file as program"**
   (or run `chmod +x MintKeeper-1.5.0-linux-x86_64.AppImage`).
3. Double-click to open.

### Linux Mint / Ubuntu — .deb (installs into the menu)

Double-click `MintKeeper-1.5.0-linux-amd64.deb` and install, or:

```bash
sudo apt install ./MintKeeper-1.5.0-linux-amd64.deb
```

### Windows — portable or installer

- `MintKeeper-1.5.0-windows-x64-portable.exe` — just double-click.
- `MintKeeper-1.5.0-windows-x64-setup.exe` — normal installer.

Windows may show a SmartScreen box ("Windows protected your PC")
because the app is not code-signed yet: click **More info → Run anyway**.

### macOS — .dmg

- Apple Silicon: `MintKeeper-1.5.0-mac-arm64.dmg`
- Intel: `MintKeeper-1.5.0-mac-x64.dmg`

Open the .dmg and drag MintKeeper into Applications. Gatekeeper may
say the developer cannot be verified (not notarized yet):
**right-click MintKeeper → Open → Open**, once.

Installing apps and Mint updates from inside the app need an internet
connection and your system password, typed into the system's own password
window (`pkexec`) — the app never sees it. Keep the charger plugged in and
do not close the app while it works. Some tools (for example Docker) need
a re-login after install; the app says so when relevant.

A full Bangla user guide is in [`docs/sohaj-clear-guide.md`](docs/sohaj-clear-guide.md),
and the full-disk wipe guide in
[`docs/puro-disk-khali-korar-niyom.md`](docs/puro-disk-khali-korar-niyom.md).

## Build from source

Requirements: Node.js 20+ and npm. Packages are built per-OS by
GitHub Actions (`.github/workflows/release.yml`) on every push to
main; locally, build for your own OS:

```bash
npm install        # dependencies, including the Hind Siliguri font
npm test           # unit tests (fake homes only, mocked commands)
npm run icon       # render build/icon.png (1024px) from build/icon.svg
npm run dist:linux # AppImage + .deb into release/
npm run dist:win   # Windows portable + NSIS installer (on Windows)
npm run dist:mac   # macOS .dmg arm64 + x64 (on macOS)
npm start          # run in development
```

Notes:

- `build/icon.svg` is the icon source kept in this repository;
  `build/icon.png` is generated from it at build time
  (`node scripts/make-icon.js`, @resvg/resvg-js, headless on every OS)
  and is not committed. electron-builder derives the Windows .ico
  and macOS .icns from that 1024px PNG.
- The Hind Siliguri Bangla font comes from the
  `@fontsource/hind-siliguri` npm package and is bundled into the packaged
  app — no internet is needed at runtime except for install/update.
- Tests never touch the real home directory or Trash, and never run real
  `apt`/`dpkg`/`flatpak`/`snap`/`pkexec` commands (runners are mocked).

## Project structure

```
src/
  main.js            Electron main process: window, validated IPC, live watching
  preload.js         the only bridge the sandboxed renderer can call
  core/
    platform.js      per-OS detection, capabilities, protected areas
    safety.js        protected-path rules, scanning, deletion
    storage.js       free-space reporting (fs.statfs)
    trash.js         freedesktop Trash listing / restore (Linux) + capability
    locations.js     allowlists: personal folders, junk locations
    watcher.js       real-time folder watching (debounced + safety poll)
    apps.js          installed apps (Linux/Windows/macOS), safe install/uninstall
    catalog.js       curated one-click install catalog (Bangla)
    commands.js      Bangla command reference data
    updates.js       Mint/apt update check + install; managed note off Linux
    validate.js      IPC argument validation
    store.js         local JSON stores (activity log, trash records)
  renderer/
    app.js           UI logic (Bangla source strings) (sandboxed, inline Lucide-style SVG icons)
    format.js        locale formatting + operation final-state wording (tested)
    i18n.js          12-language engine (lazy packs in lang/)
    lang/            one lazy-loaded pack per language
    index.html       page shell, strict CSP
    styles.css       premium theme, dark/light
tests/               node:test unit tests (incl. cross-platform fixtures)
docs/                Bangla user guides + release notes
.github/workflows/   release build for Linux/Windows/macOS
build/icon.svg       app icon source
scripts/             build helpers (icon generation)
```

## Changelog

### v1.5.0 — Windows, macOS and Ubuntu join Linux Mint

- **Cross-platform**: personal-data clear, light clean, partial
  delete, free-space card, app-data page (AppData on Windows,
  ~/Library on macOS), history, dark/light, 12 languages and
  real-time watching now work on Linux Mint, Ubuntu, Windows and
  macOS. Protected areas are per-OS (credentials/Keychains/
  Preferences/system folders locked everywhere).
- **Honest per-OS limits**: restore-from-app, system updates,
  install catalog and in-app uninstall are Linux features. On
  Windows/macOS the app tracks Recycle Bin/Trash records, lists
  installed apps read-only, and points to Windows Update / Software
  Update and Settings → Apps / Finder instead of faking buttons.
  Ubuntu uses the apt fallback with generic "system update" labels.
- **GitHub Actions release**: every push to main builds Linux
  AppImage/.deb, Windows portable + NSIS installer and macOS .dmg
  (arm64 + x64, unsigned) and publishes/updates the GitHub Release.
  The icon PNG is generated from the SVG on each runner.
- App id and user-data folder unchanged — settings and history
  carry over.

### v1.4.0 — MintKeeper: new name, 12 languages, UX bugfixes

- **Renamed to MintKeeper** — "Your Linux Mint, cared for." (formerly
  সহজ ক্লিয়ার / Sohoj Clear). The internal app id and the user-data
  folder are unchanged, so existing settings, history, Trash records
  and the dark/light choice carry over.
- **12 languages**: বাংলা, English, 简体中文, हिन्दी, Español, العربية,
  Français, Português, Русский, اردو, Bahasa Indonesia, Deutsch.
  Full coverage — every page, dialog, log/status/error line, the
  200-command guide and the 90-app catalog — with locale date/number
  formatting and full RTL layout for Arabic and Urdu (code, commands
  and paths stay LTR). Only the active language pack is loaded, so
  startup stays light. Default remains Bangla; the choice is
  remembered and switching is instant.
- Plus the v1.3.1 UX bugfix set below (stuck update log, instant
  hidden-files page, free-space figures that add up).

### v1.3.1 — UX bugfix release (real-laptop feedback)

- Update check/install logs now always end with a clear final line
  ("খোঁজা শেষ — কোনো নতুন আপডেট নেই" etc.); no more stuck
  "আপডেট খোঁজা হচ্ছে…" contradicting the status card. Same audit for
  app install/uninstall logs, cancellation and error paths.
- Hidden-files page opens instantly (cached list paints first,
  refreshes behind it; cache persists across launches) and the scan
  itself is ~3x faster: overlapping entries (.config + children,
  .npm + its cache) no longer re-walk the same trees, and directory
  scanning is parallel. Hidden totals no longer double-count nested
  caches.
- Free-space figures now add up (used + free = total); the
  root-reserved slice is explained in plain Bangla.
- Natural Bangla dates/times (বিকেল ৪:৪৮, no AM/PM), no page
  hijacking when an operation finishes on another page, scroll and
  search focus preserved on live updates, double-click guards, and
  retry buttons instead of stuck spinners on load errors.

## License

[MIT](LICENSE) © 2026 Md. Nabinur Islam Roni
