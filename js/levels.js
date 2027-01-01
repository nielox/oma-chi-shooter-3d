// Complete 100-Level Campaign Specification for Oma Chi Shooter 3D
import { getLevelReward, TOTAL_LEVELS } from './constants.js';

export const BIOME_THEMES = {
  clone_world: {
    name: 'Mystery Clone World',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogNear: 42,
    fogFar: 145,
    groundColor: 0x2563eb,
    wallColor: 0xfef08a,
    trimColor: 0x1d4ed8,
    accentColor: 0xfacc15,
    ambientIntensity: 0.94,
    sunColor: 0xffffff,
    propStyle: 'clone'
  },
  gele_mannetje: {
    name: 'Gele Mannetje World',
    skyColor: 0xfffef2,
    fogColor: 0xfef9c3,
    fogNear: 42,
    fogFar: 145,
    groundColor: 0xfde047,
    wallColor: 0xffffff,
    trimColor: 0xfacc15,
    accentColor: 0xeab308,
    ambientIntensity: 0.96,
    sunColor: 0xffffff,
    propStyle: 'gele'
  },
  backyard: {
    name: 'Sunny Backyard',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    fogNear: 28,
    fogFar: 95,
    groundColor: 0x4ade80,
    wallColor: 0xb45309,
    trimColor: 0xfef3c7,
    accentColor: 0xf472b6,
    ambientIntensity: 0.72,
    sunColor: 0xfff7ed,
    propStyle: 'garden'
  },
  house: {
    name: "Oma chi's House",
    skyColor: 0x1e293b,
    fogColor: 0x334155,
    fogNear: 24,
    fogFar: 75,
    groundColor: 0xc2956b,
    wallColor: 0xfef3c7,
    trimColor: 0x78350f,
    accentColor: 0xec4899,
    ambientIntensity: 0.65,
    sunColor: 0xffedd5,
    propStyle: 'interior'
  },
  salon: {
    name: 'Makeover Salon',
    skyColor: 0xfce7f3,
    fogColor: 0xfbcfe8,
    fogNear: 30,
    fogFar: 80,
    groundColor: 0xfdf2f8,
    wallColor: 0xf472b6,
    trimColor: 0xfef08a,
    accentColor: 0xdb2777,
    ambientIntensity: 0.85,
    sunColor: 0xffffff,
    propStyle: 'salon'
  },
  pond_garden: {
    name: 'Koi Pond Garden',
    skyColor: 0x60a5fa,
    fogColor: 0xbfdbfe,
    fogNear: 26,
    fogFar: 90,
    groundColor: 0x34d399,
    wallColor: 0x78716c,
    trimColor: 0xa7f3d0,
    accentColor: 0x06b6d4,
    ambientIntensity: 0.68,
    sunColor: 0xfef9c3,
    propStyle: 'pond'
  },
  forest: {
    name: 'Whispering Forest',
    skyColor: 0x6ee7b7,
    fogColor: 0xa7f3d0,
    fogNear: 20,
    fogFar: 82,
    groundColor: 0x15803d,
    wallColor: 0x713f12,
    trimColor: 0x86efac,
    accentColor: 0xf59e0b,
    ambientIntensity: 0.62,
    sunColor: 0xfef08a,
    propStyle: 'forest'
  },
  neighborhood: {
    name: 'Suburban Street',
    skyColor: 0x93c5fd,
    fogColor: 0xdbeafe,
    fogNear: 32,
    fogFar: 115,
    groundColor: 0x64748b,
    wallColor: 0xe2e8f0,
    trimColor: 0xef4444,
    accentColor: 0x38bdf8,
    ambientIntensity: 0.74,
    sunColor: 0xfffbeb,
    propStyle: 'suburb'
  },
  rooftop: {
    name: 'City Rooftops',
    skyColor: 0xfb923c,
    fogColor: 0xfed7aa,
    fogNear: 28,
    fogFar: 100,
    groundColor: 0x475569,
    wallColor: 0x94a3b8,
    trimColor: 0x38bdf8,
    accentColor: 0xf43f5e,
    ambientIntensity: 0.7,
    sunColor: 0xfde68a,
    propStyle: 'rooftop'
  },
  beach: {
    name: 'Sunny Beach Pier',
    skyColor: 0x38bdf8,
    fogColor: 0xe0f2fe,
    fogNear: 32,
    fogFar: 110,
    groundColor: 0xfde68a,
    wallColor: 0xd97706,
    trimColor: 0xffffff,
    accentColor: 0x0ea5e9,
    ambientIntensity: 0.8,
    sunColor: 0xfffbeb,
    propStyle: 'beach'
  },
  warehouse: {
    name: 'Freight Warehouse',
    skyColor: 0x334155,
    fogColor: 0x475569,
    fogNear: 24,
    fogFar: 86,
    groundColor: 0x52525b,
    wallColor: 0x71717a,
    trimColor: 0xf59e0b,
    accentColor: 0xeab308,
    ambientIntensity: 0.62,
    sunColor: 0xfef3c7,
    propStyle: 'warehouse'
  },
  carnival: {
    name: 'Neon Carnival Midway',
    skyColor: 0x4c1d95,
    fogColor: 0x6d28d9,
    fogNear: 26,
    fogFar: 92,
    groundColor: 0x3b0764,
    wallColor: 0xec4899,
    trimColor: 0xfacc15,
    accentColor: 0x22d3ee,
    ambientIntensity: 0.72,
    sunColor: 0xfde047,
    propStyle: 'carnival'
  },
  haunted_manor: {
    name: 'Haunted Manor',
    skyColor: 0x0f172a,
    fogColor: 0x1e1b4b,
    fogNear: 14,
    fogFar: 62,
    groundColor: 0x27272a,
    wallColor: 0x3f3f46,
    trimColor: 0x991b1b,
    accentColor: 0xa855f7,
    ambientIntensity: 0.42,
    sunColor: 0xc4b5fd,
    propStyle: 'manor'
  },
  graveyard: {
    name: 'Graveyard of Oma chi',
    skyColor: 0x02040a,
    fogColor: 0x070b14,
    fogNear: 8,
    fogFar: 38,
    groundColor: 0x111827,
    wallColor: 0x374151,
    trimColor: 0x7f1d1d,
    accentColor: 0xdc2626,
    ambientIntensity: 0.16,
    sunColor: 0x991b1b,
    propStyle: 'graveyard'
  },
  candy_land: {
    name: 'Cotton-Candy Kingdom',
    skyColor: 0xfbcfe8,
    fogColor: 0xfce7f3,
    fogNear: 28,
    fogFar: 98,
    groundColor: 0xf9a8d4,
    wallColor: 0xec4899,
    trimColor: 0x67e8f9,
    accentColor: 0xfacc15,
    ambientIntensity: 0.82,
    sunColor: 0xfff1f2,
    propStyle: 'carnival'
  },
  volcano_island: {
    name: 'Lava Caldera',
    skyColor: 0x7c2d12,
    fogColor: 0x9a3412,
    fogNear: 20,
    fogFar: 78,
    groundColor: 0x292524,
    wallColor: 0x44403c,
    trimColor: 0xf97316,
    accentColor: 0xef4444,
    ambientIntensity: 0.6,
    sunColor: 0xfb923c,
    propStyle: 'forest'
  },
  snowy_alps: {
    name: 'Frostbite Ski Lodge',
    skyColor: 0xbae6fd,
    fogColor: 0xe0f2fe,
    fogNear: 24,
    fogFar: 95,
    groundColor: 0xf1f5f9,
    wallColor: 0x94a3b8,
    trimColor: 0x38bdf8,
    accentColor: 0x0284c7,
    ambientIntensity: 0.84,
    sunColor: 0xffffff,
    propStyle: 'forest'
  },
  neon_arcade: {
    name: 'Synthwave Laser Maze',
    skyColor: 0x1e1b4b,
    fogColor: 0x312e81,
    fogNear: 18,
    fogFar: 76,
    groundColor: 0x0f172a,
    wallColor: 0x7c3aed,
    trimColor: 0x22d3ee,
    accentColor: 0xf472b6,
    ambientIntensity: 0.68,
    sunColor: 0xe879f9,
    propStyle: 'carnival'
  },
  ancient_ruins: {
    name: 'Golden Desert Temple',
    skyColor: 0xfde68a,
    fogColor: 0xfef3c7,
    fogNear: 26,
    fogFar: 96,
    groundColor: 0xd97706,
    wallColor: 0xb45309,
    trimColor: 0xfef08a,
    accentColor: 0x0ea5e9,
    ambientIntensity: 0.78,
    sunColor: 0xfffbeb,
    propStyle: 'pond'
  },
  space_station: {
    name: 'Lunar Outpost Zero-G',
    skyColor: 0x020617,
    fogColor: 0x0f172a,
    fogNear: 24,
    fogFar: 92,
    groundColor: 0x334155,
    wallColor: 0x64748b,
    trimColor: 0x22d3ee,
    accentColor: 0x38bdf8,
    ambientIntensity: 0.65,
    sunColor: 0xe0f2fe,
    propStyle: 'warehouse'
  },
  museum_gallery: {
    name: 'Grand Art Museum',
    skyColor: 0xe2e8f0,
    fogColor: 0xf1f5f9,
    fogNear: 24,
    fogFar: 82,
    groundColor: 0xcbd5e1,
    wallColor: 0x991b1b,
    trimColor: 0xfacc15,
    accentColor: 0xca8a04,
    ambientIntensity: 0.78,
    sunColor: 0xffffff,
    propStyle: 'interior'
  },
  jungle_temple: {
    name: 'Emerald Canopy Ruins',
    skyColor: 0x34d399,
    fogColor: 0x6ee7b7,
    fogNear: 18,
    fogFar: 78,
    groundColor: 0x166534,
    wallColor: 0x57534e,
    trimColor: 0xa3e635,
    accentColor: 0xfacc15,
    ambientIntensity: 0.66,
    sunColor: 0xfef9c3,
    propStyle: 'forest'
  },
  skate_park: {
    name: 'Mega Ramp Skatepark',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogNear: 30,
    fogFar: 108,
    groundColor: 0x64748b,
    wallColor: 0xf97316,
    trimColor: 0xfacc15,
    accentColor: 0xec4899,
    ambientIntensity: 0.8,
    sunColor: 0xfffbeb,
    propStyle: 'rooftop'
  },
  cyber_city: {
    name: 'Neon Cyber Plaza',
    skyColor: 0x090d1e,
    fogColor: 0x1e1b4b,
    fogNear: 16,
    fogFar: 72,
    groundColor: 0x111827,
    wallColor: 0x0e7490,
    trimColor: 0xf43f5e,
    accentColor: 0x22d3ee,
    ambientIntensity: 0.6,
    sunColor: 0x67e8f9,
    propStyle: 'rooftop'
  }
};

// Deterministic per-level biome diversity & gameplay twists so ALL 100 levels feel genuinely different!
const EXTRA_BIOME_POOL = [
  'candy_land', 'snowy_alps', 'volcano_island', 'neon_arcade', 'ancient_ruins',
  'space_station', 'museum_gallery', 'jungle_temple', 'skate_park', 'cyber_city'
];

const LEVEL_MODIFIERS = {
  low_gravity: { label: '🌙 Low Gravity', gravityScale: 0.48 },
  turbo_speed: { label: '⚡ Turbo Rush', speedScale: 1.32 },
  giant_oma: { label: '🦖 Giant Oma chi', omaScale: 1.75 },
  mini_oma: { label: '🐜 Tiny Fast Oma chi', omaScale: 0.65 },
  bouncer_mania: { label: '🦘 Bounce Mania' },
  thick_fog: { label: '🌫️ Thick Mist' },
  spider_swarm: { label: '🕷️ Spider Swarm' }
};

function resolveCampaignVariant(levelNum, baseBiome, mode, extra) {
  let biome = baseBiome;
  // Spread Levels 10..97 across ALL 20 vibrant biomes (keep water biomes for feed_fish!)
  if (mode !== 'feed_fish' && levelNum >= 11 && levelNum <= 97 && (levelNum % 2 === 1 || levelNum % 5 === 0)) {
    const picked = EXTRA_BIOME_POOL[(levelNum * 3 + 2) % EXTRA_BIOME_POOL.length];
    biome = picked;
  }

  let modifier = null;
  if (biome === 'space_station') modifier = 'low_gravity';
  else if (biome === 'skate_park') modifier = 'turbo_speed';
  else if (biome === 'candy_land' && mode !== 'spider_stealth') modifier = 'bouncer_mania';
  else if (levelNum % 13 === 0 && mode !== 'spider_stealth' && mode !== 'dog_mission') modifier = 'giant_oma';
  else if (levelNum % 11 === 0 && mode !== 'spider_stealth' && mode !== 'dog_mission') modifier = 'mini_oma';
  else if (levelNum % 17 === 0) modifier = 'thick_fog';
  else if (levelNum % 19 === 0) modifier = 'spider_swarm';

  let bossOutfit = extra?.bossOutfit || null;
  // Showcase the new Fursuit skin on Level 40 Boss & Candy/Neon highlight levels!
  if (levelNum === 40 || (biome === 'candy_land' && levelNum % 3 === 0) || (biome === 'neon_arcade' && levelNum % 4 === 0)) {
    bossOutfit = 'fursuit';
  }

  return {
    biome,
    modifier,
    modifierLabel: modifier ? LEVEL_MODIFIERS[modifier].label : '',
    modifierData: modifier ? LEVEL_MODIFIERS[modifier] : null,
    bossOutfit
  };
}

const NIGHT_THEME_OVERRIDE = {
  skyColor: 0x050816,
  fogColor: 0x0b1124,
  fogNear: 10,
  fogFar: 46,
  ambientIntensity: 0.25,
  sunColor: 0x93c5fd
};

export const DOG_SQUAD = [
  {
    id: 'ozzy',
    name: 'Ozzy',
    breed: 'Golden Retriever',
    color: 0xe5b55c,
    earColor: 0xc9933b,
    offsetX: -1.3,
    offsetZ: 1.5
  },
  {
    id: 'pepper',
    name: 'Pepper',
    breed: 'Australian Labradoodle',
    color: 0x6b4226,
    earColor: 0x4a2c17,
    offsetX: 1.3,
    offsetZ: 1.5
  }
];

const PRANK_LABELS = {
  banana_peel: 'Giant Banana Peel 🍌',
  whoopee_cushion: 'Mega Whoopee Cushion 💨',
  glitter_bomb: 'Rainbow Glitter Bomb ✨',
  fake_spider: 'Wobbly Rubber Spider 🕷️',
  airhorn: 'Stadium Airhorn 📯',
  paint_trap: 'Neon Paint Splatter Trap 🎨'
};

// Deterministic seeded PRNG (Mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Handcrafted specifications for Levels 1-9 and 98-100
const STORY_LEVEL_META = {
  1: {
    title: 'Behind the Wall (Tutorial)',
    subtitle: 'Learn WASD, mouse/touchpad look, jump, walk behind the wall & shoot Oma chi!',
    biome: 'backyard',
    mode: 'tutorial',
    icon: '🧱',
    summary: 'Sunny backyard training yard with tutorial signs. Walk behind the big wall, aim clearly, and blast Oma chi!'
  },
  2: {
    title: 'Midnight Bedroom Sneak',
    subtitle: 'Listen to the talking cat, sneak quietly into Oma chi\'s dark bedroom, and shoot her in bed!',
    biome: 'house',
    mode: 'bedroom_sneak',
    icon: '🐱',
    summary: 'A talking cat warns you right at the start! Tip-toe into Oma chi\'s bedroom while she sleeps in bed and take the shot.'
  },
  3: {
    title: 'Down the Stairs!',
    subtitle: 'No gun needed! Walk up behind Oma chi at the top of the staircase and push her down!',
    biome: 'house',
    mode: 'push_stairs',
    icon: '🪜',
    summary: 'Upstairs hallway overlooking a tall 3D staircase. Sneak right behind Oma chi and push her tumbling all the way down!'
  },
  4: {
    title: "Oma chi's Extreme Makeover",
    subtitle: 'Shave off her long hair, buzz her eyebrows bare, then draw freely anywhere on her face!',
    biome: 'salon',
    mode: 'barber_minigame',
    icon: '💈',
    summary: 'Interactive makeover mini-game! Shave her wavy hair, shave both eyebrows, doodle anything with the pencil, and hit NEXT →!'
  },
  5: {
    title: 'Worm Chocolate Delivery',
    subtitle: 'Shoot Oma chi cooking worm chocolate, grab the bar, and feed it to Opa Ruud!',
    biome: 'house',
    mode: 'worm_chocolate',
    icon: '🪱',
    summary: 'Oma chi is stirring wiggly worms into chocolate in the kitchen! Shoot her, grab the worm chocolate, and bring it to Opa Ruud so he spits it out!'
  },
  6: {
    title: 'Pond Rescue & Spider Night',
    subtitle: 'Act 1: Save the stork at the pond! Act 2: Survive Spider Oma chi in the pitch-dark yard!',
    biome: 'pond_garden',
    mode: 'stork_and_spider_night',
    icon: '🕷️',
    summary: '2-Act thriller! First shoot Oma chi & Opa Ruud to save a stork eating fish in their pond. Then night falls—Oma chi turns into a spider! Hide behind walls and reach the safe gate!'
  },
  7: {
    title: 'The Stolen Cat Heist',
    subtitle: 'Sneak into the forest, rescue the neighbor\'s cat, drive it home, expose the thieves & shoot them!',
    biome: 'neighborhood',
    mode: 'big_cat_heist',
    icon: '🚗',
    summary: 'Huge multi-zone map! Sneak past Oma chi in the forest (watch out—she throws you in the river!), rescue the cat, drive it back in your car, tell the neighbor, and shoot Oma chi & Opa Ruud! (+500 1st-try bonus!)'
  },
  8: {
    title: 'The Bucket Prank',
    subtitle: 'Water Bucket or Slime Bucket? Choose the right prank inside Oma chi\'s house!',
    biome: 'house',
    mode: 'bucket_prank',
    icon: '🪣',
    summary: 'Inside Oma chi\'s house! Throw Water and she mops the floor with you (FAIL)—throw Slime and she grows spider legs and runs around screaming (WIN)!'
  },
  9: {
    title: "Ozzy & Pepper's Sneaky Mission",
    subtitle: 'Sneak your dogs Ozzy & Pepper into Oma chi\'s bedroom without her seeing you!',
    biome: 'house',
    mode: 'dog_sneak',
    icon: '🐕',
    summary: 'Oma chi HATES dogs in her house! Guide Ozzy (Golden Retriever) and Pepper (brown Australian Labradoodle) past her patrol so they can pee on her room rug!'
  },
  98: {
    title: '30 Seconds Underwater!',
    subtitle: 'Hide every 3s when Oma chi looks back, shoot both villains, and save the cat in 30 seconds!',
    biome: 'pond_garden',
    mode: 'underwater_cat',
    icon: '⏱️',
    summary: 'Oma chi & Opa Ruud are holding a cat underwater! Hide behind cover every 3 seconds when Oma chi turns around, shoot both of them, and rescue the cat before 30s run out!'
  },
  99: {
    title: '30 Seconds Till... BOOM!',
    subtitle: 'Opa Ruud locks you in his rigged room! Grab the screwdriver under the bed and escape the vents!',
    biome: 'house',
    mode: 'opa_ruud_escape',
    icon: '💣',
    summary: 'Act 1: Furious Opa Ruud hunts you down and locks you in with "30 seconds till.. BOOM!". Act 2: Grab the screwdriver under the bed, unscrew the vent, follow the arrows, and escape!'
  },
  100: {
    title: 'Graveyard of Oma chi',
    subtitle: 'Pitch-dark horror! No gun. Hide behind tombstones from red-lit Spider Oma chi and escape!',
    biome: 'graveyard',
    mode: 'graveyard_finale',
    icon: '🪦',
    summary: 'Pitch-dark haunted graveyard with eerie laughs and Spider Oma chi glowing with red lights. Hide behind tombstones to reach the gate!'
  },
  101: {
    title: 'Put Oma chi in the Oven!',
    subtitle: 'THE TRUE FINAL LEVEL! Stun Oma chi, grab her, and shove her into the Giant Kitchen Oven!',
    biome: 'house',
    mode: 'oven_finale',
    icon: '🔥',
    summary: 'THE GRAND FINALE! Confront Oma chi in her giant spooky witch kitchen, stun her with your gun, pick her up, and shove her straight into the Giant Oven!'
  }
};

// 88 distinct, creative, handcrafted-feel levels for Levels 10..97!
// Columns: [number, title, subtitle, biome, mode, icon, layoutArchetype, extra]
const CAMPAIGN_LEVELS_10_97 = [
  [10, 'Backyard Boss Showdown!', 'Milestone Boss #1! Storm the garden fort, rescue the stray kitten, and blast Oma chi & Opa Ruud!', 'backyard', 'boss_arena', '👑', 'boss_colosseum', { hasOpaRuud: true, bossBonus: 'save_cat', bossOutfit: 'default', elevatedPlayer: true }],
  [11, 'Over the Garden Fence', 'Climb backyard tool crates to get a clear shot at Oma chi hiding behind her rose hedge!', 'backyard', 'shoot_angles', '🌹', 'courtyard_fort', { elevatedPlayer: false }],
  [12, 'Koi Buffet Blitz', 'Tip-toe around the zen pond to feed 3 glowing koi docks before surprising Oma chi!', 'pond_garden', 'feed_fish', '🐟', 'koi_sanctuary', { fishCount: 3 }],
  [13, 'Slippery Kitchen Floor', 'Drop a giant banana peel on Oma chi\'s patrol path, trigger her spin-out, and fire!', 'house', 'prank_setup', '🍌', 'haunted_hallway', { prankType: 'banana_peel' }],
  [14, 'Pigeon Patrol Rescue', 'Save a plump park pigeon munching crumbs from Oma chi & Opa Ruud\'s broom brigade!', 'pond_garden', 'save_bird', '🕊️', 'river_stones', { hasOpaRuud: true, birdType: 'pigeon' }],
  [15, "Ozzy & Pepper's Mailbox Raid", 'Sneak Ozzy & Pepper down the cul-de-sac past Oma chi to her fancy welcome mat!', 'neighborhood', 'dog_mission', '📬', 'suburban_culdesac', { dogLabel: "Oma chi's Fancy Welcome Mat" }],
  [16, 'Pinecone Alley Cat', 'Dodge Oma chi between giant pine trunks to unlock the trapped tabby cat\'s cage!', 'forest', 'save_cat', '🌲', 'treehouse_canopy', { hasOpaRuud: false }],
  [17, 'Moonlit Hedge Maze', 'Night falls! Spider Oma chi stalks the backyard hedges—slip behind walls to the escape gate!', 'backyard', 'spider_stealth', '🌙', 'hedge_maze', { nightMode: true, spiderOma: true }],
  [18, 'Chimney Top Marksman', 'Leap across brick chimneys on the rooftop to spot Oma chi down in the courtyard!', 'rooftop', 'shoot_angles', '🏙️', 'sniper_rooftop', { elevatedPlayer: true, movingTarget: true }],
  [19, 'Whoopee Cushion Disaster', 'Plant a mega whoopee cushion on Oma chi\'s favorite chair, trigger the mega-toot, and blast her!', 'house', 'prank_setup', '💨', 'courtyard_fort', { prankType: 'whoopee_cushion' }],

  [20, 'Bunny PJ Living Room Rumble', 'Milestone Boss #2! Oma chi in fluffy Bunny PJs & Opa Ruud fortify the parlor—break through!', 'house', 'boss_arena', '🐰', 'boss_colosseum', { hasOpaRuud: true, bossBonus: 'prank', prankType: 'whoopee_cushion', bossOutfit: 'bunny_pj' }],
  [21, 'Seagull Fry Thief Defense', 'Protect a heroic beach seagull stealing fries from angry Oma chi & Opa Ruud!', 'beach', 'save_bird', '🍟', 'beach_pier', { hasOpaRuud: true, birdType: 'seagull' }],
  [22, 'Boardwalk Pier Feeding Frenzy', 'Sprint across wooden boardwalk planks to feed 3 tropical tide pools, then blast Oma chi!', 'beach', 'feed_fish', '🐠', 'beach_pier', { fishCount: 3 }],
  [23, 'Forklift Alley Trickshot', 'Scale stacked freight crates and catwalks to drop in behind patrolling Oma chi!', 'warehouse', 'shoot_angles', '📦', 'warehouse_stacks', { elevatedPlayer: true, movingTarget: true }],
  [24, 'Cul-de-Sac Kitty Caper', 'Rescue Mrs. Whiskers from a backyard crate behind the picket fences and stop both culprits!', 'neighborhood', 'save_cat', '🐈', 'suburban_culdesac', { hasOpaRuud: true }],
  [25, 'Glitter Bomb Popcorn Stand', 'Rig a rainbow glitter bomb by the carnival popcorn stall and shoot Oma chi mid-sparkle!', 'carnival', 'prank_setup', '✨', 'carnival_midway', { prankType: 'glitter_bomb' }],
  [26, 'Tulip Bed Sabotage', 'Guide Ozzy & Pepper past patio hedges straight into Oma chi\'s prized tulip flowerbed!', 'backyard', 'dog_mission', '🌷', 'hedge_maze', { dogLabel: "Oma chi's Prize Tulip Bed" }],
  [27, 'Candlelit Hallway Creep', 'Spider Oma chi creeps through the dark manor gallery—duck behind marble pillars to escape!', 'haunted_manor', 'spider_stealth', '🕯️', 'haunted_hallway', { nightMode: true, spiderOma: true }],
  [28, 'Stepping Stone Snipe', 'Hop across koi pond stepping stones and arched bridges to flank Oma chi & Opa Ruud!', 'pond_garden', 'shoot_angles', '🪨', 'river_stones', { hasOpaRuud: true, movingTarget: true }],
  [29, 'Woodpecker Treehouse Watch', 'Climb wooden forest deck ramps to protect a red woodpecker from Oma chi & Opa Ruud!', 'forest', 'save_bird', '🪵', 'treehouse_canopy', { hasOpaRuud: true, birdType: 'woodpecker' }],

  [30, 'Swim Suit Beachfront Brawl', 'Milestone Boss #3! Oma chi in her Swim Suit & Opa Ruud hijack the lifeguard pier—save the gull!', 'beach', 'boss_arena', '🏖️', 'boss_colosseum', { hasOpaRuud: true, bossBonus: 'save_bird', birdType: 'seagull', bossOutfit: 'swim_suit' }],
  [31, 'Lotus Bridge Koi Feast', 'Cross arched lotus bridges to sprinkle golden flakes at 3 lily-pad spots, then blast Oma chi!', 'pond_garden', 'feed_fish', '🪷', 'koi_sanctuary', { fishCount: 3, movingTarget: true }],
  [32, 'Giant Rubber Spider Drop', 'Plant a wobbly plastic spider in the freight aisle—ironically, Oma chi completely freaks out!', 'warehouse', 'prank_setup', '🕸️', 'warehouse_stacks', { prankType: 'fake_spider' }],
  [33, 'Ferris Midway High Ground', 'Climb glowing carnival prize booths to snipe Oma chi & Opa Ruud weaving below!', 'carnival', 'shoot_angles', '🎡', 'carnival_midway', { hasOpaRuud: true, elevatedPlayer: true }],
  [34, 'Penthouse Alley Cat Rescue', 'Bounce across rooftop vents and skylights to unlock a stray kitten before Oma chi catches you!', 'rooftop', 'save_cat', '🏙️', 'sniper_rooftop', { hasOpaRuud: false }],
  [35, 'Midnight Woods Webwalk', 'Pitch-dark forest trail! Hide behind thick mossy trunks as Spider Oma chi prowls the mist!', 'forest', 'spider_stealth', '🌑', 'treehouse_canopy', { nightMode: true, spiderOma: true }],
  [36, 'Dining Room Rug Raid', 'Lead Ozzy & Pepper quietly past parlor arches right onto Oma chi\'s fancy dining rug!', 'house', 'dog_mission', '🛋️', 'haunted_hallway', { hasOpaRuud: true, dogLabel: "Oma chi's Persian Dining Rug" }],
  [37, 'Shave Opa Ruud!', 'Opa Ruud is in the barber chair! Shave his hair & eyebrows, then draw freely over his whole face!', 'salon', 'barber_salon', '🪒', 'courtyard_fort', { isMiniGame: true, miniGameType: 'barber', barberTarget: 'opaRuud' }],
  [38, 'Mega Airhorn Ambush', 'Hide a stadium airhorn behind the suburban mailbox, blast Oma chi\'s visor sky-high, and shoot!', 'neighborhood', 'prank_setup', '📯', 'suburban_culdesac', { prankType: 'airhorn', hasOpaRuud: true }],
  [39, 'Chandelier Balcony Flank', 'Climb the haunted manor balcony ramp to line up a clean trickshot over the stone pillars!', 'haunted_manor', 'shoot_angles', '🏰', 'haunted_hallway', { nightMode: true, elevatedPlayer: true, movingTarget: true }],

  [40, 'THE MYSTERY CLONE LEVEL!', 'Everyone looks identical — including Oma chi & Opa Ruud! Find & defeat them both!', 'clone_world', 'shoot_angles', '🦸', 'courtyard_fort', { bossOutfit: 'clone_disguise', hasOpaRuud: true, movingTarget: true, elevatedPlayer: false, peacefulClone: true }],
  [41, 'Coral Cove Minnow Dash', 'Zip between colorful beach cabanas to toss snacks at 3 glowing tide pools, then blast Oma chi!', 'beach', 'feed_fish', '🐚', 'beach_pier', { fishCount: 3, timeLimit: 55 }],
  [42, 'Cardboard Fortress Catnip', 'Navigate towering warehouse box corridors to rescue a trapped ginger cat and blast both villains!', 'warehouse', 'save_cat', '🐱', 'warehouse_stacks', { hasOpaRuud: true }],
  [43, 'Suburban Garage Roof Hop', 'Jump across parked vans and garden walls for the ultimate neighborhood flank shot!', 'neighborhood', 'shoot_angles', '🏡', 'suburban_culdesac', { hasOpaRuud: true, movingTarget: true }],
  [44, 'Neon Paint Bucket Trap', 'Set a neon paint trap beside Oma chi\'s garden gnomes—watch her turn tie-dye, then fire!', 'backyard', 'prank_setup', '🎨', 'courtyard_fort', { prankType: 'paint_trap' }],
  [45, 'Blackout Depot Stalker', 'Power\'s out in the warehouse! Sneak past red-eyed Spider Oma chi between crate stacks to escape!', 'warehouse', 'spider_stealth', '🔦', 'warehouse_stacks', { nightMode: true, spiderOma: true }],
  [46, 'Duckling Pond Bodyguard', 'Protect a cheerful yellow duckling splashing in the pond from Oma chi & Opa Ruud!', 'pond_garden', 'save_bird', '🦆', 'koi_sanctuary', { hasOpaRuud: true, birdType: 'duckling' }],
  [47, 'THE GELE MANNETJE LEVEL!', 'Everyone is a yellow squishy GELE MANNETJE — including Oma chi & Opa Ruud! Find & defeat them!', 'gele_mannetje', 'shoot_angles', '💛', 'courtyard_fort', { bossOutfit: 'gele_mannetje', hasOpaRuud: true, movingTarget: true, elevatedPlayer: false, peacefulGele: true }],
  [48, 'Timber Canopy Overwatch', 'Ascend wooden treehouse decks and leap between boulders to out-angle fast Oma chi!', 'forest', 'shoot_angles', '🌲', 'treehouse_canopy', { elevatedPlayer: true, movingTarget: true }],
  [49, 'Black Cat Library Rescue', 'Rescue a lucky black cat locked in the dusty manor study and chase off Oma chi & Opa Ruud!', 'haunted_manor', 'save_cat', '🐈‍⬛', 'haunted_hallway', { nightMode: true, hasOpaRuud: true }],

  [50, 'Spider Suit Grand Ballroom', 'HALFWAY BOSS #5! Oma chi unveils her crimson Spider Suit with Opa Ruud in the haunted ballroom!', 'haunted_manor', 'boss_arena', '🕷️', 'boss_colosseum', { hasOpaRuud: true, spiderOma: true, nightMode: true, bossBonus: 'prank', prankType: 'glitter_bomb', bossOutfit: 'spider_suit' }],
  [51, 'Waterfall Terraces Fish Run', 'Sprint across pond terraces to feed hungry rainbow trout at 3 glowing spots before shooting Oma chi!', 'pond_garden', 'feed_fish', '💧', 'river_stones', { fishCount: 3, hasOpaRuud: true }],
  [52, 'Rooftop Banana Slip-n-Slide', 'Plant a mega banana peel on the high-rise walkway so Oma chi skids across the skylights!', 'rooftop', 'prank_setup', '🍌', 'sniper_rooftop', { prankType: 'banana_peel', elevatedPlayer: true }],
  [53, 'Lifeguard Tower Takedown', 'Climb the tall lifeguard ramp and snipe patrolling Oma chi & Opa Ruud between beach cabanas!', 'beach', 'shoot_angles', '🛟', 'beach_pier', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],
  [54, 'After-Hours Funhouse Fright', 'Carnival power shuts off! Slip past Spider Oma chi through dark midway booths to the neon gate!', 'carnival', 'spider_stealth', '🎠', 'carnival_midway', { nightMode: true, spiderOma: true }],
  [55, 'Birdbath Bandit Bust', 'Defend a bright bluejay splashing in the neighbor\'s birdbath from Oma chi & Opa Ruud!', 'neighborhood', 'save_bird', '🐦', 'suburban_culdesac', { hasOpaRuud: true, birdType: 'bluejay' }],
  [56, 'Prize Booth Puppy Parade', 'Escort Ozzy & Pepper between carnival popcorn stalls straight to Oma chi\'s golden trophy rug!', 'carnival', 'dog_mission', '🎟️', 'carnival_midway', { hasOpaRuud: true, dogLabel: "Oma chi's Golden Trophy Rug" }],
  [57, 'Surf Shack Tuxedo Cat', 'Free a cool tuxedo cat trapped near the surfboards and take out Oma chi & Opa Ruud!', 'beach', 'save_cat', '🏄', 'beach_pier', { hasOpaRuud: true, movingTarget: true }],
  [58, 'Attic Skylight Ambush', 'Climb indoor loft platforms to shoot cleanly over Oma chi\'s living-room sofa fort!', 'house', 'shoot_angles', '🪟', 'courtyard_fort', { elevatedPlayer: true, movingTarget: true }],
  [59, 'Mega Whoopee Lilypad', 'Hide a waterproof whoopee cushion on Oma chi\'s pond bench for a booming splashy prank!', 'pond_garden', 'prank_setup', '🐸', 'koi_sanctuary', { prankType: 'whoopee_cushion', hasOpaRuud: true }],

  [60, 'Mega-Crate Warehouse Siege', 'Milestone Boss #6! Climb dual freight ramps against Oma chi, Opa Ruud & free the depot kitten!', 'warehouse', 'boss_arena', '🏗️', 'boss_colosseum', { hasOpaRuud: true, bossBonus: 'save_cat', bossOutfit: 'default', elevatedPlayer: true }],
  [61, 'Sunset Pier Pelican Feast', 'Dash down sunset docks dropping fish treats at 3 glowing pier posts while dodging Oma chi!', 'beach', 'feed_fish', '🌅', 'beach_pier', { fishCount: 3, timeLimit: 50 }],
  [62, 'Popcorn Tower Ricochet', 'Hop across neon midway booths and stages to nail fast-moving Oma chi & Opa Ruud!', 'carnival', 'shoot_angles', '🍿', 'carnival_midway', { hasOpaRuud: true, movingTarget: true }],
  [63, 'Curfew Street Crawler', 'Midnight on Elm Street! Duck behind parked cars and picket fences as Spider Oma chi hunts!', 'neighborhood', 'spider_stealth', '🚗', 'suburban_culdesac', { nightMode: true, spiderOma: true }],
  [64, 'Skyline Hawk Protector', 'Protect a majestic skyline hawk perched on the rooftop water tank from Oma chi & Opa Ruud!', 'rooftop', 'save_bird', '🦅', 'sniper_rooftop', { hasOpaRuud: true, birdType: 'hawk', elevatedPlayer: true }],
  [65, 'Phantom Glitter Chandelier', 'Rig a dazzling glitter bomb beneath the gothic arches to ruin Oma chi\'s spooky scheme!', 'haunted_manor', 'prank_setup', '🔮', 'haunted_hallway', { nightMode: true, prankType: 'glitter_bomb', hasOpaRuud: true }],
  [66, 'Bamboo Bridge Calico Escape', 'Weave across koi sanctuary bridges to rescue a calico kitten and blast Oma chi & Opa Ruud!', 'pond_garden', 'save_cat', '🎋', 'koi_sanctuary', { hasOpaRuud: true, movingTarget: true }],
  [67, 'Picnic Blanket Paw Print', 'Sneak Ozzy & Pepper through the pine clearing right onto Oma chi\'s fancy lace picnic blanket!', 'forest', 'dog_mission', '🧺', 'treehouse_canopy', { hasOpaRuud: true, dogLabel: "Oma chi's Lace Picnic Blanket" }],
  [68, 'Neon Billboard Overlook', 'Scale twin rooftop scaffolds to outflank sprinting Oma chi & Opa Ruud!', 'rooftop', 'shoot_angles', '📡', 'sniper_rooftop', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],
  [69, 'Midnight Lantern Koi Snack', 'Moonlit zen pond! Tip-toe between glowing stone lanterns to feed 3 sleepy koi pools, then shoot!', 'pond_garden', 'feed_fish', '🏮', 'koi_sanctuary', { nightMode: true, fishCount: 3, movingTarget: true }],

  [70, 'Gamer Chi Neon Rooftop Boss', 'Milestone Boss #7! RGB Gamer Chi & Opa Ruud camp the rooftop arena—beat her high score!', 'rooftop', 'boss_arena', '🎮', 'boss_colosseum', { hasOpaRuud: true, bossBonus: 'save_bird', birdType: 'hawk', bossOutfit: 'gamer_chi', elevatedPlayer: true }],
  [71, 'Boardwalk Airhorn Wipeout', 'Plant a foghorn-loud airhorn behind the ice-cream stand and send Oma chi leaping ten feet!', 'beach', 'prank_setup', '🍦', 'beach_pier', { prankType: 'airhorn', hasOpaRuud: true }],
  [72, 'Emerald Forest Swan Guard', 'Leap across forest stepping stones to guard a graceful white swan from Oma chi & Opa Ruud!', 'forest', 'save_bird', '🦢', 'river_stones', { hasOpaRuud: true, birdType: 'swan' }],
  [73, 'Skylight Spider Chase', 'Foggy midnight rooftop! Crouch behind steel vents and walls as Spider Oma chi stalks the ledges!', 'rooftop', 'spider_stealth', '🌫️', 'sniper_rooftop', { nightMode: true, spiderOma: true }],
  [74, 'Steel Beam Crate Parkour', 'Chain high-speed jumps across shipping containers and bridges to out-angle Oma chi & Opa Ruud!', 'warehouse', 'shoot_angles', '🧱', 'warehouse_stacks', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],
  [75, 'Carousel Kitten Rescue', 'Weave past glowing carnival stalls to unlock a ribbon-wearing kitten and blast both villains!', 'carnival', 'save_cat', '🎀', 'carnival_midway', { hasOpaRuud: true, movingTarget: true }],
  [76, 'VIP Carpet Doggy Drop', 'Lead Ozzy & Pepper between forklift aisles straight onto Oma chi\'s rolled-out velvet VIP carpet!', 'warehouse', 'dog_mission', '🐕', 'warehouse_stacks', { hasOpaRuud: true, dogLabel: "Oma chi's Velvet VIP Carpet" }],
  [77, 'Tidepool Goldfish Blitz', 'Race the clock along beach rocks to feed 3 glowing fish circles before blasting Oma chi!', 'beach', 'feed_fish', '⏱️', 'river_stones', { fishCount: 3, timeLimit: 45, hasOpaRuud: true }],
  [78, 'Forest Paint-Splash Boobytrap', 'Rig a bright magenta paint trap along the mossy treehouse trail to catch Oma chi mid-stride!', 'forest', 'prank_setup', '🖌️', 'treehouse_canopy', { prankType: 'paint_trap', hasOpaRuud: true }],
  [79, 'Phantom Gallery Crossfire', 'Use elevated gothic balconies and stone pillars to snipe rapid-patrol Oma chi & Opa Ruud!', 'haunted_manor', 'shoot_angles', '⚔️', 'haunted_hallway', { nightMode: true, hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],

  [80, 'Forest Fortress Reckoning', 'Milestone Boss #8! Spider-suited Oma chi & Opa Ruud command the timber watchtower—save the owl!', 'forest', 'boss_arena', '🏰', 'boss_colosseum', { hasOpaRuud: true, spiderOma: true, bossBonus: 'save_bird', birdType: 'owl', bossOutfit: 'spider_suit' }],
  [81, 'Power-Outage Mansion Run', 'Every breaker in Oma chi\'s house blew! Sneak room-to-room past red-eyed Spider Oma chi to escape!', 'house', 'spider_stealth', '⚡', 'haunted_hallway', { nightMode: true, spiderOma: true }],
  [82, 'Thundercloud Cat Rescue', 'Dash across slick rooftop skylights to free a scared kitten and blast Oma chi & Opa Ruud!', 'rooftop', 'save_cat', '⛈️', 'sniper_rooftop', { nightMode: true, hasOpaRuud: true, movingTarget: true }],
  [83, 'Fake Tarantula Ticket Booth', 'Drop a huge wobbly fake spider right at the midway gate and watch Oma chi panic-sprint!', 'carnival', 'prank_setup', '🕷️', 'carnival_midway', { prankType: 'fake_spider', hasOpaRuud: true }],
  [84, 'Pelican Pier Showdown', 'Guard a giant goofy pelican gulping fish on the boardwalk from Oma chi & Opa Ruud!', 'beach', 'save_bird', '🐦', 'beach_pier', { hasOpaRuud: true, birdType: 'pelican', movingTarget: true }],
  [85, 'Haunted Velvet Rug Raid', 'Guide fearless Ozzy & Pepper through the shadowy foyer onto Oma chi\'s antique velvet rug!', 'haunted_manor', 'dog_mission', '🕯️', 'haunted_hallway', { nightMode: true, hasOpaRuud: true, dogLabel: "Oma chi's Antique Velvet Rug" }],
  [86, 'Hedge Fortress Sniper Duel', 'Climb dual backyard watch-decks to outmaneuver fast-patrolling Oma chi & Opa Ruud!', 'backyard', 'shoot_angles', '🎯', 'hedge_maze', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],
  [87, 'Golden Koi Express', 'High-speed feeding sprint across 3 pond bridges while dodging patrolling Oma chi & Opa Ruud!', 'pond_garden', 'feed_fish', '✨', 'koi_sanctuary', { fishCount: 3, timeLimit: 42, hasOpaRuud: true, movingTarget: true }],
  [88, 'Misty Swamp Spider Prowl', 'Thick midnight fog blankets the lily pond! Slip behind garden rocks as Spider Oma chi hunts!', 'pond_garden', 'spider_stealth', '🌫️', 'river_stones', { nightMode: true, spiderOma: true }],
  [89, 'Midnight Alley Rescue Squad', 'Free a fluffy Persian cat from Oma chi\'s locked porch and defeat both suburban menaces!', 'neighborhood', 'save_cat', '🌙', 'suburban_culdesac', { nightMode: true, hasOpaRuud: true, movingTarget: true }],

  [90, 'Imperial Koi Colosseum', 'PENULTIMATE BOSS #9! Spider Oma chi & Opa Ruud guard the grand lotus colosseum—save the stork!', 'pond_garden', 'boss_arena', '🐉', 'boss_colosseum', { hasOpaRuud: true, spiderOma: true, bossBonus: 'save_bird', birdType: 'stork', bossOutfit: 'gamer_chi', elevatedPlayer: true }],
  [91, 'Ultimate Kitchen Mega-Prank', 'Plant a super-charged glitter bomb right beside Oma chi\'s trophy cabinet for peak comedy!', 'house', 'prank_setup', '🎉', 'courtyard_fort', { prankType: 'glitter_bomb', hasOpaRuud: true, movingTarget: true }],
  [92, 'Skyscraper Crane Gauntlet', 'Parkour across high rooftop catwalks to flank sprinting Oma chi & Opa Ruud!', 'rooftop', 'shoot_angles', '🏗️', 'sniper_rooftop', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }],
  [93, 'Gargoyle Raven Rescue', 'Save a clever raven perched by the moonlit manor fountain from Oma chi & Opa Ruud!', 'haunted_manor', 'save_bird', '🐦‍⬛', 'haunted_hallway', { nightMode: true, hasOpaRuud: true, birdType: 'raven', movingTarget: true }],
  [94, 'Penthouse Patio Doggy Dash', 'Sneak Ozzy & Pepper across the luxury rooftop garden straight to Oma chi\'s golden lounge mat!', 'rooftop', 'dog_mission', '🐾', 'sniper_rooftop', { hasOpaRuud: true, dogLabel: "Oma chi's Golden Lounge Mat" }],
  [95, 'Crypt Corridor Sprint', 'Spider Oma chi races through dark manor pillars—chain cover-to-cover stealth to reach the iron gate!', 'haunted_manor', 'spider_stealth', '💀', 'haunted_hallway', { nightMode: true, spiderOma: true }],
  [96, 'Stormy Pier Fish Rescue', 'Sprint down the breezy boardwalk feeding 3 storm-tossed fish shoals before blasting both villains!', 'beach', 'feed_fish', '🌊', 'beach_pier', { fishCount: 3, timeLimit: 40, hasOpaRuud: true, movingTarget: true }],
  [97, 'Grand Finale Warmup: Clown Alley', 'One last wild parkour shootout across the neon carnival midway before the legendary Final Three!', 'carnival', 'shoot_angles', '🤡', 'carnival_midway', { hasOpaRuud: true, elevatedPlayer: true, movingTarget: true }]
];

const CAMPAIGN_MAP = Object.fromEntries(CAMPAIGN_LEVELS_10_97.map(row => [row[0], row]));

// Build the exact 100-item metadata list for the Level Select UI
export const ALL_LEVEL_META = Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
  const number = idx + 1;
  const reward = getLevelReward(number);

  if (STORY_LEVEL_META[number]) {
    const m = STORY_LEVEL_META[number];
    return {
      number,
      title: m.title,
      subtitle: m.subtitle,
      biome: m.biome,
      biomeLabel: BIOME_THEMES[m.biome]?.name || m.biome,
      mode: m.mode,
      reward,
      icon: m.icon,
      summary: m.summary
    };
  }

  const row = CAMPAIGN_MAP[number];
  const [, title, subtitle, baseBiome, mode, icon, archetype, extra] = row;
  const variant = resolveCampaignVariant(number, baseBiome, mode, extra);
  const biome = variant.biome;
  const biomeLabel = BIOME_THEMES[biome]?.name || biome;
  const extras = [];
  if (variant.modifierLabel) extras.push(variant.modifierLabel);
  if (extra?.hasOpaRuud) extras.push('Opa Ruud');
  if (extra?.spiderOma) extras.push('Spider Oma chi');
  if (extra?.nightMode) extras.push('Night');
  if (extra?.timeLimit) extras.push(`${extra.timeLimit}s timer`);
  const tagLine = extras.length ? ` (${extras.join(' · ')})` : '';

  return {
    number,
    title,
    subtitle,
    biome,
    biomeLabel,
    mode,
    modifier: variant.modifier,
    modifierLabel: variant.modifierLabel,
    reward,
    icon,
    summary: `${biomeLabel}${tagLine}: ${subtitle}`
  };
});

const PRANK_CHAIR_LABELS = {
  armchair: 'armchair',
  bench: 'bench',
  beach_chair: 'beach chair',
  throne: 'throne'
};

const BIOME_RICH_PROPS = {
  backyard: ['flower_garden', 'gnome', 'picnic_table', 'bench', 'fountain'],
  house: ['couch', 'tv_stand', 'bookshelf', 'armchair'],
  salon: ['armchair', 'couch', 'bookshelf'],
  pond_garden: ['fountain', 'bench', 'flower_garden', 'gnome', 'picnic_table'],
  forest: ['picnic_table', 'bench', 'gnome', 'flower_garden', 'streetlight'],
  neighborhood: ['streetlight', 'bench', 'flower_garden', 'gnome', 'picnic_table', 'fountain'],
  rooftop: ['bench', 'streetlight', 'couch', 'tv_stand', 'fountain'],
  beach: ['picnic_table', 'bench', 'streetlight', 'fountain', 'gnome'],
  warehouse: ['streetlight', 'bench', 'bookshelf', 'tv_stand', 'couch'],
  carnival: ['fountain', 'streetlight', 'bench', 'picnic_table', 'gnome'],
  haunted_manor: ['bookshelf', 'armchair', 'couch', 'fountain', 'streetlight'],
  graveyard: ['streetlight', 'bench', 'fountain', 'gnome']
};

function getPrankChairStyle(biome, mode) {
  if (mode === 'boss_arena') return 'throne';
  if (biome === 'house' || biome === 'haunted_manor' || biome === 'salon') return 'armchair';
  if (biome === 'beach') return 'beach_chair';
  if (biome === 'carnival' || biome === 'warehouse' || biome === 'rooftop') return 'throne';
  return 'bench';
}

// Geometry helper: check whether a point (px, pz) overlaps an axis-aligned box with padding
function pointHitsBox(px, pz, box, pad) {
  const halfW = (box.w ?? box.size ?? 1.5) * 0.5 + pad;
  const halfD = (box.d ?? box.size ?? 1.5) * 0.5 + pad;
  return Math.abs(px - box.x) < halfW && Math.abs(pz - box.z) < halfD;
}

function pointHitsWater(px, pz, waterZones, pad = 1.4) {
  for (const wz of waterZones || []) {
    if (wz.shape === 'circle') {
      const r = (wz.radius || (wz.w || 6) * 0.5) + pad;
      if (Math.hypot(px - wz.x, pz - wz.z) < r) return true;
    } else {
      const hw = (wz.w || 4) * 0.5 + pad;
      const hd = (wz.d || 4) * 0.5 + pad;
      if (Math.abs(px - wz.x) < hw && Math.abs(pz - wz.z) < hd) return true;
    }
  }
  return false;
}

function pointHitsPlatformOrRamp(px, pz, platforms, ramps, pad = 1.2) {
  for (const p of platforms || []) {
    if (Math.abs(px - p.x) < p.w * 0.5 + pad && Math.abs(pz - p.z) < p.d * 0.5 + pad) {
      return true;
    }
  }
  for (const r of ramps || []) {
    const rw = (r.w || 3) * 0.5 + pad;
    const rl = (r.length || 5) * 0.5 + pad;
    if (Math.abs(px - r.x) < rw && Math.abs(pz - r.z) < rl) {
      return true;
    }
  }
  return false;
}

function pointHitsObstacles(px, pz, walls, crates, pad = 1.1) {
  for (const w of walls || []) {
    if (pointHitsBox(px, pz, w, pad)) return true;
  }
  for (const c of crates || []) {
    if (pointHitsBox(px, pz, c, pad)) return true;
  }
  return false;
}

// Keep every obstacle clear of spawn & critical gameplay points so nothing ever traps the player
function sanitizeObstacles(walls, crates, keepClearPoints, arenaSize, extraArrays = null) {
  const maxX = arenaSize.width * 0.5 - 1.5;
  const maxZ = arenaSize.depth * 0.5 - 1.5;

  const cleanWalls = (walls || []).filter(w => {
    if (Math.abs(w.x) > maxX + 1.5 || Math.abs(w.z) > maxZ + 1.5) return false;
    for (const pt of keepClearPoints) {
      if (pointHitsBox(pt.x, pt.z, w, pt.pad ?? 2.0)) return false;
    }
    return true;
  });

  const cleanCrates = (crates || []).filter(c => {
    if (Math.abs(c.x) > maxX || Math.abs(c.z) > maxZ) return false;
    for (const pt of keepClearPoints) {
      if (pointHitsBox(pt.x, pt.z, c, pt.pad ?? 1.8)) return false;
    }
    return true;
  });

  if (!extraArrays) {
    return { walls: cleanWalls, crates: cleanCrates };
  }

  const filterList = (list, pad = 1.15, allowElevated = false) =>
    (list || []).filter(item => {
      if (Math.abs(item.x) > maxX - 0.3 || Math.abs(item.z) > maxZ - 0.3) return false;
      const isHigh = allowElevated && (item.y || 0) > 1.5;
      if (!isHigh && pointHitsObstacles(item.x, item.z, cleanWalls, cleanCrates, pad)) return false;
      for (const pt of keepClearPoints) {
        if (Math.hypot(item.x - pt.x, item.z - pt.z) < (pt.itemPad ?? 1.8)) return false;
      }
      return true;
    });

  return {
    walls: cleanWalls,
    crates: cleanCrates,
    trampolines: filterList(extraArrays.trampolines, 1.0, true),
    explosiveBarrels: filterList(extraArrays.explosiveBarrels, 0.9, false),
    distractionRadios: filterList(extraArrays.distractionRadios, 0.85, true),
    bonusCoins: filterList(extraArrays.bonusCoins, 0.6, true),
    richProps: filterList(extraArrays.richProps, 1.1, true)
  };
}

// Pick a clean wall/corner/alcove/patio seat for Oma chi's prank chair — NEVER in the center!
function pickPrankChair(archetype, biome, mode, arenaSize, levelNum, platforms, ramps, waterZones) {
  const halfW = arenaSize.width * 0.5;
  const halfD = arenaSize.depth * 0.5;
  const side = levelNum % 2 === 0 ? 1 : -1;
  const style = getPrankChairStyle(biome, mode);

  const candidatesByArchetype = {
    haunted_hallway: [
      { x: side * (halfW - 3.4), z: -6.0 },
      { x: -side * (halfW - 3.4), z: 2.0 },
      { x: side * (halfW - 3.4), z: -13.5 }
    ],
    beach_pier: [
      { x: side * 7.5, z: -14.5 },
      { x: -side * 7.5, z: -6.0 },
      { x: side * 7.5, z: 2.0 }
    ],
    koi_sanctuary: [
      { x: side * (halfW - 5.2), z: -15.5 },
      { x: -side * (halfW - 5.2), z: 6.5 },
      { x: side * (halfW - 5.2), z: -8.0 }
    ],
    warehouse_stacks: [
      { x: side * (halfW - 5.2), z: -15.5 },
      { x: -side * (halfW - 5.2), z: -15.5 },
      { x: side * (halfW - 5.5), z: 14.5 }
    ],
    sniper_rooftop: [
      { x: side * (halfW - 5.2), z: -14.0 },
      { x: -side * (halfW - 5.2), z: -14.0 },
      { x: side * (halfW - 5.2), z: -16.5 }
    ],
    carnival_midway: [
      { x: side * (halfW - 5.2), z: -15.0 },
      { x: -side * (halfW - 5.2), z: -15.0 },
      { x: side * (halfW - 5.2), z: 14.5 }
    ],
    suburban_culdesac: [
      { x: side * (halfW - 5.5), z: -6.0 },
      { x: -side * (halfW - 5.5), z: -16.0 },
      { x: side * (halfW - 5.5), z: -16.0 }
    ],
    treehouse_canopy: [
      { x: side * (halfW - 5.2), z: -14.5 },
      { x: -side * (halfW - 5.2), z: -14.5 },
      { x: side * (halfW - 5.2), z: -11.5 }
    ],
    boss_colosseum: [
      { x: side * (halfW - 5.2), z: -16.5 },
      { x: -side * (halfW - 5.2), z: -16.5 },
      { x: side * (halfW - 5.2), z: -7.0 }
    ],
    courtyard_fort: [
      { x: side * (halfW - 5.2), z: -14.0 },
      { x: -side * (halfW - 5.2), z: -14.0 },
      { x: -13.5, z: -10.5 }
    ],
    hedge_maze: [
      { x: side * (halfW - 5.2), z: -16.0 },
      { x: -side * (halfW - 5.2), z: -16.0 }
    ],
    river_stones: [
      { x: side * (halfW - 5.2), z: -15.0 },
      { x: -side * (halfW - 5.2), z: -15.0 }
    ]
  };

  const candidates = candidatesByArchetype[archetype] || [
    { x: side * (halfW - 5.5), z: -halfD + 8.0 },
    { x: -side * (halfW - 5.5), z: -halfD + 8.0 }
  ];

  let chosen = candidates[0];
  for (const c of candidates) {
    if (
      !pointHitsWater(c.x, c.z, waterZones, 1.8) &&
      !pointHitsPlatformOrRamp(c.x, c.z, platforms, ramps, 1.6)
    ) {
      chosen = c;
      break;
    }
  }

  // Face cleanly into the room/courtyard interior
  const lookTargetX = 0;
  const lookTargetZ = clamp(chosen.z + 8.0, -halfD + 12, halfD - 10);
  const yaw = Number(Math.atan2(lookTargetX - chosen.x, lookTargetZ - chosen.z).toFixed(3));

  return {
    x: Number(chosen.x.toFixed(2)),
    y: 0,
    z: Number(chosen.z.toFixed(2)),
    yaw,
    style
  };
}

// Build smarter, water-safe, arena-bounded patrol circuits for Oma chi & Opa Ruud
function buildSmartPatrolPoints(anchorX, anchorZ, arenaSize, waterZones, archetype, spanX, spanZ) {
  const halfW = arenaSize.width * 0.5;
  const halfD = arenaSize.depth * 0.5;
  const safeHalfW = archetype === 'beach_pier' ? 7.0 : halfW - 4.2;
  const minZ = -halfD + 5.2;
  const maxZ = archetype === 'river_stones' ? -6.5 : 8.0;

  const raw = [
    { x: clamp(anchorX - spanX, -safeHalfW, safeHalfW), z: clamp(anchorZ, minZ, maxZ) },
    { x: clamp(anchorX + spanX, -safeHalfW, safeHalfW), z: clamp(anchorZ, minZ, maxZ) },
    { x: clamp(anchorX + spanX * 0.65, -safeHalfW, safeHalfW), z: clamp(anchorZ + spanZ, minZ, maxZ) },
    { x: clamp(anchorX - spanX * 0.65, -safeHalfW, safeHalfW), z: clamp(anchorZ + spanZ, minZ, maxZ) },
    { x: clamp(anchorX, -safeHalfW, safeHalfW), z: clamp(anchorZ + spanZ * 0.45, minZ, maxZ) }
  ];

  const valid = raw
    .filter(p => !pointHitsWater(p.x, p.z, waterZones, 1.4))
    .map(p => ({ x: Number(p.x.toFixed(2)), z: Number(p.z.toFixed(2)) }));

  if (valid.length >= 2) return valid;
  return [
    { x: Number(clamp(anchorX - 4.5, -safeHalfW, safeHalfW).toFixed(2)), z: Number(anchorZ.toFixed(2)) },
    { x: Number(clamp(anchorX + 4.5, -safeHalfW, safeHalfW).toFixed(2)), z: Number(anchorZ.toFixed(2)) }
  ];
}

// Populate rich interactive toys, biome props & mini-spider hazards kept strictly clear of walls/spawn/water!
function populateRichEnvironment({
  levelNum,
  biome,
  mode,
  archetype,
  nightMode,
  difficulty,
  arenaSize,
  spawn,
  walls,
  crates,
  platforms,
  ramps,
  waterZones,
  targets,
  keepClearPoints,
  rng
}) {
  const halfW = arenaSize.width * 0.5;
  const halfD = arenaSize.depth * 0.5;
  const walkableMaxX = archetype === 'beach_pier' ? 7.6 : halfW - 2.6;
  const walkableMaxZ = halfD - 2.8;

  const occupied = [];
  const markOccupied = (x, z, radius = 2.0) => occupied.push({ x, z, radius });

  const isSpotValid = (x, z, pad = 1.6, opts = {}) => {
    const maxX = opts.maxX ?? walkableMaxX;
    const maxZ = opts.maxZ ?? walkableMaxZ;
    if (Math.abs(x) > maxX || Math.abs(z) > maxZ) return false;
    if (!opts.allowWater && pointHitsWater(x, z, waterZones, pad + 0.3)) return false;
    if (!opts.allowPlatform && pointHitsPlatformOrRamp(x, z, platforms, ramps, pad * 0.85)) return false;
    if (!opts.allowObstacle && pointHitsObstacles(x, z, walls, crates, pad * 0.78)) return false;
    for (const pt of keepClearPoints) {
      const req = Math.max(pad, opts.keepPad ?? (pt.pad ? pt.pad * 0.85 : 2.2));
      if (Math.hypot(x - pt.x, z - pt.z) < req) return false;
    }
    if (opts.minSpawnDist && Math.hypot(x - spawn.x, z - spawn.z) < opts.minSpawnDist) return false;
    for (const o of occupied) {
      if (Math.hypot(x - o.x, z - o.z) < o.radius + pad) return false;
    }
    return true;
  };

  const tryPickSpot = (candidates, pad, opts = {}, fallbackTries = 40) => {
    for (const c of candidates) {
      if (isSpotValid(c.x, c.z, pad, opts)) {
        return { x: Number(c.x.toFixed(2)), z: Number(c.z.toFixed(2)) };
      }
    }
    const maxX = opts.maxX ?? walkableMaxX;
    const maxZ = opts.maxZ ?? walkableMaxZ;
    for (let i = 0; i < fallbackTries; i++) {
      const x = (rng() * 2 - 1) * maxX;
      const z = (rng() * 2 - 1) * maxZ;
      if (isSpotValid(x, z, pad, opts)) {
        return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
      }
    }
    return null;
  };

  // 1. Trampolines (1-2 springy 3D bounce pads near platforms, ledges & cover walls!)
  const trampolines = [];
  const trampTargetCount = arenaSize.width >= 34 ? 2 : (levelNum % 2 === 0 ? 2 : 1);
  const trampCandidates = [];
  for (const p of platforms) {
    if (p.h >= 1.2) {
      trampCandidates.push(
        { x: p.x, z: p.z + p.d * 0.5 + 2.4 },
        { x: p.x + (p.x >= 0 ? -p.w * 0.5 - 2.4 : p.w * 0.5 + 2.4), z: p.z }
      );
    }
  }
  const flankX = Math.min(walkableMaxX - 1.2, halfW * 0.62);
  trampCandidates.push(
    { x: -flankX, z: 7.5 },
    { x: flankX, z: 7.5 },
    { x: -flankX * 0.8, z: -2.0 },
    { x: flankX * 0.8, z: -2.0 },
    { x: -flankX * 0.7, z: 12.5 },
    { x: flankX * 0.7, z: 12.5 }
  );
  for (let i = 0; i < trampTargetCount; i++) {
    const pick = tryPickSpot(trampCandidates, 1.8, { minSpawnDist: 4.5 });
    if (pick) {
      const power = archetype === 'sniper_rooftop' || archetype === 'boss_colosseum' ? 14.5 : 13.5;
      trampolines.push({ x: pick.x, y: 0, z: pick.z, power });
      markOccupied(pick.x, pick.z, 2.5);
    }
  }

  // 2. Explosive Barrels (2-3 shootable firework/soda barrels near patrol lanes!)
  const explosiveBarrels = [];
  const barrelTargetCount = (mode === 'boss_arena' || levelNum % 2 === 0) ? 3 : 2;
  const oma = targets[0];
  const barrelCandidates = [];
  if (oma) {
    const pts = oma.patrolPoints || [];
    for (const pt of pts) {
      barrelCandidates.push({ x: pt.x, z: pt.z + 2.6 }, { x: pt.x + 2.4, z: pt.z });
    }
    barrelCandidates.push(
      { x: oma.x - 4.2, z: oma.z + 3.2 },
      { x: oma.x + 4.2, z: oma.z + 3.2 },
      { x: 0, z: oma.z + 5.5 }
    );
  }
  barrelCandidates.push(
    { x: -flankX * 0.65, z: -5.5 },
    { x: flankX * 0.65, z: -5.5 },
    { x: -flankX * 0.55, z: 3.5 },
    { x: flankX * 0.55, z: 3.5 }
  );
  for (let i = 0; i < barrelTargetCount; i++) {
    const pick = tryPickSpot(barrelCandidates, 1.5, { minSpawnDist: 6.0, keepPad: 2.0 });
    if (pick) {
      explosiveBarrels.push({ x: pick.x, y: 0, z: pick.z });
      markOccupied(pick.x, pick.z, 2.2);
    }
  }

  // 3. Distraction Radios (1-2 interactive retro radios/doorbells tucked on flanks!)
  const distractionRadios = [];
  const radioTargetCount =
    (mode === 'prank_setup' || mode === 'spider_stealth' || mode === 'dog_mission' || mode === 'boss_arena' || levelNum % 3 === 0)
      ? 2
      : 1;
  const radioFlankX = Math.min(walkableMaxX - 0.8, halfW * 0.72);
  const radioCandidates = [
    { x: -radioFlankX, z: 3.0 },
    { x: radioFlankX, z: -3.5 },
    { x: radioFlankX, z: 6.5 },
    { x: -radioFlankX, z: -7.5 },
    { x: -radioFlankX * 0.75, z: 10.5 },
    { x: radioFlankX * 0.75, z: 10.5 }
  ];
  for (let i = 0; i < radioTargetCount; i++) {
    const pick = tryPickSpot(radioCandidates, 1.5, { minSpawnDist: 5.0 });
    if (pick) {
      distractionRadios.push({ x: pick.x, y: 0, z: pick.z });
      markOccupied(pick.x, pick.z, 2.2);
    }
  }

  // 4. Bonus Coins (3-5 floating golden 3D bonus coins rewarding jumping, climbing & exploring!)
  const bonusCoins = [];
  const coinTargetCount = mode === 'boss_arena' ? 5 : (3 + (levelNum % 3)); // 3, 4, or 5
  // Coin above first trampoline!
  if (trampolines.length > 0 && bonusCoins.length < coinTargetCount) {
    const tr = trampolines[0];
    bonusCoins.push({ x: tr.x, y: 4.2, z: tr.z, value: 100 });
  }
  // Coins on top of crates!
  for (const c of crates) {
    if (bonusCoins.length >= coinTargetCount) break;
    if (Math.hypot(c.x - spawn.x, c.z - spawn.z) > 4.0) {
      bonusCoins.push({
        x: Number(c.x.toFixed(2)),
        y: Number(((c.y || 0) + (c.size || 1.4) + 1.0).toFixed(2)),
        z: Number(c.z.toFixed(2)),
        value: 100
      });
    }
  }
  // Coins on top of elevated platforms!
  for (const p of platforms) {
    if (bonusCoins.length >= coinTargetCount) break;
    if (p.h >= 1.2 && Math.hypot(p.x - spawn.x, p.z - spawn.z) > 5.0) {
      bonusCoins.push({
        x: Number(p.x.toFixed(2)),
        y: Number(((p.y || 0) + p.h + 1.1).toFixed(2)),
        z: Number(p.z.toFixed(2)),
        value: 100
      });
    }
  }
  // Scenic corner & behind-cover ground coins
  const cornerX = Math.min(walkableMaxX - 1.0, halfW - 3.5);
  const cornerZ = halfD - 4.5;
  const coinGroundCandidates = [
    { x: -cornerX, z: -cornerZ },
    { x: cornerX, z: -cornerZ },
    { x: -cornerX, z: cornerZ - 2.0 },
    { x: cornerX, z: cornerZ - 2.0 },
    { x: -flankX * 0.5, z: 0.5 },
    { x: flankX * 0.5, z: -8.5 }
  ];
  while (bonusCoins.length < coinTargetCount) {
    const pick = tryPickSpot(coinGroundCandidates, 1.3, { minSpawnDist: 5.5, keepPad: 1.8 });
    if (!pick) break;
    bonusCoins.push({ x: pick.x, y: 1.2, z: pick.z, value: 100 });
    markOccupied(pick.x, pick.z, 1.6);
  }

  // 5. Rich Biome Props (5-8 lush biome props packing every environment with life!)
  const richProps = [];
  const palette = BIOME_RICH_PROPS[biome] || BIOME_RICH_PROPS.backyard;
  const propTargetCount = archetype === 'beach_pier' || archetype === 'haunted_hallway' ? 5 : 7;
  const edgeX = Math.min(walkableMaxX - 0.5, halfW - 2.8);
  const propCandidates = [
    { x: -edgeX, z: halfD - 5.5 },
    { x: edgeX, z: halfD - 5.5 },
    { x: -edgeX, z: 6.0 },
    { x: edgeX, z: 6.0 },
    { x: -edgeX, z: -6.0 },
    { x: edgeX, z: -6.0 },
    { x: -edgeX, z: -halfD + 6.0 },
    { x: edgeX, z: -halfD + 6.0 },
    { x: -edgeX * 0.55, z: halfD - 4.2 },
    { x: edgeX * 0.55, z: halfD - 4.2 },
    { x: -edgeX * 0.55, z: -halfD + 4.5 },
    { x: edgeX * 0.55, z: -halfD + 4.5 }
  ];
  for (let i = 0; i < propTargetCount; i++) {
    const pick = tryPickSpot(propCandidates, 1.6, { minSpawnDist: 5.0, keepPad: 2.2 }, 50);
    if (pick) {
      const type = palette[(levelNum + i) % palette.length];
      const yaw = Number(Math.atan2(-pick.x, -pick.z).toFixed(3));
      richProps.push({ type, x: pick.x, y: 0, z: pick.z, yaw });
      markOccupied(pick.x, pick.z, 2.2);
    }
  }

  // 6. Mini Spiders (1-4 patrolling glowing-eyed little spider hazards on levels >= 15!)
  const miniSpiders = [];
  if (levelNum >= 15) {
    const isPrioritySpider =
      ['haunted_manor', 'forest', 'warehouse', 'carnival'].includes(biome) ||
      mode === 'spider_stealth' ||
      mode === 'boss_arena' ||
      nightMode;

    let spiderCount = 1;
    if (isPrioritySpider) {
      if (levelNum >= 60) spiderCount = 3 + (levelNum % 2); // 3-4
      else if (levelNum >= 30) spiderCount = 2 + (levelNum % 2); // 2-3
      else spiderCount = 1 + (levelNum % 2); // 1-2
    } else {
      spiderCount = levelNum >= 55 ? 2 : 1;
    }

    const spiderZoneZ = [-12, -5, 2, 8];
    for (let i = 0; i < spiderCount; i++) {
      const zHint = spiderZoneZ[(levelNum + i) % spiderZoneZ.length];
      const sideSign = i % 2 === 0 ? -1 : 1;
      const sxCandidates = [
        { x: sideSign * Math.min(walkableMaxX - 1.5, halfW * 0.55), z: zHint },
        { x: -sideSign * Math.min(walkableMaxX - 1.5, halfW * 0.45), z: zHint - 3.5 },
        { x: sideSign * Math.min(walkableMaxX - 1.5, halfW * 0.35), z: zHint + 3.5 }
      ];
      const startPt = tryPickSpot(sxCandidates, 1.4, { minSpawnDist: 8.0, keepPad: 2.0 }, 50);
      if (!startPt) continue;

      // Pick a clear second patrol endpoint 5-9 units away so the mini spider actively scurries!
      const endCandidates = [
        { x: startPt.x - sideSign * 6.5, z: startPt.z },
        { x: startPt.x + sideSign * 5.0, z: startPt.z - 5.5 },
        { x: startPt.x, z: startPt.z + 6.0 },
        { x: startPt.x, z: startPt.z - 6.0 }
      ];
      let endPt = null;
      for (const ec of endCandidates) {
        const midX = (startPt.x + ec.x) * 0.5;
        const midZ = (startPt.z + ec.z) * 0.5;
        if (
          isSpotValid(ec.x, ec.z, 1.2, { minSpawnDist: 7.0, keepPad: 1.6 }) &&
          !pointHitsWater(midX, midZ, waterZones, 1.0) &&
          !pointHitsObstacles(midX, midZ, walls, crates, 0.8)
        ) {
          endPt = { x: Number(ec.x.toFixed(2)), z: Number(ec.z.toFixed(2)) };
          break;
        }
      }
      if (!endPt) {
        endPt = {
          x: Number(clamp(startPt.x - sideSign * 3.2, -walkableMaxX + 1, walkableMaxX - 1).toFixed(2)),
          z: startPt.z
        };
      }

      const speed = Number((2.4 + difficulty * 1.7 + i * 0.18).toFixed(2));
      miniSpiders.push({
        x: startPt.x,
        z: startPt.z,
        speed,
        patrolPoints: [
          { x: startPt.x, z: startPt.z },
          { x: endPt.x, z: endPt.z }
        ]
      });
      markOccupied(startPt.x, startPt.z, 2.0);
    }
  }

  return {
    trampolines,
    explosiveBarrels,
    distractionRadios,
    bonusCoins,
    richProps,
    miniSpiders
  };
}

function resolveTheme(biome, nightMode) {
  const base = BIOME_THEMES[biome] || BIOME_THEMES.backyard;
  if (!nightMode || biome === 'graveyard' || biome === 'haunted_manor') {
    return { ...base };
  }
  return { ...base, ...NIGHT_THEME_OVERRIDE };
}

// Spatial layout generator for Levels 10..97 across 12 distinct architectural archetypes
function buildProceduralArena(levelNum, biome, mode, archetype, extra, difficulty) {
  const seed = levelNum * 7919 + 1337;
  const rng = makeRng(seed);
  const nightMode = Boolean(extra.nightMode || mode === 'spider_stealth');
  const spiderOma = Boolean(extra.spiderOma || mode === 'spider_stealth');
  const hasOpaRuud = Boolean(extra.hasOpaRuud);
  const elevatedPlayer = Boolean(extra.elevatedPlayer);
  // Almost all Levels 10-97 have actively patrolling villains!
  const movingTarget = extra.movingTarget !== false;

  let width = 54;
  let depth = 64;
  if (archetype === 'boss_colosseum') { width = 64; depth = 72; }
  else if (archetype === 'haunted_hallway') { width = 38; depth = 76; }
  else if (archetype === 'beach_pier') { width = 44; depth = 74; }
  else if (archetype === 'hedge_maze') { width = 58; depth = 66; }
  else if (archetype === 'suburban_culdesac') { width = 62; depth = 70; }
  else if (archetype === 'warehouse_stacks') { width = 56; depth = 66; }

  const arenaSize = { width, depth };
  const halfW = width * 0.5;
  const halfD = depth * 0.5;

  const spawn = { x: 0, y: 0, z: halfD - 4.5, yaw: 0 };
  const walls = [];
  const platforms = [];
  const ramps = [];
  const crates = [];
  const waterZones = [];
  const props = [];

  // Build distinctive architectural features per archetype
  switch (archetype) {
    case 'sniper_rooftop': {
      // Player starts on an elevated rooftop terrace overlooking the arena, with ramp down & side sniper decks
      const deckY = elevatedPlayer ? 2.6 : 0;
      if (elevatedPlayer) {
        platforms.push({ x: 0, y: 0, z: halfD - 6.5, w: width - 8, h: deckY, d: 8.5, kind: 'rooftop_deck' });
        ramps.push({ x: -8.5, z: halfD - 13.5, w: 3.4, length: 6.0, yStart: 0, yEnd: deckY, dir: 'south' });
        ramps.push({ x: 8.5, z: halfD - 13.5, w: 3.4, length: 6.0, yStart: 0, yEnd: deckY, dir: 'south' });
        spawn.y = deckY;
      }
      // Mid-court AC vents, parapet walls & skylight islands
      walls.push(
        { x: -7, y: 0, z: 4, w: 5.5, h: 2.3, d: 1.0, kind: 'parapet' },
        { x: 7, y: 0, z: 4, w: 5.5, h: 2.3, d: 1.0, kind: 'parapet' },
        { x: 0, y: 0, z: -2, w: 6.5, h: 2.6, d: 1.2, kind: 'vent_housing' },
        { x: -9.5, y: 0, z: -8, w: 4.5, h: 2.8, d: 1.2, kind: 'parapet' },
        { x: 9.5, y: 0, z: -8, w: 4.5, h: 2.8, d: 1.2, kind: 'parapet' }
      );
      platforms.push(
        { x: -12, y: 0, z: -2, w: 4.5, h: 1.6, d: 5.0, kind: 'rooftop_box' },
        { x: 12, y: 0, z: -2, w: 4.5, h: 1.6, d: 5.0, kind: 'rooftop_box' }
      );
      crates.push(
        { x: -9.2, y: 0, z: 1.2, size: 1.4 },
        { x: 9.2, y: 0, z: 1.2, size: 1.4 }
      );
      props.push(
        { type: 'antenna', x: -14, y: 0, z: -15 },
        { type: 'antenna', x: 14, y: 0, z: -15 },
        { type: 'water_tower', x: -14, y: 0, z: 6 }
      );
      break;
    }

    case 'hedge_maze': {
      // Winding symmetrical hedges with flanking peek gaps & watch deck
      const rows = [11, 4, -3, -10];
      rows.forEach((rz, ri) => {
        if (ri % 2 === 0) {
          walls.push(
            { x: -10, y: 0, z: rz, w: 9, h: 2.7, d: 1.3, kind: 'hedge' },
            { x: 10, y: 0, z: rz, w: 9, h: 2.7, d: 1.3, kind: 'hedge' }
          );
        } else {
          walls.push(
            { x: 0, y: 0, z: rz, w: 11, h: 2.7, d: 1.3, kind: 'hedge' },
            { x: -14, y: 0, z: rz, w: 5.5, h: 2.7, d: 1.3, kind: 'hedge' },
            { x: 14, y: 0, z: rz, w: 5.5, h: 2.7, d: 1.3, kind: 'hedge' }
          );
        }
      });
      if (elevatedPlayer) {
        platforms.push({ x: -12, y: 0, z: 14, w: 5, h: 2.2, d: 5, kind: 'wood_deck' });
        ramps.push({ x: -12, z: 9.2, w: 2.6, length: 4.8, yStart: 0, yEnd: 2.2, dir: 'south' });
      }
      crates.push(
        { x: -4.2, y: 0, z: 10.5, size: 1.5 },
        { x: 4.2, y: 0, z: -2.2, size: 1.5 }
      );
      props.push(
        { type: 'flowerbed', x: -16, y: 0, z: 15 },
        { type: 'flowerbed', x: 16, y: 0, z: 15 },
        { type: 'tree', x: -16, y: 0, z: -16 },
        { type: 'tree', x: 16, y: 0, z: -16 }
      );
      break;
    }

    case 'river_stones': {
      // River channel cutting horizontally across mid-map with bridges & stepping stones!
      waterZones.push({ x: 0, z: 0, w: width - 4, d: 9.5, shape: 'rect' });
      // Three bridges / stone crossings
      platforms.push(
        { x: -10, y: 0, z: 0, w: 4.2, h: 0.35, d: 10.5, kind: 'wood_bridge' },
        { x: 10, y: 0, z: 0, w: 4.2, h: 0.35, d: 10.5, kind: 'wood_bridge' },
        { x: 0, y: 0, z: 2.8, w: 2.6, h: 0.3, d: 2.4, kind: 'stepping_stone' },
        { x: 0.8, y: 0, z: 0, w: 2.6, h: 0.3, d: 2.4, kind: 'stepping_stone' },
        { x: -0.6, y: 0, z: -2.8, w: 2.6, h: 0.3, d: 2.4, kind: 'stepping_stone' }
      );
      walls.push(
        { x: -7, y: 0, z: 10, w: 5.5, h: 2.4, d: 1.4, kind: 'boulder_wall' },
        { x: 7, y: 0, z: 10, w: 5.5, h: 2.4, d: 1.4, kind: 'boulder_wall' },
        { x: 0, y: 0, z: 13.5, w: 4.8, h: 2.1, d: 1.4, kind: 'boulder_wall' },
        { x: -8, y: 0, z: -9.5, w: 5.0, h: 2.4, d: 1.4, kind: 'boulder_wall' },
        { x: 8, y: 0, z: -9.5, w: 5.0, h: 2.4, d: 1.4, kind: 'boulder_wall' }
      );
      props.push(
        { type: 'tree', x: -15, y: 0, z: 12 },
        { type: 'tree', x: 15, y: 0, z: 12 },
        { type: 'lantern', x: -10, y: 0, z: 5.6 },
        { type: 'lantern', x: 10, y: 0, z: -5.6 }
      );
      break;
    }

    case 'warehouse_stacks': {
      // Shipping container lanes, jumpable crate staircases & steel catwalk
      walls.push(
        { x: -11, y: 0, z: 7, w: 6.5, h: 3.4, d: 2.8, kind: 'container' },
        { x: 11, y: 0, z: 7, w: 6.5, h: 3.4, d: 2.8, kind: 'container' },
        { x: 0, y: 0, z: 1, w: 7.5, h: 3.0, d: 2.8, kind: 'container' },
        { x: -10.5, y: 0, z: -8, w: 6.5, h: 3.4, d: 2.8, kind: 'container' },
        { x: 10.5, y: 0, z: -8, w: 6.5, h: 3.4, d: 2.8, kind: 'container' }
      );
      platforms.push(
        { x: -14.5, y: 0, z: -0.5, w: 4.5, h: 2.2, d: 12, kind: 'catwalk' },
        { x: 14.5, y: 0, z: -0.5, w: 4.5, h: 2.2, d: 12, kind: 'catwalk' }
      );
      ramps.push(
        { x: -14.5, z: 8.2, w: 3.0, length: 5.4, yStart: 0, yEnd: 2.2, dir: 'north' },
        { x: 14.5, z: 8.2, w: 3.0, length: 5.4, yStart: 0, yEnd: 2.2, dir: 'north' }
      );
      crates.push(
        { x: -5.2, y: 0, z: 11, size: 1.5 },
        { x: 5.2, y: 0, z: 11, size: 1.5 },
        { x: -4.2, y: 0, z: -3.5, size: 1.6 },
        { x: 4.2, y: 0, z: -3.5, size: 1.6 }
      );
      props.push(
        { type: 'barrel', x: -6.5, y: 0, z: 5.5 },
        { type: 'barrel', x: 6.5, y: 0, z: -5.5 }
      );
      break;
    }

    case 'haunted_hallway': {
      // Long grand manor gallery with flanking columns, side alcoves & balcony
      const pillarZs = [14, 6, -2, -10, -17];
      pillarZs.forEach((pz, i) => {
        walls.push(
          { x: -6.5, y: 0, z: pz, w: 2.2, h: 4.4, d: 2.2, kind: 'pillar' },
          { x: 6.5, y: 0, z: pz, w: 2.2, h: 4.4, d: 2.2, kind: 'pillar' }
        );
        if (i % 2 === 1) {
          walls.push({ x: 0, y: 0, z: pz, w: 4.4, h: 2.5, d: 1.1, kind: 'marble_wall' });
        }
        props.push(
          { type: 'lantern', x: -8.5, y: 0, z: pz },
          { type: 'lantern', x: 8.5, y: 0, z: pz }
        );
      });
      if (elevatedPlayer) {
        platforms.push({ x: 0, y: 0, z: 18, w: 14, h: 2.4, d: 6.5, kind: 'balcony' });
        ramps.push({ x: -3.6, z: 12.2, w: 2.6, length: 5.2, yStart: 0, yEnd: 2.4, dir: 'south' });
        ramps.push({ x: 3.6, z: 12.2, w: 2.6, length: 5.2, yStart: 0, yEnd: 2.4, dir: 'south' });
        spawn.y = 2.4;
        spawn.z = 19.2;
      }
      break;
    }

    case 'beach_pier': {
      // Wide wooden boardwalk pier flanked by ocean water + striped beach cabanas & lifeguard ramp
      waterZones.push(
        { x: -12.5, z: -2, w: 6.0, d: depth - 8, shape: 'rect' },
        { x: 12.5, z: -2, w: 6.0, d: depth - 8, shape: 'rect' }
      );
      walls.push(
        { x: -5.8, y: 0, z: 12, w: 4.0, h: 2.6, d: 2.6, kind: 'cabana' },
        { x: 5.8, y: 0, z: 6, w: 4.0, h: 2.6, d: 2.6, kind: 'cabana' },
        { x: -5.8, y: 0, z: -2, w: 4.0, h: 2.6, d: 2.6, kind: 'cabana' },
        { x: 5.8, y: 0, z: -10, w: 4.0, h: 2.6, d: 2.6, kind: 'cabana' }
      );
      if (elevatedPlayer) {
        platforms.push({ x: 0, y: 0, z: 16.5, w: 6.5, h: 2.6, d: 5.5, kind: 'lifeguard_deck' });
        ramps.push({ x: 0, z: 11.2, w: 2.8, length: 5.2, yStart: 0, yEnd: 2.6, dir: 'south' });
        spawn.y = 2.6;
        spawn.z = 17.5;
      }
      crates.push(
        { x: 0, y: 0, z: 4, size: 1.4 },
        { x: 0, y: 0, z: -6, size: 1.4 }
      );
      props.push(
        { type: 'palm', x: -8.5, y: 0, z: 19 },
        { type: 'palm', x: 8.5, y: 0, z: 19 },
        { type: 'umbrella', x: -6.5, y: 0, z: 15 },
        { type: 'umbrella', x: 6.5, y: 0, z: 1 }
      );
      break;
    }

    case 'carnival_midway': {
      // Bright striped prize booths, central carousel pillar, elevated side stages
      walls.push(
        { x: -10, y: 0, z: 10, w: 6.0, h: 3.1, d: 2.6, kind: 'booth' },
        { x: 10, y: 0, z: 10, w: 6.0, h: 3.1, d: 2.6, kind: 'booth' },
        { x: 0, y: 0, z: 1, w: 5.2, h: 3.8, d: 5.2, kind: 'carousel_hub' },
        { x: -10, y: 0, z: -8, w: 6.0, h: 3.1, d: 2.6, kind: 'booth' },
        { x: 10, y: 0, z: -8, w: 6.0, h: 3.1, d: 2.6, kind: 'booth' }
      );
      platforms.push(
        { x: -14, y: 0, z: 1, w: 4.5, h: 1.8, d: 8.0, kind: 'stage' },
        { x: 14, y: 0, z: 1, w: 4.5, h: 1.8, d: 8.0, kind: 'stage' }
      );
      ramps.push(
        { x: -14, z: 7.5, w: 2.8, length: 4.8, yStart: 0, yEnd: 1.8, dir: 'north' },
        { x: 14, z: 7.5, w: 2.8, length: 4.8, yStart: 0, yEnd: 1.8, dir: 'north' }
      );
      crates.push(
        { x: -5.5, y: 0, z: 4.5, size: 1.4 },
        { x: 5.5, y: 0, z: -2.5, size: 1.4 }
      );
      props.push(
        { type: 'lantern', x: -6, y: 0, z: 12 },
        { type: 'lantern', x: 6, y: 0, z: 12 },
        { type: 'lantern', x: -6, y: 0, z: -12 },
        { type: 'lantern', x: 6, y: 0, z: -12 }
      );
      break;
    }

    case 'suburban_culdesac': {
      // Picket fences, parked cars, hedge planters & driveways
      walls.push(
        { x: -11, y: 0, z: 11, w: 8.0, h: 2.0, d: 1.0, kind: 'picket_fence' },
        { x: 11, y: 0, z: 11, w: 8.0, h: 2.0, d: 1.0, kind: 'picket_fence' },
        { x: -6, y: 0, z: 3, w: 4.8, h: 1.9, d: 2.4, kind: 'parked_car' },
        { x: 7, y: 0, z: -3, w: 4.8, h: 1.9, d: 2.4, kind: 'parked_car' },
        { x: -10, y: 0, z: -11, w: 7.5, h: 2.2, d: 1.2, kind: 'picket_fence' },
        { x: 10, y: 0, z: -11, w: 7.5, h: 2.2, d: 1.2, kind: 'picket_fence' }
      );
      crates.push(
        { x: -10, y: 0, z: 5, size: 1.5 },
        { x: 10, y: 0, z: 5, size: 1.5 }
      );
      props.push(
        { type: 'mailbox', x: -4.5, y: 0, z: 14 },
        { type: 'mailbox', x: 4.5, y: 0, z: -14 },
        { type: 'tree', x: -17, y: 0, z: 0 },
        { type: 'tree', x: 17, y: 0, z: 0 }
      );
      break;
    }

    case 'koi_sanctuary': {
      // Central circular koi pond with wooden boardwalk bridges & bamboo screen walls
      waterZones.push({ x: 0, z: -2, w: 12, d: 12, shape: 'circle', radius: 6.2 });
      platforms.push(
        { x: 0, y: 0, z: -2, w: 3.4, h: 0.35, d: 14.5, kind: 'wood_bridge' },
        { x: 0, y: 0, z: -2, w: 14.5, h: 0.35, d: 3.4, kind: 'wood_bridge' }
      );
      walls.push(
        { x: -10, y: 0, z: 10, w: 6.5, h: 2.4, d: 1.1, kind: 'bamboo_wall' },
        { x: 10, y: 0, z: 10, w: 6.5, h: 2.4, d: 1.1, kind: 'bamboo_wall' },
        { x: -12, y: 0, z: -2, w: 1.2, h: 2.6, d: 7.0, kind: 'bamboo_wall' },
        { x: 12, y: 0, z: -2, w: 1.2, h: 2.6, d: 7.0, kind: 'bamboo_wall' },
        { x: -9, y: 0, z: -13, w: 6.0, h: 2.4, d: 1.1, kind: 'bamboo_wall' },
        { x: 9, y: 0, z: -13, w: 6.0, h: 2.4, d: 1.1, kind: 'bamboo_wall' }
      );
      props.push(
        { type: 'lantern', x: -7, y: 0, z: 5 },
        { type: 'lantern', x: 7, y: 0, z: 5 },
        { type: 'lantern', x: -7, y: 0, z: -9 },
        { type: 'lantern', x: 7, y: 0, z: -9 }
      );
      break;
    }

    case 'treehouse_canopy': {
      // Forest trunks, mossy boulders & elevated wooden treehouse sniper decks
      const trunkCoords = [
        [-11, 10], [11, 10], [-6, 2], [6, 2], [-12, -6], [12, -6], [0, -9]
      ];
      trunkCoords.forEach(([tx, tz]) => {
        walls.push({ x: tx, y: 0, z: tz, w: 2.4, h: 5.5, d: 2.4, kind: 'tree_trunk' });
      });
      platforms.push(
        { x: -10, y: 0, z: 2, w: 5.5, h: 2.2, d: 5.5, kind: 'treehouse_deck' },
        { x: 10, y: 0, z: -1, w: 5.5, h: 2.2, d: 5.5, kind: 'treehouse_deck' }
      );
      ramps.push(
        { x: -10, z: 7.4, w: 2.6, length: 5.2, yStart: 0, yEnd: 2.2, dir: 'north' },
        { x: 10, z: 4.4, w: 2.6, length: 5.2, yStart: 0, yEnd: 2.2, dir: 'north' }
      );
      crates.push(
        { x: 0, y: 0, z: 9, size: 1.6 },
        { x: -4.5, y: 0, z: -5, size: 1.5 }
      );
      props.push(
        { type: 'bush', x: -15, y: 0, z: 13 },
        { type: 'bush', x: 15, y: 0, z: 13 },
        { type: 'bush', x: -15, y: 0, z: -14 },
        { type: 'bush', x: 15, y: 0, z: -14 }
      );
      break;
    }

    case 'boss_colosseum': {
      // Grand multi-tier boss showdown arena with twin sniper ramps, flanking pillars & cover bunkers
      walls.push(
        { x: -9, y: 0, z: 11, w: 6.5, h: 2.5, d: 1.4, kind: 'colosseum_wall' },
        { x: 9, y: 0, z: 11, w: 6.5, h: 2.5, d: 1.4, kind: 'colosseum_wall' },
        { x: 0, y: 0, z: 3.5, w: 6.0, h: 2.2, d: 1.5, kind: 'colosseum_wall' },
        { x: -13, y: 0, z: -2, w: 2.6, h: 4.2, d: 2.6, kind: 'pillar' },
        { x: 13, y: 0, z: -2, w: 2.6, h: 4.2, d: 2.6, kind: 'pillar' },
        { x: -9, y: 0, z: -12, w: 6.5, h: 2.6, d: 1.4, kind: 'colosseum_wall' },
        { x: 9, y: 0, z: -12, w: 6.5, h: 2.6, d: 1.4, kind: 'colosseum_wall' }
      );
      platforms.push(
        { x: -16.5, y: 0, z: 5, w: 5.0, h: 2.4, d: 8.5, kind: 'boss_deck' },
        { x: 16.5, y: 0, z: 5, w: 5.0, h: 2.4, d: 8.5, kind: 'boss_deck' },
        { x: 0, y: 0, z: -16, w: 9.0, h: 1.4, d: 5.5, kind: 'boss_stage' }
      );
      ramps.push(
        { x: -16.5, z: 12.0, w: 3.2, length: 5.4, yStart: 0, yEnd: 2.4, dir: 'north' },
        { x: 16.5, z: 12.0, w: 3.2, length: 5.4, yStart: 0, yEnd: 2.4, dir: 'north' }
      );
      crates.push(
        { x: -4.5, y: 0, z: 8, size: 1.5 },
        { x: 4.5, y: 0, z: 8, size: 1.5 },
        { x: -5.5, y: 0, z: -6, size: 1.5 },
        { x: 5.5, y: 0, z: -6, size: 1.5 }
      );
      props.push(
        { type: 'lantern', x: -11, y: 0, z: 15 },
        { type: 'lantern', x: 11, y: 0, z: 15 },
        { type: 'lantern', x: -11, y: 0, z: -16 },
        { type: 'lantern', x: 11, y: 0, z: -16 }
      );
      break;
    }

    case 'courtyard_fort':
    default: {
      // Classic creative angle-shooting yard with flanking walls, jumpable crates & elevated side loft
      const shiftX = (rng() - 0.5) * 3.0;
      walls.push(
        { x: shiftX, y: 0, z: 8, w: 8.0, h: 2.8, d: 1.2, kind: 'garden_wall' },
        { x: -10.5, y: 0, z: 1, w: 6.0, h: 2.5, d: 1.2, kind: 'garden_wall' },
        { x: 10.5, y: 0, z: 1, w: 6.0, h: 2.5, d: 1.2, kind: 'garden_wall' },
        { x: -shiftX, y: 0, z: -7, w: 7.5, h: 2.8, d: 1.2, kind: 'garden_wall' }
      );
      platforms.push(
        { x: -13, y: 0, z: 11, w: 5.0, h: 2.0, d: 5.5, kind: 'loft' },
        { x: 13, y: 0, z: -4, w: 5.0, h: 2.0, d: 5.5, kind: 'loft' }
      );
      ramps.push(
        { x: -13, z: 6.0, w: 2.8, length: 4.8, yStart: 0, yEnd: 2.0, dir: 'south' },
        { x: 13, z: 1.0, w: 2.8, length: 4.8, yStart: 0, yEnd: 2.0, dir: 'north' }
      );
      crates.push(
        { x: -4.5, y: 0, z: 12.5, size: 1.5 },
        { x: 4.5, y: 0, z: 4.5, size: 1.5 },
        { x: -5.0, y: 0, z: -3.0, size: 1.5 }
      );
      break;
    }
  }

  // Escalated HP, patrol speed & sharp vision scaled across Levels 10-97!
  const isBoss = mode === 'boss_arena';
  let omaHp = 2;
  let opaHp = 1;
  if (isBoss) {
    omaHp = 3 + Math.floor(levelNum / 25); // 3 up to 6 HP!
    opaHp = 3;
  } else if (levelNum >= 60) {
    omaHp = 4;
    opaHp = 3;
  } else if (levelNum >= 30) {
    omaHp = 3;
    opaHp = 2;
  } else {
    omaHp = 2;
    opaHp = 1;
  }

  let omaSpeed;
  let opaSpeed;
  if (levelNum < 30) {
    const t = clamp((levelNum - 10) / 19, 0, 1);
    omaSpeed = 3.2 + t * 1.0; // 3.2 - 4.2
    opaSpeed = 2.8 + t * 0.85;
  } else if (levelNum < 60) {
    const t = clamp((levelNum - 30) / 29, 0, 1);
    omaSpeed = 3.8 + t * 1.2; // 3.8 - 5.0
    opaSpeed = 3.3 + t * 1.0;
  } else {
    const t = clamp((levelNum - 60) / 37, 0, 1);
    omaSpeed = 4.5 + t * 1.3; // 4.5 - 5.8
    opaSpeed = 3.9 + t * 1.1;
  }
  if (mode === 'spider_stealth') omaSpeed = Math.min(6.0, omaSpeed + 0.35);
  if (isBoss) omaSpeed = Math.min(6.0, omaSpeed + 0.25);
  omaSpeed = Number(omaSpeed.toFixed(2));
  opaSpeed = Number(opaSpeed.toFixed(2));

  const visionRange = Number(
    (12.2 + difficulty * 3.8 + (isBoss ? 1.0 : 0) + (mode === 'spider_stealth' ? 1.2 : 0)).toFixed(1)
  );

  // Pre-compute prankChair for prank_setup & prank boss levels so Oma chi spawns away from her chair!
  const bossBonus = extra.bossBonus || null;
  const bossOutfit = extra.bossOutfit || null;
  const timeLimit = extra.timeLimit || null;
  const needsPrankChair = mode === 'prank_setup' || (mode === 'boss_arena' && bossBonus === 'prank');
  const prankChair = needsPrankChair
    ? pickPrankChair(archetype, biome, mode, arenaSize, levelNum, platforms, ramps, waterZones)
    : null;

  // Primary target positions safely in northern half of arena (and clear of water & prankChair!)
  const safeOmaMaxX = archetype === 'beach_pier' ? 6.2 : halfW - 6.0;
  let omaZ = clamp(-halfD + 8.5 + (rng() - 0.5) * 4.0, -halfD + 6.5, -7.0);
  let omaX = clamp((rng() - 0.5) * (width * 0.35), -safeOmaMaxX, safeOmaMaxX);
  if (prankChair && Math.hypot(omaX - prankChair.x, omaZ - prankChair.z) < 6.5) {
    omaX = clamp(prankChair.x >= 0 ? -Math.min(6.5, safeOmaMaxX) : Math.min(6.5, safeOmaMaxX), -safeOmaMaxX, safeOmaMaxX);
    omaZ = clamp(-halfD + 9.0, -halfD + 6.5, -7.5);
  }
  if (pointHitsWater(omaX, omaZ, waterZones, 1.6)) {
    omaZ = -halfD + 7.2;
    omaX = 0;
  }

  const targets = [
    {
      id: 'oma_chi',
      role: 'omaChi',
      x: Number(omaX.toFixed(2)),
      y: 0,
      z: Number(omaZ.toFixed(2)),
      hp: Math.max(10, omaHp),
      patrol: movingTarget || mode === 'spider_stealth' || mode === 'dog_mission',
      speed: omaSpeed,
      visionRange,
      spider: spiderOma,
      outfit: extra.bossOutfit || null,
      patrolPoints: buildSmartPatrolPoints(
        omaX,
        omaZ,
        arenaSize,
        waterZones,
        archetype,
        archetype === 'beach_pier' ? 5.2 : 7.5,
        archetype === 'river_stones' ? 3.5 : 8.0
      )
    }
  ];

  if (hasOpaRuud) {
    let opaX = clamp(-omaX + (omaX >= 0 ? -4.5 : 4.5), -safeOmaMaxX, safeOmaMaxX);
    let opaZ = clamp(omaZ + 2.5, -halfD + 7, archetype === 'river_stones' ? -6.8 : -4.5);
    if (prankChair && Math.hypot(opaX - prankChair.x, opaZ - prankChair.z) < 5.5) {
      opaX = clamp(prankChair.x >= 0 ? -5.0 : 5.0, -safeOmaMaxX, safeOmaMaxX);
    }
    if (pointHitsWater(opaX, opaZ, waterZones, 1.5)) {
      opaZ = -halfD + 8.5;
    }
    targets.push({
      id: 'opa_ruud',
      role: 'opaRuud',
      x: Number(opaX.toFixed(2)),
      y: 0,
      z: Number(opaZ.toFixed(2)),
      hp: Math.max(10, opaHp),
      patrol: movingTarget,
      speed: opaSpeed,
      visionRange: Number((visionRange - 1.0).toFixed(1)),
      patrolPoints: buildSmartPatrolPoints(
        opaX,
        opaZ,
        arenaSize,
        waterZones,
        archetype,
        archetype === 'beach_pier' ? 4.5 : 6.0,
        archetype === 'river_stones' ? 2.8 : 5.5
      )
    });
  }

  // Mode-specific gameplay anchors & objectives
  let prankType = extra.prankType || null;
  let prankPos = null;
  let birdType = extra.birdType || null;
  let birdPos = null;
  let catPos = null;
  let fishSpots = [];
  let dogTarget = null;
  let dogs = null;
  let escapeGate = null;
  let noGun = false;
  let objectives = [];

  const keepClearPoints = [
    { x: spawn.x, z: spawn.z, pad: 3.2 },
    ...targets.map(t => ({ x: t.x, z: t.z, pad: 2.3 }))
  ];

  if (prankChair) {
    keepClearPoints.push({ x: prankChair.x, z: prankChair.z, pad: 2.8 });
  }

  switch (mode) {
    case 'shoot_angles': {
      objectives = [
        'Use cover, trampolines, crates & elevated vantage points — hide when Oma chi scans every 3s!',
        hasOpaRuud ? 'Shoot BOTH Oma chi and Opa Ruud!' : 'Shoot Oma chi!'
      ];
      break;
    }

    case 'save_cat': {
      catPos = {
        x: Number(clamp(-omaX * 0.5, -safeOmaMaxX, safeOmaMaxX).toFixed(2)),
        y: 0,
        z: Number((-halfD + 5.2).toFixed(2))
      };
      keepClearPoints.push({ x: catPos.x, z: catPos.z, pad: 2.5 });
      objectives = [
        'Sneak or fight past Oma chi to the trapped cat cage',
        'Unlock the cage (E) to rescue the cat!',
        hasOpaRuud ? 'Shoot BOTH Oma chi and Opa Ruud!' : 'Blast Oma chi!'
      ];
      break;
    }

    case 'save_bird': {
      birdType = birdType || 'stork';
      birdPos = {
        x: 0,
        y: 0,
        z: Number(clamp(omaZ - 2.2, -halfD + 5, -8).toFixed(2))
      };
      keepClearPoints.push({ x: birdPos.x, z: birdPos.z, pad: 2.5 });
      objectives = [
        `Protect the friendly ${birdType} from Oma chi${hasOpaRuud ? ' & Opa Ruud' : ''}!`,
        hasOpaRuud ? 'Shoot BOTH Oma chi and Opa Ruud to save the bird!' : 'Shoot Oma chi before she scares the bird!'
      ];
      break;
    }

    case 'feed_fish': {
      // Ensure EVERY feed_fish level has a visible circular Koi Pond with swimming fish + a Garden Shed for Fish Food!
      let pond = waterZones.find(wz => wz.shape === 'circle');
      if (!pond) {
        pond = { x: 0, z: -1.5, w: 10.4, d: 10.4, shape: 'circle', radius: 5.2 };
        waterZones.push(pond);
      }
      const pR = pond.radius || 5.2;
      const count = extra.fishCount || 3;
      // Place ALL feeding rings STRICTLY right along the pond rim so you can only feed next to the visible swimming fish!
      fishSpots = Array.from({ length: count }, (_, idx) => {
        const ang = -Math.PI * 0.15 + (idx / Math.max(1, count - 1)) * (Math.PI * 1.3);
        return {
          id: `fish_${idx + 1}`,
          x: Number((pond.x + Math.cos(ang) * (pR + 0.85)).toFixed(2)),
          y: 0,
          z: Number((pond.z + Math.sin(ang) * (pR + 0.85)).toFixed(2)),
          radius: 2.35
        };
      });
      // Place the Fish Food Shed cleanly on the side of the yard near spawn!
      const shedSide = levelNum % 2 === 0 ? -1 : 1;
      const shedX = Number((shedSide * Math.min(halfW - 5.2, 12.5)).toFixed(2));
      const shedZ = Number(clamp(spawn.z - 5.5, 4.5, halfD - 6.0).toFixed(2));
      extra._shedPos = { x: shedX, y: 0, z: shedZ, yaw: shedSide > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 };
      keepClearPoints.push({ x: shedX, z: shedZ, pad: 3.4 });
      keepClearPoints.push({ x: pond.x, z: pond.z, pad: pR + 1.4 });
      fishSpots.forEach(s => keepClearPoints.push({ x: s.x, z: s.z, pad: 2.2 }));
      objectives = [
        '1. Go to the Garden Shed [E] to grab the Fish Food!',
        `2. Feed the visible fish at all ${count} Pond Edge spots [E]!`,
        hasOpaRuud ? '3. Shoot BOTH Oma chi and Opa Ruud!' : '3. Shoot Oma chi!'
      ];
      break;
    }

    case 'prank_setup': {
      prankType = prankType || 'banana_peel';
      prankPos = { x: prankChair.x, y: 0, z: prankChair.z };
      const prankName = PRANK_LABELS[prankType] || prankType;
      const seatWord = PRANK_CHAIR_LABELS[prankChair.style] || 'chair';
      objectives = [
        `Sneak to Oma chi's ${seatWord} in the corner and plant the ${prankName} (E)`,
        'Step back and watch Oma chi walk over and SIT right on it!!',
        hasOpaRuud
          ? "Shoot Oma chi while she's freaking out — and blast Opa Ruud too!"
          : "Shoot Oma chi while she's freaking out!"
      ];
      break;
    }

    case 'spider_stealth': {
      noGun = true;
      escapeGate = { x: 0, y: 0, z: Number((-halfD + 3.5).toFixed(2)), width: 4.4 };
      // Position Spider Oma chi cleanly on walkable ground (avoiding river/ocean!)
      const stealthZ = archetype === 'river_stones' ? -8.0 : -2.0;
      const stealthSpanX = archetype === 'beach_pier' ? 6.2 : halfW - 5.5;
      targets[0].x = 0;
      targets[0].z = stealthZ;
      targets[0].patrolPoints = [
        { x: Number((-stealthSpanX).toFixed(2)), z: stealthZ },
        { x: Number(stealthSpanX.toFixed(2)), z: stealthZ },
        { x: Number((stealthSpanX * 0.9).toFixed(2)), z: Number(clamp(stealthZ - 8.5, -halfD + 6.5, -6).toFixed(2)) },
        { x: Number((-stealthSpanX * 0.9).toFixed(2)), z: Number(clamp(stealthZ - 8.5, -halfD + 6.5, -6).toFixed(2)) }
      ];
      keepClearPoints.push(
        { x: escapeGate.x, z: escapeGate.z, pad: 3.0 },
        { x: targets[0].x, z: targets[0].z, pad: 2.5 }
      );
      objectives = [
        'Stay hidden behind walls — Spider Oma chi will jumpscare you if she sees you!',
        'Use Distraction Radios (E) to lure her away and sneak to the glowing Escape Gate!'
      ];
      break;
    }

    case 'dog_mission': {
      noGun = true;
      dogs = DOG_SQUAD.map(d => ({ ...d }));
      dogTarget = {
        x: Number(clamp((rng() - 0.5) * 6, -safeOmaMaxX, safeOmaMaxX).toFixed(2)),
        y: 0,
        z: Number((-halfD + 5.0).toFixed(2)),
        radius: 2.8,
        label: extra.dogLabel || "Oma chi's Fancy Rug"
      };
      keepClearPoints.push({ x: dogTarget.x, z: dogTarget.z, pad: 2.8 });
      objectives = [
        'Lead Ozzy & Pepper quietly past Oma chi without being seen!',
        `Reach ${dogTarget.label} so Ozzy & Pepper can leave a surprise!`
      ];
      break;
    }

    case 'boss_arena': {
      // Milestone arena with both villains + bonus objective
      if (bossBonus === 'save_cat') {
        catPos = { x: 0, y: 0, z: Number((-halfD + 4.8).toFixed(2)) };
        keepClearPoints.push({ x: catPos.x, z: catPos.z, pad: 2.6 });
        objectives = [
          `BOSS MILESTONE (Level ${levelNum}): Defeat BOTH Oma chi and Opa Ruud!`,
          'Bonus Rescue: Unlock the trapped cat cage (E)!'
        ];
      } else if (bossBonus === 'save_bird') {
        birdType = birdType || 'stork';
        birdPos = { x: 0, y: 0, z: Number((-halfD + 5.5).toFixed(2)) };
        keepClearPoints.push({ x: birdPos.x, z: birdPos.z, pad: 2.6 });
        objectives = [
          `BOSS MILESTONE (Level ${levelNum}): Defeat BOTH Oma chi and Opa Ruud!`,
          `Bonus Rescue: Protect the ${birdType || 'bird'}!`
        ];
      } else if (bossBonus === 'prank') {
        prankType = prankType || 'glitter_bomb';
        prankPos = { x: prankChair.x, y: 0, z: prankChair.z };
        const prankName = PRANK_LABELS[prankType] || prankType;
        const seatWord = PRANK_CHAIR_LABELS[prankChair.style] || 'throne';
        objectives = [
          `BOSS MILESTONE (Level ${levelNum}): Defeat BOTH Oma chi and Opa Ruud!`,
          `Sneak to Oma chi's ${seatWord} in the corner and plant the ${prankName} (E)`,
          "Step back and watch Oma chi walk over and SIT right on it — then shoot her while she's freaking out!"
        ];
      }
      break;
    }
  }

  const sanitized = sanitizeObstacles(walls, crates, keepClearPoints, arenaSize);

  const isShootingLevel = !noGun;
  const scanInterval = isShootingLevel ? (isBoss && levelNum >= 50 ? 2.8 : 3.0) : null;
  const spiderOnSpot = isShootingLevel;

  const richWorld = populateRichEnvironment({
    levelNum,
    biome,
    mode,
    archetype,
    nightMode,
    difficulty,
    arenaSize,
    spawn,
    walls: sanitized.walls,
    crates: sanitized.crates,
    platforms,
    ramps,
    waterZones,
    targets,
    keepClearPoints,
    rng
  });

  // Apply per-level unique spatial variation (mirroring, extra unique cover/platforms, modifiers, fursuit showcase!)
  const variant = resolveCampaignVariant(levelNum, biome, mode, extra);
  const finalBiome = variant.biome;
  const finalBossOutfit = variant.bossOutfit || bossOutfit;

  // Mirror X on alternating odd seeds & add unique per-level cover/vantage structures so NO two levels share a floorplan!
  const mirrorX = (levelNum % 3 === 1);
  if (mirrorX) {
    for (const arr of [sanitized.walls, sanitized.crates, platforms, ramps, props]) {
      for (const item of arr) {
        if (typeof item.x === 'number') item.x = Number((-item.x).toFixed(2));
      }
    }
    if (prankChair) {
      prankChair.x = Number((-prankChair.x).toFixed(2));
      prankChair.yaw = Math.atan2(-prankChair.x, -prankChair.z);
      if (prankPos) prankPos.x = prankChair.x;
    }
  }

  // Unique per-level architectural bonus platforms/cover pillars based on seed!
  const uniqStyle = levelNum % 5;
  if (uniqStyle === 1 && !extra._shedPos) {
    // Central sniper watchtower crate stack
    const px = Number(((rng() - 0.5) * 10).toFixed(2));
    const pz = Number((2 + (rng() - 0.5) * 8).toFixed(2));
    if (!keepClearPoints.some(pt => Math.hypot(pt.x - px, pt.z - pz) < 3.6)) {
      platforms.push({ x: px, y: 0, z: pz, w: 3.6, h: 1.8, d: 3.6, kind: 'loft' });
    }
  } else if (uniqStyle === 2) {
    // Twin diagonal flanking cover bunkers
    for (const side of [-1, 1]) {
      const wx = Number((side * (halfW * 0.36)).toFixed(2));
      const wz = Number((side * 5.5).toFixed(2));
      if (!keepClearPoints.some(pt => Math.hypot(pt.x - wx, pt.z - wz) < 3.4)) {
        sanitized.walls.push({ x: wx, y: 0, z: wz, w: 3.4, h: 2.3, d: 1.2, kind: 'garden_wall' });
      }
    }
  }

  // Apply Bouncer Mania extra trampolines & Thick Fog theme override!
  const finalTheme = resolveTheme(finalBiome, nightMode);
  if (variant.modifier === 'thick_fog') {
    finalTheme.fogNear = 6;
    finalTheme.fogFar = 28;
  }
  if (variant.modifier === 'bouncer_mania') {
    for (const [tx, tz] of [[-7, 6], [7, 6], [0, -6]]) {
      if (!keepClearPoints.some(pt => Math.hypot(pt.x - tx, pt.z - tz) < 3.2)) {
        richWorld.trampolines.push({ x: tx, y: 0, z: tz, power: 15.0 });
      }
    }
  }

  let effectiveScanInterval = scanInterval;
  let effectiveSpiderOnSpot = spiderOnSpot;
  if (levelNum === 40) {
    // LEVEL 40: THE MYSTERY CLONE LEVEL! Electric-blue & gold world, Oma chi & Opa Ruud disguised identically as clones!
    finalTheme.skyColor = 0x38bdf8;
    finalTheme.fogColor = 0xbae6fd;
    finalTheme.fogNear = 42;
    finalTheme.fogFar = 145;
    finalTheme.groundColor = 0x2563eb;
    finalTheme.wallColor = 0xfef08a;
    finalTheme.trimColor = 0x1d4ed8;
    finalTheme.accentColor = 0xfacc15;
    finalTheme.ambientIntensity = 0.94;
    finalTheme.sunColor = 0xffffff;
    effectiveScanInterval = 0;
    effectiveSpiderOnSpot = false;
    richWorld.miniSpiders = [];
    for (const t of targets) {
      t.hp = 2;
      t.visionRange = 0;
      t.peaceful = true;
      t.noSpider = true;
    }
  }

  if (levelNum === 47) {
    // Pure yellow & white Gele Mannetje world! Oma chi is peaceful, never looks around or becomes a spider, and has identical 2 HP!
    finalTheme.skyColor = 0xfffef2;
    finalTheme.fogColor = 0xfef9c3;
    finalTheme.fogNear = 42;
    finalTheme.fogFar = 145;
    finalTheme.groundColor = 0xfde047;
    finalTheme.wallColor = 0xffffff;
    finalTheme.trimColor = 0xfacc15;
    finalTheme.accentColor = 0xeab308;
    finalTheme.ambientIntensity = 0.96;
    finalTheme.sunColor = 0xffffff;
    effectiveScanInterval = 0;
    effectiveSpiderOnSpot = false;
    richWorld.miniSpiders = [];
    for (const t of targets) {
      t.hp = 2;
      t.visionRange = 0;
      t.peaceful = true;
      t.noSpider = true;
    }
  }

  return {
    seed,
    difficulty: Number(difficulty.toFixed(3)),
    layoutArchetype: archetype,
    biome: finalBiome,
    biomeLabel: BIOME_THEMES[finalBiome]?.name || finalBiome,
    modifier: variant.modifier,
    modifierLabel: variant.modifierLabel,
    modifierData: variant.modifierData,
    noGun,
    nightMode,
    horrorMode: false,
    hasOpaRuud,
    spiderOma,
    scanInterval: effectiveScanInterval,
    spiderOnSpot: effectiveSpiderOnSpot,
    elevatedPlayer,
    movingTarget,
    timeLimit,
    firstTryBonus: 0,
    arenaSize,
    spawn,
    theme: finalTheme,
    walls: sanitized.walls,
    platforms,
    ramps,
    crates: sanitized.crates,
    waterZones,
    props,
    richProps: richWorld.richProps,
    trampolines: richWorld.trampolines,
    explosiveBarrels: richWorld.explosiveBarrels,
    distractionRadios: richWorld.distractionRadios,
    bonusCoins: richWorld.bonusCoins,
    miniSpiders: richWorld.miniSpiders,
    targets,
    prankType,
    prankChair,
    prankPos,
    birdType,
    birdPos,
    catPos,
    fishSpots,
    shedPos: extra._shedPos || null,
    dogTarget,
    dogs,
    escapeGate,
    bossBonus,
    bossOutfit: finalBossOutfit,
    objectives
  };
}

// Handcrafted detailed configurations for Levels 1-9 and 98-100
function buildStoryLevelConfig(n) {
  switch (n) {
    case 1:
      return {
        seed: 101,
        difficulty: 0.0,
        layoutArchetype: 'tutorial_yard',
        noGun: false,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: 5.5,
        spiderOnSpot: false,
        elevatedPlayer: false,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 48, depth: 54 },
        spawn: { x: 0, y: 0, z: 14, yaw: 0 },
        theme: resolveTheme('backyard', false),
        tutorialSigns: [
          { x: -4.2, y: 0, z: 11.2, title: 'STEP 1: MOVE', text: 'Use WASD or Arrow Keys to walk around!' },
          { x: 4.2, y: 0, z: 11.2, title: 'STEP 2: LOOK', text: 'Click screen & move Mouse / Touchpad to look around!' },
          { x: -4.8, y: 0, z: 6.2, title: 'STEP 3: JUMP', text: 'Press SPACE to Jump! Hold SHIFT to Sprint!' },
          { x: 0, y: 0, z: 4.2, title: 'STEP 4: BEHIND THE WALL', text: 'Walk around BEHIND this wall (or bounce on a trampoline!) to find Oma chi!' },
          { x: 4.8, y: 0, z: -2.0, title: 'STEP 5: SHOOT!', text: 'Aim crosshair at Oma chi and LEFT CLICK (or F) to SHOOT!' }
        ],
        walls: [
          { x: 0, y: 0, z: 2.5, w: 8.4, h: 3.2, d: 0.85, kind: 'brick_wall' },
          { x: -10.5, y: 0, z: -4.0, w: 4.5, h: 2.2, d: 0.8, kind: 'garden_fence' },
          { x: 10.5, y: 0, z: -4.0, w: 4.5, h: 2.2, d: 0.8, kind: 'garden_fence' }
        ],
        platforms: [],
        ramps: [],
        crates: [
          { x: -6.2, y: 0, z: 6.5, size: 1.4 },
          { x: 6.2, y: 0, z: 6.5, size: 1.4 }
        ],
        waterZones: [],
        props: [
          { type: 'tree', x: -12, y: 0, z: 12 },
          { type: 'tree', x: 12, y: 0, z: 12 },
          { type: 'tree', x: -12, y: 0, z: -12 },
          { type: 'tree', x: 12, y: 0, z: -12 },
          { type: 'flowerbed', x: -8, y: 0, z: -12 },
          { type: 'flowerbed', x: 8, y: 0, z: -12 }
        ],
        trampolines: [
          { x: -8.5, y: 0, z: 3.0, power: 13.5 },
          { x: 8.5, y: 0, z: 3.0, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -3.4, y: 0, z: -6.5 },
          { x: 3.4, y: 0, z: -6.5 }
        ],
        distractionRadios: [
          { x: -8.0, y: 0, z: -0.5 }
        ],
        bonusCoins: [
          { x: -6.2, y: 2.4, z: 6.5, value: 100 },
          { x: 6.2, y: 2.4, z: 6.5, value: 100 },
          { x: -8.5, y: 4.2, z: 3.0, value: 100 },
          { x: 0, y: 1.2, z: -13.0, value: 100 }
        ],
        richProps: [
          { type: 'picnic_table', x: -11.5, y: 0, z: 7.5, yaw: 0.35 },
          { type: 'fountain', x: 11.5, y: 0, z: 7.5, yaw: 0 },
          { type: 'flower_garden', x: -11.5, y: 0, z: -9.5, yaw: 0 },
          { type: 'flower_garden', x: 11.5, y: 0, z: -9.5, yaw: 0 },
          { type: 'gnome', x: -5.2, y: 0, z: -12.5, yaw: 0.4 },
          { type: 'gnome', x: 5.2, y: 0, z: -12.5, yaw: -0.4 },
          { type: 'bench', x: 0, y: 0, z: -15.2, yaw: 0 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -7.5,
            hp: 1,
            patrol: false,
            speed: 0,
            visionRange: 10.5,
            spider: false,
            dialogue: 'Hehehe! You cannot see me behind this wall!'
          }
        ],
        objectives: [
          'Read the tutorial signs and test WASD, Mouse Look & Space to Jump',
          'Walk behind the big wall in the middle of the backyard',
          'Aim at Oma chi and shoot her!'
        ]
      };

    case 2:
      return {
        seed: 202,
        difficulty: 0.05,
        layoutArchetype: 'midnight_bedroom',
        noGun: false,
        nightMode: true,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: 3.0,
        spiderOnSpot: true,
        elevatedPlayer: false,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 40, depth: 50 },
        spawn: { x: 0, y: 0, z: 13.5, yaw: 0 },
        theme: resolveTheme('house', true),
        talkingCat: {
          x: -2.2,
          y: 0,
          z: 10.6,
          speaker: 'Talking Cat',
          line: 'they are crazy! did you know she is a spider and a witch!'
        },
        bedPos: { x: 0, y: 0, z: -9.5 },
        walls: [
          // Bedroom doorway partition wall with a central door opening
          { x: -7.5, y: 0, z: 1.5, w: 10.5, h: 4.0, d: 0.7, kind: 'house_wall' },
          { x: 7.5, y: 0, z: 1.5, w: 10.5, h: 4.0, d: 0.7, kind: 'house_wall' },
          // Hallway furniture cover
          { x: -6.0, y: 0, z: 7.5, w: 3.0, h: 2.0, d: 1.4, kind: 'dresser' },
          { x: 6.2, y: 0, z: 7.0, w: 2.8, h: 2.2, d: 1.4, kind: 'bookshelf' },
          // Bedroom nightstand & wardrobe
          { x: -7.5, y: 0, z: -6.5, w: 2.4, h: 2.6, d: 1.8, kind: 'wardrobe' },
          { x: 7.5, y: 0, z: -6.5, w: 2.4, h: 2.6, d: 1.8, kind: 'wardrobe' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'bed', x: 0, y: 0, z: -9.5 },
          { type: 'nightstand', x: -2.6, y: 0, z: -9.8 },
          { type: 'nightstand', x: 2.6, y: 0, z: -9.8 },
          { type: 'rug', x: 0, y: 0, z: -4.5 },
          { type: 'lantern', x: -2.6, y: 0.9, z: -9.8 }
        ],
        trampolines: [
          { x: 9.5, y: 0, z: 11.5, power: 13.0 }
        ],
        explosiveBarrels: [
          { x: -4.2, y: 0, z: -4.5 },
          { x: 4.2, y: 0, z: -4.5 }
        ],
        distractionRadios: [
          { x: -9.5, y: 0, z: 4.5 },
          { x: 9.2, y: 0, z: -2.0 }
        ],
        bonusCoins: [
          { x: -9.5, y: 1.2, z: 11.5, value: 100 },
          { x: 9.5, y: 3.8, z: 11.5, value: 100 },
          { x: -9.8, y: 1.2, z: -12.5, value: 100 },
          { x: 9.8, y: 1.2, z: -12.5, value: 100 }
        ],
        richProps: [
          { type: 'couch', x: -10.0, y: 0, z: 7.5, yaw: Math.PI / 2 },
          { type: 'tv_stand', x: 10.0, y: 0, z: 7.0, yaw: -Math.PI / 2 },
          { type: 'bookshelf', x: -10.5, y: 0, z: -2.0, yaw: Math.PI / 2 },
          { type: 'armchair', x: 9.5, y: 0, z: -11.5, yaw: -2.2 },
          { type: 'bookshelf', x: -10.5, y: 0, z: -11.5, yaw: Math.PI / 2 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0.65,
            z: -9.5,
            hp: 1,
            sleeping: true,
            sleepingInBed: true,
            patrol: false,
            speed: 0,
            visionRange: 11.5,
            spider: false,
            dialogue: 'Zzz... spiders... chocolate... Zzz...'
          }
        ],
        objectives: [
          'Listen to the Talking Cat right near the entrance!',
          'Sneak quietly through the hallway into Oma chi\'s dark bedroom (hide if she wakes on a 3s scan!)',
          'Shoot Oma chi while she is asleep in her bed!'
        ]
      };

    case 3:
      return {
        seed: 303,
        difficulty: 0.08,
        layoutArchetype: 'upstairs_staircase',
        noGun: true,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: null,
        spiderOnSpot: false,
        elevatedPlayer: true,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 32, depth: 50 },
        spawn: { x: 0, y: 5.0, z: 12.0, yaw: 0 },
        theme: resolveTheme('house', false),
        staircase: {
          topY: 5.0,
          bottomY: 0,
          startZ: 0.5,
          endZ: -11.5,
          width: 4.6,
          steps: 18
        },
        pushPrompt: 'Press E or CLICK to PUSH Oma chi down the stairs!',
        walls: [
          // Side railings along the landing & stairwell
          { x: -4.2, y: 5.0, z: 7.0, w: 0.6, h: 3.5, d: 13.0, kind: 'house_wall' },
          { x: 4.2, y: 5.0, z: 7.0, w: 0.6, h: 3.5, d: 13.0, kind: 'house_wall' }
        ],
        platforms: [
          { x: 0, y: 0, z: 7.5, w: 9.0, h: 5.0, d: 14.0, kind: 'upstairs_floor' }
        ],
        ramps: [
          { x: 0, z: -5.5, w: 4.6, length: 12.0, yStart: 0, yEnd: 5.0, dir: 'south' }
        ],
        crates: [],
        waterZones: [],
        props: [
          { type: 'rug', x: 0, y: 5.02, z: 7.5 },
          { type: 'painting', x: -3.8, y: 6.6, z: 8.0 },
          { type: 'painting', x: 3.8, y: 6.6, z: 5.0 }
        ],
        trampolines: [
          { x: -2.4, y: 5.0, z: 10.0, power: 12.0 },
          { x: -3.5, y: 0, z: -12.5, power: 14.5 }
        ],
        explosiveBarrels: [
          { x: -5.8, y: 0, z: -10.0 },
          { x: 5.8, y: 0, z: -10.0 }
        ],
        distractionRadios: [
          { x: 2.5, y: 5.0, z: 8.5 }
        ],
        bonusCoins: [
          { x: -2.4, y: 7.8, z: 10.0, value: 100 },
          { x: 2.5, y: 6.2, z: 4.5, value: 100 },
          { x: 0, y: 1.2, z: -13.5, value: 100 },
          { x: 5.8, y: 1.2, z: -14.2, value: 100 }
        ],
        richProps: [
          { type: 'bookshelf', x: -2.9, y: 5.0, z: 12.6, yaw: Math.PI / 2 },
          { type: 'armchair', x: 2.8, y: 5.0, z: 12.4, yaw: -Math.PI / 2 },
          { type: 'couch', x: -6.2, y: 0, z: -14.5, yaw: Math.PI / 2 },
          { type: 'tv_stand', x: 6.2, y: 0, z: -14.5, yaw: -Math.PI / 2 },
          { type: 'bookshelf', x: 0, y: 0, z: -15.5, yaw: 0 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 5.0,
            z: 1.5,
            hp: 1,
            yaw: Math.PI,
            patrol: false,
            speed: 0,
            pushable: true,
            dialogue: 'Hmph! Who left dust on my upstairs landing?!'
          }
        ],
        objectives: [
          'No gun needed! Walk quietly up behind Oma chi at the top of the stairs',
          'Press E or Click to PUSH her tumbling down the staircase!'
        ]
      };

    case 4:
      return {
        seed: 404,
        difficulty: 0.08,
        layoutArchetype: 'barber_salon',
        noGun: true,
        isMiniGame: true,
        miniGameType: 'barber',
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: null,
        spiderOnSpot: false,
        elevatedPlayer: false,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 16, depth: 16 },
        spawn: { x: 0, y: 0, z: 5, yaw: 0 },
        theme: resolveTheme('salon', false),
        phases: ['shave_hair', 'shave_eyebrows', 'draw_face'],
        walls: [],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [],
        trampolines: [],
        explosiveBarrels: [],
        distractionRadios: [],
        bonusCoins: [],
        richProps: [],
        miniSpiders: [],
        targets: [],
        objectives: [
          'Phase 1: Shave off Oma chi\'s long wavy hair',
          'Phase 2: Shave off both of her eyebrows',
          'Phase 3: Use the pencil to draw anything you want over her whole face, then click NEXT →!'
        ]
      };

    case 5:
      return {
        seed: 505,
        difficulty: 0.1,
        layoutArchetype: 'kitchen_living_room',
        noGun: false,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: true,
        spiderOma: false,
        scanInterval: 3.0,
        spiderOnSpot: true,
        elevatedPlayer: false,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 46, depth: 44 },
        spawn: { x: -9.5, y: 0, z: 10.5, yaw: 0 },
        theme: resolveTheme('house', false),
        kitchenPos: { x: -5.0, y: 0, z: -8.5 },
        chocolatePos: { x: -4.2, y: 1.05, z: -9.4 },
        opaRuudPos: { x: 9.5, y: 0, z: 5.5 },
        dialogue: {
          omaCooking: 'Hehehe! Fresh wiggly garden worms in my special chocolate bar!',
          pickupChocolate: 'Yuck! Grabbed the Worm Chocolate — bring it to Opa Ruud!',
          opaAsking: 'Ooh, is that fresh chocolate?! Give it here!',
          opaSpitOut: 'BLECH!! PTUI!! ARE THOSE WORMS?! DISGUSTING!!'
        },
        walls: [
          // Divider wall between Kitchen (left/north) and Living Room (right/south) with wide doorway
          { x: 2.5, y: 0, z: -7.5, w: 0.7, h: 3.8, d: 11.0, kind: 'house_wall' },
          // Kitchen counter island
          { x: -5.0, y: 0, z: -9.8, w: 6.5, h: 1.05, d: 1.4, kind: 'kitchen_counter' },
          { x: -5.0, y: 0, z: -4.5, w: 5.0, h: 1.05, d: 1.2, kind: 'kitchen_island' },
          // Living room sofa behind Opa Ruud
          { x: 11.2, y: 0, z: 5.5, w: 1.6, h: 1.2, d: 5.2, kind: 'sofa' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'stove', x: -7.2, y: 0, z: -9.8 },
          { type: 'tv', x: 5.5, y: 0, z: 5.5 },
          { type: 'rug', x: 8.5, y: 0, z: 5.5 }
        ],
        trampolines: [
          { x: -12.5, y: 0, z: 4.0, power: 13.5 },
          { x: 5.0, y: 0, z: 11.2, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -1.2, y: 0, z: -7.8 },
          { x: -9.8, y: 0, z: -6.5 },
          { x: 6.0, y: 0, z: -2.0 }
        ],
        distractionRadios: [
          { x: -12.5, y: 0, z: -1.5 },
          { x: 12.5, y: 0, z: -8.5 }
        ],
        bonusCoins: [
          { x: -5.0, y: 2.3, z: -4.5, value: 100 },
          { x: -12.5, y: 4.2, z: 4.0, value: 100 },
          { x: 12.5, y: 1.2, z: -11.5, value: 100 },
          { x: 12.0, y: 1.2, z: 11.5, value: 100 }
        ],
        richProps: [
          { type: 'couch', x: 8.5, y: 0, z: 11.8, yaw: Math.PI },
          { type: 'tv_stand', x: 6.2, y: 0, z: -12.2, yaw: 0 },
          { type: 'bookshelf', x: 13.6, y: 0, z: -4.5, yaw: -Math.PI / 2 },
          { type: 'armchair', x: 12.0, y: 0, z: -10.5, yaw: -2.2 },
          { type: 'bookshelf', x: -13.6, y: 0, z: 8.0, yaw: Math.PI / 2 },
          { type: 'picnic_table', x: -12.2, y: 0, z: -11.5, yaw: 0.4 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: -5.0,
            y: 0,
            z: -8.0,
            hp: 1,
            patrol: false,
            speed: 0,
            visionRange: 12.0,
            dialogue: 'Hehehe! Fresh wiggly worms in my special chocolate!'
          },
          {
            id: 'opa_ruud',
            role: 'opaRuud',
            x: 9.5,
            y: 0,
            z: 5.5,
            hp: 1,
            patrol: false,
            friendlyUntilFed: true,
            speed: 0,
            dialogue: 'Mmm, I smell chocolate! Bring me a bite!'
          }
        ],
        objectives: [
          'Find Oma chi making Worm Chocolate in the kitchen and shoot her (watch her 3s scan!)',
          'Pick up the Worm Chocolate bar (E)',
          'Deliver the Worm Chocolate to Opa Ruud in the living room and watch him spit it out!'
        ]
      };

    case 6:
      return {
        seed: 606,
        difficulty: 0.14,
        layoutArchetype: 'pond_two_act',
        twoAct: true,
        duskStart: true,
        noGun: false,
        nightMode: false, // Act 1 starts at dusk; Act 2 flips to pitch-dark nightMode!
        act2NightMode: true,
        horrorMode: false,
        hasOpaRuud: true,
        spiderOma: true, // Transforms into spider in Act 2
        scanInterval: 3.0,
        spiderOnSpot: true,
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 58, depth: 68 },
        spawn: { x: 0, y: 0, z: 19, yaw: 0 },
        theme: {
          ...resolveTheme('pond_garden', false),
          skyColor: 0xf97316,
          fogColor: 0xfdba74,
          ambientIntensity: 0.62
        },
        act2Theme: resolveTheme('pond_garden', true),
        pondPos: { x: 0, y: 0, z: -2, radius: 5.6 },
        birdType: 'stork',
        birdPos: { x: 0, y: 0, z: -2.0 },
        escapeGate: { x: 0, y: 0, z: -21.0, width: 4.8 },
        waterZones: [
          { x: 0, z: -2, w: 11.2, d: 11.2, shape: 'circle', radius: 5.6 }
        ],
        walls: [
          // Plenty of garden cover walls for Act 2 Spider Stealth!
          { x: -10.5, y: 0, z: 12.5, w: 6.5, h: 2.7, d: 1.2, kind: 'garden_wall' },
          { x: 10.5, y: 0, z: 12.5, w: 6.5, h: 2.7, d: 1.2, kind: 'garden_wall' },
          { x: -12.5, y: 0, z: 2.5, w: 5.5, h: 2.8, d: 1.3, kind: 'hedge' },
          { x: 12.5, y: 0, z: 2.5, w: 5.5, h: 2.8, d: 1.3, kind: 'hedge' },
          { x: -11.5, y: 0, z: -8.5, w: 6.5, h: 2.8, d: 1.3, kind: 'garden_wall' },
          { x: 11.5, y: 0, z: -8.5, w: 6.5, h: 2.8, d: 1.3, kind: 'garden_wall' },
          { x: 0, y: 0, z: -13.5, w: 7.5, h: 2.7, d: 1.2, kind: 'garden_wall' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        props: [
          { type: 'tree', x: -16, y: 0, z: 16 },
          { type: 'tree', x: 16, y: 0, z: 16 },
          { type: 'lantern', x: -6.5, y: 0, z: 5 },
          { type: 'lantern', x: 6.5, y: 0, z: 5 },
          { type: 'lantern', x: -3.2, y: 0, z: -20.5 },
          { type: 'lantern', x: 3.2, y: 0, z: -20.5 }
        ],
        trampolines: [
          { x: -15.5, y: 0, z: 9.0, power: 13.5 },
          { x: 15.5, y: 0, z: 9.0, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -7.8, y: 0, z: -3.5 },
          { x: 7.8, y: 0, z: -3.5 },
          { x: 0, y: 0, z: 5.8 }
        ],
        distractionRadios: [
          { x: -16.2, y: 0, z: -2.5 },
          { x: 16.2, y: 0, z: -2.5 }
        ],
        bonusCoins: [
          { x: -15.5, y: 4.2, z: 9.0, value: 100 },
          { x: 15.5, y: 4.2, z: 9.0, value: 100 },
          { x: -16.0, y: 1.2, z: -15.5, value: 100 },
          { x: 16.0, y: 1.2, z: -15.5, value: 100 }
        ],
        richProps: [
          { type: 'fountain', x: -15.5, y: 0, z: 19.5, yaw: 0 },
          { type: 'fountain', x: 15.5, y: 0, z: 19.5, yaw: 0 },
          { type: 'bench', x: -7.5, y: 0, z: 16.5, yaw: Math.PI },
          { type: 'bench', x: 7.5, y: 0, z: 16.5, yaw: Math.PI },
          { type: 'flower_garden', x: -16.5, y: 0, z: -12.5, yaw: 0 },
          { type: 'flower_garden', x: 16.5, y: 0, z: -12.5, yaw: 0 },
          { type: 'gnome', x: -8.5, y: 0, z: -17.5, yaw: 0.5 },
          { type: 'gnome', x: 8.5, y: 0, z: -17.5, yaw: -0.5 },
          { type: 'picnic_table', x: -16.5, y: 0, z: 4.5, yaw: 0.2 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: -6.2,
            y: 0,
            z: -4.5,
            hp: 1,
            patrol: true,
            speed: 4.2,
            act2Speed: 4.9,
            visionRange: 14.5,
            act2VisionRange: 15.5,
            spiderInAct2: true,
            dialogue: 'SHOO!! Those pond fish are MINE!',
            patrolPoints: [
              { x: -8.5, z: -6.5 },
              { x: -7.5, z: 3.5 },
              { x: 7.5, z: -6.5 },
              { x: -1.0, z: -9.5 }
            ],
            act2PatrolPoints: [
              { x: -10.5, z: 7.5 },
              { x: 10.5, z: 7.5 },
              { x: 10.5, z: -3.5 },
              { x: 10.5, z: -11.5 },
              { x: -10.5, z: -11.5 },
              { x: -10.5, z: -3.5 }
            ]
          },
          {
            id: 'opa_ruud',
            role: 'opaRuud',
            x: 6.2,
            y: 0,
            z: -4.5,
            hp: 1,
            patrol: true,
            speed: 3.0,
            visionRange: 12.0,
            dialogue: 'Get out of our pond, big bird!',
            patrolPoints: [
              { x: 7.5, z: -6.5 },
              { x: 8.5, z: 3.0 },
              { x: 2.5, z: -9.5 }
            ]
          }
        ],
        objectives: [
          'ACT 1: Shoot BOTH Oma chi & Opa Ruud to save the stork eating fish in the pond!',
          'ACT 2: Night falls! Fast Spider Oma chi hunts the yard! Hide behind walls, lure her with Radios (E), and reach the Safe Gate!'
        ]
      };

    case 7:
      return {
        seed: 707,
        difficulty: 0.18,
        layoutArchetype: 'big_cat_heist_world',
        noGun: false,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: true,
        spiderOma: false,
        scanInterval: 3.0,
        spiderOnSpot: true,
        hasDrivableCar: true,
        hasRiver: true,
        hasForest: true,
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: null,
        firstTryBonus: 500,
        arenaSize: { width: 120, depth: 136 },
        spawn: { x: -24, y: 0, z: 38, yaw: 0 },
        theme: resolveTheme('neighborhood', false),
        neighborPos: { x: -24, y: 0, z: 27 },
        carPos: { x: -14, y: 0, z: 33 },
        omaYardPos: { x: 24, y: 0, z: 24 },
        forestZone: { x: -4, z: -28, width: 46, depth: 36 },
        catPos: { x: -6, y: 0, z: -36 },
        riverZone: { x: 28, z: -26, width: 15, depth: 44 },
        riverThrowPos: { x: 28, y: 0, z: -26 },
        dialogue: {
          neighborIntro: "Oma chi & Opa Ruud swore they didn't know where my cat went! Please search the forest!",
          omaDeny: "We didn't see any cat! Mind your own business!",
          catFound: 'Meow!! You found the neighbor\'s cat! Drive it back home in your car!',
          thrownInRiver: 'OMA CHI SPOTTED YOU AND THREW YOU STRAIGHT INTO THE RIVER!!',
          neighborExposed: 'WHAT?! Oma chi & Opa Ruud STOLE my cat?! Go teach them a lesson!'
        },
        waterZones: [
          { x: 28, z: -26, w: 15, d: 44, shape: 'rect' }
        ],
        walls: [
          // Neighbor's house facade
          { x: -32, y: 0, z: 27, w: 10, h: 6, d: 12, kind: 'house_building' },
          // Oma chi & Opa Ruud's house facade
          { x: 34, y: 0, z: 24, w: 11, h: 6, d: 13, kind: 'house_building' },
          // Forest cover trees & stealth bushes
          { x: -16, y: 0, z: -18, w: 3.0, h: 6.5, d: 3.0, kind: 'tree_trunk' },
          { x: -4, y: 0, z: -20, w: 3.2, h: 6.5, d: 3.2, kind: 'tree_trunk' },
          { x: 8, y: 0, z: -18, w: 3.0, h: 6.5, d: 3.0, kind: 'tree_trunk' },
          { x: -18, y: 0, z: -30, w: 3.2, h: 6.5, d: 3.2, kind: 'tree_trunk' },
          { x: 4, y: 0, z: -30, w: 3.0, h: 6.5, d: 3.0, kind: 'tree_trunk' },
          { x: -12, y: 0, z: -39, w: 3.2, h: 6.5, d: 3.2, kind: 'tree_trunk' },
          { x: 6, y: 0, z: -40, w: 3.2, h: 6.5, d: 3.2, kind: 'tree_trunk' },
          // Oma's yard picket fence with open gate
          { x: 17, y: 0, z: 16, w: 8, h: 1.8, d: 0.7, kind: 'picket_fence' },
          { x: 17, y: 0, z: 32, w: 8, h: 1.8, d: 0.7, kind: 'picket_fence' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        props: [
          { type: 'road_strip', x: -14, y: 0.02, z: 8 },
          { type: 'bush', x: -10, y: 0, z: -25 },
          { type: 'bush', x: 0, y: 0, z: -26 },
          { type: 'bush', x: -14, y: 0, z: -34 },
          { type: 'mailbox', x: -24, y: 0, z: 32 },
          { type: 'mailbox', x: 18, y: 0, z: 24 }
        ],
        trampolines: [
          { x: -24, y: 0, z: 14, power: 14.0 },
          { x: -22, y: 0, z: -24, power: 14.0 }
        ],
        explosiveBarrels: [
          { x: 20, y: 0, z: 21 },
          { x: 26, y: 0, z: 30 },
          { x: 2, y: 0, z: -27 }
        ],
        distractionRadios: [
          { x: 12, y: 0, z: -23 },
          { x: 14, y: 0, z: 24 }
        ],
        bonusCoins: [
          { x: -24, y: 4.4, z: 14, value: 100 },
          { x: -22, y: 4.4, z: -24, value: 100 },
          { x: -20, y: 1.2, z: -43, value: 100 },
          { x: 13, y: 1.2, z: -42, value: 100 },
          { x: 32, y: 1.2, z: 38, value: 100 }
        ],
        richProps: [
          { type: 'streetlight', x: -19, y: 0, z: 34, yaw: 0 },
          { type: 'streetlight', x: -9, y: 0, z: 14, yaw: 0 },
          { type: 'streetlight', x: -9, y: 0, z: -4, yaw: 0 },
          { type: 'bench', x: -24, y: 0, z: 20, yaw: Math.PI / 2 },
          { type: 'flower_garden', x: -26, y: 0, z: 34, yaw: 0 },
          { type: 'flower_garden', x: 24, y: 0, z: 15, yaw: 0 },
          { type: 'gnome', x: 22, y: 0, z: 33, yaw: -0.6 },
          { type: 'picnic_table', x: 10, y: 0, z: 6, yaw: 0 },
          { type: 'fountain', x: 2, y: 0, z: 24, yaw: 0 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -29,
            hp: 1,
            yardPos: { x: 23, y: 0, z: 22 },
            patrol: true,
            speed: 3.6,
            visionRange: 13.5,
            throwsInRiver: true,
            patrolPoints: [
              { x: -11, z: -26 },
              { x: 9, z: -26 },
              { x: 9, z: -36 },
              { x: -11, z: -36 }
            ]
          },
          {
            id: 'opa_ruud',
            role: 'opaRuud',
            x: 24,
            y: 0,
            z: 27,
            hp: 1,
            patrol: true,
            speed: 2.8,
            visionRange: 12.0,
            dialogue: "We have NO IDEA where your cat is! Honest!",
            patrolPoints: [
              { x: 21, z: 20 },
              { x: 26, z: 28 },
              { x: 22, z: 29 }
            ]
          }
        ],
        objectives: [
          'Talk to the Neighbor & hop into your Car (E) to drive north to the Forest',
          'Sneak into the Forest & grab the stolen Cat (hide from Oma chi or she throws you in the river!)',
          'Drive the Cat back to the Neighbor and tell them Oma chi & Opa Ruud stole it!',
          'Go to Oma chi & Opa Ruud\'s yard and shoot BOTH of them! (+500 coins 1st try!)'
        ]
      };

    case 8:
      return {
        seed: 808,
        difficulty: 0.12,
        layoutArchetype: 'bucket_prank_room',
        noGun: true,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: null,
        spiderOnSpot: false,
        elevatedPlayer: false,
        movingTarget: false,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 38, depth: 38 },
        spawn: { x: 0, y: 0, z: 8.5, yaw: 0 },
        theme: resolveTheme('house', false),
        buckets: {
          water: {
            id: 'water',
            x: -3.4,
            y: 0,
            z: 2.8,
            label: 'Throw Water Bucket 💧',
            color: 0x38bdf8,
            outcome: 'fail',
            message: 'OH NO!! Oma chi got soaked, grabbed you by the collar, and MOPPED THE FLOOR WITH YOU!'
          },
          slime: {
            id: 'slime',
            x: 3.4,
            y: 0,
            z: 2.8,
            label: 'Throw Slime Bucket 🟢',
            color: 0x22c55e,
            outcome: 'win',
            message: 'SPLAT!! Oma chi screamed, GREW SPIDER LEGS, and ran around the room shrieking!!'
          }
        },
        walls: [
          { x: -8.5, y: 0, z: -2, w: 2.2, h: 2.4, d: 6.0, kind: 'bookshelf' },
          { x: 8.5, y: 0, z: -2, w: 2.2, h: 2.4, d: 6.0, kind: 'sofa' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'rug', x: 0, y: 0, z: -2.5 },
          { type: 'table', x: -3.4, y: 0, z: 2.8 },
          { type: 'table', x: 3.4, y: 0, z: 2.8 }
        ],
        trampolines: [
          { x: -8.5, y: 0, z: 7.5, power: 12.5 }
        ],
        explosiveBarrels: [
          { x: -7.5, y: 0, z: -8.5 },
          { x: 7.5, y: 0, z: -8.5 }
        ],
        distractionRadios: [
          { x: 8.5, y: 0, z: 7.5 }
        ],
        bonusCoins: [
          { x: -8.5, y: 3.8, z: 7.5, value: 100 },
          { x: -9.5, y: 1.2, z: -9.5, value: 100 },
          { x: 9.5, y: 1.2, z: -9.5, value: 100 },
          { x: 0, y: 1.2, z: -8.2, value: 100 }
        ],
        richProps: [
          { type: 'couch', x: 0, y: 0, z: -10.2, yaw: 0 },
          { type: 'tv_stand', x: -4.8, y: 0, z: -10.2, yaw: 0 },
          { type: 'armchair', x: 4.8, y: 0, z: -9.8, yaw: -0.4 },
          { type: 'bookshelf', x: -9.8, y: 0, z: 3.5, yaw: Math.PI / 2 },
          { type: 'bookshelf', x: 9.8, y: 0, z: 3.5, yaw: -Math.PI / 2 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -3.5,
            hp: 1,
            patrol: false,
            speed: 0,
            dialogue: 'Ah, my floor is SO spotless! Nobody better spill anything!'
          }
        ],
        objectives: [
          'Approach Oma chi inside her living room',
          'Pick the right prank: WATER BUCKET or SLIME BUCKET!'
        ]
      };

    case 9:
      return {
        seed: 909,
        difficulty: 0.16,
        layoutArchetype: 'dog_sneak_house',
        noGun: true,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        scanInterval: null,
        spiderOnSpot: false,
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 48, depth: 56 },
        spawn: { x: 0, y: 0, z: 15.0, yaw: 0 },
        theme: resolveTheme('house', false),
        dogs: DOG_SQUAD.map(d => ({ ...d })),
        dogTarget: {
          x: 0,
          y: 0,
          z: -14.0,
          radius: 3.0,
          label: "Oma chi's Bedroom Rug"
        },
        dialogue: {
          intro: 'Ozzy & Pepper are ready! Sneak them into Oma chi\'s bedroom without her seeing!',
          spotted: 'HEY!! NO DOGS IN MY HOUSE!! GET OUT!!',
          success: 'Good boys Ozzy & Pepper!! Oma chi is gonna be FURIOUS when she sees her rug!'
        },
        walls: [
          // Foyer dividers & sneaky side rooms
          { x: -8.5, y: 0, z: 8.5, w: 9.0, h: 3.4, d: 0.8, kind: 'house_wall' },
          { x: 8.5, y: 0, z: 8.5, w: 9.0, h: 3.4, d: 0.8, kind: 'house_wall' },
          { x: 0, y: 0, z: 2.0, w: 8.5, h: 3.2, d: 1.0, kind: 'house_wall' },
          { x: -10.0, y: 0, z: -4.5, w: 7.5, h: 3.4, d: 0.8, kind: 'house_wall' },
          { x: 10.0, y: 0, z: -4.5, w: 7.5, h: 3.4, d: 0.8, kind: 'house_wall' },
          { x: -7.5, y: 0, z: -10.5, w: 8.0, h: 3.4, d: 0.8, kind: 'house_wall' },
          { x: 7.5, y: 0, z: -10.5, w: 8.0, h: 3.4, d: 0.8, kind: 'house_wall' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'rug', x: 0, y: 0, z: -14.0 },
          { type: 'bed', x: -5.5, y: 0, z: -15.0 },
          { type: 'sofa', x: -9.5, y: 0, z: 3.5 },
          { type: 'sofa', x: 9.5, y: 0, z: 3.5 }
        ],
        trampolines: [
          { x: -13.0, y: 0, z: 14.0, power: 13.0 },
          { x: 13.0, y: 0, z: 14.0, power: 13.0 }
        ],
        explosiveBarrels: [
          { x: -13.2, y: 0, z: -1.5 },
          { x: 13.2, y: 0, z: -1.5 }
        ],
        distractionRadios: [
          { x: -13.2, y: 0, z: 4.5 },
          { x: 13.2, y: 0, z: 4.5 }
        ],
        bonusCoins: [
          { x: -13.0, y: 4.0, z: 14.0, value: 100 },
          { x: 13.0, y: 4.0, z: 14.0, value: 100 },
          { x: -13.0, y: 1.2, z: -15.0, value: 100 },
          { x: 13.0, y: 1.2, z: -15.0, value: 100 }
        ],
        richProps: [
          { type: 'bookshelf', x: -14.0, y: 0, z: 10.5, yaw: Math.PI / 2 },
          { type: 'bookshelf', x: 14.0, y: 0, z: 10.5, yaw: -Math.PI / 2 },
          { type: 'tv_stand', x: 0, y: 0, z: 5.2, yaw: 0 },
          { type: 'armchair', x: -12.5, y: 0, z: -8.0, yaw: Math.PI / 2 },
          { type: 'armchair', x: 12.5, y: 0, z: -8.0, yaw: -Math.PI / 2 },
          { type: 'couch', x: 8.5, y: 0, z: -15.8, yaw: 0 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -4.5,
            hp: 1,
            patrol: true,
            speed: 3.9,
            visionRange: 14.0,
            dialogue: 'I smell DOGS... there better NOT be dogs in my house!',
            patrolPoints: [
              { x: -8.5, z: -1.2 },
              { x: 0, z: -1.5 },
              { x: 8.5, z: -1.2 },
              { x: 8.5, z: -7.5 },
              { x: 0, z: -8.2 },
              { x: -8.5, z: -7.5 }
            ]
          }
        ],
        objectives: [
          'Sneak into the house with Ozzy (Golden Retriever) and Pepper (brown Labradoodle)',
          'Hide behind walls & use Radios (E) to lure fast-patrolling Oma chi away — she hates dogs!',
          'Reach Oma chi\'s bedroom rug so Ozzy & Pepper can pee in her room!'
        ]
      };

    case 98:
      return {
        seed: 9898,
        difficulty: 0.94,
        layoutArchetype: 'underwater_cat_rescue',
        noGun: false,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: true,
        spiderOma: false,
        scanInterval: 3.0,
        spiderOnSpot: true,
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: 30,
        lookBackInterval: 3.0,
        lookBackDuration: 1.45,
        firstTryBonus: 0,
        arenaSize: { width: 52, depth: 74 },
        spawn: { x: 0, y: 0, z: 22.0, yaw: 0 },
        theme: resolveTheme('pond_garden', false),
        catPos: { x: 0, y: -0.35, z: -14.5 },
        waterZones: [
          { x: 0, z: -17.5, w: 32, d: 13, shape: 'rect' }
        ],
        walls: [
          // Strategically spaced cover rocks/walls so you can sprint cover-to-cover every 3s!
          { x: -4.2, y: 0, z: 15.5, w: 4.6, h: 2.5, d: 1.3, kind: 'boulder_wall' },
          { x: 4.2, y: 0, z: 15.5, w: 4.6, h: 2.5, d: 1.3, kind: 'boulder_wall' },
          { x: 0, y: 0, z: 9.5, w: 5.2, h: 2.6, d: 1.3, kind: 'boulder_wall' },
          { x: -6.5, y: 0, z: 4.0, w: 4.8, h: 2.6, d: 1.3, kind: 'boulder_wall' },
          { x: 6.5, y: 0, z: 4.0, w: 4.8, h: 2.6, d: 1.3, kind: 'boulder_wall' },
          { x: -2.5, y: 0, z: -2.0, w: 4.4, h: 2.5, d: 1.3, kind: 'boulder_wall' },
          { x: 5.5, y: 0, z: -4.5, w: 4.4, h: 2.5, d: 1.3, kind: 'boulder_wall' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        props: [
          { type: 'tree', x: -13, y: 0, z: 12 },
          { type: 'tree', x: 13, y: 0, z: 12 },
          { type: 'tree', x: -13, y: 0, z: -5 },
          { type: 'tree', x: 13, y: 0, z: -5 }
        ],
        trampolines: [
          { x: -10.5, y: 0, z: 17.5, power: 13.5 },
          { x: 10.5, y: 0, z: 17.5, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -4.8, y: 0, z: -9.2 },
          { x: 4.8, y: 0, z: -9.2 },
          { x: 0, y: 0, z: -5.8 }
        ],
        distractionRadios: [
          { x: -10.5, y: 0, z: 1.5 },
          { x: 10.5, y: 0, z: 1.5 }
        ],
        bonusCoins: [
          { x: -10.5, y: 4.2, z: 17.5, value: 100 },
          { x: 10.5, y: 4.2, z: 17.5, value: 100 },
          { x: 0, y: 1.2, z: 5.5, value: 100 },
          { x: -11.0, y: 1.2, z: -7.5, value: 100 }
        ],
        richProps: [
          { type: 'fountain', x: -12.5, y: 0, z: 21.0, yaw: 0 },
          { type: 'fountain', x: 12.5, y: 0, z: 21.0, yaw: 0 },
          { type: 'bench', x: -14.0, y: 0, z: 15.0, yaw: Math.PI / 2 },
          { type: 'bench', x: 14.0, y: 0, z: 15.0, yaw: -Math.PI / 2 },
          { type: 'flower_garden', x: -14.0, y: 0, z: 4.5, yaw: 0 },
          { type: 'flower_garden', x: 14.0, y: 0, z: 4.5, yaw: 0 },
          { type: 'gnome', x: -8.5, y: 0, z: 11.5, yaw: 0.3 },
          { type: 'gnome', x: 8.5, y: 0, z: 11.5, yaw: -0.3 }
        ],
        miniSpiders: [
          {
            x: -11.5,
            z: 8.0,
            speed: 3.3,
            patrolPoints: [
              { x: -11.5, z: 10.5 },
              { x: -11.5, z: -2.0 }
            ]
          },
          {
            x: 11.5,
            z: 2.0,
            speed: 3.4,
            patrolPoints: [
              { x: 11.5, z: 9.5 },
              { x: 11.5, z: -4.0 }
            ]
          }
        ],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: -2.4,
            y: 0,
            z: -10.4,
            hp: 2,
            patrol: false,
            lookBack: true,
            lookBackInterval: 3.0,
            visionRange: 26.0,
            speed: 0,
            dialogue: 'Hold still, kitty! Wait... did I hear someone behind me?!'
          },
          {
            id: 'opa_ruud',
            role: 'opaRuud',
            x: 2.4,
            y: 0,
            z: -10.4,
            hp: 2,
            patrol: true,
            speed: 2.9,
            visionRange: 14.5,
            dialogue: 'Hehehe! Nobody can stop us!',
            patrolPoints: [
              { x: 1.8, z: -10.2 },
              { x: 8.2, z: -10.2 }
            ]
          }
        ],
        objectives: [
          '30 SECONDS! Hide behind cover every 3 seconds when Oma chi turns around!',
          'Shoot BOTH Oma chi and Opa Ruud at the water\'s edge (shoot explosive barrels for fast damage!)',
          'Jump in / press E to pull the cat out of the water before time expires!'
        ]
      };

    case 99:
      return {
        seed: 9999,
        difficulty: 0.97,
        layoutArchetype: 'opa_ruud_bomb_escape',
        twoAct: true,
        noGun: false,
        act2NoGun: true,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: true,
        spiderOma: false,
        scanInterval: null,
        spiderOnSpot: false,
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: 30,
        bombCountdown: 30,
        firstTryBonus: 0,
        arenaSize: { width: 70, depth: 80 },
        spawn: { x: 0, y: 0, z: 14, yaw: 0 },
        act2Spawn: { x: 0, y: 0, z: 2.2, yaw: 0 },
        theme: resolveTheme('backyard', false),
        lockedRoom: {
          xMin: -5.5,
          xMax: 5.5,
          zMin: -5.5,
          zMax: 5.5
        },
        bedPos: { x: -3.2, y: 0, z: -2.8 },
        screwdriverPos: { x: -2.9, y: 0.22, z: -2.2 },
        ventEntrancePos: { x: 5.3, y: 0.72, z: -3.35 },
        ventPath: [
          { x: 5.8, y: 0.72, z: -3.35 },
          { x: 12.0, y: 0.72, z: -3.35 },
          { x: 12.0, y: 0.72, z: -12.5 },
          { x: 18.5, y: 0.72, z: -12.5 },
          { x: 18.5, y: 0.72, z: -19.8 }
        ],
        escapeZone: { x: 18.5, y: 0, z: -21.8, radius: 4.2 },
        dialogue: {
          chaseLine: 'YOU RUINED EVERYTHING! IM GONNA FIND YOU!',
          lockLine: '30 seconds till.. BOOM!',
          grabScrewdriver: 'Got the Screwdriver! Hurry—unscrew the Air Vent cover!',
          ventOpened: 'Vent open! Crawl in and follow the glowing arrows!',
          escapeLine: 'KABOOM!! You escaped Opa Ruud\'s rigged house just in time!!'
        },
        walls: [
          // Locked room walls built explicitly around [-5.5..5.5] with a watertight 2.4m x 1.85m vent opening at (5.5, z=-3.35)
          { x: 0, y: 0, z: -5.5, w: 11.4, h: 4.0, d: 0.6, kind: 'house_wall' },
          { x: 0, y: 0, z: 5.5, w: 11.4, h: 4.0, d: 0.6, kind: 'house_wall' },
          { x: -5.5, y: 0, z: 0, w: 0.6, h: 4.0, d: 11.4, kind: 'house_wall' },
          { x: 5.5, y: 0, z: 1.8, w: 0.6, h: 4.0, d: 7.9, kind: 'house_wall' },
          { x: 5.5, y: 0, z: -5.15, w: 0.6, h: 4.0, d: 1.2, kind: 'house_wall' },
          { x: 5.5, y: 1.85, z: -3.35, w: 0.6, h: 2.15, d: 2.4, kind: 'house_wall' }
        ],
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'bed', x: -3.2, y: 0, z: -2.8 },
          { type: 'bomb_timer', x: 0, y: 1.6, z: -5.1 }
        ],
        trampolines: [
          { x: -12.0, y: 0, z: 14.0, power: 13.5 },
          { x: 12.0, y: 0, z: 14.0, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -10.5, y: 0, z: 7.5 },
          { x: 10.5, y: 0, z: 7.5 }
        ],
        distractionRadios: [
          { x: -14.0, y: 0, z: 0.0 }
        ],
        bonusCoins: [
          { x: -12.0, y: 4.2, z: 14.0, value: 100 },
          { x: 12.0, y: 4.2, z: 14.0, value: 100 },
          { x: 3.6, y: 1.1, z: 3.6, value: 100 },
          { x: -15.0, y: 1.2, z: -12.0, value: 100 }
        ],
        richProps: [
          { type: 'couch', x: -17.5, y: 0, z: 12.0, yaw: Math.PI / 2 },
          { type: 'tv_stand', x: 17.5, y: 0, z: 12.0, yaw: -Math.PI / 2 },
          { type: 'bookshelf', x: -17.5, y: 0, z: -4.0, yaw: Math.PI / 2 },
          { type: 'armchair', x: -15.5, y: 0, z: -16.0, yaw: 0.6 },
          { type: 'bookshelf', x: 0, y: 0, z: -18.5, yaw: 0 },
          { type: 'armchair', x: 16.5, y: 0, z: 17.5, yaw: -2.4 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'opa_ruud',
            role: 'opaRuud',
            x: 0,
            y: 0,
            z: -2,
            hp: 5,
            patrol: true,
            speed: 9.6,
            visionRange: 18.0,
            invincibleAct1: true,
            dialogue: 'YOU RUINED EVERYTHING! IM GONNA FIND YOU!'
          }
        ],
        objectives: [
          'ACT 1: Furious Opa Ruud is faster than ever and hunting you down!',
          'ACT 2 (30s): Search Opa Ruud\'s room to find a hidden Screwdriver!',
          'Unscrew the Air Vent cover, crawl through the 3D vents following the glowing arrows, and ESCAPE into the garden before BOOM!'
        ]
      };

    case 100: {
      // Pitch-dark Graveyard Finale! 26 solid cover tombstones + mausoleum pillars + far escape gate
      const tombstones = [
        // Row 1 (z = 20)
        { x: -9.5, y: 0, z: 20, w: 2.0, h: 2.4, d: 0.9, kind: 'tombstone' },
        { x: -3.2, y: 0, z: 20.5, w: 2.2, h: 2.6, d: 0.9, kind: 'tombstone' },
        { x: 4.0, y: 0, z: 19.5, w: 2.1, h: 2.5, d: 0.9, kind: 'tombstone' },
        { x: 10.5, y: 0, z: 20.5, w: 2.0, h: 2.4, d: 0.9, kind: 'tombstone' },
        // Row 2 (z = 12)
        { x: -13.0, y: 0, z: 12, w: 3.4, h: 3.4, d: 2.4, kind: 'crypt' },
        { x: -5.5, y: 0, z: 12.5, w: 2.3, h: 2.7, d: 1.0, kind: 'tombstone' },
        { x: 1.8, y: 0, z: 11.5, w: 2.2, h: 2.5, d: 0.9, kind: 'tombstone' },
        { x: 8.5, y: 0, z: 12.5, w: 2.3, h: 2.7, d: 1.0, kind: 'tombstone' },
        { x: 14.0, y: 0, z: 11.5, w: 3.2, h: 3.2, d: 2.2, kind: 'crypt' },
        // Row 3 (z = 4)
        { x: -10.0, y: 0, z: 4.0, w: 2.4, h: 2.8, d: 1.0, kind: 'tombstone' },
        { x: -2.0, y: 0, z: 3.5, w: 3.6, h: 3.5, d: 2.4, kind: 'crypt' },
        { x: 6.0, y: 0, z: 4.5, w: 2.3, h: 2.6, d: 1.0, kind: 'tombstone' },
        { x: 12.5, y: 0, z: 3.5, w: 2.2, h: 2.5, d: 1.0, kind: 'tombstone' },
        // Row 4 (z = -4)
        { x: -13.5, y: 0, z: -4.0, w: 2.2, h: 2.6, d: 1.0, kind: 'tombstone' },
        { x: -6.5, y: 0, z: -4.5, w: 2.5, h: 2.8, d: 1.0, kind: 'tombstone' },
        { x: 1.5, y: 0, z: -5.0, w: 2.4, h: 2.7, d: 1.0, kind: 'tombstone' },
        { x: 9.5, y: 0, z: -4.0, w: 3.4, h: 3.4, d: 2.4, kind: 'crypt' },
        // Row 5 (z = -12)
        { x: -10.5, y: 0, z: -12.5, w: 3.4, h: 3.4, d: 2.4, kind: 'crypt' },
        { x: -2.5, y: 0, z: -12.0, w: 2.4, h: 2.7, d: 1.0, kind: 'tombstone' },
        { x: 5.0, y: 0, z: -12.5, w: 2.3, h: 2.6, d: 1.0, kind: 'tombstone' },
        { x: 12.5, y: 0, z: -12.0, w: 2.2, h: 2.5, d: 1.0, kind: 'tombstone' },
        // Row 6 (z = -20)
        { x: -8.5, y: 0, z: -20.0, w: 2.4, h: 2.8, d: 1.0, kind: 'tombstone' },
        { x: -1.5, y: 0, z: -20.5, w: 2.5, h: 2.8, d: 1.0, kind: 'tombstone' },
        { x: 6.5, y: 0, z: -20.0, w: 2.4, h: 2.8, d: 1.0, kind: 'tombstone' },
        { x: 13.0, y: 0, z: -20.5, w: 2.2, h: 2.6, d: 1.0, kind: 'tombstone' }
      ];

      return {
        seed: 10000,
        difficulty: 1.0,
        layoutArchetype: 'graveyard_finale',
        noGun: true,
        nightMode: true,
        horrorMode: true,
        hasOpaRuud: false,
        spiderOma: true,
        scanInterval: null,
        spiderOnSpot: false,
        creepySmile: true,
        redGlowAura: true,
        whiteLightFinale: false,
        victoryText: 'You escaped the graveyard! One final showdown awaits in the kitchen...',
        elevatedPlayer: false,
        movingTarget: true,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 62, depth: 88 },
        spawn: { x: 0, y: 0, z: 28.0, yaw: 0 },
        escapeGate: { x: 0, y: 0, z: -29.0, width: 5.0 },
        theme: resolveTheme('graveyard', true),
        walls: tombstones,
        platforms: [],
        ramps: [],
        crates: [],
        waterZones: [],
        props: [
          { type: 'dead_tree', x: -16, y: 0, z: 22 },
          { type: 'dead_tree', x: 16, y: 0, z: 22 },
          { type: 'dead_tree', x: -17, y: 0, z: 0 },
          { type: 'dead_tree', x: 17, y: 0, z: 0 },
          { type: 'dead_tree', x: -16, y: 0, z: -22 },
          { type: 'dead_tree', x: 16, y: 0, z: -22 },
          { type: 'iron_gate', x: 0, y: 0, z: -29.0 },
          { type: 'dim_lantern', x: -3.2, y: 0, z: -28.2 },
          { type: 'dim_lantern', x: 3.2, y: 0, z: -28.2 }
        ],
        trampolines: [
          { x: -16.5, y: 0, z: 16.0, power: 13.5 },
          { x: 16.5, y: 0, z: -8.0, power: 13.5 }
        ],
        explosiveBarrels: [
          { x: -15.0, y: 0, z: 0.0 },
          { x: 15.0, y: 0, z: 0.0 }
        ],
        distractionRadios: [
          { x: -16.5, y: 0, z: 8.0 },
          { x: 16.5, y: 0, z: -16.0 }
        ],
        bonusCoins: [
          { x: -16.5, y: 4.2, z: 16.0, value: 100 },
          { x: 0, y: 1.2, z: 16.0, value: 100 },
          { x: 0, y: 1.2, z: 0.0, value: 100 },
          { x: 16.5, y: 4.2, z: -8.0, value: 100 },
          { x: 0, y: 1.2, z: -24.5, value: 100 }
        ],
        richProps: [
          { type: 'fountain', x: -16.5, y: 0, z: 26.5, yaw: 0 },
          { type: 'fountain', x: 16.5, y: 0, z: 26.5, yaw: 0 },
          { type: 'streetlight', x: -18.0, y: 0, z: 19.5, yaw: Math.PI / 2 },
          { type: 'streetlight', x: 18.0, y: 0, z: 19.5, yaw: -Math.PI / 2 },
          { type: 'streetlight', x: -18.0, y: 0, z: -4.0, yaw: Math.PI / 2 },
          { type: 'streetlight', x: 18.0, y: 0, z: -4.0, yaw: -Math.PI / 2 },
          { type: 'bench', x: -17.5, y: 0, z: -25.5, yaw: Math.PI / 2 },
          { type: 'bench', x: 17.5, y: 0, z: -25.5, yaw: -Math.PI / 2 },
          { type: 'gnome', x: -6.5, y: 0, z: -26.5, yaw: 0.4 },
          { type: 'gnome', x: 6.5, y: 0, z: -26.5, yaw: -0.4 }
        ],
        miniSpiders: [
          {
            x: -14.5,
            z: 16.5,
            speed: 3.5,
            patrolPoints: [
              { x: -14.5, z: 16.5 },
              { x: -3.5, z: 16.5 }
            ]
          },
          {
            x: 14.5,
            z: 8.0,
            speed: 3.7,
            patrolPoints: [
              { x: 14.5, z: 8.0 },
              { x: 4.5, z: 8.0 }
            ]
          },
          {
            x: -14.5,
            z: -8.2,
            speed: 3.9,
            patrolPoints: [
              { x: -14.5, z: -8.2 },
              { x: -3.5, z: -8.2 }
            ]
          },
          {
            x: 14.5,
            z: -16.2,
            speed: 4.1,
            patrolPoints: [
              { x: 14.5, z: -16.2 },
              { x: 3.0, z: -16.2 }
            ]
          }
        ],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -1.0,
            hp: 6,
            patrol: true,
            speed: 5.2,
            spider: true,
            creepySmile: true,
            redGlowAura: true,
            faceTexture: 'assets/omachi-creepy.png',
            visionRange: 16.5,
            dialogue: 'Hehehehehe... I CAN HEAR YOUR FOOTSTEPS!!',
            patrolPoints: [
              { x: -11.5, z: 15.5 },
              { x: 11.5, z: 15.5 },
              { x: 11.5, z: 7.5 },
              { x: -11.5, z: 7.5 },
              { x: -11.5, z: -8.0 },
              { x: 11.5, z: -8.0 },
              { x: 8.5, z: -16.5 },
              { x: -8.5, z: -16.5 }
            ]
          }
        ],
        objectives: [
          'You have NO GUN! Stay crouched and hide behind tombstones from Spider Oma chi & her 4 Mini Spiders!',
          'Use Distraction Radios (E) to lure red-lit Spider Oma chi away from your lane!',
          'Reach the Iron Escape Gate at the far end to escape into the white light!'
        ]
      };
    }

    case 101: {
      // THE TRUE FINAL LEVEL: PUT OMA CHI IN THE OVEN!
      return {
        noGun: false,
        nightMode: false,
        horrorMode: false,
        hasOpaRuud: false,
        spiderOma: false,
        whiteLightFinale: true,
        scanInterval: 3.0,
        spiderOnSpot: true,
        timeLimit: null,
        firstTryBonus: 0,
        arenaSize: { width: 52, depth: 56 },
        spawn: { x: 0, y: 0, z: 22.0, yaw: 0 },
        theme: resolveTheme('house', false),
        ovenPos: { x: 0, y: 0, z: -21.0 },
        walls: [
          // Giant Kitchen Island & Counters for cover
          { x: 0, y: 0, z: 4.0, w: 8.5, h: 1.5, d: 2.8, kind: 'kitchen_counter' },
          { x: -13.0, y: 0, z: -3.0, w: 5.0, h: 2.6, d: 1.8, kind: 'house_wall' },
          { x: 13.0, y: 0, z: -3.0, w: 5.0, h: 2.6, d: 1.8, kind: 'house_wall' },
          { x: -10.5, y: 0, z: 12.0, w: 4.5, h: 2.4, d: 1.4, kind: 'house_wall' },
          { x: 10.5, y: 0, z: 12.0, w: 4.5, h: 2.4, d: 1.4, kind: 'house_wall' },
          { x: -9.5, y: 0, z: -12.5, w: 4.2, h: 2.4, d: 1.4, kind: 'house_wall' },
          { x: 9.5, y: 0, z: -12.5, w: 4.2, h: 2.4, d: 1.4, kind: 'house_wall' }
        ],
        platforms: [],
        ramps: [],
        crates: [
          { x: -18.0, y: 0, z: 4.0, w: 2.0, h: 1.4, d: 2.0 },
          { x: 18.0, y: 0, z: 4.0, w: 2.0, h: 1.4, d: 2.0 }
        ],
        waterZones: [],
        props: [],
        trampolines: [
          { x: -18.0, y: 0, z: 14.0, power: 14.0 },
          { x: 18.0, y: 0, z: 14.0, power: 14.0 }
        ],
        explosiveBarrels: [
          { x: -7.0, y: 0, z: -4.0 },
          { x: 7.0, y: 0, z: -4.0 }
        ],
        distractionRadios: [
          { x: -14.0, y: 0, z: -12.0 }
        ],
        bonusCoins: [
          { x: 0, y: 2.2, z: 4.0, value: 250 },
          { x: -18.0, y: 4.5, z: 14.0, value: 250 },
          { x: 18.0, y: 4.5, z: 14.0, value: 250 }
        ],
        richProps: [
          { type: 'bookshelf', x: -22.0, y: 0, z: -14.0, yaw: Math.PI / 2 },
          { type: 'bookshelf', x: 22.0, y: 0, z: -14.0, yaw: -Math.PI / 2 },
          { type: 'couch', x: -20.0, y: 0, z: 18.0, yaw: Math.PI / 3 },
          { type: 'armchair', x: 20.0, y: 0, z: 18.0, yaw: -Math.PI / 3 }
        ],
        miniSpiders: [],
        targets: [
          {
            id: 'oma_chi',
            role: 'omaChi',
            x: 0,
            y: 0,
            z: -8.0,
            hp: 10,
            patrol: true,
            speed: 5.4,
            visionRange: 17.0,
            dialogue: "YOU'LL NEVER PUT ME IN THE OVEN!! HEHEHEHE!!",
            patrolPoints: [
              { x: -11.0, z: -8.0 },
              { x: 11.0, z: -8.0 },
              { x: 11.0, z: 9.0 },
              { x: -11.0, z: 9.0 }
            ]
          }
        ],
        objectives: [
          '1. Shoot Oma chi until she gets dizzy and stunned!',
          '2. Run up to stunned Oma chi and press [E] (or Controller X) to PICK HER UP!',
          '3. Carry Oma chi to the GIANT OVEN at the north wall and press [E] to SHOVE HER IN!'
        ]
      };
    }

    default:
      return null;
  }
}

export function getLevelConfig(levelNum) {
  const n = clamp(Math.floor(Number(levelNum) || 1), 1, TOTAL_LEVELS);
  const meta = ALL_LEVEL_META[n - 1];

  const story = buildStoryLevelConfig(n);
  if (story) {
    return {
      ...meta,
      ...story,
      number: n,
      reward: getLevelReward(n)
    };
  }

  const row = CAMPAIGN_MAP[n];
  const [, , , biome, mode, , archetype, extra = {}] = row;
  const difficulty = clamp((n - 10) / 87, 0, 1);
  const built = buildProceduralArena(n, biome, mode, archetype, extra, difficulty);

  return {
    ...meta,
    ...built,
    ...(extra.isMiniGame ? { isMiniGame: true, miniGameType: extra.miniGameType, barberTarget: extra.barberTarget || 'omaChi' } : {}),
    number: n,
    reward: getLevelReward(n)
  };
}
