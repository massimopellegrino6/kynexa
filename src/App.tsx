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
const MyDogsPage = lazy(() =>
  import('./pages/account/MyDogsPage').then((m) => ({default: m.MyDogsPage}))
);
const MyActivitiesPage = lazy(() =>
  import('./pages/account/MyActivitiesPage').then((m) => ({
    default: m.MyActivitiesPage,
  }))
);
const MyRequestsPage = lazy(() =>
  import('./pages/account/MyRequestsPage').then((m) => ({
    default: m.MyRequestsPage,
  }))
);
const MyApplicationsPage = lazy(() =>
  import('./pages/account/MyApplicationsPage').then((m) => ({
    default: m.MyApplicationsPage,
  }))
);
const TrainerOpportunitiesPage = lazy(() =>
  import('./pages/pro/trainer/TrainerOpportunitiesPage').then((m) => ({
    default: m.TrainerOpportunitiesPage,
  }))
);
const TrainerEventsPage = lazy(() =>
  import('./pages/pro/trainer/TrainerEventsPage').then((m) => ({
    default: m.TrainerEventsPage,
  }))
);
const TrainerClientRequestsPage = lazy(() =>
  import('./pages/pro/trainer/TrainerClientRequestsPage').then((m) => ({
    default: m.TrainerClientRequestsPage,
  }))
);
const TrainerAvailabilityPage = lazy(() =>
  import('./pages/pro/trainer/TrainerAvailabilityPage').then((m) => ({
    default: m.TrainerAvailabilityPage,
  }))
);
const TrainerEconomicsPage = lazy(() =>
  import('./pages/pro/trainer/TrainerEconomicsPage').then((m) => ({
    default: m.TrainerEconomicsPage,
  }))
);
const BreederLittersPage = lazy(() =>
  import('./pages/pro/breeder/BreederLittersPage').then((m) => ({
    default: m.BreederLittersPage,
  }))
);
const BreederApplicationsPage = lazy(() =>
  import('./pages/pro/breeder/BreederApplicationsPage').then((m) => ({
    default: m.BreederApplicationsPage,
  }))
);
const BreederHandoversPage = lazy(() =>
  import('./pages/pro/breeder/BreederHandoversPage').then((m) => ({
    default: m.BreederHandoversPage,
  }))
);
const BreederFamiliesPage = lazy(() =>
  import('./pages/pro/breeder/BreederFamiliesPage').then((m) => ({
    default: m.BreederFamiliesPage,
  }))
);
const BreederQuestionnairesPage = lazy(() =>
  import('./pages/pro/breeder/BreederQuestionnairesPage').then((m) => ({
    default: m.BreederQuestionnairesPage,
  }))
);
const BreederQuestionnaireBuilderPage = lazy(() =>
  import('./pages/pro/breeder/BreederQuestionnaireBuilderPage').then((m) => ({
    default: m.BreederQuestionnaireBuilderPage,
  }))
);
const ProfileDetailPage = lazy(() =>
  import('./pages/ProfileDetailPage').then((m) => ({
    default: m.ProfileDetailPage,
  }))
);
const AdoptionsCatalogPage = lazy(() =>
  import('./pages/adoptions/AdoptionsCatalogPage').then((m) => ({
    default: m.AdoptionsCatalogPage,
  }))
);
const AdoptionDogDetailPage = lazy(() =>
  import('./pages/adoptions/AdoptionDogDetailPage').then((m) => ({
    default: m.AdoptionDogDetailPage,
  }))
);
const AdoptionApplyPage = lazy(() =>
  import('./pages/adoptions/AdoptionApplyPage').then((m) => ({
    default: m.AdoptionApplyPage,
  }))
);
const AdoptionStatusPage = lazy(() =>
  import('./pages/adoptions/AdoptionStatusPage').then((m) => ({
    default: m.AdoptionStatusPage,
  }))
);
const AdoptionFollowPage = lazy(() =>
  import('./pages/adoptions/AdoptionFollowPage').then((m) => ({
    default: m.AdoptionFollowPage,
  }))
);
const AdoptionWorkspacePage = lazy(() =>
  import('./pages/pro/adoptions/AdoptionWorkspacePage').then((m) => ({
    default: m.AdoptionWorkspacePage,
  }))
);
const AdoptionDogsPage = lazy(() =>
  import('./pages/pro/adoptions/AdoptionDogsPage').then((m) => ({
    default: m.AdoptionDogsPage,
  }))
);
const AdoptionApplicationDetailPage = lazy(() =>
  import('./pages/pro/adoptions/AdoptionApplicationDetailPage').then((m) => ({
    default: m.AdoptionApplicationDetailPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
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
        return <ExplorePage mode="search" />;
      case 'professionals':
        return <ExplorePage mode="professionals" />;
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
        return <DashboardPage workspace="personal" />;
      case 'my_dogs':
        return <MyDogsPage />;
      case 'my_activities':
        return <MyActivitiesPage />;
      case 'my_requests':
        return <MyRequestsPage />;
      case 'my_applications':
        return <MyApplicationsPage />;
      case 'trainer_workspace':
        return <DashboardPage workspace="trainer" />;
      case 'trainer_opportunities':
        return <TrainerOpportunitiesPage />;
      case 'trainer_events':
        return <TrainerEventsPage />;
      case 'trainer_requests':
        return <TrainerClientRequestsPage />;
      case 'trainer_availability':
        return <TrainerAvailabilityPage />;
      case 'trainer_economics':
        return <TrainerEconomicsPage />;
      case 'breeder_workspace':
        return <DashboardPage workspace="breeder" />;
      case 'breeder_litters':
        return <BreederLittersPage />;
      case 'breeder_applications':
        return <BreederApplicationsPage />;
      case 'breeder_handovers':
        return <BreederHandoversPage />;
      case 'breeder_families':
        return <BreederFamiliesPage />;
      case 'breeder_questionnaires':
        return <BreederQuestionnairesPage />;
      case 'breeder_questionnaire_create':
        return <BreederQuestionnaireBuilderPage mode="create" />;
      case 'breeder_questionnaire_detail':
        return <BreederQuestionnaireBuilderPage mode="edit" />;
      case 'trainer_detail':
        return <ProfileDetailPage kind="trainer" />;
      case 'breeder_detail':
        return <ProfileDetailPage kind="breeder" />;
      case 'dog_detail':
        return <ProfileDetailPage kind="dog" />;
      case 'adoptions':
        return <AdoptionsCatalogPage />;
      case 'adoption_detail':
        return <AdoptionDogDetailPage />;
      case 'adoption_apply':
        return <AdoptionApplyPage />;
      case 'adoption_status':
        return <AdoptionStatusPage />;
      case 'adoption_follow':
        return <AdoptionFollowPage />;
      case 'adoption_workspace':
        return <AdoptionWorkspacePage />;
      case 'adoption_dogs':
        return <AdoptionDogsPage />;
      case 'adoption_application_detail':
        return <AdoptionApplicationDetailPage />;
      case 'not_found':
      default:
        return <NotFoundPage />;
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
