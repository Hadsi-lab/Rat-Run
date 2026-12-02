# Rat Run 🐀🧀

A 3D browser game. You're a rat running around cities, collecting cheese and hunting for the hidden key that unlocks the next city.

A trip around the world, two cities per country, joined by a glowing border:

| Country | Cities | Famous places |
|---|---|---|
| Australia | Sydney → Melbourne | Opera House on the water, Harbour Bridge you can walk across (or climb!) to North Sydney, Circular Quay ferries, Sydney Tower · Flinders St clock, Eureka Tower, trams |
| Japan | Tokyo → Kyoto | Tokyo Tower, Shibuya crossing · pagoda & torii gates, Golden Pavilion, cherry blossoms |
| China | Beijing → Shanghai | Forbidden City, Temple of Heaven, Great Wall · Oriental Pearl Tower, Shanghai Tower, the Bund |
| India | Delhi → Agra | India Gate, Red Fort, Lotus Temple · Taj Mahal, Agra Fort |
| Egypt | Cairo → Giza | mosque, bazaar, the Nile · Great Pyramid (climb it!), Sphinx |
| Italy | Rome → Venice | Colosseum, Pantheon, Trevi Fountain · canals, St Mark's |
| France | Paris → Lyon | Eiffel Tower, Arc de Triomphe, Louvre · fountain, Fourvière basilica |
| United Kingdom | London → Edinburgh | Big Ben, London Eye, Tower Bridge, red buses · Castle Rock, Scott Monument |
| Norway | Oslo → Bergen | Opera house roof you can walk up, City Hall, fjord · Bryggen's red wooden houses, fish market |
| USA | New York → Honolulu | Statue of Liberty, Empire State, Times Square, yellow cabs · Aloha Tower, beach, Diamond Head |
| Brazil | Rio de Janeiro → São Paulo | Selarón Steps, Lapa Arches, Copacabana, Sugarloaf & Christ the Redeemer · MASP, Copan |

Each city has its own buildings, roofs, trees, street details and traffic.

- Then a rocket flies you to **the Cheese Moon** 🌕. Getting there means you've beaten the game; the moon is covered in giant cheeses to explore.

Watch out for the **evil chef** (dressed for each city) and **cats**. If they catch you, you lose everything you got in that city, including its cheese. Gear you bought is safe.
**Dogs**, **people** and **cars** can knock you onto your back for a moment, but you don't lose any cheese. Cars drive on the left in Australia and Japan.

## Play

Open `index.html` through any static web server, for example:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000. To play on a phone, open that address from the phone on the same Wi-Fi, using the computer's IP address instead of `localhost`.

## Install it on a phone

The game is published with GitHub Pages at **https://hadsi-lab.github.io/Rat-Run/** (Settings → Pages → Deploy from a branch → this branch, folder **/ (root)**).

- **Android (Chrome or Samsung Internet):** open the link, then menu (⋮ or ☰) → **Install app** / **Add to Home screen**.
- **iPhone (Safari):** open the link, then Share → **Add to Home Screen**.

It then opens full screen from its own icon and works offline once it has loaded. When the game is updated, change `VERSION` in `sw.js` so phones fetch the new files.

## Controls

| | Phone / tablet | Keyboard |
|---|---|---|
| Run | Left joystick | WASD / arrow keys |
| Turn camera | Right joystick, or drag the screen | Q/E, ←/→, or drag with the mouse |
| Jump | Jump | Space |
| Duck (hide from the chef) | Duck | C |
| Use your gear | Item | F |
| First-person view | POV | V |

## How it works

- **Cheese** is everywhere. Run into it to collect it (coin sound!). Gold cheese is worth 5.
- **Borders:** the two cities in each country are joined by a glowing see-through border. Find the key and it fades away; walk through to reach the next city, or walk back any time. Unlocked cities can also be visited from the Map.
- **Keys** are only in your newest city. They're hidden: on a rooftop you climb with crates, in the middle of a hedge maze, or behind a tiny rat hole. The hiding spot moves every time you play a city.
- **Other rats** live in every city: some scurry about, some just chill, many dressed up. Bump into one to say hi.
- **Shop:** tap Shop (or walk up to the market stall near the start of each city) to visit the shopkeeper rat, who wears local clothes in every city. Spend cheese on gear: skateboard, spring shoes, cheese bait, cheese magnet, key sniffer, jetpack. Pick which one is on your ITEM button in **Items**.
- **Map:** swipe to spin the Earth and tap an unlocked city to teleport there.
- **Customise:** tap your rat on the home screen. Outfits, colours, hair, size and fur designs are all free.
- **Settings:** your name and profile picture (your own rat, other rats, cheese or the moon), music track, volume, brightness.
- **Background:** change the home screen background: one colour, two colours blending, or a glow, plus patterns.

- **Go inside buildings:** each city has about 11 places you can enter through the front door or a rat hole in a side wall: restaurant kitchens (watch out for the cook!), shops, houses (sometimes with a pet cat) and cafés or bakeries. Run under tables, climb couches and shelves, and grab the cheese.

Progress saves automatically in the browser.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Screens, menus, shop, items, loading screen, render loop |
| `src/game.js` | Player movement, physics, camera, collecting, chef AI |
| `src/world.js` | Builds the cities, key hiding spots and the moon |
| `src/chef.js` | The evil chef, his outfits and animation |
| `src/animals.js` | Cats, dogs and people |
| `src/interior.js` | Buildings you can go inside |
| `src/cities.js` | Each city's roofs, trees, vehicles, street details and scenery |
| `src/landmarks.js` | The famous places |
| `src/ratfolk.js` | The other rats and the shopkeeper's outfits |
| `src/profile.js` | Profile picture, name and background editor |
| `src/globe.js` | The spinning Earth map |
| `src/rat.js` | The rat model, outfits, hair and gear |
| `src/customise.js` | Customise screen and colour picker |
| `src/audio.js` | Sound effects and music, made in code |
| `src/items.js` | Lists of outfits, gear, hairstyles and levels |
| `lib/` | Three.js 0.160 (bundled so it works offline) |
