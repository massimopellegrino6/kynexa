import React from 'react';
import {useKynexa} from '../../context/KynexaContext';
import {getTrainerSectionNavItems} from '../../navigation/navigationSelectors';
import {NavIcon} from '../navigation/NavIcon';

interface TrainerWorkspaceNavProps {
  variant: 'sidebar' | 'compact';
  pendingCount?: number;
}

export const TrainerWorkspaceNav: React.FC<TrainerWorkspaceNavProps> = ({
  variant,
  pendingCount = 0,
}) => {
  const {state, nav, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const items = getTrainerSectionNavItems(state.language);

  if (variant === 'compact') {
    return (
      <nav
        aria-label={isIt ? 'Menu addestratore' : 'Trainer menu'}
        className="flex items-center gap-2 overflow-x-auto kynexa-hscroll pb-1 -mx-1 px-1"
      >
        {items.map((item) => {
          const isActive = nav.route === item.id;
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
                  ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4] dark-focus-surface'
                  : 'bg-white border-[#D9DEE5] text-[#343D49] hover:border-[#963818] hover:text-[#171D26]'
              }`}
            >
              <NavIcon
                name={item.icon}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#D5E86C]' : 'text-[#963818]'
                }`}
              />
              <span>{item.label}</span>
              {item.id === 'trainer_workspace' && pendingCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-[4px] bg-[#FF6B35] text-[#171D26] text-[10px] font-bold tabular-nums leading-none">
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
      aria-label={isIt ? 'Menu addestratore' : 'Trainer menu'}
      className="kynexa-card-light p-2.5 space-y-1"
    >
      <p className="kynexa-eyebrow text-[#485361] px-3 pt-1.5 pb-1">
        {isIt ? 'Area addestratore' : 'Trainer workspace'}
      </p>
      {items.map((item) => {
        const isActive = nav.route === item.id;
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
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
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
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'trainer_workspace' && pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FF6B35] text-[#171D26] text-[10px] font-bold tabular-nums leading-none shrink-0">
                {pendingCount}
              </span>
            )}
          </a>
        );
      })}
    </nav>
  );
};
