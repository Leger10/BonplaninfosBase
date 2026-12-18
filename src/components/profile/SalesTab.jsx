import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShoppingBag, Tag } from 'lucide-react';

// Onglet « Mes ventes » : ce que l'organisateur a vendu (billets, votes,
// tombola, stands) et ce que le vendeur a vendu avec ses codes promo.
// 1 pièce = 10 FCFA.
const RATE = 10;
const fmtDate = (d) => (d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const fcfa = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} FCFA`;
const TYPE_LABELS = {
  ticket: 'Billet', ticketing: 'Billet', ticket_purchase: 'Billet',
  vote: 'Vote', voting: 'Vote', raffle: 'Tombola', raffle_ticket: 'Tombola',
  stand: 'Stand', stand_rental: 'Stand', participation: 'Participation',
};
const typeLabel = (r) => TYPE_LABELS[r.earning_type] || TYPE_LABELS[r.transaction_type] || 'Vente';

const Row = ({ left, sub, right, rightSub }) => (
  <li className="flex items-start justify-between gap-3 p-3 rounded-lg border border-white/10 bg-white/5 text-sm">
    <div className="min-w-0">
      <p className="text-gray-100 font-medium break-words">{left}</p>
      {sub && <p className="text-gray-400 text-xs mt-0.5">{sub}</p>}
    </div>
    <div className="text-right shrink-0">
      <p className="font-bold text-green-400">{right}</p>
      {rightSub && <p className="text-gray-400 text-xs">{rightSub}</p>}
    </div>
  </li>
);

const SalesTab = ({ isOrganizer }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [orgSales, setOrgSales] = useState([]);
  const [vendorSales, setVendorSales] = useState([]);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const eventIds = new Set();
        let org = [];
        if (isOrganizer) {
          const { data } = await supabase
            .from('organizer_earnings')
            .select('id, event_id, transaction_type, earning_type, earnings_coins, net_amount, ticket_count, description, created_at')
            .eq('organizer_id', user.id)
            .order('created_at', { ascending: false })
            .limit(200);
          org = data || [];
          org.forEach((r) => r.event_id && eventIds.add(r.event_id));
        }

        let vend = [];
        const { data: codes } = await supabase
          .from('promo_codes')
          .select('id, code, event_id')
          .eq('influencer_id', user.id);
        if (codes?.length) {
          const byId = Object.fromEntries(codes.map((c) => [c.id, c]));
          const { data: uses } = await supabase
            .from('promo_code_usages')
            .select('id, promo_code_id, purchase_amount, discount_amount, commission_amount, used_at')
            .in('promo_code_id', codes.map((c) => c.id))
            .order('used_at', { ascending: false })
            .limit(200);
          vend = (uses || []).map((u) => ({ ...u, code: byId[u.promo_code_id] }));
          vend.forEach((u) => u.code?.event_id && eventIds.add(u.code.event_id));
        }

        let titles = {};
        if (eventIds.size) {
          const { data: evts } = await supabase.from('events').select('id, title').in('id', [...eventIds]);
          titles = Object.fromEntries((evts || []).map((e) => [e.id, e.title]));
        }
        if (!alive) return;
        setOrgSales(org.map((r) => ({ ...r, eventTitle: titles[r.event_id] })));
        setVendorSales(vend.map((u) => ({ ...u, eventTitle: titles[u.code?.event_id] })));
      } catch (e) {
        console.error('Ventes:', e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user, isOrganizer]);

  if (loading) {
    return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  const orgNet = (r) => Number(r.net_amount ?? r.earnings_coins) || 0;
  const orgTotal = orgSales.reduce((s, r) => s + orgNet(r), 0);
  const vendTotal = vendorSales.reduce((s, u) => s + (Number(u.commission_amount) || 0), 0);

  return (
    <div className="space-y-6">
      {isOrganizer && (
        <Card className="bg-gray-900/60 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-primary" /> Ventes de mes événements</CardTitle>
            <p className="text-sm text-gray-300">
              {orgSales.length} vente(s) · total net {orgTotal.toLocaleString('fr-FR')} pièces ({fcfa(orgTotal * RATE)})
            </p>
          </CardHeader>
          <CardContent>
            {orgSales.length === 0 ? (
              <p className="text-sm text-gray-400">Aucune vente pour le moment.</p>
            ) : (
              <ul className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
                {orgSales.map((r) => (
                  <Row
                    key={r.id}
                    left={`${typeLabel(r)}${r.ticket_count > 1 ? ` × ${r.ticket_count}` : ''} — ${r.eventTitle || 'Événement'}`}
                    sub={fmtDate(r.created_at)}
                    right={`+${orgNet(r).toLocaleString('fr-FR')} pièces`}
                    rightSub={fcfa(orgNet(r) * RATE)}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="bg-gray-900/60 border-white/10">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2"><Tag className="w-5 h-5 text-amber-400" /> Ventes avec mes codes vendeur</CardTitle>
          <p className="text-sm text-gray-300">
            {vendorSales.length} vente(s) · commissions {vendTotal.toLocaleString('fr-FR')} pièces ({fcfa(vendTotal * RATE)})
          </p>
        </CardHeader>
        <CardContent>
          {vendorSales.length === 0 ? (
            <p className="text-sm text-gray-400">Aucune vente avec tes codes pour le moment.</p>
          ) : (
            <ul className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
              {vendorSales.map((u) => (
                <Row
                  key={u.id}
                  left={`${u.code?.code || 'Code'} — ${u.eventTitle || 'Événement'}`}
                  sub={`${fmtDate(u.used_at)} · achat ${Number(u.purchase_amount || 0).toLocaleString('fr-FR')} pièces`}
                  right={`+${Number(u.commission_amount || 0).toLocaleString('fr-FR')} pièces`}
                  rightSub={fcfa((Number(u.commission_amount) || 0) * RATE)}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SalesTab;
