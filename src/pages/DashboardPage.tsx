import React from 'react';
import type {WorkspaceArea} from '../navigation/routeTypes';
import {PersonalOverviewPage} from './account/PersonalOverviewPage';
import {BreederOverviewPage} from './pro/breeder/BreederOverviewPage';
import {TrainerOverviewPage} from './pro/trainer/TrainerOverviewPage';

interface DashboardPageProps {
  workspace?: WorkspaceArea;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  workspace = 'personal',
}) => {
  if (workspace === 'trainer') {
    return <TrainerOverviewPage />;
  }
  if (workspace === 'breeder') {
    return <BreederOverviewPage />;
  }
  return <PersonalOverviewPage />;
};
