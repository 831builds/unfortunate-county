# Unfortunate County

*(placeholder name)*

- **Play:** https://831builds.github.io/unfortunate-county/
- **Code:** https://github.com/831builds/unfortunate-county
- **Test page, four computer players in one window:** https://831builds.github.io/unfortunate-county/four.html

A first person co-op zombie survival game for one to four people. It runs in a phone's browser. Everything in it (shapes, textures, light, movement, sound) is made by code while it runs: no pictures, models, sound files or game engine are downloaded.

This file is the plan. Read it before each building step, and update it as soon as something is decided, built or tested.

## Where it stands

Eight levels in a row, and a practice yard. **Tuttle Street** is the first real level: three blocks of houses and apartments, about 340 meters from end to end, with every road out blocked by something. Nine of the 24 buildings right by the street are open. In the gray one with the steep gable, the front door leads to a flight of stairs and an apartment under the roof. The **practice yard** is the old test block: a house, a shed, a warehouse next door and a road around it, with doors you can board up. Both have the car, six guns, four things to swing, grenades, cars and barrels that blow up, and zombies. In the yard they arrive in waves. On the street an armored bus sets the pace. Whoever starts a game picks the place, and everybody who joins goes there.

The street is being built in three steps:

1. **The street itself** (done, December 26, 2026): roads, blockades, about 40 buildings from the outside, the health bar at the top.
2. **Going inside** (done, December 26, 2026): about a third of the buildings by the street open up. Loot in them: food that heals a little, bandages that heal more but take a few seconds, body armor that takes part of each hit until it breaks, better guns, wood. It lies somewhere else each game.
3. **Holding out** (done, December 26, 2026): hordes, and windows that can be shot through and boarded up like doors.
4. **The armored bus** (done, December 27, 2026): see below. It replaced the timed hordes on the street.

### The levels (December 27, 2026)

When the bus reaches the end of a level, it goes on to the next one, and everybody in the room comes along. You keep your guns, ammo, wood, bandages, armor and the score. If it doesn't make it, you start that level again. After the last one it starts over at the first, with bigger crowds. Every level can also be picked on the front page.

1. **Tuttle Street:** three blocks of old houses.
2. **Dogwood Street:** quieter blocks, with a corner market, a laundromat, a small church you can walk into, and a playground where the swings don't need anybody.
3. **Graves Avenue:** a wide avenue with a graveyard along the left side. You can walk in. There are about 200 stones, a family vault somebody may be hiding in, and nine open graves that they climb out of.
4. **Stadium Way:** playing fields with a row of flags, a locker room, a stadium in the background, and a place to eat.
5. **Toll Road:** two motels, a gas station, a diner, a laundry, a garage and a car lot, and then a bridge over a high river. 
6. **Fairground Road:** houses on one side, and on the other a county fair that nobody switched off: a Ferris wheel and a carousel that really turn, stalls, a big top, two barns and a fun house. The way out of the county is at the end.
7. **Timber Road:** the next county. Cabins in the woods, a sawmill whose saw is still running, a bunkhouse, a campground and a timber bridge over a creek.
8. **Harbor Street:** a small harbor town with three piers, two canneries, a boathouse, a lighthouse that turns, and a ferry with its door open. Some of the zombies climb up out of the water. After this one it starts over at level 1, with bigger crowds.

Levels 2 to 8 have 14 to 20 open buildings each, and at least six of those have a real second floor. The layout loosely follows a real neighborhood. Every name, sign and room is made up.

### The armored bus

It starts at the south end of the street and drives very slowly to the north end. A trip takes about nine minutes.

1. Somebody shouts for help from a house, about every 17 seconds. You hear which side it comes from. Their words show under the compass, and a yellow tag on the edge of the screen says which side they are on: their name, sideways, while they shout, and a small ! in between. A yellow dot shows on the compass the whole time. The bus stops at that house.
2. Go in and find them. They need 30 seconds to pack, and only while somebody is in the house with them.
3. That's when the horde comes. It goes for the players in the house, not for the bus. Shut the door, board what you can, shoot through the gaps.
4. Walk them to the side door of the bus. It opens on the side that faces the house and shuts behind them. They follow whoever is closest, and run the last stretch on their own.
5. After five rescues comes the end of the road. The bus needs 60 seconds to clear the wreck, and you hold them off. Then you've won.

The numbers are `BUS` at the top of `js/bus.js`, and the size of a crowd is `swarm` in `js/sim.js`.

### Who else is on the street

| Who | What they do | What to do about it |
|---|---|---|
| The party | togas and party hats, still holding red cups. They arrive together | nothing special |
| The brute | a head taller than a door. Walks through a shut or boarded door in one blow, hits hard | shoot the legs first. Until one is off, only a third of a shot gets through to the chest and head |
| The screamer | sees you from 17 m, breathes in for 1.7 seconds and calls everybody. For 9 seconds they all run, and more come | any hit while she breathes in stops her |
| The mail carrier | still delivers | drops a package: ammo and one more thing, a copy for everybody |
| The dogs | fast, low, through a broken window without slowing down | they don't take much. Boards stop them |

At the end of a trip there's a score card: kills, headshots, people saved, and one award each. Every phone counts its own player's habits and works out the same awards. The numbers are in `js/sorts.js` and `js/awards.js`, the lines in `js/words.js`.

### What can happen on a trip

- **Heaps in the road:** two a trip, between the stops. The bus waits. Stand next to the heap and it gets moved in 11 seconds, faster with more people or with a crowbar or an axe in your hands. A grenade does it at once.
- **Somebody won't leave:** one or two a trip want the cat, the guitar or the leftover pizza first. It's in the same house or in one close by, marked in pink on the compass. Walk over it to pick it up, and bring it. The crowd only comes once they start packing.
- **Lend them a gun:** with a gun to spare, stand next to them and hand it over. They shoot what comes close, not very well, and it counts for you. You get it back at the bus with a few more rounds.
- **Generators:** two a trip, beside a house. Start one and it runs for 60 seconds, with lights and one song that is made by code. Everybody who isn't right next to you goes there, until it's empty or they've broken it. Each one works once.
- **The gun on the roof:** climb the ladder at the back of the bus. 120 shots, and 40 more for everybody you save. One person at a time. Nothing can reach you up there, so whoever is after you hits the bus instead.
- **Night and rain:** the trip starts in the evening sun. The further the bus gets, the darker it is, and from a third of the way on it rains. Everybody has a flashlight that points where they look. The bus tells the time, so it's the same on all four phones. The eight levels are one long night and the day after: dusk and rain in the first, a storm in the second, fog along the ground in the third, in the fourth the sun comes up, the fifth is in the morning, in the sixth it gets dark again, the seventh is a foggy night in the woods, and the last one ends in the morning.

The numbers are in `js/road.js` and at the top of `js/bus.js`.

### The big one at the end

Every level ends with the bus waiting while everybody left on the street comes to say goodbye. Seven seconds in, somebody big shows up who doesn't want it to leave: the Block Captain, the Crossing Guard, the Groundskeeper, the Mascot, the Toll Collector, the Pie Champion, the Foreman and the Captain, one per level. All invented.

Each has three moves out of four, and every one has a windup you can see. A **slam** hurts within 4.8 meters: step out of the red circle, or be in the air. A **throw** lands inside the circle on the ground. A **charge** goes in a straight line until something solid stops it, and then it stands there dazed and takes 70% more. A **call** brings more of the others. Doors don't stop any of them. The more of you there are, the more it takes. It ignores the bus, and while it's there the bus takes less damage from the rest. The bus leaves once it's down, or after 45 extra seconds, when the driver has had enough. It leaves two packages. The numbers are in `js/bosses.js`.

You can tell who it is from the other end of the street: the block captain carries the rules on a board overhead, the crossing guard has cones on the shoulders and two flags, the groundskeeper comes with a wreath, a lantern and a crow, the toll collector still wears the booth, roof and all, the pie champion balances the runners-up, the foreman has the saw in the back, and the captain never got out of the net.

### Who you are

Four people, and each does one thing better. Two of the same is fine. Pick next to your name on the start screen, or in the menu during a game.

| Who | Better at |
|---|---|
| Dot | runs 10% faster and 70% longer, and gets their breath back sooner |
| Hank | boards, road blocks and bus repairs go twice as fast, starts with 6 wood and can carry 20 |
| Pilar | bandages in half the time, and it gives everybody within 4.5 meters 45 health. Gets people up twice as fast. Starts with 2 bandages and can carry 5 |
| Lou | a fourth gun, 50% more out of every ammo box, starts with 4 grenades and can carry 8 |

Your shirt keeps the color of your seat, so you can still tell two of the same apart. The numbers are in `js/who.js`.

### Picked for the street (December 27, 2026)

Picked by the maker from a list of twenty, built in batches: the brute, the screamer, the mail carrier, the dogs, the party crowd, the score card, porch roofs, the frat house, survivors who take a gun, survivors who refuse to leave without something, road blocks, a generator with a stereo, night and rain, and the gun on the bus roof (**all done**). After that, one new level for each next stretch of road, with a graveyard to walk into and houses with a real upstairs (**done**, see The levels).

The page and the shared rooms went live on December 26, 2026, and were checked that day on the live database: four computer players in one room, a fifth turned away, the same zombies and score for everyone, two people talking at once. That browser had no 3D and no direct lines, so the picture was only seen in the picture tests, and that game ran through the database the whole time. The other game that shares the database passed its own live check after the rules went in.

## Decisions

Made by the owner:

| Topic | Decision |
|---|---|
| Players | Up to 4, co-op, by share link or code |
| View | First person, on an upright phone, full screen |
| Walking | Hold the lower third of the screen; a joystick pops up under the thumb. Looking and shooting start only above that line (the owner drew it at two thirds of the way down), and a drag that starts above keeps looking when it slides below |
| Turning | Drag the thumb that isn't walking. A quick swipe turns much further than a slow drag (asked for after the first try, December 26, 2026) |
| Shooting | Tap the exact spot: head, arms, legs and body are separate hits. A drag never fires |
| Voice | Push to talk. When the game opens, a pop-up asks for the microphone and shows a thumb that stays on the button while it talks. Holding a button for two seconds closes it |
| Tips | Four of them: the microphone, where to tap, the trash, a blocked road. Each comes up once on a phone, stays gone after updates, and can be brought back under How to play in the pause menu |
| Leaving | The pause menu says Resume and Leave. Leave asks once more and says what it costs you |
| Looks | Good graphics and animation from code alone, still easy on a last generation iPhone or a Galaxy from a few generations ago |
| Marks | Shooting leaves a mark on whatever you hit |
| Who is here | A list of the players with how many zombies each one got |
| Explosions | Cars blow up when you hit the gas tank or the engine. Red barrels in some places blow up too |
| Guns | More of them, with a big magnum and a heavy .50 pistol |
| Gore | More of it. Heads burst |
| Warehouse | A business and industrial warehouse next door |
| Language | English or Spanish, with a button on the main menu. The phone remembers it, a phone set to Spanish starts in Spanish, and everybody in a room reads their own |
| The bus | A big armored bus drives very slowly from one end of the street to the other. When somebody shouts for help in a building, it stops there. Bring that person to the bus, and defend the bus and the person. The horde goes for the players in the house, not straight for the bus |
| Boarding up | Collect wood from piles, tap a hammer icon on a door to board it shut. Zombies take a while to break through |
| Doors and windows | Every house you can enter has its door standing open. From inside it can be shut, then boarded. Glass breaks when you shoot it, for everybody, and stays broken. A shut door without boards holds one zombie about eight seconds, glass holds it for one blow, and it climbs in through big ground floor windows |
| Car | One you can drive, and a road that loops around the block. The camera goes behind the car. It steers with the same thumb that walks |
| Weapons carried | Three guns at most (four for Lou), plus one melee weapon, all in one pop-out wheel instead of a row of buttons |
| Damage and aim | True to the kind of gun. Weak guns don't kill in one hit |
| Ammo | It runs out, the pistol's too. In the main game it is scarce, but nobody should be running out all the time |
| Sound | No crickets: they sounded like a phone ringing |
| Updates | Anything bigger than a small fix goes out by itself once it's tested |
| First step | A small test level with zombies, a house, some guns and grenades |
| First level | One street with houses. The other roads are blocked by wrecks, fences and other random things. About a third of the buildings can be entered |
| Loot | Food heals. Bandages, body armor, better guns and wood are in the houses |
| Hordes | They force you to hole up in a house and shoot through windows and doors |
| Health | A bar at the top of the screen |
| Text | No big text for no reason: a small title, small messages |
| Compass | A white dot in the middle is you |
| Later | An open world survival game |
| Privacy | No personal information anywhere in this repository |

Picked while building, easy to change:

- **Upstairs:** everybody carries their own height, and that decides which floor they're on (`floorAt` and `UPS` in `js/level.js`). Upper floors have their own rows in the map of ways, joined to the ground where the stairs or a window are. So there can be a room above a room, for players, zombies, survivors, shots and grenades alike.
- **Three houses have two real floors:** a hall with stairs, rooms on both sides, the same again upstairs, and a window over the porch you can climb out of. From the porch roof you can shoot, but they come up the stairs and out of the window after you. You can drop down, they can't.
- **The house with the party:** the most to find on the street, and the most zombies. Some are still inside when you get close. The letters over the door are made up and stand for nothing.
- **Loot:** the host picks one number per game and sends it along. Every phone works out the same places from it.
- **The street's gaps:** every blockade and back fence has gaps where a zombie fits and you don't. That's how they get in, from 29 spots. `tests/street.mjs map` proves there's no way out.
- **Left behind:** a zombie more than 62 meters away from everybody takes a shortcut and turns up at a gap closer by.
- **Grenades:** tap the grenade button, then tap where it should land.
- **Switching weapons:** hold the weapon button and everything you carry fans out around the thumb. Slide to one and let go. A quick tap goes back to the one before. Everybody finds their own copy of each weapon.
- **A fourth gun** is never picked up by itself. An icon offers a trade for the gun in your hands, which then lies there instead. Melee weapons work the same way.
- **Everybody starts with** a pistol (12 and 60 spare) and a hammer, which never runs out. A box of ammo gives 36 for the pistol, more than for most other guns.
- **Wood:** six piles, 4 pieces each, again after 40 seconds. You can carry 12. A door takes 4 boards, the shed 5, a loading door 8. One tap nails them all up, about three a second.
- **Boards:** each one takes 8 blows. One zombie needs about 40 seconds for a full door, four need about 14. They look for another way in first, and only go for the boards when the way around is long. You can shoot through the gaps. Boards can be taken down again, and the wood comes back.
- **The car:** four seats. Passengers shoot, the driver can't. From 6 meters a second it kills what it hits, and every hit slows it. Three shots in the engine or the gas tank blow it up, which costs the people inside 40 health and throws them out. When the driver leaves or drops out, the next one in the car takes the wheel. A new car comes with the next wave, or after the next rescue.
- **Rescues:** five a trip, from different houses each time, and the gray house is always one of them. There are six people to save, and each has things to say.
- **The bus can be lost.** It takes 240 blows. Zombies only bother with it when they're right next to it and none of you is near, four at a time, and a few more at the end of the road. One piece of wood repairs a tenth of it, and every rescue repairs some. Without a bus the trip starts over, the same as when everybody is down.
- **The one you save can be hurt too.** When they go down, stand next to them for about three seconds. After 22 seconds without anybody they're gone, and the bus goes on without them.
- **The bus has a folding door on each side,** just ahead of the front wheels, black inside. Only the one facing the house opens, when the bus stops, and it shuts once the survivor has climbed in (asked for by the owner, December 26, 2026, in place of an open back).
- **The sprint button** sits below the line, but the finger on it can still drag to look. Otherwise nobody could turn while running.
- **After each rescue** food, wood and ammo are back, with new barrels and a new car.
- **After a won trip** you keep what you carry, and the next trip is harder: about a third more zombies each time.
- **The shout** is made by code, like every other sound: a buzz and three narrow bands, one voice per person. The words are only on the screen.
- **Two or three zombies work on one door,** the rest look for another way in. Never more than 24 at once.
- **Coming late:** you start behind the bus, wherever it is.
- **Zombies come from the side you're on,** never from right next to anybody.
- **Blasts hurt players** (December 26, 2026): grenades, barrels and cars, your own and your friends'. Right next to one it costs up to 95 (car), 85 (grenade) or 75 (barrel) of your 100 health, and nothing at the edge of its reach. A wall in between stops it, and sitting in a car halves it. The numbers are `BLAST` at the top of `js/boom.js`.
- **What sets a parked car off:** the engine is everything under the hood. The tank sits low behind the back seat, on both sides. Doors, windows, roof and wheels only take marks. A blast sets off other cars and barrels close by, a moment later. New barrels stand there every third wave, or after each rescue; wrecks stay until the round starts again.
- **Kills belong to the person,** not the seat. They last through new rounds, reloads and dropped connections, for as long as somebody is in the room. For that, each browser keeps one random word that says nothing about who you are.
- **The new guns:** a magnum revolver (six shots, one in the body is enough), a .50 pistol (seven shots) and a submachine gun. The big ones make a bigger mess, and everybody sees the same size of mess.
- **Limits that keep old phones happy:** 60 marks, 48 wounds, 58 stains, 5 bursts of pieces. The oldest one goes first.
- **Turning numbers:** a slow drag across the whole screen turns about 140 degrees, and a quick swipe over half of it turns you around. Up and down gets less of that boost. The menu has a turning speed slider, and the numbers are at the top of `js/input.js`.
- **Rifle:** hold a finger still to keep firing, then slide to follow somebody.
- **Reloading:** by itself when empty, or tap the ammo counter.
- **Going down:** a friend who stands next to you for about three seconds gets you up. When everybody is down, the round starts again.
- **A finger is wider than an arm,** so a tap that just misses still counts as the nearest part.
- **Waiting for friends:** nothing attacks until the person who opened the room leaves the invite menu.
- **Name:** Unfortunate County is a placeholder.
- **Tone:** dry and deadpan.

## Deathmatch

Two square maps, picked on the start screen next to the practice yard:

| Map | What it is |
|---|---|
| Last Court | a dead end street with four homes and a garage around it, inside one big fence, at dusk |
| Stash and Go | a self storage place at night in the rain: rows of containers and a two-story office in the middle |

- Everybody against everybody, with zombies in between. They go for whoever is closest.
- The first to 20 kills wins, or whoever is ahead after 8 minutes. Then a new match starts by itself.
- You're down for 4 seconds and come back where the others aren't, with a pistol and a hammer. Every other gun lies around once, somewhere else every match.
- The others leave bloody footprints: up to 20 yards long, gone after 10 seconds. The compass doesn't show the others here.
- Seats that nobody takes can go to bots: none, easy, medium or hard. When a friend joins, a bot gets up.
- A gun does less to a person than to a zombie, so nobody drops from one shot, except from a shotgun up close, an ax, or a big gun to the head.

It's in `js/arena.js` (the maps) and `js/duel.js` (the rules and the bots). Whoever hits somebody tells that phone, and the one who gets hit works out the rest. The host counts.

## How hard

The regular levels come in medium, which is the normal game, and hard: 30% more zombies, 12% faster, 20% tougher, and they hit 40% harder. Whoever starts the game picks, for everybody.

## How to play

Each time you open the game and get into a level, a small picture shows where to tap: a finger on a zombie's head. Alone, the game waits until you press OK. "Don't show this again" keeps it away on that phone.

| | Phone | Computer |
|---|---|---|
| Walk | hold in the lower third | WASD |
| Sprint | hold the runner button. The same finger can still drag to look | hold Shift |
| Jump | the button above the runner. The same finger can still drag to look | Space |
| Look | drag above that | drag |
| Shoot | tap the spot, above that | click |
| Grenade | button, then tap the spot | G, then click |
| Reload | tap the ammo counter | R |
| Weapons | hold the weapon button, slide, let go. Tap for the last one | 1 to 4, Q |
| Drop a gun | while the wheel is open, the red button on the left | X |
| Board up, get in, trade | tap the icon | E |
| Drive | the walking thumb: push where you want to go | WASD |
| Talk | hold the microphone | hold T |

No legs means it crawls, no arms means it can only bite. 

**On the street** things lie somewhere else each game, but in the same places for everybody in it. The shotgun is always in one of the three houses closest to the start. The other guns are each in a different house. There's always some ammo and wood outside.

| Thing | What it does | Comes back after |
|---|---|---|
| Food | +25 health right away. It stays where it is when you're not hurt | 5 minutes |
| Bandage | +60 health, takes 3.5 seconds, shooting stops it and you keep it. Three at most. Tap the cross, or B | 5 minutes |
| Body armor | takes 60% of each hit until it has taken 100. Thin blue bar under your health | 5 minutes |
| Ammo, wood, grenades | as in the yard | 150, 60 and 240 seconds |

Without any of that you only recover to 40 health on the street. In the yard you recover all the way.

In the practice yard the shotgun is on the kitchen table, the rifle is in the shed, the magnum is on the bed, the .50 is on the picnic table, and the submachine gun is on the crate right of the house. Grenades are on the porch, in the shed and in the warehouse office. The bat is on the porch, the axe is by the wood pile next to the house, and the crowbar is on the bench in the warehouse.

### What they wear

The ordinary zombies come in 50 outfits: eighteen you meet anywhere (a chef, a biker, somebody straight out of the shower), four or five that belong to each level (a marching band by the stadium, brides and a judge in the graveyard, divers at the harbor) and once in a while a mall Santa. Colors, prints, hair, skin, dirt and blood are worked out per zombie from its number, so hardly any two look the same, and they look the same on every phone without sending anything. How it went for them shows too: at the harbor a third of them drowned and are blue, with the color washed out of their clothes, in the graveyard many are pale with clay, in the woods some have moss, and everywhere a few are ash grey, bruised or yellow. The brutes and the party crowd have wardrobes of their own: a bouncer, a butcher, a wrestler, a linebacker, a mover, and a man who went to bed in striped pajamas and woke up the size of a door. A screamer can also be an opera singer or somebody from the choir, and the mail carrier has a vest for December and a coat for the rain. The shapes are made once. A shape only says "the color of the shirt here", and the graphics chip fills it in, so a crowd costs no more than before.

They also come in builds: heavy, thin and everything between, tall and short. And everybody died in their own way, so some walk with a broken neck, some hunched over, some twitching, some half asleep and some sideways. Aiming follows the shape: a heavy one is easier to hit in the belly.

Up close, no two faces match either: sunken eyes, blotches, veins, a mouth that has been busy, and now and then half a face with the skin gone. The dogs have coats of their own, plain, patched or spotted, and still wear their collars.

About every third one also has something on it from before or from the end: a cleaver, three arrows, an umbrella that went all the way through, a road sign, a traffic cone, a bear trap, a bag of groceries, a coffee, a phone that's still ringing out. They're in `js/extras.js`, one shape each, and any outfit can have any of them that fits.

And they have hair. A bob, pigtails, dreads, a mullet, a beehive, curlers that were in for the weekend, braids or a ponytail coming out from under a cap, a moustache, a chin beard: sixteen in all, in whatever color theirs is, on about four in ten of them (`js/hair.js`).

Two outfits mean something. Half the *cops* drop a pistol: if you have one, you take its 12 bullets. Half the *nurses* drop a first aid kit: 50 health when you're under 75, otherwise a bandage to keep. Both blink on the ground, everybody gets their own, and they're gone after two and a half minutes.

When you stand on something and can't use it, the game says why, once for each thing. With full hands a button offers to trade for a cop's pistol. A gun somebody put down that you already have offers its ammo on a button, never by itself, because it can be meant for a friend. Guns on the ground lie on their side, and the short ones are drawn bigger, so you can tell them from above.

To add one, add a line to `js/outfits.js`: the pieces it wears, the colors to choose from and the prints.

### Coming back as a zombie

Only with friends. When you go down and nobody gets you up within 20 seconds, you turn. You keep playing: you walk, a tap swings at whatever is in front of you, and doors you hit give way in the end. A swing costs a friend 6 health and shoves them, but it can't finish anybody off. The other zombies leave you alone. Friends can't walk through you, and one shot from them knocks you over for four seconds. The next time somebody gets a survivor on the bus, you're a person again, next to the bus door, with everything you were carrying. Nobody turns during the last stand, and whoever already had is a person again when it starts. When everybody left is down or turned, the trip starts over, the same as before. Alone, going down still ends the trip.

Numbers are in `js/undead.js`.

### The dog

In every level a good dog waits beside a house, in a different spot every trip. When you're close you hear it whine and it shows on the compass. Take it along and it's yours, also in the next level.

- It follows the way you went, sits when you stop, and gets in when you drive.
- It barks at a zombie behind you or on the other side of a wall. After a bark, everybody's compass reaches 36 meters instead of 22 for a few seconds.
- When you're low on ammo it goes and gets a box off the ground, at most every 35 seconds.
- Nothing ever happens to the dog.

Its owner's phone decides where it goes. If they leave the game, it goes to the next player. It's in `js/pup.js`.

### Wildlife

It got the animals too.

- **Deer** come along with the crowd in the woods, and sometimes past the graveyard. They're faster than you and hit hard, but one good shot to the head is enough.
- **Raccoons** live in the garbage cans on the sidewalks, up to four cans a trip. Come within three meters and the can goes over. Two of them, or three when you're not alone.
- **Gulls** circle over the two levels by the water. When you're outside, one dives and takes a box worth of rounds for the gun you have the most for. Shoot it and it drops a package. Inside a house they leave you alone, and the leaf blower chases them off. Nobody ever has to wait for a gull at the end of a round.

Shapes and numbers are in `js/wild.js`.

### Side jobs

One per level, and nobody has to do it. About half a minute in, a purple mark shows up on the compass: something lies in one of the houses and belongs somewhere else. A library book, a garden gnome, flowers for a grave, a trophy, a jar of change for the toll, a pie for the judges, a canoe paddle, a lobster. Walk over it to carry it, and the mark moves to where it goes. If you go down, it stays where you fell. It pays with a gun that isn't lying around anywhere: **Grandpa**, a lever-action rifle whose shot goes through four of them, or the **Second opinion**, a launcher whose four grenades go off where they land. Both ends are somewhere else every trip. It's all in `js/errand.js`.

### Odd guns

Two of these four lie in every level, never always the same two. All four are on the grass in the practice yard. They run out like any gun, and survivors won't take one.

| Thing | What it does |
|---|---|
| Chainsaw | works up close only, for as long as you hold a finger on them. 9 seconds on a tank |
| Nail gun | weak and fast. While you carry it, boards go up in half the time |
| Leaf blower | hurts nobody. It pushes everything in front of you back, up to 8 meters. Bosses hardly notice |
| T-shirt cannon | one shirt at a time. Whoever gets it over their head stands there for 3.5 seconds. Not bosses |

The numbers and shapes are in `js/weird.js`.

### Things to drive

One per level. The orange car is the fastest. By the sports fields it's a **golf cart**: quick to turn, seats four, two of them backwards. At the fair it's a **tractor**: slow, and hardly anything slows it down. At the harbor it's a **forklift**: slow, turns on the spot, beeps in reverse, and somebody can ride the pallet, which goes up. The tractor and the forklift also push road blocks out of the way, about a second each. The numbers and shapes are in `js/rides.js`.

### Jumping

About 1.2 meters up, enough for a car, a table or a fence. You land on whatever is under you, up to two meters from the ground, and you can jump again from there. Zombies can still reach you up there. Facing a window with no boards on it, the button takes you through it and breaks the glass if there is any. Upstairs that means a drop to the ground, which costs 8 health but never the last of it. A jump never ends outside of the level: `js/jump.js` only lets you come down where somebody on foot could be. `tests/jump.mjs` runs and jumps at every wall and fence to make sure.

### Guns on the ground

Hold the weapon button and slide your thumb onto a gun. A red Drop button shows on the left side of the screen for that one. Tap it with the other thumb, or slide on over to it and let go, and the gun goes on the ground. It keeps the ammo that was in it, it blinks so you can find it, and it's the same gun for everybody. You can drop your last gun, because you always keep something to swing. You don't pick it up again until you've walked a few steps away. Somebody you came to save takes one that lies next to them. When they get on the bus, they leave it on the ground beside the door with one more clip than it had. If they die, it lies where they fell. Twelve can lie around at once; after that the oldest one goes.

### Rooms that are shut

A third of the empty rooms in the houses with a hall are nailed shut, other ones each time a level starts. Only rooms with one way in and nothing in them: no loot, nobody shouting, nothing somebody asks for, no stairs. Everybody in a game sees the same ones, because they come from the same number as the loot (`js/seals.js`). Plywood and four boards, nothing written on them.

### Rooms you've been in

When one of you has been in a room, a little trash lies in its doorway as soon as you leave: a small bag, a pizza box, cans, a drink, one of seven looks, always with something red standing in it. You walk right through it. When something is still in there, because you didn't need it, had no room for it or missed it, or because it came back, a yellow note stands on the trash. When every room of a house has been searched, there's trash at its doors to the outside too. (Until version 76 a room with anything left in it got no trash at all, which was more than half the rooms on the first street.)

The host keeps track of who has been where, so it's the same for all four and for somebody who joins later. What's left to take is different for everybody, because everybody gets their own copy, so each phone checks that for itself (`js/nooks.js`). The first time you find something in a room on level 1, a small card explains it, once per phone.

### The last ones

When four or fewer are left and no more are coming, all of them show on the compass, at the rim if they're far. In the practice yard, where the next wave waits for them, they also run to you.

### Alone

If you play alone and the app goes into the background, everything waits. You come back to the pause screen.

### Sprinting

Forward only, 1.65 times walking speed. Five seconds of breath, back in six after a short pause. If you run out, you wait until a quarter is back. The thin bar on the left shows only while it isn't full. Aim gets worse the faster you move. The numbers are at the top of `js/game.js`.

### Damage

Hits it takes to kill a normal zombie, close up. Fast ones take a little less. All numbers are at the top of `js/guns.js`.

| | Head | Body | An arm or leg off | Further away |
|---|---|---|---|---|
| Submachine gun | 3 | 8 | 4 | half as strong from 24 m |
| Pistol | 2 | 5 | 3 | a bit weaker from 22 m |
| Rifle | 1 | 3 | 2 | the same |
| Shotgun | 1 | 1 | 1 blast | falls off fast after 5 m |
| .50 pistol | 1 | 2 | 1 | a bit weaker from 40 m |
| Magnum | 1 | 1 | 1 | the same |
| Hammer | 2 | 5 | 3 | |
| Bat | 2 | 4 | 2 | longest reach, dazes them |
| Crowbar | 2 | 4 | 2 | quickest |
| Axe | 1 | 2 | 1 | slowest |

A calm single shot goes exactly where you tap, with every gun but the shotgun. Fast firing and walking spoil the aim, most with the submachine gun, least with the rifle, and it settles in half a second. The magnum and the .50 need about a second.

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
| `js/jump.js` | jumping, landing on things, windows |
| `js/arena.js`, `js/duel.js` | the two deathmatch maps, and the rules, footprints and bots |
| `js/nooks.js` | rooms you've been in, and the trash in their doorways |
| `js/seals.js` | rooms that are nailed shut: which ones, and what the boards look like |
| `js/voices.js` | what zombies and survivors sound like |
| `js/extras.js` | what zombies have stuck in them or never put down |
| `js/parade.js` | the ones who wander past behind the menu |
| `js/hair.js` | sixteen hairstyles, and who had time for one |
| `js/remains.js` | what people dropped along the road |
| `js/road.js` | heaps in the road and generators: places, numbers, shapes, and the song |
| `js/outfits.js` | what the ordinary zombies wear, and in which colors |
| `js/undead.js` | what happens when nobody gets you up |
| `js/pup.js` | the good dog |
| `js/wild.js` | deer, raccoons, garbage cans, gulls |
| `js/errand.js` | the side jobs: things, places, shapes |
| `js/weird.js` | the chainsaw, the nail gun, the leaf blower, the T-shirt cannon |
| `js/rides.js` | the golf cart, the tractor, the forklift |
| `js/bosses.js` | the big one at the end of every level: looks, moves, numbers |
| `js/who.js` | the four people you can be |
| `js/dog.js` | the shape and the movements of a dog |
| `js/sorts.js` | the special zombies in numbers, and who comes to which stop |
| `js/awards.js` | the score card: what gets counted, who gets which award |
| `js/town.js` | the road, the warehouse and its lot |
| `js/doors.js` | doors and windows: open, shut, whole, broken, boarded, and how much each takes |
| `js/bus.js` | the armored bus and the people it picks up: numbers, stops, shape |
| `js/jeep.js` | the car: driving, seats, shape |
| `js/icons.js` | drawings on the buttons |
| `js/compass.js` | the compass at the top: red dots for zombies within 22 m, green triangles for the crew at any distance, a white dot in the middle for you, a blue block for the bus, a yellow dot for the one you came for |
| `js/fresh.js` | notices a newer version and loads it |
| `js/boom.js` | cars and barrels: where they stand, what sets them off, how far they reach |
| `js/level.js` | which level is on, its boxes, what a shot touches, ways around things |
| `js/floors.js` | houses with two real floors: stairs, rooms, the way onto the porch roof |
| `js/gable.js` | the gray house with an apartment upstairs |
| `js/rooms.js` | going inside: walls with real holes, furniture, and the spots where loot can lie |
| `js/stretch.js` | what every level after the first is built with: ground, curbs, trees, fences, closed ends, loot |
| `js/homes.js` | floor plans that are used more than once, the market, the church, the vault, the diner, the locker room |
| `js/grove.js`, `js/acre.js`, `js/field.js`, `js/river.js`, `js/fair.js`, `js/timber.js`, `js/harbor.js` | levels 2 to 8 |
| `js/street.js` | Tuttle Street: every building, blockade, tree and sign, and where things lie |
| `js/lawn.js` | the grass around you |
| `js/kit.js` | the building set: houses, porches, roofs, fences, trees, wrecks, containers |
| `js/yard.js` | the practice yard |
| `js/gfx.js` | the renderer and its automatic speed control |
| `js/geo.js`, `js/guns.js`, `js/fx.js`, `js/scene.js` | shapes, guns, blood and smoke, putting one picture together |
| `js/audio.js` | sounds |
| `js/words.js` | everything the game says, in English and Spanish. New lines go here, in both |

**Measured on a real phone so far:** 60 frames a second on one recent Android phone (December 26, 2026). Older phones and iPhones haven't been measured.

**Speed:** the street is cut into parts of 40 meters. Only the parts in front of you are drawn, small things like railings only up close, and shots, feet and zombies only look at the boxes near them. The shadows of the part you're in are drawn once and kept until you leave it, every body is one draw call (about 45 to 75 for a whole picture), and the picture gets smaller by itself when a phone falls under 50 frames a second. After that grass, moving shadows and surface detail go, in that order. The menu can show the frame rate.

### How it looks

All of it is worked out while you play. There isn't one picture file in the game.

- *Glass and metal* mirror the sky, more so at a slant, so windows and cars catch the sunset. It's the same few lines for both: dark metal is glass.
- *Wet streets* have puddles, and lamps stretch out in them.
- *Trees and bushes* are smooth balls with ragged bunches of leaves on them. The bunches are only drawn within 46 meters.
- *Bushes and hedges* are covered in small leaves up close, and one bush in three is in bloom.
- *Lawns* have dandelions and a few other flowers between the blades, in patches.
- *Front doors* have word on them from whoever came by first: a cross in a ring, a notice, two hands that didn't get in.
- *The road* is full of what people dropped: open suitcases, a shopping cart with the shopping next to it, bikes, traffic cones, a wagon of canned food, somebody under a sheet, a chair set up to watch. You walk right through all of it.
- *The four of you* get dirtier too, and somebody who's badly hurt looks it from across the road.
- *Your gun and your hands* get dirty when something bursts close to you. It dries and flakes off after a couple of minutes, sooner in the rain.
- *The horizon*: hills in two rows, and three places that are still burning, with smoke that leans with the wind. At night you see the glow. It's part of the sky, so it costs no shapes.
- *Rooms* have tiles in kitchens, bathrooms and shops, skirting, mats, and paneling in every third house. Pictures hang on the walls, some crooked, some missing with a pale patch left behind. Here and there somebody counted the days, and then stopped.
- *Sun through the leaves*: trees let some light through in the shadow map, in a pattern that stays put when the map moves along with you.
- *Cars* are one smooth skin over a row of cross sections, as a sedan or a hatchback, so light runs along them. The yellow cap still marks the tank.
- *Houses* have gutters, a meter, and curtains or blinds behind closed windows. In some lit ones, somebody is standing there. Leaves lie under the trees, and the road has patches, oil and manholes.
- *Your own gun* throws out empty shells, and rain leaves rings where it lands.
- *Grass* grows only around you, in a square of 20 meters that moves along (`js/lawn.js`). Cells you leave behind are filled again up ahead, so a lawn costs the same everywhere.
- *At night* lamps glow, zombies' eyes catch the light, and the flashlight is soft close up. There are fireflies when it's dry.
- *Under everybody* is a soft dark spot, so nobody floats, also on phones where the real shadows have been turned off.
- *Last* comes a little more color, cooler shadows and darker corners.

### Voices

All of it is made while you play, in `js/voices.js`: a buzz, some noise, and two or three narrow bands, like a throat and a mouth. Zombies have 18 kinds of noise, picked by what they are, how far away they are and what they're doing, and each one keeps its own pitch. The people you save have 19 lines each in both languages, in `SOULS` in `js/words.js`. Every line has a key, like `en/marge.cry.0`. The made-up voice follows the letters of the line. A recording put in `RECORDED` under that key would play instead.

## Running and testing

Any static web server works, for example `python3 -m http.server`. Adding `?stats=1` shows connection details, `?bot=1` lets the computer play, and `?blind=1` runs everything but the picture, for a test browser with no 3D. `?over=1` goes straight to the score card. `four.html?n=5` adds a fifth player who should be turned away, and `&level=yard` checks that everybody follows the first one. `lines.html` shows whether a browser can open direct lines at all.

| Test | What it checks |
|---|---|
| `tests/solo.mjs` | 7 minutes of play, nobody gets stuck, tapped part = hit part |
| `tests/street.mjs map`, `play` | the street has no way out, every zombie finds a way in, everything can be reached, the car fits through; five minutes of play |
| `tests/openings.mjs` | doors shut and hold, glass breaks and the bullet goes on, zombies climb in through windows, boards stop them for a while |
| `tests/words.mjs` | no line is missing in either language, no text hides in other files, long words fit on a narrow phone |
| `tests/bus.mjs`, `tests/bus.mjs trip 21` | the road is free, everybody who shouts can be reached, zombies go for the players in the house, the bus and the person can be saved or lost, another phone can take over; a computer player does a whole trip |
| `tests/sorts.mjs` | what each special zombie does that the others don't, the package, the awards |
| `tests/souls.mjs`, `tests/road.mjs` | who wants what, who covers you, heaps, generators |
| `tests/roof.mjs` | the gun on the bus, and the evening |
| `tests/tour.mjs` | four people go from one level to the next, with everything they carry |
| `LV=acre node tests/…` | most of these tests also run in another level: `grove`, `acre`, `field` |
| `tests/floors.mjs` | houses with two floors: every room upstairs, the porch roof, a zombie that follows all the way, people hiding upstairs |
| `tests/ground.mjs` | everything on the ground does something when you stand on it, or says why not |
| `tests/upstairs.mjs` | up the stairs into every room, zombies follow, nobody bites through a floor, boards hold |
| `tests/loot.mjs` | food, bandages, armor, and the same loot in the same places for everyone |
| `tests/fingers.mjs` | walking, turning and tapping at the same time |
| `tests/boom.mjs` | cars, barrels, who gets the kills, new guns, never more than two arms |
| `tests/crew.mjs doors`, `car`, `arms`, `waves` | boards, the car, damage table, weapon trades, and that waves can be won with only the pistol and the hammer, alone and with four |
| `tests/four.mjs main`, `drop`, `relay`, `bus` | four players, dropping out and coming back, no direct lines, a rescue together |
| `tests/rules.mjs` | 50 attempts on the database rules |
| `tests/duel.mjs`, `tests/duels.mjs` | deathmatch: whole matches with bots, two phones, and the page around it |
| `tests/page.mjs` | the whole page, its buttons and fingers, without a browser |
| `tests/sprint.mjs` | sprinting and running out of breath |
| `tests/compass.mjs` | the compass points the right way |
| `tests/fresh.mjs` | two real builds: moving from the old one to the new one |
| `tests/steady.mjs 0` to `3` | no blinking light on the hands while turning |
| `tests/squad.mjs` | two to four computer players on a whole trip, in any level (`LV=fair`), on a later trip (`TRIP=5`), or with the one running it vanishing (`DROP=150`) |
| `tests/parade.mjs` | the ones behind the menu: never in a wall or in your face, and gone when you play |
| `tests/reach.mjs` | you can walk to every spot where a survivor might hide, in every level |
| `tests/walkout.mjs` | everybody you can rescue makes it out of every building in every level |
| `tests/boss.mjs` | the end of every level against the big one, with a computer player |
| `tests/outfits.mjs` | the outfits: whole, varied, the same on every phone |
| `tests/edge.mjs` | things that broke once: a phone call for the last one standing, lent guns, zombies on roofs |
| `tests/undead.mjs` | turning, getting in the way, coming back, on three phones |
| `tests/pup.mjs` | the dog: finding it, following, barking, fetching, the next level |
| `tests/wild.mjs` | the animals: where they show up, what they do |
| `tests/errand.mjs` | the side job of every level: both ends can be reached, it pays once |
| `tests/weird.mjs` | the odd guns and the rides, in every level |
| `tests/who.mjs` | the four people: each really does one thing better |
| `tests/jump.mjs` | jumping: nobody gets out of a level, nobody gets stuck, no spot out of the zombies' reach |
| `tests/asks.mjs` | what people asked for after playing: the last zombies, rooms that are shut |
| `tests/odd.mjs`, `tests/next.mjs` | moments that broke something once, and four phones going to the next level while somebody quits |
| `tests/monkey.mjs` | four players who press anything they can: no crash, nobody in a wall, four phones that agree |
| `tests/look.mjs`, `tests/play.mjs` | pictures of the game to look at |

The network tests need the Firebase database and sign-in emulators on ports 9000 and 9099. The tests expect their tools in `/home/user/tools` (gl, @roamhq/wrtc, @napi-rs/canvas, pngjs, jsdom) and `/home/user/fb` (firebase, firebase-tools).

**The blinking gun (December 26, 2026).** The gun and hands blinked, and sometimes looked see-through, while turning toward the sun on an Android phone. A test that turns in small steps at 198 places found three causes in the drawing, all fixed:
- *Lamps.* The four nearest lamps were picked by where you look, and the first two were treated as indoor lamps. So turning switched lamps on and off, and with them the light on everything, hands included. Now there are five, each knows if it's indoors, and the last in line fades out before another takes its place.
- *Shadows.* Hard-edged tree shadows slid over the hands in blocks. Hands now use one soft value for sun or shade.
- *Size.* When a slow moment made the picture smaller, that happened right after drawing, so one empty picture was shown. Now it happens before.

Two more things were changed on suspicion only: the canvas doesn't ask for `desynchronized` any more, because that lets a browser show a picture before it's finished, and the hands are drawn first instead of last. `tests/steady.mjs` keeps watch over lamps and shadows, `tests/page.mjs` over the size. Version 11 was confirmed fixed on that phone the same evening.

## How updates go out

The start screen shows the version number. `version.json` says which one is newest, and the page reads it past every cache when it opens, when you come back to it, and once a minute. On the start screen a newer version loads by itself. During a game a button offers it for five seconds, and then it waits in the pause menu as Reload. After that you're back in the same room and seat. All files of a build carry the same number (`tests/ship.sh`).

Updates are built and tested first. Anything bigger than a small fix goes out as soon as it's finished and tested. Small fixes ride along with the next one, or go out when the owner says push. Unfinished work stays out of this folder, and changes to the shared database rules always wait for the owner's yes.

## Credits

The street's layout is loosely based on building outlines from OpenStreetMap, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. Names, colors, signs and everything else are made up.

## Not tested yet

- The picture in a real browser on a real graphics chip. It has only been drawn by the picture tests.
- Real phones: how the thumbs feel, heat, battery, frame rate, sound by ear.
- Voice between real microphones.
- Direct connections between different mobile networks.

## What comes next

1. Fix whatever real phones show: turning speed, how wide a tap counts, button places.
2. The rest of the list above, then the next levels.
3. Survival: things to find and carry, day and night, progress that stays. Ammo is scarce there, but not so scarce that you're always out. Idea, not decided: the strongest ammo is the rarest, and finds lean a little toward what you're low on.
