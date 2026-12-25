import { AppProvider, useApp } from './context/AppContext.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { DemoPage } from './pages/DemoPage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { ContactPage, FaqPage, FeaturesPage, LegalPage } from './pages/PublicInfoPages.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardOverview } from './pages/DashboardOverview.tsx';
import { CreateContentPage } from './pages/CreateContentPage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { ProjectResultsPage } from './pages/ProjectResultsPage.tsx';
import { TemplatesPage } from './pages/TemplatesPage.tsx';
import { BrandVoicePage } from './pages/BrandVoicePage.tsx';
import { BillingPage } from './pages/BillingPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SupportPage } from './pages/SupportPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

function Router() {
  const { pathname } = useApp();

  if (pathname === '/') return <LandingPage />;
  if (pathname === '/features') return <FeaturesPage />;
  if (pathname === '/demo') return <DemoPage />;
  if (pathname === '/pricing') return <PricingPage />;
  if (pathname === '/faq') return <FaqPage />;
  if (pathname === '/contact') return <ContactPage />;
  if (pathname === '/privacy') return <LegalPage type="privacy" />;
  if (pathname === '/terms') return <LegalPage type="terms" />;
  if (pathname === '/refund') return <LegalPage type="refund" />;
  if (pathname === '/responsible-ai') return <LegalPage type="responsible" />;
  if (pathname === '/login') return <AuthPage mode="login" />;
  if (pathname === '/signup') return <AuthPage mode="signup" />;

  if (pathname === '/dashboard') return <DashboardOverview />;
  if (pathname === '/dashboard/create') return <CreateContentPage />;
  if (pathname === '/dashboard/projects') return <ProjectsPage />;
  if (pathname === '/dashboard/favorites') return <ProjectsPage favoritesOnly />;
  if (pathname.startsWith('/dashboard/projects/')) {
    const id = pathname.replace('/dashboard/projects/', '').split('/')[0];
    return <ProjectResultsPage projectId={id} />;
  }
  if (pathname === '/dashboard/templates') return <TemplatesPage />;
  if (pathname === '/dashboard/brand-voice') return <BrandVoicePage />;
  if (pathname === '/dashboard/billing') return <BillingPage />;
  if (pathname === '/dashboard/settings') return <SettingsPage />;
  if (pathname === '/dashboard/support') return <SupportPage />;
  if (pathname === '/admin') return <AdminPage />;

  return <LandingPage />;
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  );
}
