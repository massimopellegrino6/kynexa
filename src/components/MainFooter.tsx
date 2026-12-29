import React from 'react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {getFooterNavColumns} from '../navigation/navigationSelectors';
import {buildUrlFromRoute} from '../navigation/routeCodec';
import {BrandMark} from './BrandMark';

export const MainFooter: React.FC = () => {
  const {state, navigate, setLanguage, resetDemo} = useKynexa();

  const t = copy[state.language];
  const f = t.home.v2.footer;
  const isIt = state.language === 'it';
  const columns = getFooterNavColumns(state.language);

  const columnTitle: Record<(typeof columns)[number]['id'], string> = {
    platform: isIt ? 'Piattaforma' : 'Platform',
    community: isIt ? 'Approfondimenti' : 'Resources',
    professionals: f.colPros,
    account: f.colKynexa,
  };

  const footerLinkClass =
    'text-sm text-[#D9DEE5] hover:text-[#FF6B35] transition-colors text-left py-1 inline-block';

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    fn: () => void
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    fn();
  };

  return (
    <footer className="dark-focus-surface bg-[#171D26] text-[#F8F8F4] border-t border-[#252D38] pb-24 md:pb-12 pt-12 sm:pt-14">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <a
              href={buildUrlFromRoute('home')}
              onClick={(e) => handleLinkClick(e, () => navigate('home'))}
              className="inline-flex items-center"
              aria-label="KineXa Home"
            >
              <BrandMark variant="light" />
            </a>
            <p className="text-sm text-[#E8EBEF] leading-relaxed max-w-xs">
              {t.brandTagline}
            </p>
            <p className="text-xs text-[#A4ADB9] leading-relaxed max-w-xs">
              {f.demoDisclaimer}
            </p>
          </div>

          {/* 4 Registry-Driven Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            {columns.map((col) => (
              <div key={col.id} className="space-y-3">
                <h3
                  className={`kynexa-eyebrow ${
                    col.id === 'account' ? 'text-[#D5E86C]' : 'text-[#FF6B35]'
                  }`}
                >
                  {columnTitle[col.id]}
                </h3>
                <ul className="space-y-1.5 flex flex-col items-start">
                  {col.items.map((item) => (
                    <li key={item.id}>
                      <a
                        href={item.href}
                        onClick={(e) =>
                          handleLinkClick(e, () => navigate(item.id))
                        }
                        className={footerLinkClass}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}

                  {col.id === 'account' && (
                    <>
                      <li>
                        <button
                          type="button"
                          onClick={resetDemo}
                          className="text-sm text-[#D5E86C] hover:text-[#F8F8F4] hover:underline transition-colors text-left cursor-pointer py-1"
                        >
                          {f.linkResetDemo}
                        </button>
                      </li>
                      <li className="pt-2">
                        <div className="inline-flex items-center rounded-[10px] border border-[#343D49] p-0.5 bg-[#0C1017]">
                          <button
                            type="button"
                            aria-pressed={state.language === 'it'}
                            onClick={() => setLanguage('it')}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
                              state.language === 'it'
                                ? 'bg-[#FF6B35] text-[#171D26]'
                                : 'text-[#D9DEE5] hover:text-[#F8F8F4]'
                            }`}
                          >
                            IT
                          </button>
                          <button
                            type="button"
                            aria-pressed={state.language === 'en'}
                            onClick={() => setLanguage('en')}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
                              state.language === 'en'
                                ? 'bg-[#FF6B35] text-[#171D26]'
                                : 'text-[#D9DEE5] hover:text-[#F8F8F4]'
                            }`}
                          >
                            EN
                          </button>
                        </div>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-[#252D38] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#A4ADB9]">
          <span>
            KineXa · Bologna · Modena · {isIt ? 'Parigi' : 'Paris'} · Chicago
          </span>
          <span>{t.common.demoDataNote}</span>
        </div>
      </div>
    </footer>
  );
};
