import React, {Suspense, lazy} from 'react';
import {CanineXSymbol} from './components/BrandMark';
import {Layout} from './components/Layout';
import {KynexaProvider, useKynexa} from './context/KynexaContext';
import {HomePage} from './pages/HomePage';

const ExplorePage = lazy(() =>
  import('./pages/ExplorePage').then((m) => ({default: m.ExplorePage}))
);
const AcademyPage = lazy(() =>
  import('./pages/AcademyPage').then((m) => ({default: m.AcademyPage}))
);
const AcademyCourseDetailPage = lazy(() =>
  import('./pages/AcademyCourseDetailPage').then((m) => ({
    default: m.AcademyCourseDetailPage,
  }))
);
const RequestsPage = lazy(() =>
  import('./pages/RequestsPage').then((m) => ({default: m.RequestsPage}))
);
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((m) => ({default: m.EventsPage}))
);
const BreedersPage = lazy(() =>
  import('./pages/BreedersPage').then((m) => ({default: m.BreedersPage}))
);
const LittersPage = lazy(() =>
  import('./pages/LittersPage').then((m) => ({default: m.LittersPage}))
);
const LitterDetailPage = lazy(() =>
  import('./pages/LitterDetailPage').then((m) => ({
    default: m.LitterDetailPage,
  }))
);
const LitterManagementPage = lazy(() =>
  import('./pages/LitterManagementPage').then((m) => ({
    default: m.LitterManagementPage,
  }))
);
const LitterEditorPage = lazy(() =>
  import('./pages/LitterEditorPage').then((m) => ({
    default: m.LitterEditorPage,
  }))
);
const OrientationPage = lazy(() =>
  import('./pages/OrientationPage').then((m) => ({default: m.OrientationPage}))
);
const MagazinePage = lazy(() =>
  import('./pages/MagazinePage').then((m) => ({default: m.MagazinePage}))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({default: m.DashboardPage}))
);
const ProfileDetailPage = lazy(() =>
  import('./pages/ProfileDetailPage').then((m) => ({
    default: m.ProfileDetailPage,
  }))
);

const PageFallback: React.FC = () => (
  <div
    className="min-h-[55vh] flex items-center justify-center bg-[#F8F8F4] px-4 py-16"
    role="status"
    aria-live="polite"
  >
    <div className="flex items-center gap-3 text-sm font-semibold text-[#171D26]">
      <CanineXSymbol className="w-6 h-5" innerDetailFill="#F8F8F4" />
      <span className="text-[#626D7B]">KineXa…</span>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const {nav} = useKynexa();

  const renderPage = () => {
    switch (nav.route) {
      case 'home':
        return <HomePage />;
      case 'explore':
        return <ExplorePage />;
      case 'academy':
        return <AcademyPage />;
      case 'academy_course_detail':
        return <AcademyCourseDetailPage />;
      case 'requests':
        return <RequestsPage />;
      case 'events':
        return <EventsPage />;
      case 'breeders':
        return <BreedersPage />;
      case 'litters':
        return <LittersPage />;
      case 'litter_detail':
        return <LitterDetailPage />;
      case 'litter_manage':
        return <LitterManagementPage />;
      case 'litter_create':
        return <LitterEditorPage mode="create" />;
      case 'litter_edit':
        return <LitterEditorPage mode="edit" />;
      case 'orientation':
        return <OrientationPage />;
      case 'magazine':
        return <MagazinePage />;
      case 'article_detail':
        return <MagazinePage isDetail />;
      case 'dashboard':
        return <DashboardPage />;
      case 'trainer_detail':
        return <ProfileDetailPage kind="trainer" />;
      case 'breeder_detail':
        return <ProfileDetailPage kind="breeder" />;
      case 'dog_detail':
        return <ProfileDetailPage kind="dog" />;
      default:
        return <HomePage />;
    }
  };

  return (
    <Layout>
      <Suspense fallback={<PageFallback />}>{renderPage()}</Suspense>
    </Layout>
  );
};

export default function App() {
  return (
    <KynexaProvider>
      <AppContent />
    </KynexaProvider>
  );
}
