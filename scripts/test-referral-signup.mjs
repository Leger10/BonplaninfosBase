// Inscription avec code parrain : referred_by doit pointer vers le parrain
// (profil dont affiliate_code = code saisi) et son referral_count augmenter,
// y compris quand il valait NULL. Un code inconnu ne bloque pas l'inscription.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const API = 'http://127.0.0.1:8888/api';
const PASSWORD = 'Tmp!23456789';

async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
try {
  const stamp = Date.now();
  const signup = async (key, data) => {
    const r = await post('/auth/signup', { email: `tmp-ref-${key}-${stamp}@test.local`, password: PASSWORD, options: { data } });
    const id = r.json?.data?.user?.id;
    ids.push(id);
    return id;
  };

  const parrainId = await signup('parrain', { full_name: 'TMP Parrain' });
  const code = `BPTMP${String(stamp).slice(-6)}`;
  await prisma.profiles.update({ where: { id: parrainId }, data: { affiliate_code: code, referral_count: null } });

  // Code saisi en minuscules et avec espaces : doit être reconnu.
  const filleul1 = await signup('f1', { full_name: 'TMP Filleul 1', referral_code: `  ${code.toLowerCase()} ` });
  const f1 = await prisma.profiles.findUnique({ where: { id: filleul1 }, select: { referred_by: true } });
  check('filleul 1 : referred_by = parrain', f1?.referred_by, parrainId);
  let p = await prisma.profiles.findUnique({ where: { id: parrainId }, select: { referral_count: true } });
  check('parrain : referral_count NULL -> 1', p?.referral_count, 1);

  const filleul2 = await signup('f2', { full_name: 'TMP Filleul 2', referral_code: code });
  const f2 = await prisma.profiles.findUnique({ where: { id: filleul2 }, select: { referred_by: true } });
  check('filleul 2 : referred_by = parrain', f2?.referred_by, parrainId);
  p = await prisma.profiles.findUnique({ where: { id: parrainId }, select: { referral_count: true } });
  check('parrain : referral_count = 2', p?.referral_count, 2);

  const inconnu = await signup('f3', { full_name: 'TMP Filleul 3', referral_code: 'CODE-INEXISTANT' });
  check('code inconnu : inscription reussie', !!inconnu, true);
  const f3 = await prisma.profiles.findUnique({ where: { id: inconnu }, select: { referred_by: true } });
  check('code inconnu : referred_by vide', f3?.referred_by ?? null, null);

  const sans = await signup('f4', { full_name: 'TMP Sans code' });
  const f4 = await prisma.profiles.findUnique({ where: { id: sans }, select: { referred_by: true } });
  check('sans code : referred_by vide', f4?.referred_by ?? null, null);
  p = await prisma.profiles.findUnique({ where: { id: parrainId }, select: { referral_count: true } });
  check('parrain : compteur inchange (2)', p?.referral_count, 2);

  console.log(fails === 0 ? '\nTOUT EST VERT' : `\n${fails} ECHEC(S)`);
} catch (e) {
  fails += 1;
  console.log('ERREUR:', String(e?.message || e).trim().slice(0, 600));
} finally {
  for (const id of ids.filter(Boolean)) {
    await prisma.notifications.deleteMany({ where: { user_id: id } });
    await prisma.profiles.deleteMany({ where: { id } });
    await prisma.auth_users.deleteMany({ where: { id } });
  }
  await prisma.$disconnect();
  process.exit(fails === 0 ? 0 : 1);
}
