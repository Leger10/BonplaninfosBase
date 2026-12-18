// Déverrouillage du portefeuille partagé par tout le site.
//
// Avant, le profil (useWalletSecurity) et la page Portefeuille (useWalletPin)
// gardaient chacun leur propre clé : déverrouiller l'un laissait l'autre
// verrouillé, et l'utilisateur devait retaper son PIN en passant de l'un à
// l'autre. Une seule clé, valable 15 minutes pour l'onglet du navigateur.
const TTL_MS = 15 * 60 * 1000;
const key = (userId) => `walletPinUnlocked_${userId}`;
const LEGACY = (userId) => `wallet_unlocked_${userId}`;

export function isWalletUnlockedFor(userId) {
  if (!userId) return false;
  try {
    const raw = sessionStorage.getItem(key(userId));
    if (raw) {
      const { timestamp } = JSON.parse(raw);
      if (Date.now() - Number(timestamp) < TTL_MS) return true;
      sessionStorage.removeItem(key(userId));
    }
    // Ancienne clé du profil : on la convertit une fois.
    if (sessionStorage.getItem(LEGACY(userId)) === 'true') {
      sessionStorage.removeItem(LEGACY(userId));
      setWalletUnlocked(userId, true);
      return true;
    }
  } catch {
    sessionStorage.removeItem(key(userId));
  }
  return false;
}

export function setWalletUnlocked(userId, unlocked) {
  if (!userId) return;
  if (unlocked) sessionStorage.setItem(key(userId), JSON.stringify({ timestamp: Date.now() }));
  else {
    sessionStorage.removeItem(key(userId));
    sessionStorage.removeItem(LEGACY(userId));
  }
  window.dispatchEvent(new Event('wallet_security_update'));
}
