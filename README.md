# Unfortunate County

*(placeholder name)*

- **Play:** https://831builds.github.io/unfortunate-county/
- **Code:** https://github.com/831builds/unfortunate-county
- **Test page, four computer players in one window:** https://831builds.github.io/unfortunate-county/four.html

A first person co-op zombie survival game for one to four people. It runs in a phone's browser. Everything in it (shapes, textures, light, movement, sound) is made by code while it runs: no pictures, models, sound files or game engine are downloaded.

This file is the plan. Read it before each building step, and update it as soon as something is decided, built or tested.

## Where it stands

Version 1 is a small test yard: one house you can walk through, one shed, three guns, grenades, and zombies that arrive in waves. It exists to find out whether the controls, aiming, joining and voice feel right on real phones. It is not the open world yet.

The page and the shared rooms went live on December 26, 2026, and were checked that day on the live database: four computer players in one room, a fifth turned away, the same zombies and score for everyone, two people talking at once. That browser had no 3D and no direct lines, so the picture was only seen in the picture tests, and that game ran through the database the whole time. The other game that shares the database passed its own live check after the rules went in.

## Decisions

Made by the owner:

| Topic | Decision |
|---|---|
| Players | Up to 4, co-op, by share link or code |
| View | First person, on an upright phone, full screen |
| Walking | Hold the lower part of the screen; a joystick pops up under the thumb |
| Turning | Drag the thumb that isn't walking. A quick swipe turns much further than a slow drag (asked for after the first try, December 26, 2026) |
| Shooting | Tap the exact spot: head, arms, legs and body are separate hits. A drag never fires |
| Voice | Push to talk |
| Looks | Good graphics and animation from code alone, still easy on a last generation iPhone or a Galaxy from a few generations ago |
| First step | A small test level with zombies, a house, some guns and grenades |
| Later | An open world survival game |
| Privacy | No personal information anywhere in this repository |

Picked while building, easy to change:

- **Grenades:** tap the grenade button, then tap where it should land. No friendly fire.
- **Switching guns:** the guns you own are buttons on the right edge. Everybody finds their own copy of each gun.
- **Turning numbers:** a slow drag across the whole screen turns about 140 degrees, and a quick swipe over half of it turns you around. Up and down gets less of that boost. The menu has a turning speed slider, and the numbers are at the top of `js/input.js`.
- **Rifle:** hold a finger still to keep firing, then slide to follow somebody.
- **Reloading:** by itself when empty, or tap the ammo counter.
- **Going down:** a friend who stands next to you for about three seconds gets you up. When everybody is down, the round starts again.
- **A finger is wider than an arm,** so a tap that just misses still counts as the nearest part.
- **Waiting for friends:** nothing attacks until the person who opened the room leaves the invite menu.
- **Name:** Unfortunate County is a placeholder.
- **Tone:** dry and deadpan.

## How to play

| | Phone | Computer |
|---|---|---|
| Walk | hold low on the screen | WASD |
| Look | drag the other thumb | drag |
| Shoot | tap the spot | click |
| Grenade | button, then tap the spot | G, then click |
| Reload | tap the ammo counter | R |
| Guns | buttons on the right | 1, 2, 3 |
| Talk | hold the microphone | hold T |

A head shot ends it. An arm or leg comes off after two pistol hits. No legs means it crawls, no arms means it can only bite. The shotgun is on the kitchen table, the rifle is in the shed, and grenades are on the porch and in the shed.

**Full screen:** on Android the game goes full screen when you press a start button. iPhones have no full screen for web pages except video ([WebKit bug 206854](https://bugs.webkit.org/show_bug.cgi?id=206854), checked December 26, 2026), so on an iPhone use Share, Add to Home Screen, and open it from there.

## Playing together

1. Press **Start a game with friends**, then **Invite with a link**, or read out the six character code.
2. Friends open the link and press **Join**, or type the code.

How it works:

- **Introductions** go through a Firebase Realtime Database: who has which of the four seats, and the messages two phones need to find each other.
- **After that phones talk directly** to each other (WebRTC data channels), ten times a second. This costs the database nothing. It also means the players in a room can technically see each other's network address, so share codes with people you know.
- **When two phones can't connect directly,** their messages go through the database instead, four times a second. It plays, just less smoothly.
- **One phone runs the zombies** and tells the others. If it leaves, locks or loses its connection, the next one carries on from the last picture it got, within about three seconds.
- **The one who shoots decides what was hit,** from what was on their own screen. The phone running the zombies counts it once.
- **A seat is kept** for a minute after somebody drops out. Reloading the page and joining again gives the same seat back.
- **Voice** goes over the same lines in small pieces, only while the button is held. All four can talk at once. Nothing is recorded or stored.
- **Limits of the free database plan:** 100 connections at once, so about 25 full rooms, and 10 GB of downloads a month.

The database is shared with another game by the same maker. This game only uses the two branches in `database.rules.county.json`. Those rules are added next to the existing ones, never in place of them: `tests/merge.mjs` does that and checks that nothing else changed.

## The files

| File | What it does |
|---|---|
| `js/main.js` | the page: buttons, fingers, rooms, the loop |
| `js/game.js` | one player: walking, aiming, carrying, smooth playback of everybody else |
| `js/sim.js` | the zombies, on the phone that runs them |
| `js/net.js` | seats, direct lines, the slow road through the database, who runs the zombies |
| `js/voice.js` | push to talk |
| `js/input.js` | which finger does what |
| `js/body.js` | skeleton, clothes, every movement, and what a shot hits |
| `js/level.js` | the yard, walls, ways around things, where things lie |
| `js/gfx.js` | the renderer and its automatic speed control |
| `js/geo.js`, `js/guns.js`, `js/fx.js`, `js/scene.js` | shapes, guns, blood and smoke, putting one picture together |
| `js/audio.js`, `js/words.js` | sounds, everything the game says |

**Speed:** the yard's shadows are drawn once and kept, every body is one draw call (about 30 for a whole picture), and the picture gets smaller by itself when a phone falls under 50 frames a second. After that grass, moving shadows and surface detail go, in that order. The menu can show the frame rate.

## Running and testing

Any static web server works, for example `python3 -m http.server`. Adding `?stats=1` shows connection details, `?bot=1` lets the computer play, and `?blind=1` runs everything but the picture, for a test browser with no 3D. `four.html?n=5` adds a fifth player who should be turned away. `lines.html` shows whether a browser can open direct lines at all.

| Test | What it checks |
|---|---|
| `tests/solo.mjs` | 7 minutes of play, nobody gets stuck, tapped part = hit part |
| `tests/fingers.mjs` | walking, turning and tapping at the same time |
| `tests/four.mjs main`, `drop`, `relay` | four players, dropping out and coming back, no direct lines |
| `tests/rules.mjs` | 50 attempts on the database rules |
| `tests/page.mjs` | the whole page, its buttons and fingers, without a browser |
| `tests/look.mjs`, `tests/play.mjs` | pictures of the game to look at |

The network tests need the Firebase database and sign-in emulators on ports 9000 and 9099. The tests expect their tools in `/home/user/tools` (gl, @roamhq/wrtc, @napi-rs/canvas, pngjs, jsdom) and `/home/user/fb` (firebase, firebase-tools).

## Not tested yet

- The picture in a real browser on a real graphics chip. It has only been drawn by the picture tests.
- Real phones: how the thumbs feel, heat, battery, frame rate, sound by ear.
- Voice between real microphones.
- Direct connections between different mobile networks.

## What comes next

1. Fix whatever real phones show: turning speed, how wide a tap counts, button places.
2. Make the place bigger: a road, a few houses and a gas station, loaded in pieces, so walking somewhere becomes a decision.
3. Survival: things to find and carry, boarding up windows, day and night, progress that stays.
