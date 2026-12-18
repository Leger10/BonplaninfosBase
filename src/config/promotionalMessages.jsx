// config/promotionalMessages.js
//
// Bannières promotionnelles. RÈGLE : n'annoncer que des gains et des services
// qui existent réellement dans l'application (voir server/rpc.mjs). Pas de
// chiffres inventés (« 5 000 vues = 50 000 F CFA », « gains garantis »…) :
// les commissions et frais sont réglés par l'admin (onglet Config) ou par
// l'organisateur, donc on ne cite que les taux fixés dans le code.
import {
  Rocket,
  Star,
  TrendingUp,
  Gift,
  Zap,
  Users,
  Calendar,
  MapPin,
  Coins,
  Heart,
  Trophy,
  Globe,
  Building,
  BookOpen,
  Ticket,
  Vote,
  Store,
  Wallet,
  ScanLine,
  BadgePercent,
  PlayCircle
} from 'lucide-react';

const ALL = ['user', 'organizer', 'admin', 'super_admin'];
const ORGA = ['organizer', 'admin', 'super_admin'];

export const promotionalMessages = {
  // Page d'accueil : les vraies opportunités en rejoignant BonPlanInfos
  '/': [
    {
      icon: <Ticket className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🎫 Vendez vos billets en ligne",
      description: "Billetterie, votes, tombolas, stands : vos ventes arrivent dans votre portefeuille, retrait par Mobile Money.",
      button: "Créer un événement",
      color: "from-purple-500 to-pink-500",
      action: () => window.location.href = '/create-event',
      targetUserTypes: ALL
    },
    {
      icon: <BadgePercent className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "💼 Devenez vendeur de billets",
      description: "Avec votre code vendeur, touchez une commission sur chaque billet vendu. Le taux est fixé par l'organisateur.",
      button: "Voir les événements",
      color: "from-yellow-500 to-orange-500",
      action: () => window.location.href = '/events?filter=with_promo',
      targetUserTypes: ALL
    },
    {
      icon: <Gift className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🎁 Partagez votre coupon",
      description: "Gagnez 2 % sur les recharges de pièces de vos amis qui utilisent votre coupon.",
      button: "Mes coupons",
      color: "from-green-500 to-blue-500",
      action: () => window.location.href = '/coupons',
      targetUserTypes: ALL
    },
    {
      icon: <ScanLine className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🛂 Entrées contrôlées",
      description: "Scan des billets à l'entrée, et nos hôtesses gèrent vos entrées si vous n'avez pas de comité d'accueil.",
      button: "Organiser",
      color: "from-blue-500 to-cyan-500",
      action: () => window.location.href = '/create-event',
      targetUserTypes: ORGA
    },
    {
      icon: <Globe className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🌍 Devenez partenaire",
      description: "Représentez BonPlanInfos dans votre pays ou votre ville. Conditions détaillées dans le contrat.",
      button: "En savoir plus",
      color: "from-teal-500 to-green-500",
      action: () => window.location.href = '/marketing',
      targetUserTypes: ALL
    },
    {
      icon: <Users className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "👥 Rassemblez votre public",
      description: "Concerts, concours, foires : publiez votre événement et partagez-le en un clic.",
      button: "Créer",
      color: "from-blue-500 to-cyan-500",
      action: () => window.location.href = '/create-event',
      targetUserTypes: ALL
    }
  ],

  // Page de découverte
  '/discover': [
    {
      icon: <MapPin className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🗺️ Découvrez l'inattendu",
      description: "Événements et lieux près de chez vous. Laissez-vous surprendre !",
      button: "Explorer",
      color: "from-indigo-500 to-purple-500",
      action: () => window.location.href = '/events',
      targetUserTypes: ALL
    },
    {
      icon: <Heart className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "❤️ Votre passion vous attend",
      description: "Filtrez par catégorie, pays et ville pour trouver vos sorties.",
      button: "Découvrir",
      color: "from-pink-500 to-rose-500",
      action: () => window.location.href = '/events',
      targetUserTypes: ALL
    }
  ],

  // Page des événements
  '/events': [
    {
      icon: <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "📅 Ne manquez rien !",
      description: "Créez votre compte gratuit pour garder vos billets et suivre vos événements.",
      button: "Créer mon compte",
      color: "from-teal-500 to-green-500",
      action: () => window.location.href = '/auth',
      targetUserTypes: ALL
    },
    {
      icon: <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🏆 Les plus populaires",
      description: "Découvrez les événements les plus appréciés. Inspirez-vous !",
      button: "Voir les tops",
      color: "from-amber-500 to-orange-500",
      action: () => window.location.href = '/events?filter=popular',
      targetUserTypes: ALL
    }
  ],

  // Page de création d'événement
  '/create-event': [
    {
      icon: <Zap className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "⚡ Boostez votre événement",
      description: "Mettez votre événement en avant dans les événements sponsorisés.",
      button: "Booster",
      color: "from-yellow-500 to-red-500",
      action: () => window.location.href = '/boost',
      targetUserTypes: ORGA
    },
    {
      icon: <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "📚 Besoin d'aide ?",
      description: "Le guide d'utilisation explique chaque type d'événement pas à pas.",
      button: "Apprendre",
      color: "from-purple-500 to-indigo-500",
      action: () => window.location.href = '/guide-utilisation',
      targetUserTypes: ORGA
    }
  ],

  // Page de boosting
  '/boost': [
    {
      icon: <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "📈 Plus de visibilité",
      description: "Un événement boosté apparaît dans les événements sponsorisés de l'accueil.",
      button: "Booster",
      color: "from-green-500 to-emerald-500",
      action: () => window.location.href = '/boost',
      targetUserTypes: ORGA
    }
  ],

  // Page des packs de pièces
  '/packs': [
    {
      icon: <PlayCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🎁 Pièces offertes",
      description: "Regardez la vidéo du jour pour recevoir des pièces.",
      button: "Voir",
      color: "from-red-500 to-pink-500",
      action: () => window.location.href = '/',
      targetUserTypes: ALL
    },
    {
      icon: <Coins className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🪙 Rechargez en pièces",
      description: "Les pièces servent à voter, acheter des tickets de tombola et booster vos événements.",
      button: "Recharger",
      color: "from-green-500 to-teal-500",
      action: () => window.location.href = '/packs',
      targetUserTypes: ALL
    }
  ],

  // Page de profil
  '/profile': [
    {
      icon: <Rocket className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🚀 Complétez votre profil",
      description: "Pays et ville renseignés = les événements près de chez vous en premier.",
      button: "Compléter",
      color: "from-purple-500 to-pink-500",
      action: () => window.location.href = '/settings',
      targetUserTypes: ALL
    },
    {
      icon: <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "👛 Suivez vos gains",
      description: "Ventes, commissions de vendeur et coupons : tout est dans vos transactions.",
      button: "Voir",
      color: "from-green-500 to-teal-500",
      action: () => window.location.href = '/profile',
      targetUserTypes: ALL
    }
  ],

  // Page Marketing / partenariat
  '/marketing': [
    {
      icon: <Globe className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🌍 Partenaire officiel",
      description: "Représentez BonPlanInfos dans votre zone, sous licence.",
      button: "Postuler",
      color: "from-blue-500 to-indigo-500",
      action: () => window.location.href = '/partner-signup',
      targetUserTypes: ALL
    },
    {
      icon: <Building className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🏢 Développez votre activité",
      description: "Accompagnez les organisateurs de votre zone. Rémunération selon le contrat de partenariat.",
      button: "Lire le contrat",
      color: "from-purple-500 to-pink-500",
      action: () => window.location.href = '/contrat-partenariat',
      targetUserTypes: ALL
    }
  ],

  // Page d'inscription partenaire
  '/partner-signup': [
    {
      icon: <Globe className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🌍 Licence de zone",
      description: "Les droits, obligations et la rémunération sont détaillés dans le contrat.",
      button: "Lire le contrat",
      color: "from-blue-500 to-indigo-500",
      action: () => window.location.href = '/contrat-partenariat',
      targetUserTypes: ALL
    }
  ],

  // Guide d'utilisation
  '/guide-utilisation': [
    {
      icon: <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "📚 Devenez expert",
      description: "Maîtrisez toutes les fonctionnalités, pas à pas.",
      button: "Apprendre",
      color: "from-green-500 to-emerald-500",
      action: () => window.location.href = '/guide-utilisation',
      targetUserTypes: ALL
    }
  ],

  // Création d'événements spécifiques
  '/create-simple-event': [
    {
      icon: <Zap className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "⚡ Simple & rapide",
      description: "Publiez un événement gratuit en quelques minutes.",
      button: "Créer",
      color: "from-blue-500 to-cyan-500",
      action: () => window.location.href = '/create-simple-event',
      targetUserTypes: ORGA
    }
  ],

  '/create-raffle-event': [
    {
      icon: <Ticket className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🎫 Tombola transparente",
      description: "Tirage au sort aléatoire : chaque ticket a la même chance de gagner.",
      button: "Lancer",
      color: "from-green-500 to-emerald-500",
      action: () => window.location.href = '/create-raffle-event',
      targetUserTypes: ORGA
    }
  ],

  '/create-voting-event': [
    {
      icon: <Vote className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🗳️ Faites voter votre public",
      description: "Votes payants en pièces ou par Mobile Money, classement en direct.",
      button: "Créer un vote",
      color: "from-blue-500 to-indigo-500",
      action: () => window.location.href = '/create-voting-event',
      targetUserTypes: ORGA
    }
  ],

  '/create-stand-event': [
    {
      icon: <Store className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🏪 Louez vos stands en ligne",
      description: "Les exposants réservent et paient en ligne, le montant arrive dans votre portefeuille.",
      button: "Louer",
      color: "from-orange-500 to-amber-500",
      action: () => window.location.href = '/create-stand-event',
      targetUserTypes: ORGA
    }
  ],

  '/create-ticketing-event': [
    {
      icon: <Ticket className="w-4 h-4 sm:w-5 sm:h-5" />,
      title: "🎫 Billetterie sécurisée",
      description: "Billets avec QR code, scan à l'entrée, et vendeurs avec code promo pour vendre plus.",
      button: "Vendre",
      color: "from-teal-500 to-green-500",
      action: () => window.location.href = '/create-ticketing-event',
      targetUserTypes: ORGA
    }
  ]
};

// Routes qui doivent afficher des bannières promotionnelles
// Pas de bandeau sur les pages de création (/create-event, /create-…) :
// il recouvrait le choix du type d'événement et faisait toucher la mauvaise
// carte.
export const promotionalRoutes = [
  '/',
  '/discover',
  '/events',
  '/boost',
  '/profile',
  '/marketing',
  '/guide-utilisation',
  '/packs',
  '/partner-signup'
];
