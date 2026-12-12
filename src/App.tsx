/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {Layout} from './components/Layout';
import {KynexaProvider, useKynexa} from './context/KynexaContext';
import {BreedersPage} from './pages/BreedersPage';
import {DashboardPage} from './pages/DashboardPage';
import {EventsPage} from './pages/EventsPage';
import {ExplorePage} from './pages/ExplorePage';
import {HomePage} from './pages/HomePage';
import {MagazinePage} from './pages/MagazinePage';
import {OrientationPage} from './pages/OrientationPage';
import {ProfileDetailPage} from './pages/ProfileDetailPage';
import {RequestsPage} from './pages/RequestsPage';

const AppContent: React.FC = () => {
  const {nav} = useKynexa();

  const renderPage = () => {
    switch (nav.route) {
      case 'home':
        return <HomePage />;
      case 'explore':
        return <ExplorePage />;
      case 'requests':
        return <RequestsPage />;
      case 'events':
        return <EventsPage />;
      case 'breeders':
        return <BreedersPage />;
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

  return <Layout>{renderPage()}</Layout>;
};

export default function App() {
  return (
    <KynexaProvider>
      <AppContent />
    </KynexaProvider>
  );
}
