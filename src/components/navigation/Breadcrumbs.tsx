import React from 'react';
import {ChevronRight} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {getBreadcrumbs} from '../../navigation/navigationSelectors';
import type {PageRoute} from '../../types/kynexa';

interface BreadcrumbsProps {
  route?: PageRoute;
  detailId?: string;
  detailLabel?: string;
  className?: string;
  darkSurface?: boolean;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  route,
  detailId,
  detailLabel,
  className = '',
  darkSurface = false,
}) => {
  const {state, nav, navigate} = useKynexa();
  const targetRoute = route || nav.route;
  const items = getBreadcrumbs(targetRoute, state.language, {
    detailId: detailId ?? nav.detailId,
    detailLabel,
  });

  if (items.length <= 1) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`text-xs ${darkSurface ? 'text-[#D9DEE5]' : 'text-[#626D7B]'} ${className}`}
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, idx) => (
          <li key={`${item.route}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            {idx > 0 && (
              <ChevronRight
                className="w-3.5 h-3.5 shrink-0 opacity-65"
                aria-hidden="true"
              />
            )}
            {item.isCurrent ? (
              <span
                aria-current="page"
                className={`font-semibold truncate max-w-[260px] ${
                  darkSurface ? 'text-[#F8F8F4]' : 'text-[#171D26]'
                }`}
              >
                {item.label}
              </span>
            ) : (
              <a
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.route, item.detailId);
                }}
                className={`font-medium transition-colors truncate max-w-[180px] ${
                  darkSurface
                    ? 'hover:text-[#FF6B35] text-[#D9DEE5]'
                    : 'hover:text-[#BD431A] text-[#485361]'
                }`}
              >
                {item.label}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};
