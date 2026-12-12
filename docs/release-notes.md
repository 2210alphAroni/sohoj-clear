# MintKeeper {{VERSION}}

**Your computer, cared for.** MintKeeper (formerly সহজ ক্লিয়ার / Sohoj Clear)
is a safe, preview-first data-clearing and app-management app for
**Linux Mint, Ubuntu, Windows and macOS**, in **12 languages**
(বাংলা, English, 简体中文, हिन्दी, Español, العربية, Français, Português,
Русский, اردو, Bahasa Indonesia, Deutsch).

Preview first, always: nothing is deleted until you see the list and
confirm. System files are never touched — keys, passwords and system
areas are locked with no delete button. No accounts, no telemetry,
**no data leaves your computer**.

## Downloads

### Linux Mint / Ubuntu

- **AppImage** — `MintKeeper-{{VERSION}}-linux-x86_64.AppImage`
  1. Download the file.
  2. Right-click → Properties → Permissions → tick
     **"Allow executing file as program"**, or run in a terminal:
     `chmod +x MintKeeper-{{VERSION}}-linux-x86_64.AppImage`
  3. Double-click to run. No installation needed.
- **.deb** — `MintKeeper-{{VERSION}}-linux-amd64.deb`
  Double-click to install; MintKeeper then appears in the menu.

On Linux you get everything: personal-data clear, light clean,
partial delete, **restore from Trash inside the app**, installed-apps
list with safe uninstall, one-click install catalog, system updates
(Mint's own tool on Mint, apt on Ubuntu), command guide and the
whole-disk guide.

### Windows

- **Portable** — `MintKeeper-{{VERSION}}-windows-x64-portable.exe`
  Just double-click; nothing is installed.
- **Installer** — `MintKeeper-{{VERSION}}-windows-x64-setup.exe`
  A normal installer with Start-menu and desktop shortcuts.

> Windows may show a blue **"Windows protected your PC"** (SmartScreen)
> box because the app is not code-signed yet. Click **More info →
> Run anyway**. This is expected for unsigned open-source apps.

On Windows: personal-data clear, light clean (Temp/internet/graphics
caches), partial delete, AppData page by size with protected areas
locked, installed-apps list with sizes, free-space card, dark/light
mode, 12 languages. Items you delete go to the **Recycle Bin** and are
restored from there (the app keeps the list). Windows updates stay
with **Settings → Windows Update**; uninstalling stays with
**Settings → Apps** — MintKeeper shows you the sizes and tells you
exactly where to go, instead of faking buttons.

### macOS

- **Apple Silicon (M1/M2/M3/M4)** — `MintKeeper-{{VERSION}}-mac-arm64.dmg`

(An Intel Mac build is not included in this release yet.)

Open the .dmg and drag MintKeeper into Applications.

> macOS may say the app **"cannot be opened because the developer
> cannot be verified"** (Gatekeeper), because the app is not
> notarized yet. **Right-click (or Control-click) MintKeeper →
> Open → Open**. You only do this once.

On macOS: personal-data clear, light clean (Trash, Library/Caches,
logs), partial delete, Library app-data page by size with Keychains
and Preferences locked, installed-apps list with sizes, free-space
card, dark/light mode, 12 languages. Deleted items go to the
**Trash** and are restored from there. macOS updates stay with
**System Settings → General → Software Update**; uninstalling means
moving the app to the Trash in Finder.

## Safety, on every OS

- Preview with sizes before anything is deleted; Trash/Recycle Bin
  is the default, permanent delete needs the typed word **মুছো**.
- Protected areas (SSH/GPG keys, password stores, Keychains,
  credentials, system folders, other users' folders, the app itself)
  can never be deleted from MintKeeper.
- No shell string interpolation, no telemetry, no accounts, no
  network calls of its own. On Linux, elevation happens only through
  the system's own password window — the app never sees your password.

## License

MIT © 2026 Md. Nabinur Islam Roni
