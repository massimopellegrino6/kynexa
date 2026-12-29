import React from 'react';
import {useKynexa} from '../context/KynexaContext';
import {getRouteLayout} from '../navigation/navigationSelectors';
import {PublicLayout} from './navigation/PublicLayout';
import {WorkspaceLayout} from './navigation/WorkspaceLayout';

export const Layout: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {nav} = useKynexa();
  const layout = getRouteLayout(nav.route);

  if (layout === 'workspace') {
    return <WorkspaceLayout>{children}</WorkspaceLayout>;
  }

  return <PublicLayout>{children}</PublicLayout>;
};
