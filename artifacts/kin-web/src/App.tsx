import React, { Suspense, lazy, useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { MobileShell } from "@/components/layout/MobileShell";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const WelcomeScreen = lazy(() => import("@/pages/WelcomeScreen"));
const EmailScreen = lazy(() => import("@/pages/EmailScreen"));
const SignInScreen = lazy(() => import("@/pages/SignInScreen"));
const ForgotAccountScreen = lazy(() => import("@/pages/ForgotAccountScreen"));
const OtpScreen = lazy(() => import("@/pages/OtpScreen"));
const OnboardingPersonal = lazy(() => import("@/pages/OnboardingPersonal"));
const OnboardingOccupation = lazy(() => import("@/pages/OnboardingOccupation"));
const OnboardingUr = lazy(() => import("@/pages/OnboardingUr"));
const OnboardingInvite = lazy(() => import("@/pages/OnboardingInvite"));
const OnboardingWaiting = lazy(() => import("@/pages/OnboardingWaiting"));
const AppScreen = lazy(() => import("@/pages/AppScreen"));
const AuthCallback = lazy(() => import("@/pages/AuthCallback"));
const Home = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.Home })));
const DiscoverPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.DiscoverPage })));
const ConnectionsPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.ConnectionsPage })));
const CommunityPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.CommunityPage })));
const SafetyPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.SafetyPage })));
const StoriesPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.StoriesPage })));
const AboutPage = lazy(() => import("@/pages/PublicPages").then((m) => ({ default: m.AboutPage })));
const Terms = lazy(() => import("@/pages/terms"));
const DownloadPage = lazy(() => import("@/pages/DownloadPage"));
const NotFound = lazy(() => import("@/pages/not-found"));

const queryClient = new QueryClient();

function Router() {
  const [location, setLocation] = useLocation();
  const isMarketingHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "kinn.ink" || window.location.hostname === "www.kinn.ink" || window.location.hostname.startsWith("kin-kin-web-ckmg-"));
  const hasAuthParams =
    typeof window !== "undefined" &&
    (window.location.search.includes("code=") ||
      window.location.search.includes("error=") ||
      window.location.hash.includes("access_token="));

  useEffect(() => {
    if (hasAuthParams && (location === "/" || location === "/welcome")) {
      setLocation("/auth/callback" + window.location.search + window.location.hash);
    }
  }, [hasAuthParams, location, setLocation]);

  const publicPaths = ["/", "/landing", "/discover", "/connections", "/community", "/safety", "/stories", "/about", "/terms", "/download"];
  const isMarketingRoute = !hasAuthParams && publicPaths.includes(location) && (isMarketingHost || location === "/landing" || location === "/terms" || location === "/download");

  if (isMarketingRoute) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f6f1e8]">
        <Navbar />
        <div className="flex-1">
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/landing" component={Home} />
            <Route path="/discover" component={DiscoverPage} />
            <Route path="/connections" component={ConnectionsPage} />
            <Route path="/community" component={CommunityPage} />
            <Route path="/safety" component={SafetyPage} />
            <Route path="/stories" component={StoriesPage} />
            <Route path="/about" component={AboutPage} />
            <Route path="/terms" component={Terms} />
            <Route path="/download" component={DownloadPage} />
          </Switch>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <MobileShell>
      <Switch>
        <Route path="/" component={WelcomeScreen} />
        <Route path="/welcome" component={WelcomeScreen} />
        <Route path="/auth/callback" component={AuthCallback} />
        <Route path="/callback" component={AuthCallback} />
        <Route path="/signup" component={EmailScreen} />
        <Route path="/signin" component={SignInScreen} />
        <Route path="/forgot-account" component={ForgotAccountScreen} />
        <Route path="/otp" component={OtpScreen} />
        <Route path="/onboarding/personal" component={OnboardingPersonal} />
        <Route path="/onboarding/occupation" component={OnboardingOccupation} />
        <Route path="/onboarding/ur" component={OnboardingUr} />
        <Route path="/onboarding/invite" component={OnboardingInvite} />
        <Route path="/onboarding/waiting" component={OnboardingWaiting} />
        <Route path="/app" component={AppScreen} />
        <Route component={NotFound} />
      </Switch>
    </MobileShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Suspense fallback={<div className="min-h-screen bg-[#f6f1e8]" />}>
              <Router />
            </Suspense>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
