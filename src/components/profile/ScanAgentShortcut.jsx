import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/customSupabaseClient';

// Accès direct à la page de scan (/verify-ticket), qui n'était dans aucun
// menu : un agent délégué ne savait pas où scanner. Affiché à l'organisateur
// (il scanne ses propres événements) et à tout compte délégué comme agent
// par un organisateur (list_scan_agents renvoie scans_for_organizers).
const ScanAgentShortcut = ({ isOrganizer }) => {
  const [isAgent, setIsAgent] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.rpc('list_scan_agents', {}).then(({ data, error }) => {
      if (!alive || error) return;
      setIsAgent((data?.scans_for_organizers || []).length > 0);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!isOrganizer && !isAgent) return null;

  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
      <p className="text-sm">
        {isAgent && !isOrganizer
          ? 'Tu es agent de contrôle : scanne les billets à l’entrée.'
          : 'Contrôle des entrées : scanne les billets de tes événements.'}
      </p>
      <Button asChild className="gradient-gold text-background hover:opacity-90 shrink-0">
        <Link to="/verify-ticket"><ScanLine className="w-4 h-4 mr-2" />Scanner les billets</Link>
      </Button>
    </div>
  );
};

export default ScanAgentShortcut;
