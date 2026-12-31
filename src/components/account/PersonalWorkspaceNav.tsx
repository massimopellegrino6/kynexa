import React from 'react';
import {useKynexa} from '../../context/KynexaContext';
import {getPersonalSectionNavItems} from '../../navigation/navigationSelectors';
import {NavIcon} from '../navigation/NavIcon';

interface PersonalWorkspaceNavProps {
  variant: 'sidebar' | 'compact';
  pendingActionCount?: number;
}

export const PersonalWorkspaceNav: React.FC<PersonalWorkspaceNavProps> = ({
  variant,
  pendingActionCount = 0,
}) => {
  const {state, nav, navigate, selectedWorkspaceEnvironment} = useKynexa();
  const isIt = state.language === 'it';
  const items = getPersonalSectionNavItems(state.language);

  if (variant === 'compact') {
    return (
      <nav
        aria-label={isIt ? 'Sezioni area personale' : 'Personal area sections'}
        className="lg:hidden flex items-center gap-2 overflow-x-auto kynexa-hscroll pb-1 -mx-1 px-1"
      >
        {items.map((item) => {
          const isDashboardItem = item.id === 'dashboard';
          const isActive = isDashboardItem
            ? nav.route === 'dashboard' &&
              selectedWorkspaceEnvironment === 'personal'
            : nav.route === item.id;
          const targetLabel = isDashboardItem
            ? isIt
              ? 'Area personale'
              : 'Personal area'
            : item.label;

          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (isDashboardItem) {
                  navigate('dashboard', undefined, {workspaceEnv: 'personal'});
                } else {
                  navigate(item.id);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 min-h-[42px] border transition-colors ${
                isActive
                  ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                  : 'bg-white border-[#D9DEE5] text-[#343D49] hover:border-[#963818] hover:text-[#171D26]'
              }`}
            >
              <NavIcon
                name={item.icon}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#D5E86C]' : 'text-[#963818]'
                }`}
              />
              <span>{targetLabel}</span>
              {isDashboardItem && pendingActionCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-[#FF6B35] text-[#171D26]'
                      : 'bg-[#171D26] text-[#F8F8F4]'
                  }`}
                >
                  {pendingActionCount}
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
      aria-label={isIt ? 'Menu area personale' : 'Personal area navigation'}
      className="kynexa-card-light p-2.5 space-y-1"
    >
      <p className="kynexa-eyebrow text-[#485361] px-3 pt-1.5 pb-1">
        {isIt ? 'Area personale' : 'Personal area'}
      </p>
      {items.map((item) => {
        const isDashboardItem = item.id === 'dashboard';
        const isActive = isDashboardItem
          ? nav.route === 'dashboard' &&
            selectedWorkspaceEnvironment === 'personal'
          : nav.route === item.id;
        const targetLabel = isDashboardItem
          ? isIt
            ? 'Riepilogo personale'
            : 'Personal summary'
          : item.label;

        return (
          <a
            key={item.id}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              if (isDashboardItem) {
                navigate('dashboard', undefined, {workspaceEnv: 'personal'});
              } else {
                navigate(item.id);
              }
            }}
            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-sm font-semibold transition-colors min-h-[44px] ${
              isActive
                ? 'bg-[#171D26] text-[#F8F8F4]'
                : 'text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <NavIcon
                name={item.icon}
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#D5E86C]' : 'text-[#963818]'
                }`}
              />
              <span className="truncate">{targetLabel}</span>
            </span>
            {isDashboardItem && pendingActionCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 bg-[#FF6B35] text-[#171D26]">
                {pendingActionCount}
              </span>
            )}
          </a>
        );
      })}
    </nav>
  );
};
