export interface BehaviorWardrobeEntry {
  id: string;
  label: string;
  caption: string;
}

export const BEHAVIOR_WARDROBE: Array<{ title: string; items: BehaviorWardrobeEntry[] }> = [
  {
    title: 'Face, Tongue & Ears',
    items: [
      { id: 'thinking', label: '💭 Think', caption: 'Curious head tilt with animated thought bubble and rhythmic paw tap.' },
      { id: 'blep', label: '😛 Blep', caption: 'Tiny pink tongue accidentally left poking out in serene confusion.' },
      { id: 'slow_blink', label: '💕 Slow Blink', caption: 'Classic feline "I love you" slow eye close with floating heart.' },
      { id: 'headbonk', label: '🥰 Headbonk', caption: 'Affectionate forehead bunting nudge with happy closed eyes.' },
      { id: 'yawn', label: '🥱 Fang Yawn', caption: 'Wide sleepy stretch-yawn revealing tiny white feline fangs.' },
      { id: 'lip_lick', label: '😋 Lip Lick', caption: 'Quick flicking pink tongue after a tasty treat or meal.' },
      { id: 'ekekek', label: '🗣️ Ekekek', caption: 'Rapid bird-watching jaw chatter with wide dilated pupils.' },
      { id: 'head_shake', label: '💫 Head Shake', caption: 'Brisk side-to-side head shake to reset whiskers and ears.' },
      { id: 'chin_rub', label: '😊 Chin Rub', caption: 'Blissful cheek-and-chin scent marking with closed eyes.' },
      { id: 'sneeze', label: '🤧 Sneeze', caption: 'Flattened ears and scrunched face followed by a snappy achoo recoil.' },
      { id: 'airplane_ears', label: '✈️ Airplane Ears', caption: 'Ears swept flat sideways in annoyed or hyper-alert mode.' },
      { id: 'radar_ears', label: '📡 Radar Ears', caption: 'Independent left/right ear swivels scanning ambient sounds.' },
    ],
  },
  {
    title: 'Paws, Beans & Claws',
    items: [
      { id: 'show_beans', label: '🐾 Toe Beans', caption: 'Shows off raised pink toe-bean paw pads (strictly 4 legs!).' },
      { id: 'spready_toes', label: '🖐️ Spready Toes', caption: 'Stretches both pink-padded paws wide apart in a luxurious toe spread.' },
      { id: 'screen_tap', label: '🪟 Tap Glass', caption: 'Alternating paw taps against the browser glass for attention.' },
      { id: 'belly_trap', label: '🪤 Belly Roll', caption: 'Inviting grounded belly-up roll showing soft tummy and toe beans.' },
      { id: 'bunny_kick', label: '🐇 Bunny Kick', caption: 'Rapid alternating hind/front kicks like wrestling a plush toy.' },
      { id: 'slow_poke', label: '👉 Slow Poke', caption: 'Polite single-paw reach-and-tap pivoting naturally from the shoulder.' },
      { id: 'paw_shake', label: '💦 Wet Paw Flick', caption: 'Disgusted rapid front-paw flick shaking off imaginary water drops.' },
      { id: 'air_biscuits', label: '🥐 Air Biscuits', caption: 'Blissful mid-air alternating kneading with visible toe beans.' },
      { id: 'ear_wash', label: '🧼 Ear Wash', caption: 'Shoulder-pivoted front paw curving over the face to wash behind an ear.' },
      { id: 'hind_scratch', label: '🦵 Ear Scratch', caption: 'Classic rapid hind-leg flutter scratching behind the right ear.' },
      { id: 'scratch_post', label: '🪑 Claw Scars', caption: 'Energetic vertical clawing motion that stamps temporary fading scratches.' },
      { id: 'knead', label: '🍞 Knead', caption: 'Rhythmic happy "making biscuits" massage with alternating front paws.' },
      { id: 'groom', label: '👅 Groom', caption: 'Delicate paw-licking face wash with rhythmic tongue animation.' },
      { id: 'lucky', label: '🏮 Lucky Cat', caption: 'Maneki-neko beckoning paw with red collar, gold bell, and Koban coin.' },
    ],
  },
  {
    title: 'Care, Rest & Cozy Poses',
    items: [
      { id: 'eat', label: '🐟 Eat', caption: 'Happy head-bobbing kibble crunch (walks to Food Bowl in Objects mode).' },
      { id: 'drink', label: '🥛 Drink', caption: 'Rhythmic tongue lapping from dish (walks to Water/Milk Dish in Objects mode).' },
      { id: 'use_litter', label: '🪣 Litter', caption: 'Tidy digging & burying paws with flying sand specks (at Litter Box in Objects mode).' },
      { id: 'nap', label: '🛏️ Nap', caption: 'Peaceful breathing slumber with closed eyes (curls up on Cat Bed in Objects mode).' },
      { id: 'loaf', label: '🍞 Cat Loaf', caption: 'All four paws neatly tucked beneath a plump, cozy bread-loaf silhouette.' },
      { id: 'croissant_nap', label: '🥐 Croissant', caption: 'Curled into a compact warm cinnamon-roll nap posture.' },
      { id: 'side_flop', label: '🫠 Trust Flop', caption: 'Dramatic relaxed flop onto its side showing complete comfort.' },
      { id: 'liquid_cat', label: '💧 Sploot', caption: 'Melted flat cat-is-liquid posture while keeping a cute round head.' },
      { id: 'stretch', label: '🧘 Big Stretch', caption: 'Long horizontal morning stretch with happy closed eyes.' },
      { id: 'sunbeam_nap', label: '☀️ Cozy Perch', caption: 'Warm sunbeam / stargazing perch nap with gentle breathing.' },
      { id: 'tail_dangle', label: '🐈 Tail Dangle', caption: 'Perches tidily with its tail hanging and swaying lazily like a pendulum.' },
      { id: 'reading_buddy', label: '📖 Read Buddy', caption: 'Curious tilted gaze with a cozy floating book icon keeping you company.' },
      { id: 'back_sit', label: '🙈 Back-Turned Sit', caption: 'Classic aloof back-view sit calmly swishing its tail away from you.' },
    ],
  },
  {
    title: 'Playground, Acrobatics & Quirks',
    items: [
      { id: 'walk', label: '🐾 Walk', caption: 'Natural 4-beat quadruped side-profile stroll across page surfaces.' },
      { id: 'zoomie', label: '⚡ 3AM Zoomies', caption: 'High-speed bounding gallop with flying ears and tail.' },
      { id: 'butt_wiggle', label: '🎯 Butt Wiggle', caption: 'Pre-pounce 3/4 haunch shimmy with blown-out attack pupils.' },
      { id: 'predator_stare', label: '👀 Predator Stare', caption: 'Locked-on Night Fury crouch stare before exploding into a sprint.' },
      { id: 'crab_walk', label: '🦀 Crab Hop', caption: 'Sideways Halloween-arched spiky-fur crab bounce.' },
      { id: 'greebles', label: '👻 Greebles!', caption: 'Spiky-furred frantic alert stance staring at invisible wall ghosts.' },
      { id: 'arch', label: '🎃 Halloween Arch', caption: 'High arched spine with upright tail and ruffled back fur.' },
      { id: 'puff', label: '🐡 Puff Up', caption: 'Full spiky fur halo and dilated eyes when startled.' },
      { id: 'hiss', label: '🐍 Hiss', caption: 'Flattened ears, spiky fur aura, and tiny fangs bared.' },
      { id: 'startle', label: '😳 Startle', caption: 'Sudden arched spiky-fur spook jump.' },
      { id: 'tightrope', label: '🎪 Tightrope', caption: 'Delicate side-to-side balancing walk along narrow UI edges.' },
      { id: 'curtain_peek', label: '🫣 Edge Peek', caption: 'Sly sideways head-peek with dilated curious eyes.' },
      { id: 'peek_hide', label: '🫥 Shy Hide', caption: 'Tucks softly behind opaque cards with ears and eyes peeking out.' },
      { id: 'tail_chase', label: '🌀 Tail Chase', caption: 'Grounded rapid left-right spin chasing its own swishing tail.' },
      { id: 'sniff_inspect', label: '👃 Sniff Inspect', caption: '3/4 diagonal curious nose-dip sniffing nearby page elements.' },
      { id: 'stair_step', label: '🪜 Stair Hop', caption: 'Ballistic side-profile leap climbing between card ledges.' },
      { id: 'climb', label: '🧗 Wall Climb', caption: 'Sleek back-view alternating shoulder climb scaling tall panels.' },
      { id: 'catnip_rush', label: '🌿 Catnip Rush', caption: 'Euphoric blep-faced wiggle and dilated eyes after sniffing catnip.' },
      { id: 'yarn_play', label: '🧶 Graph Yarn', caption: 'Playful chase and bat pose for yarn balls and knowledge-graph lines.' },
    ],
  },
];

export const BEHAVIOR_GROUPS: Array<{ title: string; items: Array<[string, string]> }> =
  BEHAVIOR_WARDROBE.map((g) => ({
    title: g.title,
    items: g.items.map((it) => [it.id, it.label]),
  }));
