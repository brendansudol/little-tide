# Little Tide

Fourteen playful 3D worlds to explore in your browser, built with Three.js.

- **[Beach World](https://brendansudol.github.io/little-tide/)** — walk along the shore, swim with shrimp, pet stingrays, and dive at the striped buoy to meet Finn the friendly shark.
- **[Candy World](https://brendansudol.github.io/little-tide/candy/)** — explore lollipop forests and bounce on marshmallows. Walk through the Candy Castle gate to play tag with Sugarella, the crowned candy monster. The mint arch leads back outside.
- **[Impossible Golf](https://brendansudol.github.io/little-tide/golf/)** — six holes connected by underground tubes, with a spinning golf-club windmill that sends you flying. Sneak through its tower doorway to wake Grampy, a slow, shuffling grandfather with a cane. Enter any hole to make him disappear.

- **[Pepperoni Panic](https://brendansudol.github.io/little-tide/pepperoni/)** — play tag with Ren on a slippery pizza. Slide over pepperoni keys and walk up to the locks in the moving walls. Each key opens one door. Slip out to the crust for a break. If Ren catches you in his pepperoni mouth, draw a loop around each tomato with your finger or mouse to tie three spaghetti knots and escape. Either direction works. You can also trace each circle with the arrow keys (**↑ → ↓ ← ↑**). After twelve seconds his pointy pepperoni fingers flick you into Spice World. Choose **Back to Pepperoni Panic** to return with your keys and open doors.

- **[Triple Basket](https://brendansudol.github.io/little-tide/gym/)** — climb the gym walls and chase three moving hoops; a cannon scores a basket, then the ball bumps you back to the court.

- **[Tissue World](https://brendansudol.github.io/little-tide/tissue/)** — drive a rolled-tissue car, cross a flowing tissue river, outrun Sniffles, and take a giant hand’s flick-and-catch ride.

- **[Math World](https://brendansudol.github.io/little-tide/math/)** — meet six friendly 3D numbers, solve elementary math puzzles, and collect little prizes with confetti celebrations.

- **[Halloween World](https://brendansudol.github.io/little-tide/halloween/)** — explore a haunted house with friendly ghosts, jump over the scarecrow’s rolling pumpkins, and nibble a giant pumpkin pie.

- **[Bakery World](https://brendansudol.github.io/little-tide/bakery/)** — become the head baker: catch flying cookies, decorate cakes to order, taste five pastries, bounce on magical dough, and get whisked into the mixer for a flight out of the bakery.

- **[Space World](https://brendansudol.github.io/little-tide/space/)** — steer your jetpack freely between eight walkable toy planets and touch down anywhere, collect stardust, dodge New Moon’s meteors, and take a silly, scorching detour to the sun. A cooling comet brings you safely back. Fly to and land on New Moon to aim his asteroids at the sun: eight hits shrink it into darkness. Explore by helmet light, then bring back the sunshine to play again.

- **[Car World](https://brendansudol.github.io/little-tide/car/)** — hop in a peach convertible, weave through a timed cone course, splash through mud and a bubbly car wash, wave to friendly drivers, and stop for a vegan breakfast sandwich. Hop out anytime to explore on foot.

- **[Blanket World](https://brendansudol.github.io/little-tide/blanket/)** — explore a stitched quilt kingdom, rescue six buttons to light up a blanket fort, win Pillow Toss, ride a flying quilt, and tickle Snooze during a bedtime blizzard. His snuggle attack turns you into a flying blanket burrito. Meet eight little Snooze kids, make giggly friends, and tuck into a blanket for peekaboo.

- **[Spice World](https://brendansudol.github.io/little-tide/spice/)** — explore a ketchup floor, barbecue maze, and mustard ceiling. Dodge Squeeze’s ketchup squirts, race him to the golden exit, and get flicked into Blanket World if he wins. A return link brings you home with your spice friends, prizes, sauce, and Mini Squeezes. Squeeze is an extra-speedy rival who gives you just a one-second head start; any route through or around the maze counts. Race backwards from the golden arch to the original start, too. Meet twelve spice friends, bounce on a giant pickle, try the seasoning shower, and combine six sauces at the Sauce Lab for swirling colors, a fountain, and a freshly colored apron. Take your finished sauce in a bottle and squirt Squeeze to paint him your custom color. He squirts your color back at you. Every sauce hit pops out a bouncing Mini Squeeze companion, with up to eight little buddies following you. Mix repeated colors, make ketchup-and-mustard Lava sauce, or jump into the bowl for a swirling ride and a bouncy landing.

- **[Electric World](https://brendansudol.github.io/little-tide/electric/)** — explore a glowing circuit-board island with Lighty the chasing lightbulb and Henry the lightning-cloud monster. Catch six falling wires to charge your powers, dodge or catch eight electric balls, throw sparks to tickle the monsters and light three lamps, and ride a raised electric skyway around the island. A ball hit drains all your power. If Lighty catches you, his big flick really sends you to Spice World, with a return link and saved electric prizes.

## Play

Use **WASD / arrow keys** to move, **drag** to look, **scroll / pinch** to zoom, and **Space** to jump. Press **E** for nearby interactions. On a phone, use the joystick, jump button, and contextual action button. Open **Menu** for controls, world navigation, and optional map/progress panels.

In Car World, **tap or click the ground** to drive to a destination along a dotted route. The car goes around the café and wash walls and parks on arrival. **Stop here**, the brake, or manual controls cancel the route; dragging/pinching still controls the view. To drive yourself, point the **joystick, WASD, or arrow keys** where you want to go on the screen. The car turns automatically, slows for tight turns, and stops when you let go. Push the joystick gently to creep along. **Space** is an extra brake, **E** enters/exits the car, and **H** honks or waves.

In Beach World, swim toward the orange-striped buoy and press **C** or tap **Dive to the reef**. Swim up to Finn and press **E** or tap **Pet Finn**. Press **Space** or tap **↑** to float back to the surface.

In Electric World, **F / Catch** opens a brief catch bubble, **Q / Throw** sends a charged ball at the nearest monster or unlit lamp, and **E / Play** starts a nearby game or skyway tour. Catch wires to recharge; the mint home pad is safe from Lighty.

## Run locally

No install or build step is required. Serve the static directory:

```sh
python3 -m http.server 5173 --directory dist
```

Open http://localhost:5173/ in a browser with WebGL enabled.

## Check game logic

```sh
node --test tests/*.test.mjs
```

## Deployment

GitHub Actions publishes `dist/` to GitHub Pages after each push to `main`. You can also run the deployment manually from the Actions tab. The workflow checks game rules, including movement, rides, cannon shots, and math answers and rewards before publishing.

The files use relative paths so the same site works at a domain root or beneath a repository path. `.openai/hosting.json` supports the separate OpenAI Sites deployment.

## Third-party code

Three.js is vendored in `dist/vendor/`. Its MIT license is included in `dist/vendor/THREE-LICENSE.txt`.
