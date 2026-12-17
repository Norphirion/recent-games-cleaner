# Recent Games Cleaner

A [Millennium](https://steambrew.app/) plugin to hide games from the **Recent Games** shelf of your Steam library, and from the home carousel of **Big Picture**, so that older games take their place.

## Why

The Recent Games shelf only shows the 20 games Steam marks as recently used. Finished games stay there and take room, while games you still play slide off the end. Hiding the finished ones brings the others back.

## What it does

- Hover a cover in the **Recent Games** shelf and click the **crossed-out eye** to hide the game.
- Or open the game's menu (right click, or the **Options** button of a controller in Big Picture) and pick **Hide from Recent Games**. The menu of a hidden game, anywhere in your library, has **Show in Recent Games again**.
- **Big Picture** follows the same list: same hidden games, same order as the desktop shelf. A running game always stays first.
- The shelf keeps the same number of games: the next most recently played ones fill the freed places.
- A hidden game **comes back on its own when you play it again**, unless you hid it **for good**.
- The plugin's settings list the hidden games and the games in the shelf, each with a three-way switch: **Visible**, **Hidden**, **For good**.
- Nothing else changes: the game stays in your library, its collections and everywhere else in Steam.
- English, or French when Steam is in French.

## How it works

Millennium can edit Steam's interface code as it is loaded. The plugin uses this to give the Recent Games shelf and Big Picture's home carousel their own list: your library sorted by recent activity, as Steam sorts it, without the hidden games. It also adds its entry to the menu of a game. If the plugin is disabled or Steam's code changes, both simply fall back to Steam's own list.

The list of hidden games is kept in Millennium's plugin settings, on your PC. The plugin makes no network request.

## Installing

Requires a Millennium version that installs `.star` plugins (tested with 3.7.0 on Windows 11, with the Steam client of December 16, 2026).

1. Download `recent-games-cleaner.star` from the [latest release](https://github.com/Norphirion/recent-games-cleaner/releases/latest).
2. Drop it into Millennium's plugin list, or copy it into `Steam\millennium\plugins\`.
3. In Millennium > Plugins, turn **Recent Games Cleaner** on, then click **Save changes**.
4. **Quit Steam completely and start it again.** A newly enabled plugin only loads its part of Steam's interface on a full restart.

## Known limitations

- Only the Recent Games shelf and Big Picture's home carousel are affected, by design.
- Big Picture normally puts first the games launched on this PC. With the plugin, it follows the recent activity of your account, like the desktop shelf, even when no game is hidden.
- A Steam update that changes this code can make the plugin stop working until it is updated; Steam's own list then comes back.
- The game icons in the settings come from Steam's servers; games without an icon there show none.

## Building

```bash
npm install
npm run build
```

The plugin is packed by [starlight](https://www.npmjs.com/package/@steambrew/starlight) into `dist/recent-games-cleaner.star`. To try a build, quit Steam, copy that file into `Steam\millennium\plugins\`, then start Steam again: restarting the plugin while Steam runs can leave the client stuck.

## License

MIT
