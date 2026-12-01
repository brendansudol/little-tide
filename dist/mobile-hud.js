// Keep the same live controls and event handlers when switching layouts.
const compact = matchMedia('(max-width: 700px), (max-width: 1100px) and (max-height: 520px), (max-width: 1100px) and (pointer: coarse)');
const menu = document.querySelector('.world-menu');
const summary = menu.querySelector('summary');
const nav = menu.querySelector('nav');
const desktopSummary = summary.textContent;
const controls = [...document.querySelectorAll('.tools > button, .camera-button, .home-button')].map(button => {
  const placeholder = document.createComment(`Home for ${button.id}`);
  button.before(placeholder);
  button.classList.add('menu-control');
  if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', button.textContent.trim());
  return {button, placeholder};
});
const detailButton = document.createElement('button');
detailButton.type = 'button';
detailButton.className = 'mobile-detail-toggle';
detailButton.setAttribute('aria-pressed', 'false');
const detailName = document.querySelector('.field-notes, .course-card') ? 'map & progress' : 'map';
detailButton.textContent = `Show ${detailName}`;
nav.append(detailButton);
detailButton.onclick = () => {
  const shown = document.body.classList.toggle('mobile-details-open');
  detailButton.setAttribute('aria-pressed', String(shown));
  detailButton.textContent = `${shown ? 'Hide' : 'Show'} ${detailName}`;
  menu.open = false;
};
nav.addEventListener('click', event => {
  if (event.target.closest('button, a')) menu.open = false;
});
document.addEventListener('pointerdown', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) { menu.open = false; summary.focus(); }
});
function updateLayout() {
  document.body.classList.toggle('compact-hud', compact.matches);
  summary.textContent = compact.matches ? 'Menu ☰' : desktopSummary;
  nav.setAttribute('aria-label', compact.matches ? 'Worlds and game controls' : 'Choose a world');
  for (const {button, placeholder} of controls) {
    if (compact.matches) nav.insertBefore(button, detailButton);
    else placeholder.after(button);
  }
  menu.open = false;
}
compact.addEventListener('change', updateLayout);
updateLayout();
const touchHelp = document.createElement('p');
touchHelp.className = 'touch-help';
touchHelp.textContent = document.body.classList.contains('car-world') ? 'On foot, use the joystick to walk and ↑ to jump. Near your peach car, tap Hop in. Tap a clear spot in the world and your car follows the dotted route and parks there. Tap Stop here to cancel. To drive yourself, point the joystick where you want to go; it takes over immediately. Push a little to go slowly, and let go to stop. BRAKE is there for an extra quick stop. Tap HONK to greet another driver, or WAVE on foot. Tap Hop out to explore the café. Swipe to look around and pinch to zoom.' : 'Use the joystick to move. Swipe the world to look around, pinch to zoom, and tap ↑ to jump. ' + (document.body.classList.contains('golf-world') ? 'Step into any big golf cup, or tap the nearby hole button, to ride its tube. Slip past the spinning clubs and walk inside the tower to wake Grampy. He chases you very slowly! Enter any hole to make him disappear. Walk into little balls to nudge them, and try the yellow spring pads.' : document.body.classList.contains('electric-world') ? 'Walk onto a glowing pad and tap Play. Catch the Wires: run into the pink landing circles to collect six wires and charge your power. Dodge Electro: move away from blue circles, jump, or tap Catch when the button glows “Catch now!”. Catch opens your bubble briefly; a hit drains every spark! Tap Throw near a monster or unlit lamp to send a spark at it. Lighty chases you and flicks you to Spice World if he catches you. Henry throws purple lightning balls. The mint home pad, games, and tour are safe from the monsters. Walk to the yellow skyway station for a complete island tour.' : document.body.classList.contains('spice-world') ? 'Race from either arch: tap Race Squeeze at the start, or Race backwards at the golden finish. In reverse, finish at the original start stripe. Squeeze is extra fast! Any route counts, through or around the maze. Cross the finish stripe first. At the Sauce Lab, add 2–4 squirts—even the same color. Ketchup + mustard is Lava sauce! Tap Mix & splash, or Jump in & mix me to ride in the bowl. Take your sauce, get near Squeeze, then tap Squirt Squeeze to paint him! He squirts your color back at you. If Squeeze wins, he flicks you into Blanket World! Choose Back to Spice World there to return with your prizes, sauce, and Mini Squeezes. Dodge his sauce landing ring, bounce on the pickle, and meet twelve spice friends in the maze. Each sauce hit pops out a Mini Squeeze buddy!' : document.body.classList.contains('blanket-world') ? 'Collect six golden buttons and bring them to the fort. At the pillow mat, tap Play, then Throw when the ring turns mint. Tap Ride at the flying quilt. During a blizzard, hide inside the fort or tap Tickle near Snooze. Pink quilts bounce you automatically!' : document.body.classList.contains('space-world') ? 'Tap Take off to fly freely. Use the joystick to fly and swipe to aim. Hold ↑ to rise or ↓ to descend; let go to hover. Touch a planet or New Moon to land, or tap Land when nearby. Landing on New Moon makes him shrink the sun with his asteroids! Keep exploring by helmet light, or tap Bring back the sun to replay. Collect golden stardust on foot. Move away from New Moon’s glowing target, or jump just before the meteor arrives!' : document.body.classList.contains('bakery-world') ? 'Tap the action button near the oven, cake studio, or tasting counter. In Cookie Catch, walk onto the glowing landing spots. The dough pillow gives you a super bounce. Walk close to the mixer for a spin and a flight out of the bakery!' : document.body.classList.contains('halloween-world') ? 'Tap ↑ just before a rolling pumpkin reaches you to jump over it. Tap the action button near the giant pie for a bite. Walk through the house’s open door to meet the ghosts.' : document.body.classList.contains('math-world') ? 'Walk up to a number friend and tap the action button for a puzzle. Tap an answer, ask for hints, and open the prize counter to see your collection.' : document.body.classList.contains('tissue-world') ? 'Tap the action button near the car to drive; tap again to hop out. Walk onto the ring by the giant hand for a flick and a catch. Keep moving—Sniffles follows you!' : document.body.classList.contains('gym-world') ? 'Walk into a wall and keep pushing to climb. Pull away to climb down, or tap ↑ to let go. Get near a hoop to trigger the cannon.' : document.body.classList.contains('pepperoni-world') ? 'The sauce is slippery. Pepperoni gives you grip, and the walls gently nudge you inward.' : document.querySelector('#reset-camera') ? 'Walk onto marshmallows for an extra bounce.' : 'A button appears when a special action is nearby.');
document.querySelector('#help-dialog dl').after(touchHelp);
if (document.querySelector('#reset-camera')) document.body.classList.add('candy-world');
