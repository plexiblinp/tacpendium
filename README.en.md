# Tacpendium (SF6 Tactics Workbench)

> This is a short English version. **The Japanese [`README.md`](README.md) is the authoritative version.**

A tactics workbench for Street Fighter 6 (SF6): a web application for recording, organizing, comparing and sharing combos, set-ups (oki) and punishes.

## Key features

- Manage combos linked to the set-ups that follow them
- Automatically suggests set-ups from the frame advantage at the end of a combo (including deliberately non-meaty timings and "dirty" (tricky) set-ups)
- Manage combos linked to punishes (punishes are found automatically from your registered combos)
- Record detailed situations: counter hits, standing / crouching / airborne hits, opponent body size, starting position and power-up states — even what is already set up when the combo starts, such as a placed Blanka-chan Bomb or JP's Departure
- Record, for each move, whether it needs a timed link and how it is landed
- Shows which combos are affected when an SF6 update changes move properties, so they are easy to re-check
- Enter combos with a GUI or a controller
- Customize move-name notation with presets: official names, numbering, or your own shorthand such as "Hado K"
- Import combos you have collected in spreadsheets or notes by having an AI of your choice (such as ChatGPT) interpret them: the app creates the instructions for the AI, then matches the AI's answer against the move list before registering
- Export recorded combos to CSV, PDF, PNG or the clipboard (for social media posts, stream overlays, reviewing in a spreadsheet, or moving to another PC)
- The move and frame data included is not copied from official frame data or wikis; it was measured in the game's training mode and entered by hand

### Features in development
No timeline has been set.

- Operation from a smartphone on the same LAN (implemented, being improved)
- Multilingual support (Japanese, English, Chinese [Simplified / Traditional], Korean). The UI is available in all of them; data such as move notation stays in Japanese. **The Chinese and Korean UI translations were produced by machine (AI). The developer cannot read these three languages and has not evaluated their correctness. If you notice an error, please let us know through the [feedback form](https://docs.google.com/forms/d/e/1FAIpQLScU9atQeYhPFm1eMJrNTHItL00f1COh6NTqgnLB5HXADMThIg/viewform)**
- Modern controls support
- UI improvements
- …and a few more features we have not announced yet

> **Classic controls are currently assumed.** Move inputs and combo recipes are recorded and displayed with Classic-control commands.
> Modern controls are planned but not yet supported.

## Recent updates

- **0.4.0** (2026-11-09) — Main improvements
  - **Dark mode**: choose light / dark / follow the OS in Settings or with the button at the top right
  - **Languages**: the UI now also comes in English, Chinese (Simplified / Traditional) and Korean
  - **Punishes**: the punish-search tree is now organized by how each combo starts, and registering from the manual-check list returns you to where you were. Also a limit on repeated failed logins
- **0.3.0** (2026-10-20) — Main improvements
  - **Adds the new character Arjun**
  - **Punishes**: clearer rules for adopting punish-counter versions, new hit types for Drive Impact and Perfect Parry punishes, and registering from the punish search now keeps the chosen starter and returns you to where you were
  - **Move list**: change a move after entering it and reorder by dragging. Also notation fixes (target combos, airborne moves) and in-app update notices
- **0.2.0** (2026-09-29) — Main improvements
  - **Automatic set-up suggestions**: safe-jump suggestions, clearer conditions, filters, and cancelling long calculations
  - **Punishes**: a tidier list, with preset notation next to move names
  - **Screens**: the combo editor is organized into tabs, and buttons show preset notation
  - **Data safety net**: automatic backup before updating, plus manual backup and restore from Settings
  - **Character data fixes**: corrected errors such as Dhalsim's projectiles and Akuma's jumps
  - **README and other documents**: the README on the GitHub top page was rewritten for users, and an English version was added

For earlier updates and the details of each version, see the [Releases page](https://github.com/plexiblinp/tacpendium/releases).

## Download and usage

- **Download**: Get the file for your OS from the [Releases page](https://github.com/plexiblinp/tacpendium/releases). Step-by-step instructions are below.
- **Starting the app, LAN access and troubleshooting**: See the [`README.txt`](README.txt) bundled in the zip (in Japanese).
- **How to use each screen**: See the user manual [`docs/usermanual/tacpendium-readme.html`](docs/usermanual/tacpendium-readme.html) (in Japanese; one chapter per screen, 21 chapters).
  - The app is still in development and its screens change often, so images and wording in the manual may differ from what you see.

### From download to first launch (Windows)

For those unfamiliar with GitHub. No installation is needed.

1. Open the [latest release page](https://github.com/plexiblinp/tacpendium/releases/latest).
2. In the "**Assets**" section near the bottom of the page, click `tacpendium-windows-amd64.zip` to download it.
   - "Source code (zip)" and "Source code (tar.gz)" in the same section are the program's source code and cannot be used as the app. You do not need them.
   - Files ending in `.sha256` are for checking that the download is not corrupted. You normally do not need them (see `README.txt` for how to check).
3. Right-click the downloaded zip, choose "**Extract All**", and extract it to a folder you can write to, such as Documents.
   - Do not launch the app from inside the zip without extracting it. The settings file and logs are created in the folder the app is launched from.
4. Double-click `tacpendium-windows-amd64.exe` in the extracted folder. Your browser opens automatically and shows the app.
   - A Tacpendium icon appears in the notification area (system tray) at the bottom right of the screen. To quit, right-click the icon and choose the quit item ("終了").
   - If the browser does not open, or if you want to connect from a smartphone, see `README.txt` in the same folder (in Japanese).
   - If a warning appears and the app does not start, see "If a warning appears" below.

When a new version is released, download and extract it in the same way.

The macOS (`tacpendium-darwin-arm64.tar.gz`) and Linux (`tacpendium-linux-amd64.tar.gz`) versions are in the same section. Both are unofficial and not guaranteed to work.

### Update notifications

When a new version is released, the app tells you on the Settings screen and on the home screen (the combo list). To do this, it asks GitHub for the latest version once at startup and whenever you press "Check now" on the Settings screen. It sends only this version query; it does not send your combos or any other data. To stop these queries, write `enabled = false` under `[update_check]` in `config.toml` and restart the app. If you are using a version from before this feature was added, replace it with a new version by hand once.

### If a warning appears

Tacpendium is developed by an individual, and its distributed files are not digitally signed. As a result, Windows SmartScreen or your antivirus software may warn about it as an unfamiliar app, or stop it from starting.

- **SmartScreen** (a blue screen saying "Windows protected your PC"): click "More info", and a "Run anyway" button appears.
- **Antivirus software**: the app may be temporarily blocked as a "suspicious app". In most cases it can be started once the antivirus software has finished analyzing it.
  - Example: in the developer's environment (Norton, `0.1.0`), the app was detected as suspicious, the file was sent for analysis, and it could be started after it was judged safe about an hour later.
- If the app still cannot be started some time after being detected, please contact `plexiblinp.contact@gmail.com`. It helps if you include the name of your antivirus software, the detection name shown, and the name of the file you downloaded.
- Adding the app to your antivirus exclusions (exceptions) is **at your own risk**. Before doing so, make sure you obtained the file from the official [Releases page](https://github.com/plexiblinp/tacpendium/releases).

## About development

Development takes place in a private repository, and changes are published here in batches with each release. As a result, commits arrive here in batches, at intervals.

- Development environment, build and CI: [`DEVELOPMENT.md`](DEVELOPMENT.md) (in Japanese)
- What we accept (pull requests are not accepted; security reports, corrections to frame data, etc.): [`CONTRIBUTING.en.md`](CONTRIBUTING.en.md)
- Feedback and bug reports: [feedback form](https://docs.google.com/forms/d/e/1FAIpQLScU9atQeYhPFm1eMJrNTHItL00f1COh6NTqgnLB5HXADMThIg/viewform) (we cannot reply through it. For anything that needs an answer, use the email in [`CONTRIBUTING.en.md`](CONTRIBUTING.en.md); for vulnerabilities, use `SECURITY.md` below)
- Reporting vulnerabilities: [`SECURITY.md`](SECURITY.md)
- Support policy: [`SUPPORT.md`](SUPPORT.md)

## License

Tacpendium uses a **three-layer license structure**. The per-path assignment is defined in `REUSE.toml`, and the license texts are in `LICENSES/`.

| Layer | Covers | License |
|---|---|---|
| A. Application | Go / React code, schema, application design artifacts | `AGPL-3.0-or-later` |
| B. Game data | Moves, frame data, commands, derivations (`character_data/` and the corresponding migrations) | `CC-BY-SA-4.0` |
| C. Development operations docs and tools | AI operation rules, `scripts/`, development handover documents | `MIT` |

Layer B is factual information measured in the game and entered by hand, organized and compiled by this project. It does not claim any rights to the game itself or to names such as move names. **If Capcom or any other rights holder requests it, the relevant data will be removed promptly** (`NOTICE` §3).

**Data that you register (combos, set-ups, tags, notes) is not covered by any of the above. It belongs to you, and this software claims no rights to it** (`DATA-LICENSE.md` §0).

> **This app is designed for use within a LAN. Do not expose it directly to the internet**
> (`SECURITY.md` §1). **Set the simple password before you turn on LAN sharing mode**
> (until one is set, another device on the same LAN can set the password first).
