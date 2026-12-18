import { useState, useEffect } from 'react';
import { isWalletUnlockedFor, setWalletUnlocked } from '@/hooks/walletUnlockStore';

/**
 * État de déverrouillage du portefeuille (page Portefeuille).
 * Partagé avec le profil via walletUnlockStore : 15 minutes par onglet.
 */
export const useWalletPin = (userId) => {
    const [isUnlocked, setIsUnlocked] = useState(false);

    useEffect(() => {
        if (!userId) return undefined;
        const sync = () => setIsUnlocked(isWalletUnlockedFor(userId));
        sync();
        window.addEventListener('wallet_security_update', sync);
        return () => window.removeEventListener('wallet_security_update', sync);
    }, [userId]);

    const unlock = () => {
        if (!userId) return;
        setIsUnlocked(true);
        setWalletUnlocked(userId, true);
    };

    const lock = () => {
        if (!userId) return;
        setIsUnlocked(false);
        setWalletUnlocked(userId, false);
    };

    return { isUnlocked, unlock, lock };
};
