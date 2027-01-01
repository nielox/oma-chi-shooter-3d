// Persistent game progress via localStorage

const STORAGE_KEY = 'oma_chi_shooter_save_v1';

export function getDefaultSave() {
  return {
    coins: 0,
    totalCoinsEarned: 0,
    highestUnlocked: 1,
    completedLevels: [],
    ownedGuns: ['shotgun'],
    equippedGun: 'shotgun',
    ownedOutfits: ['default'],
    equippedOutfit: 'default',
    ownedCharacters: ['default'],
    equippedCharacter: 'default',
    ownedPets: [],
    equippedPet: null,
    omaChiGunAdsWatched: 0,
    unlockAllMode: false,
    sensitivity: 1.0,
    volume: 0.75,
    customFaceDataUrl: null,
    level7BonusClaimed: false
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    const def = getDefaultSave();
    const merged = { ...def, ...parsed };
    if (!Array.isArray(merged.ownedGuns) || !merged.ownedGuns.includes('shotgun')) {
      merged.ownedGuns = ['shotgun', ...(merged.ownedGuns || [])];
    }
    if (!Array.isArray(merged.ownedOutfits) || !merged.ownedOutfits.includes('default')) {
      merged.ownedOutfits = ['default', ...(merged.ownedOutfits || [])];
    }
    if (!Array.isArray(merged.ownedCharacters) || !merged.ownedCharacters.includes('default')) {
      merged.ownedCharacters = ['default', ...(merged.ownedCharacters || [])];
    }
    if (!merged.equippedCharacter) merged.equippedCharacter = 'default';
    if (!Array.isArray(merged.ownedPets)) merged.ownedPets = [];
    if (merged.equippedPet === undefined) merged.equippedPet = null;
    if (typeof merged.omaChiGunAdsWatched !== 'number') merged.omaChiGunAdsWatched = 0;
    if (!Array.isArray(merged.completedLevels)) {
      merged.completedLevels = [];
    }
    return merged;
  } catch (e) {
    console.warn('Could not load save, resetting to defaults:', e);
    return getDefaultSave();
  }
}

export function persistSave(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not persist save:', e);
  }
}

export function resetSave() {
  const fresh = getDefaultSave();
  persistSave(fresh);
  return fresh;
}
