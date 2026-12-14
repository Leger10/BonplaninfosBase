# AUDIT COMPLET BONPLANINFOS & PROGRAMME AUDIOVISUEL

*Date : 14/12/2026 · Méthode : lecture du code source (branche `claude/bonplaninfos-audit-complet-fe95d4`, identique à `main` au commit 24b7ba79). Aucun fichier existant modifié, aucune transaction, aucun vote, aucun tirage, aucune donnée de production touchée. Les clés et le numéro marchand ne sont pas reproduits.*

**Limite de l'audit :** le navigateur de l'audit n'était pas connecté au compte super admin, donc l'état de la production (données réelles, réglages de l'onglet Config, licences en vente) n'a pas pu être observé. Les conclusions reposent sur le code. Celles qui dépendent des données de production sont marquées **« à vérifier en prod »**.

---

## PARTIE A — RAPPORT TECHNIQUE

### A1. Architecture

| Couche | Technologie | Fichiers clés |
|---|---|---|
| Front | React + Vite, Tailwind, Radix UI, i18n (FR), PWA installable | `src/App.jsx` (≈60 routes), `src/pages/*`, `src/components/*` |
| Serveur | Express (Node) qui **émule l'API Supabase** (requêtes, auth, stockage, RPC) | `server/index.mjs`, `server/rpc.mjs` (4 400 lignes, ≈90 fonctions métier), `server/auth.mjs`, `server/queryPolicy.mjs`, `server/rpcPolicy.mjs` |
| Base | MySQL via Prisma, **190 tables** | `prisma/schema.prisma` |
| Fonctions | Fonctions « Netlify » servies localement : paiement USSD, vote gratuit, webhooks MoneyFusion, aperçus OG | `netlify/functions/*.cjs` |
| Notifications | Push web (Firebase / VAPID) + planificateur | `server/push*.mjs` |

**Modèle économique central : la « pièce » (π).** 1 pièce = 10 FCFA (réglable : `app_settings.coin_to_fcfa_rate`). Avec son compte, on recharge des pièces puis on les dépense (billets, votes, stands, tombolas, boost). Sans compte, ou au choix, on paie directement par **Mobile Money USSD** avec une capture d'écran, validée ensuite par un administrateur.

**Flux de l'argent :** achat → gain organisateur « en attente » (`organizer_earnings`) → l'organisateur **transfère** ses gains vers le disponible. Des frais plateforme de 5 % par défaut sont retenus à ce moment (`app_settings.platform_fee_percentage`). Il fait ensuite une **demande de retrait** : minimum 50 pièces par défaut, frais de retrait de 5 % par défaut. La demande est traitée par un **secrétaire ou le super admin** (`server/rpc.mjs : transfer_pending_earnings_to_available, request_organizer_withdrawal, process_organizer_withdrawal`).

### A2. Rôles réellement présents (`profiles.user_type`)

| Rôle | Comment on l'obtient | Périmètre |
|---|---|---|
| **Visiteur** (non connecté) | — | Consulter, voter gratuitement, acheter billets / tickets / stands **par USSD** |
| **Utilisateur** (`user`) | Inscription | Tout le visiteur + pièces, achats en pièces, codes influenceur, coupons, parrainage, **création d'événements** (aucune restriction de rôle dans les pages de création, seulement l'acceptation du contrat organisateur) |
| **Organisateur** (`organizer`) | Choisi à l'inscription, ou de fait dès qu'on crée un événement | Gestion de ses événements, scan, agents de scan, gains, retraits |
| **Influenceur / vendeur** | **Pas un rôle** : tout connecté qui n'est pas l'organisateur de l'événement peut générer son code sur un événement où l'organisateur a activé les codes promo | Codes, commissions, retraits |
| **Agent de scan** | Délégation par l'organisateur (par email) | Scanner les billets de cet organisateur uniquement |
| **Exposant** | Pas un rôle : tout acheteur de stand | Réservations |
| **Partenaire d'affaires** | Tout utilisateur qui parraine des organisateurs (`referred_by`) | Commission sur les frais de ses filleuls (taux 0 % par défaut) |
| **Admin pays** (`admin`) | Achat d'une **licence partenaire** par USSD, validation et nomination par le super admin, contrat signé et téléversé | Tableau de bord de zone, salaire, validations |
| **Secrétaire** (`secretary`) | Nommé·e par un administrateur | Validation des paiements USSD, crédits, retraits, modération, remboursements |
| **Super admin** (`super_admin`) | — | Tout, dont les rôles, la configuration, les remises à zéro et la correction des votes |

Droits des fonctions serveur : `server/rpcPolicy.mjs`. Toute fonction exige une session, sauf `track_event_view` et `validate_promo_code_simple`.

### A3. Inventaire CRUD par module

| Module | Créer | Lire | Modifier | Supprimer | Stockage / backend |
|---|---|---|---|---|---|
| Comptes | Visiteur (inscription) ; super admin (`/api/auth/admin/create-user`) | Soi ; admins | Soi (profil, mot de passe) ; super admin (rôle) | Admin, secrétaire (`delete_user_securely`) | `auth_users`, `profiles` · `server/auth.mjs` |
| Événements (5 types) | Tout connecté (billetterie, vote, stand, tombola) ; **événement simple réservé aux admins / secrétaires** | Public | Organisateur, admins (`EventDetailPage`) | Organisateur, admins (`delete_event_completely`) ; purge automatique des événements de plus de 30 j (super admin) | `events`, `ticketing_events`, `stand_events`, `raffle_events` |
| Types de billets | Organisateur à la création | Public | Organisateur | Organisateur | `ticket_types` |
| Billets | Acheteur (`purchase_tickets_v2`) ou USSD (`ussd-payment` action submit) | Propriétaire ; organisateur ; agents (scan) | Scan (`verify_ticket_direct`) ; réinitialisation par l'organisateur seul (`reset_ticket`) | Rejet USSD (annulation) | `tickets` + miroir `event_tickets`, `ticket_verifications` |
| Codes promo | Utilisateur sur l'événement (`PromoCodeGenerator`) | Influenceur ; organisateur (stats) | Influenceur (activer / désactiver) | — | `promo_codes`, `event_promo_config`, `promo_code_usages` |
| Candidats / votes | Organisateur (candidats) ; tout le monde (votes) | Public (classement) | Organisateur (candidats) ; **correction des voix : super admin seul** | Organisateur | `candidates`, `user_votes`, `event_settings` |
| Stands | Organisateur (types de stand) ; exposant (réservation `rent_stand`) | Public ; organisateur | Organisateur | Rejet USSD | `stand_types`, `stand_rentals` |
| Tombolas | Organisateur (lots, règles) ; acheteur (tickets) | Public | Organisateur | — | `raffle_events`, `raffle_prizes`, `raffle_tickets`, `raffle_winners` |
| Pièces / paiements | USSD submit (tous) ; crédit manuel par les admins | Soi ; admins | Validation / rejet : admins, secrétaires ; licences : super admin | Annulation de crédit (`reverse_credit`) | `payments`, `transactions`, `profiles.coin_balance` |
| Coupons de recharge | Utilisateur (`/coupons`) | Soi | Activer / désactiver | — | `coupons`, `coupon_usages` |
| Retraits | Organisateur / influenceur | Soi ; admins | Secrétaire, super admin (traiter) ; escalade | — | `organizer_withdrawal_requests` |
| Licences partenaires | Packs : super admin ; achat : utilisateur (USSD) | Soi ; super admin | Super admin (validation, nomination) | — | `partner_license_packs`, `user_partner_licenses`, `partners` |
| Contenus plateforme | Annonces, popups, vidéos du jour, badges, lieux, promotions : admins | Public | Admins | Admins | `announcements`, `welcome_popups`, `mandatory_videos`, `partner_badges`, `locations` |

### A4. Paiements réellement intégrés

| Moyen | État | Détail |
|---|---|---|
| **Pièces** (solde interne) | ✅ Fonctionnel | Débit atomique pour les billets et les votes (`purchase_tickets_v2`, `cast_contest_votes`) |
| **USSD Mobile Money** (code marchand `*144*10*…#`) | ✅ Fonctionnel, **validation manuelle** | Le client compose le code, téléverse la capture du dépôt et donne son numéro. Statut « en attente ». Un admin ou secrétaire valide : billets activés, voix comptées, gains crédités. S'il rejette : annulation et contre-passation. Bouton de relance WhatsApp en cas d'abandon (`USSDPaymentModal.jsx`, `ussd-payment.cjs`) |
| MoneyFusion | ⚠️ Ancien | Liens de paiement figés dans `CoinPacksPage` (route `/coin-packs`, marquée « ancien ») ; webhooks présents ; `process_moneyfusion_success` **non implémenté**. La route principale `/packs` passe par l'USSD |
| Remboursements | Partiel | Rejet USSD = remboursement ou annulation ; `refundService.js` et `SecretaryRefundModal` côté secrétariat. Aucun parcours de remboursement à l'initiative du client |
| Paiement en échec ou abandonné | Pas de rappel automatique d'opérateur | Statut `pending` jusqu'à la décision d'un admin, plus une relance WhatsApp manuelle |

### A5. Points techniques précis (justificatifs)

- **Scan / entrées-sorties** (`server/rpc.mjs : verify_ticket_direct` ; UI `TicketScannerDialog.jsx`, `VerifyTicketPage.jsx`, caméra `QrScanner.jsx`) : voir la partie B5.
- **Agents de scan** : `add_scan_agent`, `remove_scan_agent`, `list_scan_agents` ; UI Profil → onglet « Scanners » (`ScanAgentsManager.jsx`). Une délégation vaut pour **tous les événements** de l'organisateur.
- **Journal des scans** : `ticket_verifications` (qui a scanné, quand, résultat).
- **Codes promo** : remise (fixe ou %) **supportée par l'organisateur** ; commission influenceur = % du **prix de base**, versée **sans frais plateforme** (`creditPromoCommissionOnce`).
- **Salaire admin pays** : CA plateforme du mois de la zone × taux de la licence × score personnel (`computeAdminZoneRevenue`, `resolveAdminLicense`, `AdminSalaryDashboard.jsx`).
- **Vidéo du jour** : l'utilisateur gagne des pièces (`reward_coins`) en regardant la vidéo imposée (`complete_mandatory_video`).
- **Boost** : mise en avant payée en pièces, selon une durée (`BoostPage.jsx`, `promotion_packs`).
- **Coupons de recharge** : 2 % des recharges des amis (`credit_coupon_earnings`).

### A6. État des fonctionnalités (classement demandé)

| Catégorie | Fonctionnalités |
|---|---|
| **1. Fonctionnelle (vérifiée dans le code)** | Inscription / connexion, profil, création des 4 types d'événements, billetterie multi-catégories et multi-jours, achat en pièces, achat USSD avec ou sans compte, codes influenceur + commission, Mes billets + PDF + QR, scan entrée / sortie / réentrée, agents de scan, votes gratuits (sans compte) et payants, limites par personne et par téléphone, stands (stand / hébergement / glamping / camping), achat de tickets de tombola, tirage aléatoire (corrigé le 14/12), parrainage (enregistrement du filleul), transfert des gains et retraits, licences partenaires, salaire admin, validations USSD, coupons 2 %, vidéo du jour récompensée, boost, notifications push, export Excel / PDF du classement |
| **2. Partiellement fonctionnelle** | **Bonus de parrainage** (filleul enregistré depuis le 14/12, mais aucun versement des 200 / 100 FCFA affichés) ; remboursements ; réservations de stand et tickets de tombola **non atomiques** (risque de double débit en cas d'achats simultanés) ; réentrée **illimitée et non paramétrable** |
| **3. Visible mais non opérationnelle** | Portefeuille `/wallet` : historique « bientôt disponible » et toast « fonctionnalité pas encore implémentée » |
| **4. Côté serveur, sans interface** | `event_settings.voting_enabled` (aucun interrupteur) ; correction manuelle des voix (super admin, par appel serveur) ; `get_promo_code_stats` |
| **5. Configuration externe requise** | Notifications push (Firebase / VAPID), email des billets (`supabase/functions/send-ticket-email`, **raccordé nulle part**), image QR du marchand USSD (`VITE_USSD_QR_IMAGE_URL`), taux commission partenaire d'affaires (**0 % par défaut = désactivé**), packs de licence (prix, durée, % de reversement) à saisir par le super admin |
| **6. Prévue, non développée** | Ajout d'une **vidéo** à un événement (seule l'image de couverture existe) ; **« Mot de passe oublié »** (aucun parcours ; renvoi d'email désactivé ; seule la réinitialisation par un admin existe) ; `submit_partner_verification`, `get_admin_salary_stats_full`, `process_moneyfusion_success` (marqués NOT_IMPLEMENTED) |
| **7. Abandonnée / héritée** | `/coin-packs` (MoneyFusion), tables en double (`stand_bookings` / `stand_reservations` / `stand_rentals`, `licenses` / `partner_licenses`, etc.) |

---

## PARTIE B — RAPPORT FONCTIONNEL (parcours)

### B1. Compte
1. **Créer un compte** (`/auth`) : nom, pays, ville, téléphone, **rôle (Utilisateur ou Organisateur)**, email, mot de passe, code parrain (facultatif). La connexion est immédiate, sans email de confirmation.
2. **Se connecter** : email et mot de passe. Il n'y a pas de connexion Google active dans le serveur actuel.
3. **Mot de passe oublié** : ❌ non disponible. Il faut passer par le support ou un admin (`admin_reset_password`). Le **PIN du portefeuille**, lui, a un parcours de demande de réinitialisation.
4. **Profil** : Paramètres → profil, sécurité (changer le mot de passe), notifications, préférences (rayon des événements proches), langue.
5. **Profil → onglets** : Mes événements · Créateur · Mes billets · Transactions · Parrainage · Retraits · Scanners.
6. **Sans inscription** : parcourir, rechercher, voir les événements proches, voter gratuitement, acheter billets / tickets / stands par USSD (billets d'invité conservés **sur l'appareil**), installer l'application (PWA).

### B2. Créer une billetterie (`/create-event` → Billetterie)
Accepter le contrat organisateur → affiche (image ; **pas de vidéo**) → titre, catégorie, description → pays, ville, adresse → début et fin, **option multi-jours** (dates valides par jour) → catégories de billets (nom, prix, quantité) → **codes promo** (activer, remise fixe ou %, **commission influenceur** de 30 % par défaut, limite d'usage, période) → publication **immédiate** (statut actif). Ensuite, sur la page de l'événement (panneau d'administration) : modifier, changer l'image, **fermer ou rouvrir les ventes**, scanner, **statistiques d'entrées**, suivre les codes promo, supprimer.

### B3. Acheter un billet
- **A. Avec compte, en pièces** : choisir les billets → code promo éventuel → nom du participant → paiement en pièces (sinon « solde insuffisant » → recharge) → billets créés aussitôt → Profil > Mes billets (QR, code court, PDF).
- **B. Sans compte (USSD)** : nom et téléphone → composer le code USSD affiché (lien d'appel direct) → téléverser la capture du dépôt → billet **en attente** → validation par un admin → billet actif. Il se retrouve dans « Mes billets » **sur le même appareil** (stockage local) et via la consultation de statut. ⚠️ Changer de téléphone ou vider le navigateur fait perdre l'accès facile au billet.
- **C. Code influenceur** : champ « Code promo » au panier → contrôle serveur (actif, non expiré, limite, dates, bon événement) → remise → la vente est attribuée par `promo_code_id` → commission = taux × prix de base → elle est créditée **au moment de l'achat en pièces**, ou **à la validation** pour l'USSD.
- **E. Authenticité** : un billet n'est valide que s'il est reconnu par le scanner de l'organisateur ou de ses agents. Il n'existe pas de page publique de vérification d'authenticité (`/verify-ticket` est le scanner, réservé aux personnes autorisées).

### B4. Votes
- **Gratuit** : interrupteur « Vote gratuit » à la création. Le public vote **sans compte** ; limite par appareil, par compte ou **par téléphone** si configurée (`free-vote.cjs`). Fermeture par « Fermer les ventes » ou à la fin de la période.
- **Payant** : prix d'une voix en FCFA (converti en pièces). Le votant choisit le candidat et le nombre de voix (panier multi-candidats possible), paie en pièces (les pièces gratuites sont utilisées en premier) ou par USSD (les voix comptent **après validation**). Les limites par personne et par téléphone sont respectées. Le classement est en direct, avec export PDF.
- **Organisateur** : candidats (nom, photo, bio, catégorie), suivi des revenus dans les gains, classement.

### B5. Scan, entrées, sorties, réentrées (règles exactes de `verify_ticket_direct`)
Accès : bouton « Scanner les billets » sur la page de l'événement, ou `/verify-ticket`. Scan par caméra (QR) ou saisie du code. Autorisés : l'organisateur, ses **agents délégués** et les admins. Deux modes : **Entrée** et **Sortie**.

| Situation | Résultat |
|---|---|
| 1re entrée | ✅ « Entrée validée » (billet passé en `used`, compteur d'entrées = 1) |
| Sortie alors que la personne est à l'intérieur | ✅ « Sortie enregistrée » |
| Entrée après une sortie | ✅ « **Ré-entrée autorisée** » (compteur +1). **Aucune limite** au nombre de réentrées |
| Entrée → Sortie → Réentrée → Sortie | ✅ Chaque passage est accepté et journalisé |
| Entrée alors que la personne est déjà à l'intérieur | ⛔ « Déjà à l'intérieur » (empêche de passer le même billet à un ami) |
| Sortie sans être entré | ⛔ « Pas encore entré » / « Déjà sorti » |
| Billet introuvable | ⛔ « Billet introuvable » |
| Paiement USSD non validé | ⛔ « En attente de validation du paiement » |
| Billet annulé / jour non valable / pass expiré | ⛔ Message dédié |
| Billet d'un autre organisateur | ⛔ « Vous n'êtes pas autorisé… » |

L'organisateur peut **réinitialiser** un billet (bouton « Réinitialiser »). Chaque passage est journalisé (qui, quand, résultat) et le compteur « Entrées totales » est affiché.

### B6. Stands
Organisateur : événement « Stands » → types (stand d'exposition, hébergement / case, glamping / tente de luxe, emplacement camping) avec nom, dimensions (ex. 9 m²), prix, quantité, image → tableau de bord des stands loués sur la page de l'événement. Exposant : choisir un type → entreprise, contact, description, dates (hébergement) → paiement en pièces (réservation confirmée aussitôt, code de réservation et numéro de stand) ou USSD (en attente) → `/stand-booking`. ⚠️ Il n'y a pas d'annulation à l'initiative de l'exposant.

### B7. Tombolas
Organisateur : lots (rang, description, valeur), prix du ticket, total des tickets, minimum requis, maximum par personne, date de tirage, objectif → l'interface de tirage en direct (`RaffleDrawSystem`) lance `conduct_raffle_draw` → gagnants enregistrés, statut de livraison du lot « en attente ». Participant : nombre de tickets → pièces ou USSD → numéros à 6 chiffres. Il n'y a pas de participation gratuite dédiée (possible seulement si le prix vaut 0). Tombola et tirage au sort sont **un seul et même mécanisme** dans le code.

### B8. Gagner de l'argent (mécanismes réellement codés)

| Pour qui | Mécanisme | Montant (code) | État |
|---|---|---|---|
| Tout connecté | **Code vendeur** sur un événement aux codes promo activés | % fixé par l'organisateur (30 % par défaut) du prix de base, sans frais | ✅ |
| Tout connecté | **Coupon de recharge** | 2 % des recharges de ses amis | ✅ |
| Tout connecté | Vidéo du jour | Pièces définies par l'admin | ✅ |
| Tout connecté | Parrainage d'inscription | 200 FCFA / filleul (affiché, via « Pool Créateur ») | ⚠️ filleul enregistré (C2 corrigé), versement non développé |
| Parrain d'organisateurs | Partenaire d'affaires | % des frais de ses filleuls (0 % par défaut) | ⚠️ taux à régler dans Config |
| Organisateur | Billets, votes, stands, tombolas | 100 % moins les frais plateforme (5 % par défaut) et les frais de retrait (5 %) | ✅ |
| Admin pays | Salaire | CA plateforme de la zone × % de la licence × score | ✅ technique ; **conditions contractuelles à confirmer** (`docs/contrat-partenariat-strategique-bonplaninfos.*`) |

### B9. Administration
- **Super admin, 27 onglets** : revenus RBP, analytique, statistiques de crédits, retraits (tableau, gestion, historique, salaires), journal d'activité, transactions, paiements, **paiements USSD**, utilisateurs, secrétaires, crédits (créditer / annuler), événements, lieux, promotions, partenaires (licences / zones), badges, annonces, popups, vidéos, configuration (frais, taux, minimum de retrait, commissions), remise à zéro des zones, crédits globaux.
- **Admin pays** : salaire, retraits, événements, lieux, promotions, historique des crédits, crédits annulés, utilisateurs, secrétaires, journal.
- **Secrétaire** : retraits, crédits, paiements USSD, modération des utilisateurs, événements et lieux de la zone, remboursements.

---

## PARTIE C — ANOMALIES BLOQUANTES POUR DES TUTORIELS FIABLES

| # | Gravité | Problème | Preuve | Impact vidéo |
|---|---|---|---|---|
| C1 | ✅ **Corrigé le 14/12** | Le tirage de la tombola n'était pas aléatoire (premier ticket dans l'ordre de stockage). Il mélange désormais les tickets avec un générateur cryptographique (Fisher-Yates) : chaque ticket a la même chance | `server/rpc.mjs : conduct_raffle_draw` ; tests `scripts/test-raffle-fairness.mjs` (30 tirages : A=10, B=9, C=11) et `test-raffle-draw.mjs` | Les vidéos tombola sont débloquées après déploiement |
| C2 | ✅ **Corrigé le 14/12** | Le code parrain saisi à l'inscription (ou reçu par le lien `?ref=`) est maintenant enregistré : `referred_by` est renseigné et le compteur de filleuls augmente. Un code inconnu ne bloque pas l'inscription. ⚠️ **Le versement des 200 FCFA / 100 FCFA affichés n'existe toujours pas** (aucun mécanisme de « Pool Créateur » dans le code) | `server/auth.mjs` (signup) ; test `scripts/test-referral-signup.mjs` | Attribution et « partenaire d'affaires » opérationnels ; **ne pas promettre de bonus en argent** tant que le versement n'est pas décidé |
| C3 | ⚪ Accepté | Pas de « Mot de passe oublié » : décision de garder la réinitialisation par un admin | `AuthPage.jsx`, `server/auth.mjs` | Dans les vidéos, indiquer « contactez le support » |
| C4 | ⚪ Accepté | Le paiement USSD est validé à la main et passe par un code marchand | `USSDPaymentModal.jsx` | Décision : **une seule vidéo universelle** (composer le code affiché, payer, téléverser la capture), sans citer de pays ni d'opérateur (voir U18) |
| C5 | 🟠 | Billets d'invités conservés seulement sur l'appareil ; l'envoi des billets par email n'est pas raccordé | `TicketingInterface.jsx`, `send-ticket-email` | Recommander de créer un compte |
| C6 | 🟡 | Réservations de stand et tickets de tombola non atomiques | `rent_stand`, `purchase_raffle_tickets` | Faible ; à corriger |
| C7 | 🟡 | `/wallet` est inachevé | `WalletPage.jsx` | Ne pas filmer cette page |
| C8 | 🟡 | Pas de vidéo d'événement | pages de création | Retirer « ajouter une vidéo » du programme |

---

## PARTIE D — PROGRAMME COMPLET DES VIDÉOS

Priorité : **P1** = lancement · **P2** = 2e vague · **P3** = plus tard ou après correction.

### D1. Tutoriels utilisateurs (18)
| N° | Titre | Public | Objectif | Durée | Prio |
|---|---|---|---|---|---|
| U1 | Découvre BonPlanInfos en 2 minutes | Tous | Prise en main (accueil, filtres, événements proches) | 2 min | P1 |
| U2 | Créer son compte et se connecter | Nouveaux | Inscription (pays, ville, rôle) | 2 min | P1 |
| U3 | Installer l'application sur ton téléphone | Tous | PWA | 1 min | P2 |
| U4 | Gérer son profil, sa sécurité et ses notifications | Utilisateurs | Paramètres | 2 min | P2 |
| U5 | Comprendre les pièces et recharger son compte | Acheteurs | 1 pièce = 10 FCFA, packs, USSD, coupon | 3 min | P1 |
| U6 | Acheter un billet avec son compte | Acheteurs | Achat en pièces | 3 min | P1 |
| U7 | Acheter un billet sans compte par Mobile Money | Grand public | Parcours USSD + capture | 3 min | P1 |
| U8 | Utiliser un code promo d'un vendeur | Acheteurs | Remise | 1 min 30 | P1 |
| U9 | Retrouver, télécharger et présenter son billet | Acheteurs | Mes billets, PDF, QR, entrée / sortie | 2 min 30 | P1 |
| U10 | Voter gratuitement pour son candidat | Grand public | Vote sans compte | 1 min 30 | P1 |
| U11 | Voter en payant (un ou plusieurs candidats) | Fans | Vote payant | 2 min 30 | P1 |
| U12 | Suivre le classement et les résultats d'un concours | Fans | Classement, PDF | 1 min 30 | P2 |
| U13 | Participer à une tombola | Grand public | Tickets, numéros | 2 min | P2 |
| U14 | Gagner des pièces avec la vidéo du jour | Utilisateurs | Fidélisation | 1 min | P3 |
| U15 | Favoris, partages et notifications | Utilisateurs | Engagement | 1 min 30 | P3 |
| U16 | Paiement en attente : que faire ? | Acheteurs USSD | Rassurer, relance WhatsApp | 1 min 30 | P2 |
| U18 | Payer par Mobile Money (USSD), partout en Afrique | Tous | Méthode universelle : code affiché, paiement, capture, validation | 2 min | **P1** |
| U17 | Sécuriser son portefeuille (PIN) | Utilisateurs | PIN, réinitialisation | 1 min 30 | P3 |

### D2. Tutoriels organisateurs (17)
| N° | Titre | Objectif | Durée | Prio |
|---|---|---|---|---|
| O1 | Devenir organisateur sur BonPlanInfos | Rôle + contrat | 2 min | P1 |
| O2 | Ton espace organisateur en un coup d'œil | Onglets du profil, panneau événement | 3 min | P1 |
| O3 | Créer ta billetterie de A à Z | Affiche, lieu, dates, catégories, prix, quantités, multi-jours | 5 min | P1 |
| O4 | Activer les codes promo et les commissions des vendeurs | Remise, commission, limites | 3 min | P1 |
| O5 | Modifier, fermer ou rouvrir les ventes | Gestion | 2 min 30 | P2 |
| O6 | Suivre tes ventes, tes participants et tes statistiques | Pilotage | 3 min | P1 |
| O7 | Contrôler les entrées : scan, sortie, réentrée | Règles B5, billets refusés | 5 min | P1 |
| O8 | Ajouter des agents de contrôle | Délégation | 2 min | P1 |
| O9 | Créer un concours avec vote gratuit | Candidats, photos, période | 4 min | P1 |
| O10 | Créer un vote payant et fixer ses limites | Prix, limites personne / téléphone | 3 min | P1 |
| O11 | Gérer les candidats et le classement | Mise à jour, export | 3 min | P2 |
| O12 | Créer un événement de stands ou d'hébergement | Types, dimensions, prix, stocks | 5 min | P2 |
| O13 | Suivre tes réservations de stands | Tableau des stands | 2 min | P2 |
| O14 | Créer une tombola | Lots, règles | 4 min | P2 |
| O15 | Organiser le tirage en direct (tirage équitable) | Tirage, gagnants | 3 min | P2 |
| O16 | Booster la visibilité de ton événement | Boost | 2 min | P2 |
| O17 | Récupérer ton argent : transfert des gains et retrait | Frais, minimum, suivi | 4 min | P1 |

### D3. Influenceurs / vendeurs (7)
| N° | Titre | Objectif | Durée | Prio |
|---|---|---|---|---|
| I1 | Deviens vendeur de billets : crée ton code en 1 minute | Générer son code | 2 min | P1 |
| I2 | Partager ton code sur WhatsApp, TikTok et Facebook | Diffusion | 1 min 30 | P1 |
| I3 | Suivre tes ventes et tes commissions | Statistiques | 2 min | P1 |
| I4 | Retirer tes commissions | Retrait | 2 min | P1 |
| I5 | Gagne 2 % avec ton coupon de recharge | Coupons | 1 min 30 | P2 |
| I6 | Choisir les bons événements à promouvoir et fidéliser tes clients | Stratégie réseau | 2 min | P2 |
| I7 | Parraine tes amis (lien et code) | Parrainage | 1 min 30 | P3 (sans promesse de bonus tant que le versement n'existe pas) |

### D4. Exposants (3)
| E1 | Trouver et réserver ton stand | Réservation pièces / USSD | 3 min | P2 |
|---|---|---|---|---|
| E2 | Gérer ta réservation et ton code | Suivi | 1 min 30 | P2 |
| E3 | Exposant : profite au maximum de l'événement | Conseils commerciaux | 1 min | P3 |

### D5. Partenaires nationaux (7)
| N1 | Le programme de partenariat national expliqué | Vision, rôle, licence | 3 min | P1* |
|---|---|---|---|---|
| N2 | Acheter ta licence et signer ton contrat | Pack, USSD, contrat PDF | 4 min | P1* |
| N3 | Ton tableau de bord d'administrateur pays | Onglets de zone | 4 min | P2 |
| N4 | Comprendre ta rémunération (CA × licence × score) | Salaire | 3 min | P1* |
| N5 | Valider les paiements et les retraits de ta zone | Opérations | 3 min | P2 |
| N6 | Recruter et accompagner les organisateurs de ton pays | Développement | 3 min | P2 |
| N7 | Partenaire d'affaires : gagne sur les frais de tes filleuls | Commission | 2 min | P3 (après réglage du taux dans Config) |

\*Seulement après validation écrite des conditions contractuelles (prix des packs, % de reversement, exclusivité, durée).

### D6. Administration interne (7)
| A1 | Tour du tableau de bord super admin | 5 min | P2 |
|---|---|---|---|
| A2 | Valider ou rejeter un paiement USSD | 4 min | **P1** (indispensable aux opérations) |
| A3 | Traiter les retraits et les salaires | 4 min | P2 |
| A4 | Gérer utilisateurs, rôles et secrétaires | 3 min | P2 |
| A5 | Configurer frais, taux, packs et licences | 4 min | P3 |
| A6 | Publier annonces, popups, vidéos du jour et badges | 3 min | P3 |
| A7 | Le rôle de secrétaire au quotidien | 3 min | P2 |

### D7. Marketing grand public (6) — formats 9:16, 20 à 60 s
M1 Découvre BonPlanInfos (30 s, P1) · M2 Tous tes événements au même endroit (30 s, P1) · M3 Ne rate plus aucun événement autour de toi (20 s, P2) · M4 Ton billet en 1 minute, même sans compte (30 s, P1) · M5 Votes, concours et tombolas (30 s, P2, sans tombola avant C1) · M6 Pourquoi BonPlanInfos ? (45 s, P2)

### D8. Recrutement (12)
- **Influenceurs** : RI1 Et si tes partages te rapportaient de l'argent ? (30 s, P1) · RI2 Pas besoin d'être célèbre pour vendre des billets (30 s, **P1**) · RI3 Ton réseau WhatsApp est une opportunité (30 s, P1) · RI4 Rejoins le réseau des vendeurs BonPlanInfos (45 s, P2)
- **Organisateurs** : RO1 Tu organises des événements ? (30 s, P1) · RO2 Arrête de gérer tes ventes à la main (30 s, P1) · RO3 Billets, votes et stands au même endroit (45 s, P2) · RO4 Fais vendre tes billets par des influenceurs (30 s, P2) · RO5 Fini les faux billets et les doubles entrées (30 s, P2)
- **Partenaires** : RP1 Deviens le représentant de BonPlanInfos dans ton pays (45 s, P2*) · RP2 Construis ton réseau d'organisateurs (45 s, P3*) · RP3 Bâtis une activité autour de l'événementiel numérique (60 s, P3*)

### D9. Institutionnel (3) — 16:9, 2 à 4 min
IN1 Pourquoi BonPlanInfos existe : le problème et notre vision (3 min, P1) · IN2 Comment BonPlanInfos connecte organisateurs, publics, vendeurs et partenaires (2 min, P2) · IN3 Notre ambition : connecter les événements de l'Afrique (1 min 30, P2)

### D10. Présentations commerciales par cas d'usage (8) — 1 à 2 min
C1 Festivals (multi-jours + stands + réentrée) · C2 Concerts et soirées (billetterie + vendeurs) · C3 Concours de beauté et awards (votes payants) · C4 Foires et expositions (stands, hébergement) · C5 Compétitions sportives (billetterie + votes « homme du match ») · C6 Cérémonies et événements culturels · C7 Entreprises et sponsors (boost, visibilité) · C8 Organisateurs professionnels (pitch complet). Priorité : C3 et C2 en P2, les autres en P3.

---

## PARTIE E — BILAN CHIFFRÉ

| Catégorie | Nombre |
|---|---|
| Tutoriels (U + O + I + E + N + A) | **59** (18 + 17 + 7 + 3 + 7 + 7) |
| Marketing (grand public + cas d'usage) | **14** (6 + 8) |
| Recrutement | **12** (4 influenceurs + 5 organisateurs + 3 partenaires) |
| Institutionnelles | **3** |
| **TOTAL** | **88 vidéos** |

| Par public | Nombre |
|---|---|
| Organisateurs (O + RO + C) | 30 |
| Influenceurs (I + RI) | 11 |
| Exposants | 3 (+ C4) |
| Partenaires nationaux (N + RP) | 10 |
| Administrateurs (interne) | 7 |
| Grand public (U + M) | 24 |

**Les 10 premières à produire (dans cet ordre) :** 1) IN1 Pourquoi BonPlanInfos · 2) U1 Découvre BonPlanInfos · 3) U2 Créer son compte · 4) U18 Payer par Mobile Money (universel, réutilisé dans U5 et U7) · 5) U6 Acheter un billet avec compte · 6) U7 Acheter sans compte (USSD) · 7) O3 Créer sa billetterie · 8) O7 Contrôler les entrées · 9) I1 Devenir vendeur de billets · 10) RI2 Pas besoin d'être célèbre.

**Indispensables au lancement (P1, 34 vidéos)** : U1, U2, U5–U11, U18, O1–O4, O6–O10, O17, I1–I4, A2, M1, M2, M4, RI1–RI3, RO1, RO2, IN1, plus N1, N2 et N4 une fois les conditions contractuelles validées.

**Peuvent attendre (P2 / P3)** : tout le reste. Les tombolas (U13, O14, O15) sont débloquées (C1 corrigé). Le parrainage (I7) peut être tourné sans promesse de bonus. Le partenaire d'affaires (N7) attend le réglage du taux.

**Ordre de production recommandé :** (1) le socle acheteur U1 → U9, car tout le monde en a besoin ; (2) le socle organisateur O1 → O7 et O17 ; (3) le duo vendeur I1 → I4 avec RI1 → RI3 ; (4) les votes U10, U11, O9, O10 ; (5) A2 en interne ; (6) le marketing court, découpé dans les tutoriels déjà tournés (économie de captures) ; (7) les partenaires, après validation du contrat ; (8) les stands ; (9) les tombolas.

---

## PARTIE F — VOIX, STYLE, FORMATS

- **Voix Alimata (ElevenLabs)** : je n'ai pas accès au compte ElevenLabs. Pour réutiliser exactement la même voix, il faudra fournir : (a) le **Voice ID** ElevenLabs d'Alimata, (b) un accès API (clé gardée par vous, à configurer de votre côté, jamais dans le chat), (c) les réglages utilisés sur BeautyFlow (modèle, stabilité, similarité, style, vitesse) ou un extrait audio de référence pour caler le ton. Sinon, vous pouvez générer les narrations vous-même à partir des scripts que je préparerai. Aucune voix « Alimata » n'existe dans le connecteur Higgsfield disponible ici (vérifié).
- **Style** : noir, or et rouge, logo, vraies captures de l'application, sous-titres français incrustés, gros textes lisibles sur mobile, montant toujours affiché en **FCFA et en pièces**.
- **Formats** : tutoriels en 16:9 (YouTube, centre d'aide) plus un recadrage 9:16 pour les plus courts ; marketing et recrutement en 9:16 (TikTok, Reels, Statut WhatsApp de 30 s maximum) plus 1:1 (Facebook) ; institutionnel en 16:9.
- **Environnement de tournage** : utiliser un **environnement local ou de démonstration** (`npm start` avec une base de test) et des comptes de test : un organisateur, un acheteur, un vendeur, un agent de scan et un admin pays. Cela permet de filmer de vrais achats, votes, scans et validations **sans toucher à la production**.

## PARTIE G — RECOMMANDATIONS STRATÉGIQUES

1. **Corrections faites le 14/12** : tirage aléatoire (C1) et enregistrement du parrain (C2), testés en local. Reste à décider : verser ou non les bonus de parrainage affichés (200 / 100 FCFA), sinon retirer ces montants de l'onglet Parrainage.
2. **Paiement** : décision prise, une vidéo universelle (U18) qui montre le principe sans citer de pays ni d'opérateur.
3. **Rassurer sur l'USSD** : afficher un délai de validation annoncé et envoyer une notification à l'activation du billet ; une vidéo dédiée (U16).
4. **Rendre le programme vendeur visible** : aujourd'hui, le bouton n'apparaît que sur un événement dont l'organisateur a activé les codes promo. Une page « Devenir vendeur » listant les événements éligibles et leurs commissions faciliterait le recrutement (RI1–RI4).
5. **Clarifier par écrit** la rémunération des partenaires nationaux (prix des packs, % de reversement, score personnel, exclusivité de zone) avant toute vidéo N ou RP.
6. **Billets d'invités** : proposer l'envoi par WhatsApp ou SMS, ou inciter à créer un compte, pour éviter les billets perdus.
7. **Réentrée paramétrable** par événement (autorisée, interdite ou limitée) : c'est un vrai argument de vente pour les festivals.
8. **Lexique unique** : « pièces » ou « crédits » ? L'interface emploie les deux. Il faut choisir un seul terme avant d'enregistrer les narrations.

---
*Fin du rapport. Conformément à la mission, aucune production (scripts définitifs, voix, captures, montage) n'a été commencée. En attente de votre validation.*
