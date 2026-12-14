// conduct_raffle_draw : le gagnant doit être tiré au HASARD.
// Avant correction, le tirage prenait le premier ticket dans l'ordre de
// stockage : le même participant gagnait à chaque fois. On rejoue ici 30
// tirages d'un lot unique entre 3 participants (1 ticket chacun) : chacun
// doit gagner au moins une fois (probabilité d'échec à tort ≈ 1/66 000).
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
const prisma = new PrismaClient();
const API = 'http://127.0.0.1:8888/api';
const PASSWORD = 'Tmp!23456789';
const ROUNDS = 30;

async function post(path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = {}; }
  return { status: res.status, json };
}
let fails = 0;
const check = (label, got, want) => {
  const ok = String(got) === String(want);
  if (!ok) fails += 1;
  console.log(`${ok ? 'OK   ' : 'ECHEC'} ${label.padEnd(46)} attendu=${want} obtenu=${got}`);
};

const ids = [];
const raffleId = uuidv4();
const eventId = uuidv4();
const resetDraw = async () => {
  await prisma.raffle_draw_status.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_draw_sessions.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_draw_history.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_winners.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_tickets.updateMany({ where: { raffle_event_id: raffleId }, data: { rank: null } });
  await prisma.raffle_events.update({
    where: { id: raffleId },
    data: { is_drawn: false, is_draw_conducted: false, winner_user_id: null, winning_ticket_number: null },
  });
};
try {
  const stamp = Date.now();
  const emails = ['org', 'a', 'b', 'c'].map((k) => `tmp-fair-${k}-${stamp}@test.local`);
  for (const email of emails) {
    const r = await post('/auth/signup', { email, password: PASSWORD });
    ids.push(r.json?.data?.user?.id);
  }
  const [orgId, aId, bId, cId] = ids;

  await prisma.events.create({ data: { id: eventId, title: `TMP fair ${stamp}`, organizer_id: orgId, status: 'published', city: 'CI', event_start_at: new Date(Date.now() + 86400000) } });
  await prisma.raffle_events.create({
    data: {
      id: raffleId, event_id: eventId, organizer_id: orgId, base_price: 100, calculated_price_pi: 10,
      total_tickets: 100, tickets_sold: 3, max_tickets_per_user: 10, draw_date: new Date(Date.now() + 3600000),
      status: 'active', is_drawn: false, is_draw_conducted: false, is_postponed: false, auto_draw: false,
    },
  });
  await prisma.raffle_prizes.create({ data: { event_id: eventId, raffle_event_id: raffleId, rank: 1, description: 'TMP lot unique', value_fcfa: 10000 } });
  let num = 500001;
  for (const uid of [aId, bId, cId]) {
    await prisma.raffle_tickets.create({ data: { raffle_event_id: raffleId, user_id: uid, ticket_number: num++, purchase_price_pi: 10 } });
  }

  const tOrg = (await post('/auth/signin', { email: emails[0], password: PASSWORD })).json?.data?.session?.access_token;
  const wins = new Map([[aId, 0], [bId, 0], [cId, 0]]);
  for (let i = 0; i < ROUNDS; i++) {
    await resetDraw();
    const r = await post('/rpc', { name: 'conduct_raffle_draw', args: { p_raffle_event_id: raffleId } }, tOrg);
    const w = r.json?.data?.winners?.[0]?.user_id;
    if (wins.has(w)) wins.set(w, wins.get(w) + 1);
  }
  const counts = [...wins.values()];
  console.log(`Repartition des victoires sur ${ROUNDS} tirages : A=${counts[0]} B=${counts[1]} C=${counts[2]}`);
  check('tirages comptabilises', counts.reduce((s, n) => s + n, 0), ROUNDS);
  check('chaque participant gagne au moins 1 fois', counts.every((n) => n > 0), true);

  console.log(fails === 0 ? '\nTOUT EST VERT' : `\n${fails} ECHEC(S)`);
} catch (e) {
  fails += 1;
  console.log('ERREUR:', String(e?.message || e).trim().slice(0, 600));
} finally {
  await resetDraw().catch(() => {});
  await prisma.raffle_tickets.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_prizes.deleteMany({ where: { raffle_event_id: raffleId } });
  await prisma.raffle_events.deleteMany({ where: { id: raffleId } });
  await prisma.events.deleteMany({ where: { id: eventId } });
  for (const id of ids.filter(Boolean)) {
    await prisma.notifications.deleteMany({ where: { user_id: id } });
    await prisma.profiles.deleteMany({ where: { id } });
    await prisma.auth_users.deleteMany({ where: { id } });
  }
  await prisma.$disconnect();
  process.exit(fails === 0 ? 0 : 1);
}
