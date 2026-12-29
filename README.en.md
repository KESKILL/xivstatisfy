# XIVStatisfy `beta 1.2`

[Français](README.md) · **English**

**The fan-made app to follow your Final Fantasy XIV character.** Free, in English and French, for Windows and Android. It's a beta: tell me what goes wrong in the [Issues](https://github.com/KESKILL/xivstatisfy/issues).

Made by **Cheeki Breeki [Lich]**.

### [⬇ Windows](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy-Installation.exe) · [⬇ Android](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy.apk) · [See the tour](https://keskill.github.io/xivstatisfy/en/)

![A character overview: portrait, player level and collections](docs/images/en/apercu.jpg)

## What it does

| | |
|---|---|
| **Collections**<br>Mounts, minions, achievements, relics, hairstyles, cards… What you have, what is missing, and how to get it.<br><br>![Collections](docs/images/en/collections.jpg) | **Jobs and gear**<br>Your levels, what you wear, the pieces to replace first and the best sets for each job.<br><br>![Jobs](docs/images/en/jobs.jpg) |
| **Every item in the game**<br>Where to buy, trade for, craft or find each item, with its market price and weapons in 3D.<br><br>![Items](docs/images/en/objets.jpg) | **Hunts and exploration**<br>Spawn points, timers, treasure maps, vistas and quests.<br><br>![Hunts](docs/images/en/chasse.jpg) |
| **Guides**<br>Getting started, gearing up, earning gil, finishing your relics, step by step.<br><br>![Guides](docs/images/en/guides.jpg) | **Eureka, Bozja, Occult Crescent and raids**<br>Guides, timers, rewards, and strats with their timeline.<br><br>![Eureka guide](docs/images/en/guide.jpg) |

Also: your FF Logs fights, a crafting simulator, gathering, ocean fishing, submarines, Island Sanctuary,
Mini Cactpot, Wondrous Tails, a profile with a player level, and themes to change the look.

## Install

**On Windows** 10 or 11, with Microsoft Edge (or Chrome) and an internet connection:

1. Download [XIVStatisfy-Installation.exe](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy-Installation.exe).
2. Run it and follow the window. You don't need to be an administrator.
3. Open the app from its icon and search for your character.

The program is not signed: Windows may show an “unknown publisher” warning.

**On Android** (7 or later): download [XIVStatisfy.apk](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy.apk) and open it. The phone asks you to allow
the installation because the app doesn't come from the Play Store. It works without a PC, but without 3D models or the Live tab. It tells you when a new version is out.

**Update:** on Windows, the app updates itself when you open it, from beta 1.2 on. From 1.1, run the new installer once. Settings, notes and key are kept.
**Uninstall:** Windows Settings, Apps.
**Change the language:** in the app, Settings, Language. The first time, it follows your system.

## Questions

**Are the 3D models included?**
No. This repository and the installer contain no game models. The app reads them, read-only, from Final Fantasy XIV installed on your PC.
The installer finds the game by itself, and you can choose its folder. Without the game, everything else works.

**Why don't my fights show up?**
You need your own FF Logs key, which is free. The app explains how to create it, under Duties. It stays on your device.

**Where is my data?**
On your device, in the app's folder. Friends, photos and events are only shared between players who use the same server.

## Run from the code

With [Node.js](https://nodejs.org) 18 or later, nothing else to install:

```
node server.js
```

Then open <http://localhost:8080>. To build the Windows installer: `node app-pc/construire.js`.

## Credits

Data from Teamcraft, wtfdig, ffxiv-huntmaps-maker and HuntHelper: see [CREDITS.md](CREDITS.md).

FINAL FANTASY XIV © SQUARE ENIX. A non-commercial fan project, neither affiliated with nor endorsed by Square Enix.
