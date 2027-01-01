// Shared constants and catalog data for Oma Chi Shooter 3D

export const TOTAL_LEVELS = 101;

export function getLevelReward(levelNumber) {
  // Level 1 = 1000, Level 2 = 1500, Level 3 = 2000, ... Level 100 = 50500
  return 1000 + (Math.max(1, levelNumber) - 1) * 500;
}

export const GUNS = [
  {
    id: 'shotgun',
    name: 'Shotgun',
    price: 0,
    key: '1',
    icon: '🔫',
    color: '#9ca3af',
    accent: '#92400e',
    cooldown: 0.55,
    description: 'Classic pump-action shotgun. Reliable knockback blast to stop Oma chi and Opa Ruud.'
  },
  {
    id: 'explosion',
    name: 'Explosion Gun',
    price: 5000,
    key: '2',
    icon: '💥',
    color: '#ef4444',
    accent: '#f97316',
    cooldown: 0.75,
    description: 'Shoot Oma chi and she EXPLODES in a huge cartoon fireball and shockwave!'
  },
  {
    id: 'ak47',
    name: 'AK-47',
    price: 8000,
    key: '3',
    icon: '🔥',
    color: '#b45309',
    accent: '#f59e0b',
    cooldown: 0.13,
    autoFire: true,
    description: 'Rapid-fire full-auto AK-47 assault rifle! Hold click to spray hot tracers with curved banana mag!'
  },
  {
    id: 'confetti',
    name: 'Confetti Gun',
    price: 15000,
    key: '4',
    icon: '🎉',
    color: '#ec4899',
    accent: '#facc15',
    cooldown: 0.7,
    description: 'Shoot her and she bursts with colorful confetti while a birthday song plays!'
  },
  {
    id: 'show_yourself',
    name: 'Show-ur-self Gun',
    price: 20000,
    key: '5',
    icon: '🕷️',
    color: '#7c3aed',
    accent: '#dc2626',
    cooldown: 0.8,
    description: 'Exposes her true form — shoot her and she instantly grows creepy spider legs!'
  },
  {
    id: 'gele_mannetje',
    name: 'Gele Mannetje Gun',
    price: 25000,
    key: '6',
    icon: '💛',
    color: '#facc15',
    accent: '#ffffff',
    cooldown: 0.68,
    description: 'A yellow squishy toy guy that blasts white squishy filling while shouting: GELE MANNETJE! GELE MANNETJE!'
  },
  {
    id: 'cat_revenge',
    name: 'Cat Revenge Gun',
    price: 50000,
    key: '7',
    icon: '🐱',
    color: '#f59e0b',
    accent: '#06b6d4',
    cooldown: 0.95,
    description: 'Summons angry cats to scratch Oma chi and throw her straight into a river!'
  },
  {
    id: 'oma_chi_gun',
    name: 'Oma Chi Gun',
    price: 0,
    freeViaAds: true,
    adsRequired: 10,
    key: '8',
    icon: '🕸️',
    color: '#a855f7',
    accent: '#ef4444',
    cooldown: 0.78,
    description: 'FREE via """ads"""! Watch the ad 10 times (no skipping!) to unlock! Shoots creepy 3D spiders while chanting Oma chi!'
  }
];

export const GUN_MAP = Object.fromEntries(GUNS.map(g => [g.id, g]));

export const OUTFITS = [
  {
    id: 'default',
    name: 'Classic Oma chi',
    price: 0,
    icon: '👒',
    accent: '#ec4899',
    description: 'Her signature pink & purple visor, pearl earrings, and peach scarf.'
  },
  {
    id: 'bunny_pj',
    name: 'Bunny PJ',
    price: 500,
    icon: '🐰',
    accent: '#f9a8d4',
    description: 'Fluffy pastel pink bunny onesie pajamas with floppy ears and cotton tail.'
  },
  {
    id: 'swim_suit',
    name: 'Swim Suit',
    price: 1000,
    icon: '🏖️',
    accent: '#38bdf8',
    description: 'Tropical striped swimsuit with pool floatie ring and summer shades.'
  },
  {
    id: 'spider_suit',
    name: 'Spider Suit',
    price: 5000,
    icon: '🕸️',
    accent: '#991b1b',
    description: 'Spooky black & crimson web suit with decorative spider legs on her back.'
  },
  {
    id: 'pigeon_miner',
    name: 'Pigeon Miner 3D',
    price: 6000,
    icon: '⛏️',
    accent: '#38bdf8',
    description: 'Feathered Pigeon Miner 3D costume with flapping wings, yellow mining hard-hat, glowing headlamp & pickaxe!'
  },
  {
    id: 'fursuit',
    name: 'Fursuit',
    price: 7500,
    icon: '🦊',
    accent: '#06b6d4',
    description: 'Fluffy neon cyan & pink fox fursuit with huge plush ears, oversized paw-gloves, collar bell, and a wagging tail!'
  },
  {
    id: 'gamer_chi',
    name: 'Gamer Chi',
    price: 10000,
    icon: '🎮',
    accent: '#22d3ee',
    description: 'RGB neon hoodie, glowing cat-ear gaming headset, and pro-gamer shades!'
  }
];

export const OUTFIT_MAP = Object.fromEntries(OUTFITS.map(o => [o.id, o]));

export const CHARACTERS = [
  {
    id: 'default',
    name: 'Classic Player',
    price: 0,
    icon: '🧑',
    accent: '#10b981',
    description: 'Your trusty default adventurer ready to stop Oma chi & Opa Ruud.'
  },
  {
    id: 'pigeon',
    name: 'Pigeon',
    price: 40000,
    icon: '🐦',
    accent: '#38bdf8',
    description: 'The iconic Pigeon from Pigeon Miner 3D — complete with yellow mining hard-hat & headlamp!'
  },
  {
    id: 'protogen',
    name: 'Protogen',
    price: 60000,
    icon: '🤖',
    accent: '#22d3ee',
    description: 'Futuristic Protogen furry with glowing cyan LED visor face, fluffy fox ears & cyber armor!'
  },
  {
    id: 'molly',
    name: 'Molly',
    price: 80000,
    icon: '🐱',
    accent: '#f97316',
    description: 'Adorable Calico cat with orange, black & white fur patches and swift feline paws!'
  },
  {
    id: 'ozzy',
    name: 'Ozzy',
    price: 100000,
    icon: '🐶',
    accent: '#f59e0b',
    description: 'Good boy Ozzy — fluffy Golden Retriever with floppy ears and unstoppable tail wags!'
  },
  {
    id: 'pepper',
    name: 'Pepper',
    price: 100000,
    icon: '🐕',
    accent: '#92400e',
    description: 'Playful Pepper — curly chocolate-brown Australian Labradoodle!'
  },
  {
    id: 'chinese_dragon',
    name: 'Chinese Star Dragon',
    price: 1000000,
    icon: '🐉',
    accent: '#fef08a',
    canFly: true,
    description: 'Mythical Neon-White Chinese Dragon with glowing Star Aura! SPECIAL ABILITY: Double-tap SPACE (or Controller A/X) to FLY — double-tap again to land!'
  }
];

export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

export const PETS = [
  {
    id: 'cat',
    name: 'Cat',
    price: 5000,
    damage: 1.0,
    maxHp: 10,
    speed: 6.4,
    icon: '🐱',
    accent: '#f97316',
    description: 'Loyal house cat that walks beside you and scratches Oma chi for -1 HP per hit!'
  },
  {
    id: 'dog',
    name: 'Dog',
    price: 10000,
    damage: 1.0,
    maxHp: 10,
    speed: 6.8,
    icon: '🐶',
    accent: '#f59e0b',
    description: 'Brave pup companion that guards you and bites enemies for -1 HP per hit!'
  },
  {
    id: 'wolf',
    name: 'Wolf',
    price: 30000,
    damage: 1.5,
    maxHp: 10,
    speed: 7.5,
    icon: '🐺',
    accent: '#94a3b8',
    description: 'Fierce timber wolf pack-hunter dealing -1.5 HP per bite!'
  },
  {
    id: 'pigeon',
    name: 'Pigeon',
    price: 50000,
    damage: 2.0,
    maxHp: 10,
    speed: 8.2,
    icon: '🐦',
    accent: '#38bdf8',
    description: 'Fearless swooping battle pigeon pecking Oma chi for -2 HP per hit!'
  },
  {
    id: 'tiger',
    name: 'Tiger',
    price: 70000,
    damage: 2.5,
    maxHp: 10,
    speed: 8.4,
    icon: '🐯',
    accent: '#ea580c',
    description: 'Powerful striped jungle tiger slashing enemies for -2.5 HP per hit!'
  },
  {
    id: 'thunder_horse',
    name: 'Thunder Horse',
    price: 1000000,
    damage: 3.0,
    maxHp: 10,
    speed: 9.4,
    icon: '⚡',
    accent: '#38bdf8',
    description: 'Electric lightning steed charging with thunderbolts for -3 HP per hit!'
  },
  {
    id: 'phoenix',
    name: 'Phoenix',
    price: 1200000,
    damage: 3.5,
    maxHp: 10,
    speed: 9.8,
    icon: '🔥',
    accent: '#f97316',
    description: 'Blazing immortal firebird swooping with flames for -3.5 HP per hit!'
  },
  {
    id: 'star_dragon',
    name: 'Star Dragon',
    price: 2000000,
    damage: 5.0,
    maxHp: 10,
    speed: 10.6,
    icon: '🌟',
    accent: '#fef08a',
    description: 'Cosmic Neon-White Star Dragon! Unleashes starlight blasts for a massive -5 HP per hit!'
  }
];

export const PET_MAP = Object.fromEntries(PETS.map(p => [p.id, p]));

export const PLAYER_CONFIG = {
  eyeHeight: 1.65,
  crouchEyeHeight: 1.0,
  ventEyeHeight: 0.72,
  radius: 0.42,
  walkSpeed: 6.2,
  sprintSpeed: 9.0,
  crouchSpeed: 3.2,
  ventSpeed: 4.8,
  jumpVelocity: 11.6,
  gravity: 19.5
};

export const CHARACTER_NAMES = {
  omaChi: 'Oma chi',
  opaRuud: 'Opa Ruud',
  ozzy: 'Ozzy',
  pepper: 'Pepper',
  stork: 'Stork',
  cat: 'Cat',
  neighbor: 'Neighbor'
};
