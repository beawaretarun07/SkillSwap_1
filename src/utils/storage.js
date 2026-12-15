const STORAGE_KEY = 'skillswap_app_state_v1';

export function loadAppState(createSeedFn) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createSeedFn();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.transactions)
    ) {
      const initial = createSeedFn();
      saveAppState(initial);
      return initial;
    }
    return parsed;
  } catch (err) {
    console.error('Failed to read SkillSwap state from LocalStorage:', err);
    const initial = createSeedFn();
    return initial;
  }
}

export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save SkillSwap state to LocalStorage:', err);
  }
}

export function clearAppState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear SkillSwap state from LocalStorage:', err);
  }
}
