# সহজ ক্লিয়ার (Sohoj Clear)

**Linux Mint-এর জন্য নিরাপদ ডেটা পরিষ্কার ও সিস্টেম আপডেটের অ্যাপ — পুরো বাংলায়।**

সহজ ক্লিয়ার দিয়ে ল্যাপটপের ব্যক্তিগত ফাইল-ফোল্ডার নিরাপদে মুছে ফেলা যায়,
কতটা জায়গা খালি আছে সবসময় দেখা যায়, ভুল করে মুছে ফেলা জিনিস Trash থেকে
ফেরত আনা যায়, আর Linux Mint-এর আপডেট এলে অ্যাপের ভেতর থেকেই দেওয়া যায়।
মুছার আগে সবসময় তালিকা ও আকার দেখানো হয় — তুমি নিশ্চিত না করলে কিছুই মুছবে না।
Linux Mint আর বসানো অ্যাপ থেকে যায়; ব্রাউজারের ইতিহাস বা সংরক্ষিত পাসওয়ার্ড
এই অ্যাপ কখনো মোছে না।

<!-- Screenshot: add docs/screenshot.png with the first GitHub release. -->

## Features

- **Free-space card, always visible** — total / used / free space of the
  laptop with a usage bar, refreshed after every delete, restore and update.
  For a ticked selection the app states honestly how much space will be
  freed: Trash frees nothing until it is emptied; permanent delete frees
  immediately.
- **Personal data clear (main page)** — Desktop, Documents, Downloads,
  Pictures, Videos, Music. Tick folders, preview item counts and sizes,
  then delete the contents (folders themselves stay). Linux Mint, installed
  apps and browser history/passwords are never touched.
- **Light clean** — Trash contents and rebuildable caches (thumbnails,
  fontconfig, Mesa shader cache, pip cache), with preview and selection.
- **Partial delete** — pick individual files/folders, preview, delete to
  Trash or permanently.
- **Restore (ফেরত আনা)** — everything this app moved to Trash is listed with
  its original location, size and deletion date. Restore it back (never
  overwriting: a name clash gets a clear " (ফেরত আনা)" suffix), permanently
  delete single items, or clear the whole Trash. Items emptied elsewhere are
  shown as no longer restorable.
- **Mint updates (Mint আপডেট)** — check for Linux Mint system updates and
  install them from inside the app, with a live progress log, download-size
  estimate, held-back package reporting and reboot detection.
- **Full-disk guide** — a step-by-step Bangla guide for wiping the whole
  disk (including Mint) from a bootable USB. Guide only: an app running
  inside Mint cannot wipe its own disk, and this app does not pretend to.
- **Activity log** — what was deleted/restored/updated and when, stored only
  on this computer.

## Safety design

Deleting data is irreversible, so the app is built to make mistakes hard:

- **Preview first, always.** Nothing is deleted on scan. Every flow shows
  names, counts and sizes before asking for confirmation.
- **Protected paths.** The home directory itself, system directories
  (`/usr`, `/etc`, `/boot`, …), other users' homes and the app's own folders
  can never be deleted — checked in the main process with symlink
  (realpath) resolution, immediately before deletion.
- **Allowlisted targets only.** The sandboxed renderer refers to folders by
  id; real paths are built in the main process from fixed allowlists or the
  native file picker. The renderer has no filesystem access.
- **Permanent delete is deliberate.** It requires a backup checklist and
  typing **মুছো** to confirm. Trash is the default everywhere.
- **No sudo, no shell.** Deletion uses filesystem APIs and Electron's
  `shell.trashItem` (the freedesktop Trash, same as the Mint file manager).
- **Updates use fixed commands only.** Mint's own `mintupdate-cli` is
  preferred so Mint's update policy and blacklist are respected, with plain
  `apt` as fallback. Commands are spawned with argument arrays — no shell,
  no interpolation. Elevation happens only through `pkexec`'s graphical
  password prompt: **the app never asks for, sees, or stores your password.**
  No `dist-upgrade`, no package removal; held-back packages are reported,
  not forced.
- **Honest limits, stated in the app.** Permanent delete is not secure
  erase (on SSDs old data may linger); Trash space is freed only when the
  Trash is emptied; a full-disk wipe needs a bootable USB.

## Install and run (Linux Mint)

### AppImage (no install)

1. Download `SohojClear-1.1.0-linux-x86_64.AppImage`.
2. Right-click the file → **Properties → Permissions** → tick
   **"Allow executing file as program"**
   (or run `chmod +x SohojClear-1.1.0-linux-x86_64.AppImage`).
3. Double-click to open.

### .deb (installs into the menu)

Double-click `SohojClear-1.1.0-linux-amd64.deb` and install, or:

```bash
sudo apt install ./SohojClear-1.1.0-linux-amd64.deb
```

### Mint updates inside the app

Open the **Mint আপডেট** page, press **আপডেট আছে কিনা দেখো**, then
**সব আপডেট দাও**. This needs an internet connection and your system
password, which you type into the system's own password window
(`pkexec`) — the app never sees it. Keep the charger plugged in and do not
close the app or laptop while updating. A Timeshift snapshot beforehand is
recommended. If a restart is needed afterwards, the app says so and offers
a restart button.

A full Bangla user guide is in [`docs/sohaj-clear-guide.md`](docs/sohaj-clear-guide.md),
and the full-disk wipe guide in
[`docs/puro-disk-khali-korar-niyom.md`](docs/puro-disk-khali-korar-niyom.md).

## Build from source

Requirements: Node.js 20+ and npm, on Linux (built and tested for
Linux Mint).

```bash
npm install        # dependencies, including the Hind Siliguri font
npm test           # unit tests (fake home under /tmp only)
npm run icon       # render build/icon.png from build/icon.svg
npm run dist:linux # AppImage + .deb into release/
npm start          # run in development
```

Notes:

- `build/icon.svg` is the icon source kept in this repository;
  `build/icon.png` is generated from it at build time (`npm run icon`)
  and is not committed.
- The Hind Siliguri Bangla font comes from the
  `@fontsource/hind-siliguri` npm package and is bundled into the packaged
  app — no internet is needed at runtime.
- Tests never touch the real home directory or Trash, and never run real
  `apt`/`pkexec`/`mintupdate-cli` commands (the update runner is mocked).

## Project structure

```
src/
  main.js            Electron main process: window + IPC wiring
  preload.js         the only bridge the sandboxed renderer can call
  core/
    safety.js        protected-path rules, scanning, deletion
    storage.js       free-space reporting (fs.statfs)
    trash.js         freedesktop Trash listing / restore / permanent delete
    locations.js     allowlists: personal folders, junk locations
    updates.js       Mint/apt update check + install (fixed commands)
    store.js         local JSON stores (activity log, trash records)
  renderer/          Bangla UI (HTML/CSS/JS, inline Lucide-style SVG icons)
tests/               node:test unit tests
docs/                Bangla user guides
build/icon.svg       app icon source
scripts/             build helpers (icon generation)
```

## License

[MIT](LICENSE) © 2026 Md. Nabinur Islam Roni
