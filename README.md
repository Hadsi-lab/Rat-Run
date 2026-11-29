# Rat Run 🐀🧀

A 3D browser game. You're a rat running around cities, collecting cheese and hunting for the hidden key that unlocks the next city.

- **France:** Paris → Lyon
- **Italy:** Rome → Venice
- Then a flying saucer takes you to **the Cheese Moon** 🌕

## Play

Open `index.html` through any static web server, for example:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000. To play on a phone, open that address from the phone on the same Wi-Fi, using the computer's IP address instead of `localhost`.

## Controls

| | Phone / tablet | Keyboard |
|---|---|---|
| Run | Left joystick | WASD / arrow keys |
| Turn camera | Right joystick, or drag the screen | Q/E, ←/→, or drag with the mouse |
| Jump | ⬆ button | Space |

## How it works

- **Cheese** is everywhere. Run into it to collect it (coin sound!). Gold cheese is worth 5.
- **Keys** are hidden: on a rooftop you climb with crates, in the middle of a hedge maze, or behind a tiny rat hole. The hiding spot moves every time you play a city.
- **Shop:** spend cheese on gear: skateboard, spring shoes, cheese magnet, key sniffer, jetpack.
- **Customise:** tap your rat on the home screen. Outfits, colours, hair, size and fur designs are all free.
- **Settings:** music track, volume, brightness.

Progress saves automatically in the browser.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Screens, menus, shop, level select, render loop |
| `src/game.js` | Player movement, physics, camera, collecting |
| `src/world.js` | Builds the cities, key hiding spots and the moon |
| `src/rat.js` | The rat model, outfits, hair and gear |
| `src/customise.js` | Customise screen and colour picker |
| `src/audio.js` | Sound effects and music, made in code |
| `src/items.js` | Lists of outfits, gear, hairstyles and levels |
| `lib/` | Three.js 0.160 (bundled so it works offline) |
