import React from 'react';
import {HeartHandshake} from 'lucide-react';
import {useKynexa} from '../../../context/KynexaContext';
import {getAdoptionSectionNavItems} from '../../../navigation/navigationSelectors';
import {buildUrlFromRoute} from '../../../navigation/routeCodec';
import {getAuthorizedOrgMemberships} from '../../../utils/adoptionUtils';
import {NavIcon} from '../../navigation/NavIcon';

interface AdoptionWorkspaceNavProps {
  variant: 'sidebar' | 'compact';
  pendingCount?: number;
}

export const AdoptionWorkspaceNav: React.FC<AdoptionWorkspaceNavProps> = ({
  variant,
  pendingCount = 0,
}) => {
  const {state, nav, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const memberships = getAuthorizedOrgMemberships(
    activeAccount,
    state.organizationMemberships
  );
  const isManager = memberships.some((m) => m.role === 'manager');
  const items = getAdoptionSectionNavItems(state.language, isManager);

  const isRouteActive = (id: string) => {
    if (nav.route === id) return true;
    if (
      id === 'adoption_workspace' &&
      nav.route === 'adoption_application_detail'
    ) {
      return true;
    }
    return false;
  };

  if (variant === 'compact') {
    return (
      <nav
        aria-label={isIt ? 'Menu adozioni ente' : 'Adoptions organization menu'}
        className="flex items-center gap-2 overflow-x-auto kynexa-hscroll pb-1 -mx-1 px-1"
      >
        {items.map((item) => {
          const isActive = isRouteActive(item.id);
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 min-h-[42px] border transition-colors ${
                isActive
                  ? 'bg-[#1B4332] border-[#1B4332] text-[#F7F5F0]'
                  : 'bg-white border-[#D5DDD8] text-[#171D26] hover:border-[#2D6A4F]'
              }`}
            >
              <NavIcon
                name={item.icon}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#D8F3DC]' : 'text-[#2D6A4F]'
                }`}
              />
              <span>{item.label}</span>
              {item.id === 'adoption_workspace' && pendingCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-[4px] bg-[#D8F3DC] text-[#1B4332] text-[10px] font-bold tabular-nums leading-none">
                  {pendingCount}
                </span>
              )}
            </a>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label={isIt ? 'Menu adozioni ente' : 'Adoptions organization menu'}
      className="bg-white border border-[#D5DDD8] rounded-[16px] p-2.5 space-y-1 shadow-xs"
    >
      <p className="kynexa-eyebrow text-[#3D4E45] px-3 pt-1.5 pb-1">
        {isIt ? 'Area adozioni ente' : 'Adoptions workspace'}
      </p>
      {items.map((item) => {
        const isActive = isRouteActive(item.id);
        return (
          <a
            key={item.id}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(item.id);
            }}
            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-sm font-semibold transition-colors min-h-[44px] ${
              isActive
                ? 'bg-[#1B4332] text-[#F7F5F0]'
                : 'text-[#171D26] hover:bg-[#EDF4F0]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <NavIcon
                name={item.icon}
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#D8F3DC]' : 'text-[#2D6A4F]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'adoption_workspace' && pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#D8F3DC] text-[#1B4332] text-[10px] font-bold tabular-nums leading-none shrink-0">
                {pendingCount}
              </span>
            )}
          </a>
        );
      })}
      <div className="pt-1.5 mt-1 border-t border-[#E5ECE8]">
        <a
          href={buildUrlFromRoute('adoptions')}
          onClick={(e) => {
            e.preventDefault();
            navigate('adoptions');
          }}
          className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-[#1B4332] hover:bg-[#EDF4F0] min-h-[40px] transition-colors"
        >
          <HeartHandshake className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
          <span>{isIt ? 'Catalogo pubblico adozioni' : 'Public adoptions'}</span>
        </a>
      </div>
    </nav>
  );
};
