import React from 'react';
import {useKynexa} from '../../context/KynexaContext';
import {
  getActiveMobileTab,
  getMobileBottomNavItems,
} from '../../navigation/navigationSelectors';
import {NavIcon} from './NavIcon';

export const MobileBottomNav: React.FC = () => {
  const {state, nav, navigate} = useKynexa();
  const items = getMobileBottomNavItems(state.language);
  const activeTab = getActiveMobileTab(nav.route);

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-t border-[#D9DEE5] pb-[env(safe-area-inset-bottom)]"
      aria-label={state.language === 'it' ? 'Navigazione mobile' : 'Mobile navigation'}
    >
      <div className="h-[60px] grid grid-cols-5 items-center">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.id);
              }}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] px-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#BD431A] font-bold'
                  : 'text-[#626D7B] hover:text-[#171D26]'
              }`}
            >
              <NavIcon name={item.icon} className="w-5 h-5 shrink-0" />
              <span className="mt-0.5 truncate max-w-[68px]">{item.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};
