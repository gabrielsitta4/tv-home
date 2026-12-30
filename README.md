# tv-home

[![webOS](https://img.shields.io/badge/LG%20webOS-rooted-a50034?style=for-the-badge)](https://www.webosbrew.org/)
[![Version](https://img.shields.io/github/v/release/gabrielsitta4/tv-home?label=version&color=54a3d8&style=for-the-badge)](https://github.com/gabrielsitta4/tv-home/releases)
[![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](LICENSE)

A home screen and a settings menu for rooted LG webOS TVs. They replace LG's home and quick settings, without ads or recommendations. You get a clock, your apps, the weather, and the picture, sound and network settings over whatever is on the screen.

![Home](screenshots/home.png)

Needs a rooted TV with [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel). I use it every day on webOS 24 (release 10.3.2) and webOS 9.2 TVs. I haven't tested other versions.

## Screenshots

| All apps | App options |
| --- | --- |
| ![All apps](screenshots/all-apps.png) | ![App options](screenshots/app-options.png) |

| Quick settings | All settings |
| --- | --- |
| ![Quick settings](screenshots/quick-settings.png) | ![All settings](screenshots/settings.png) |

| Open apps | Move an app |
| --- | --- |
| ![Open apps](screenshots/open-apps.png) | ![Move an app](screenshots/move.png) |

| Idle |
| --- |
| ![Idle](screenshots/idle.png) |

## Remote

- OK opens the app. Keys 1 to 9 open the app in that position.
- Hold 1 to 9 inside any app to open the app in that position of the home. This fills the TV's own Quick Access list, so the TV shows a notice when the order changes.
- Down shows every app that is not on the home, most used first.
- The red key opens the options of an app: show or hide it on the home, move it, set its picture mode or uninstall it.
- Up goes to the settings and network buttons, which open the settings menu.
- Back lists the open apps so you can close them.
- After 1 minute idle only the clock and the weather stay, and any key brings the apps back.

The interface is in English or Portuguese, following the TV language.

## Settings menu

It opens over the current app or input. There you can change the input, brightness, picture mode, sound mode, sound output and sleep timer, or turn the screen off. "All settings" has the pages Picture, Sound, Network, Games and TV, and only shows what the TV offers for what is on the screen. LG's own settings are the last item of the TV page.

- Left and right change a slider. OK opens a list.
- Back goes one step back, and the menu closes by itself after 2 minutes.

With [LG Input Hook](https://github.com/Simon34545/lginputhook) installed:

- The Settings button of the remote opens this menu.
- The Netflix, Prime Video, Disney+, Globoplay, ivi and LG Channels buttons do nothing while their app is not installed. Buttons you set yourself in LG Input Hook are not changed.

## HDMI card

When an HDMI input opens, a small card shows its name, resolution, refresh rate and HDR for 2 seconds. It replaces LG's banner, which stays for 5 seconds and can hold the remote keys meanwhile. If the firmware has a different banner, LG's stays.

## Install

Set up SSH with your own key first, because the install script turns off the Homebrew telnet server and removes the dev-mode token apps.

Download the two `.ipk` files from [Releases](https://github.com/gabrielsitta4/tv-home/releases), or build them (below), then:

```
scp com.tvhome.app_*_all.ipk root@TV_IP:/tmp/com.tvhome.app.ipk
scp com.tvhome.settings_*_all.ipk root@TV_IP:/tmp/com.tvhome.settings.ipk
ssh root@TV_IP sh -s < scripts/tv-install.sh
```

The script installs both packages and runs `service/autostart.sh`, which bind-mounts a copy of the launcher over `/usr/palm/applications/com.webos.app.home`, so everything that opens LG's home opens this one. LG's files stay on disk. If the TV does not take the overlay, `com.tvhome.app` becomes the Home button app instead. The script is linked in `/var/lib/webosbrew/init.d/` to run on boot.

To install on several TVs, list their addresses in `~/.config/tv-home/tvs`, separated by spaces, and run `scripts/tv-deploy.sh`. It skips a TV that is showing an app, and `--force` installs anyway.

## Settings files

All optional, in `/media/developer/` on the TV.

`tvhome-weather.json`: the place for the weather, read from [Open-Meteo](https://open-meteo.com/). Without it no weather is shown.

```
{"city":"Lisbon","lat":38.72,"lon":-9.14}
```

`tvhome-inputs.json`: title and icon of an input card, and a URL to call when it opens. The key is the input app id and `icon` is a PNG on the TV.

```
{"com.webos.app.hdmi1":{"title":"Box","icon":"/media/developer/tvhome-icons/box.png","openUrl":"http://BOX_IP:8765/open"}}
```

`tvhome-ha.json`: a webhook, for example in Home Assistant, that receives the app list, free memory, storage wear and remote battery.

```
{"webhook":"http://HA_IP:8123/api/webhook/YOUR_ID"}
```

The app order is saved in `tvhome-prefs.json`.

## What it changes on the TV

- `service/lean.sh` stops LG services for voice, telemetry, ads and ThinQ, and turns off the ad and promotion settings. If you use any of them, edit the list before installing. `lean.sh restore` turns them back on.
- App preloading is turned off, except for this home.
- The HDMI card is a bind mount over one file of LG's input app and over the saved copy the TV starts that app from. LG's files stay on disk. The first HDMI input opened after an install takes about 5 seconds, while the TV saves a new copy.
- Quick Access numbers 1 to 9 follow the home, replacing what was saved there. Uninstalling clears them.
- When the TV wakes up it goes to the home. An input the TV opens by itself is sent back, except HDMI 3 when it has a signal, which is where I keep a PC (`PC_INPUT_APP` in `service/service.js`).

## If something goes wrong

- If the home fails to load on 2 boots in a row, the next boot brings LG's home back and turns this one off. Reinstalling clears it.
- A USB stick with an empty file named `TVHOME_REVERT` in its root does the same on the next boot.
- To uninstall: `ssh root@TV_IP sh -s < scripts/tv-uninstall.sh`

`scripts/tv-audit.sh` reports the state of the TV and `scripts/tv-backup.sh` saves its settings:

```
ssh root@TV_IP sh -s < scripts/tv-audit.sh
ssh root@TV_IP sh -s < scripts/tv-backup.sh > backup.tar.gz
```

## Build

Needs the webOS CLI (`npm i -g @webos-tools/cli`).

```
scripts/build.sh
```

## Credits

The overlay method comes from [glasshouse](https://github.com/rorygallagher2024/glasshouse). The service layout is adapted from [webos-custom-home](https://github.com/zzeppieri/webos-custom-home) (MIT, see `LICENSE-webos-custom-home`). The settings menu is adapted from [webos-quick-menu](https://github.com/Luciano-Gert/webos-quick-menu) (MIT, see `LICENSE-webos-quick-menu`). The font is [Inter](https://rsms.me/inter/) (OFL, see `app/fonts/Inter-LICENSE.txt`).

App names and logos in the screenshots belong to their owners. This project is not affiliated with LG.
