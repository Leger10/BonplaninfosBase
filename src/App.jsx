import React, { Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider, useAuth } from "@/contexts/SupabaseAuthContext";
import { DataProvider, useData } from "@/contexts/DataContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import MainLayout from "@/components/layout/MainLayout";
import HomePage from "@/pages/HomePage";
const AuthPage = lazyPage(() => import("@/pages/AuthPage"));
const ProfilePage = lazyPage(() => import("@/pages/ProfilePage"));
const EventsPage = lazyPage(() => import("@/pages/EventsPage"));
const CreateEventPage = lazyPage(() => import("@/pages/CreateEventPage"));
const EventDetailPage = lazyPage(() => import("@/pages/EventDetailPage"));
const AdminDashboard = lazyPage(() => import("@/pages/AdminDashboard"));
const AdminUsersPage = lazyPage(() => import("@/pages/AdminUsersPage"));
const SecretaryDashboard = lazyPage(() => import("@/pages/SecretaryDashboard"));
const WalletPage = lazyPage(() => import("@/pages/WalletPage"));
const SettingsPage = lazyPage(() => import("@/pages/SettingsPage"));
const PromotionsPage = lazyPage(() => import("@/pages/PromotionsPage"));
const CreatePromotionPage = lazyPage(() => import("@/pages/CreatePromotionPage"));
const NotificationsPage = lazyPage(() => import("@/pages/NotificationsPage"));
const TermsPage = lazyPage(() => import("@/pages/TermsPage"));
const NewsPage = lazyPage(() => import("@/pages/NewsPage"));
const BoostPage = lazyPage(() => import("@/pages/BoostPage"));
const MarketingPage = lazyPage(() => import("@/pages/MarketingPage"));
const PartnerSignupPage = lazyPage(() => import("@/pages/PartnerSignupPage"));
const PartnershipContractPage = lazyPage(() => import("@/pages/PartnershipContractPage"));
const BusinessPartnerPage = lazyPage(() => import("@/pages/BusinessPartnerPage"));
import MandatoryVideoPopup from "@/components/video/MandatoryVideoPopup";
const AboutPage = lazyPage(() => import("@/pages/AboutPage"));
const PrivacyPolicyPage = lazyPage(() => import("@/pages/PrivacyPolicyPage"));
const HelpCenterPage = lazyPage(() => import("@/pages/HelpCenterPage"));
const LegalMentionsPage = lazyPage(() => import("@/pages/LegalMentionsPage"));
const HowItWorksPage = lazyPage(() => import("@/pages/HowItWorksPage"));
const PricingPage = lazyPage(() => import("@/pages/PricingPage"));
const PaymentSuccessPage = lazyPage(() => import("@/pages/PaymentSuccessPage"));
const PaymentCancelPage = lazyPage(() => import("@/pages/PaymentCancelPage"));
const ContestsPage = lazyPage(() => import("@/pages/ContestsPage"));
const ContestDetailPage = lazyPage(() => import("@/pages/ContestDetailPage"));
const DiscoverPage = lazyPage(() => import("@/pages/DiscoverPage"));
const CoinPacksPage = lazyPage(() => import("@/pages/CoinPacksPage"));
const CreditPacksPage = lazyPage(() => import("@/pages/CreditPacksPage"));
const PaymentRedirectPage = lazyPage(() => import("@/pages/PaymentRedirectPage"));
const CreateRaffleEventPage = lazyPage(() => import("@/pages/CreateRaffleEventPage"));
const CreateVotingEventPage = lazyPage(() => import("@/pages/CreateVotingEventPage"));
const CreateStandEventPage = lazyPage(() => import("@/pages/CreateStandEventPage"));
const CreateTicketingEventPage = lazyPage(() => import("@/pages/CreateTicketingEventPage"));
const PaymentCheckoutPage = lazyPage(() => import("@/pages/PaymentCheckoutPage"));
const CreateSimpleEventPage = lazyPage(() => import("@/pages/CreateSimpleEventPage"));
const AddLocationPage = lazyPage(() => import("@/pages/AddLocationPage"));
const VerifyTicketPage = lazyPage(() => import("@/pages/VerifyTicketPage"));
const DataProtectionPage = lazyPage(() => import("@/pages/DataProtectionPage"));
const UserGuidePage = lazyPage(() => import("@/pages/UserGuidePage"));
const FaqPage = lazyPage(() => import("@/pages/FaqPage"));
const TutorialsPage = lazyPage(() => import("@/pages/TutorialsPage"));
const DocumentationPage = lazyPage(() => import("@/pages/DocumentationPage"));
const HelpCenterPageView = lazyPage(() => import("@/pages/HelpCenterPageView"));
const SponsorsPage = lazyPage(() => import("@/pages/SponsorsPage"));
import PushNotificationManager from "@/components/PushNotificationManager";
import WelcomePopup from "@/components/WelcomePopup";
import FloatingActionButton from "@/components/layout/FloatingActionButton";
import InstallPWAButton from "@/components/InstallPWAButton";
import PWAInstallPremiumPopup from "@/components/PWAInstallPremiumPopup";

// Pages chargées à la demande : le fichier principal ne contient plus les
// 50 pages du site. Si un morceau a disparu après un redéploiement (onglet
// ouvert depuis longtemps), on recharge la page une fois.
function lazyPage(loader) {
  return React.lazy(() =>
    loader().catch((err) => {
      const key = "bp_chunk_reload";
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }).then((mod) => {
      sessionStorage.removeItem("bp_chunk_reload");
      return mod;
    }),
  );
}
const CouponsPage = lazyPage(() => import("@/pages/CouponsPage"));
const StandBookingDetails = lazyPage(() => import("./pages/StandBookingDetails"));
// Composant pour synchroniser l'état d'authentification avec le contexte de données
const AuthSync = () => {
  const { setForceRefresh } = useAuth();
  const { forceRefreshUserProfile } = useData();

  useEffect(() => {
    if (setForceRefresh && forceRefreshUserProfile) {
      setForceRefresh(() => forceRefreshUserProfile);
    }
  }, [setForceRefresh, forceRefreshUserProfile]);

  useEffect(() => {
    const enableAudio = () => {
      const audio = new Audio("/sounds/success.mp3");
      audio.volume = 0.1;
      audio.play().catch(() => {});
      document.removeEventListener("click", enableAudio);
    };
    document.addEventListener("click", enableAudio, { once: true });
    return () => {
      document.removeEventListener("click", enableAudio);
    };
  }, []);

  return null;
};

const LoadingFallback = () => (
  <div className="h-screen w-full flex items-center justify-center bg-background">
    <div
      className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"
      role="status"
      aria-label="Chargement"
    >
      <span className="sr-only">Chargement...</span>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <ThemeProvider>
        <AuthProvider>
          <DataProvider>
            <AuthSync />
            <Suspense fallback={<LoadingFallback />}>
              <MainLayout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/discover" element={<DiscoverPage />} />
                  <Route path="/add-location" element={<AddLocationPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/create-event" element={<CreateEventPage />} />
                  <Route
                    path="/create-simple-event"
                    element={<CreateSimpleEventPage />}
                  />
                  <Route
                    path="/create-raffle-event"
                    element={<CreateRaffleEventPage />}
                  />
                  <Route
                    path="/create-voting-event"
                    element={<CreateVotingEventPage />}
                  />
                  <Route
                    path="/create-stand-event"
                    element={<CreateStandEventPage />}
                  />
                  <Route
                    path="/create-ticketing-event"
                    element={<CreateTicketingEventPage />}
                  />
                  <Route path="/event/:id" element={<EventDetailPage />} />
                  <Route path="/contests" element={<ContestsPage />} />
                  <Route
                    path="/documentation"
                    element={<DocumentationPage />}
                  />
                  <Route path="/help-center" element={<HelpCenterPageView />} />
                  <Route path="/contest/:id" element={<ContestDetailPage />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                  <Route path="/secretary" element={<SecretaryDashboard />} />
                  <Route path="/wallet" element={<WalletPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/promotions" element={<PromotionsPage />} />
                  <Route
                    path="/create-promotion"
                    element={<CreatePromotionPage />}
                  />
                  <Route path="/news" element={<NewsPage />} />
                  <Route
                    path="/notifications"
                    element={<NotificationsPage />}
                  />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route
                    path="/conditions-utilisation"
                    element={<TermsPage />}
                  />
                  <Route path="/boost" element={<BoostPage />} />
                  <Route path="/marketing" element={<MarketingPage />} />
                  <Route path="/partner-signup" element={<PartnerSignupPage />} />
                  <Route
                    path="/contrat-partenariat"
                    element={<PartnershipContractPage />}
                  />
                  <Route path="/partenaire-affaires" element={<BusinessPartnerPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route
                    path="/privacy-policy"
                    element={<PrivacyPolicyPage />}
                  />
                  <Route
                    path="/politique-confidentialite"
                    element={<PrivacyPolicyPage />}
                  />
                  <Route
                    path="/protection-donnees"
                    element={<DataProtectionPage />}
                  />
                  <Route path="/help-center" element={<HelpCenterPage />} />
                  <Route path="/aide" element={<HelpCenterPage />} />
                  <Route
                    path="/guide-utilisation"
                    element={<UserGuidePage />}
                  />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/tutos" element={<TutorialsPage />} />
                  <Route path="/tutoriels" element={<TutorialsPage />} />
                  <Route path="/sponsors" element={<SponsorsPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  {/* Route principale pour acheter des packs : utilise CreditPacksPage (avec champ coupon) */}
                  <Route path="/packs" element={<CreditPacksPage />} />
                  {/* Route alternative si besoin */}
                  <Route path="/credit-packs" element={<CreditPacksPage />} />
                  {/* Route pour les packs simplifiés (ancien) – peut être retiré si non utilisé */}
                  <Route path="/coin-packs" element={<CoinPacksPage />} />
                  <Route
                    path="/buy/:packSlug"
                    element={<PaymentRedirectPage />}
                  />
                  <Route
                    path="/payment/checkout"
                    element={<PaymentCheckoutPage />}
                  />
                  <Route path="/coupons" element={<CouponsPage />} />
                  <Route
                    path="/paiement/success"
                    element={<PaymentSuccessPage />}
                  />
                  <Route
                    path="/payment-success"
                    element={<PaymentSuccessPage />}
                  />
                  <Route
                    path="/paiement/cancel"
                    element={<PaymentCancelPage />}
                  />
                  <Route
                    path="/payment-cancel"
                    element={<PaymentCancelPage />}
                  />
                  <Route path="/verify-ticket" element={<VerifyTicketPage />} />
                  <Route
                    path="/legal-mentions"
                    element={<LegalMentionsPage />}
                  />
                  <Route path="/stand-booking" element={<StandBookingDetails />} />
                </Routes>

                  {/* Bouton PWA centré en bas */}
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
                  <InstallPWAButton 
                    className="bg-white/90 backdrop-blur-sm shadow-xl hover:bg-white"
                    size="default"
                  />
                </div>
                <Toaster />
                <MandatoryVideoPopup />
                <PushNotificationManager />
                <WelcomePopup />
                <PWAInstallPremiumPopup
                  images={[
                    "/pwa-preview1.png",
                    "/pwa-preview2.png",
                    "/pwa-preview3.png",
                    "/pwa-preview4.png",
                    "/pwa-preview6.png",
                    "/pwa-preview.png",
                    "/pwa-preview7.png",
                  ]}
                />
                <FloatingActionButton />
              </MainLayout>
            </Suspense>
          </DataProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
