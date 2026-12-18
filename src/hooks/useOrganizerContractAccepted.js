import { useEffect } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { ORGANIZER_CONTRACT_VERSION } from '@/components/organizer/OrganizerContractModal';

// Le contrat organisateur se signe UNE fois par version : si l'utilisateur a
// déjà accepté la version en vigueur, on coche l'acceptation d'office au lieu
// de lui refaire signer le contrat à chaque événement publié.
export function useOrganizerContractAccepted(userId, setTermsAccepted) {
  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    supabase
      .from('user_contract_acceptances')
      .select('id')
      .eq('user_id', userId)
      .eq('contract_type', 'organizer')
      .eq('contract_version', ORGANIZER_CONTRACT_VERSION)
      .limit(1)
      .then(({ data, error }) => {
        if (alive && !error && data && data.length > 0) setTermsAccepted(true);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [userId, setTermsAccepted]);
}
