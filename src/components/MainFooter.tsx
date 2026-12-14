import React from 'react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {BrandMark} from './BrandMark';

export const MainFooter: React.FC = () => {
  const {
    state,
    nav,
    navigate,
    setLanguage,
    resetDemo,
    switchDemoAccount,
    switchActiveRole,
    activeAccount,
  } = useKynexa();

  const t = copy[state.language];
  const f = t.home.v2.footer;

  const goAcademy = () => {
    if (nav.route !== 'home') {
      navigate('home');
      window.setTimeout(() => {
        document.getElementById('academy')?.scrollIntoView({behavior: 'smooth'});
      }, 120);
      return;
    }
    document.getElementById('academy')?.scrollIntoView({behavior: 'smooth'});
  };

  const openProArea = () => {
    if (activeAccount.activeRole === 'trainer') {
      navigate('dashboard');
      return;
    }
    if (activeAccount.roles.includes('trainer')) {
      switchActiveRole('trainer');
      navigate('dashboard');
      return;
    }
    switchDemoAccount('acc_trainer');
    navigate('dashboard');
  };

  const footerLinkClass =
    'text-sm text-[#DDD1C2] hover:text-[#FFB347] transition-colors text-left cursor-pointer py-1';

  return (
    <footer className="bg-[#211710] text-[#F5EDE2] border-t border-[#FFB347]/15 pb-24 md:pb-12 pt-12 sm:pt-14">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="cursor-pointer inline-flex items-center"
              aria-label="Kynexa Home"
            >
              <BrandMark variant="light" />
            </button>
            <p className="text-sm text-[#E5D9CA] leading-relaxed max-w-xs">
              {t.brandTagline}
            </p>
            <p className="text-xs text-[#B6A593] leading-relaxed max-w-xs">
              {f.demoDisclaimer}
            </p>
          </div>

          {/* 4 Structured Link Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB347]">
                {f.colExplore}
              </h3>
              <ul className="space-y-1.5 flex flex-col items-start">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
                    className={footerLinkClass}
                  >
                    {f.linkTrainers}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('breeders')}
                    className={footerLinkClass}
                  >
                    {f.linkBreeders}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('events')}
                    className={footerLinkClass}
                  >
                    {f.linkEvents}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={goAcademy}
                    className={footerLinkClass}
                  >
                    {f.linkAcademy}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB347]">
                {f.colCommunity}
              </h3>
              <ul className="space-y-1.5 flex flex-col items-start">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('events')}
                    className={footerLinkClass}
                  >
                    {f.linkForming}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('requests')}
                    className={footerLinkClass}
                  >
                    {f.linkRequests}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('orientation')}
                    className={footerLinkClass}
                  >
                    {f.linkOrientation}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('magazine')}
                    className={footerLinkClass}
                  >
                    {f.linkMagazine}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB347]">
                {f.colPros}
              </h3>
              <ul className="space-y-1.5 flex flex-col items-start">
                <li>
                  <button
                    type="button"
                    onClick={openProArea}
                    className={footerLinkClass}
                  >
                    {f.linkProDashboard}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('requests')}
                    className={footerLinkClass}
                  >
                    {f.linkProRequests}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB347]">
                {f.colKynexa}
              </h3>
              <ul className="space-y-1.5 flex flex-col items-start">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className={footerLinkClass}
                  >
                    {t.nav.profile} ({activeAccount.name.split(' ')[0]})
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={resetDemo}
                    className="text-sm text-[#FFB347] hover:text-[#FFD28E] hover:underline transition-colors text-left cursor-pointer py-1"
                  >
                    {f.linkResetDemo}
                  </button>
                </li>
                <li className="pt-2">
                  <div className="inline-flex items-center rounded-full border border-[#FFB347]/25 p-0.5 bg-[#160E09]">
                    <button
                      type="button"
                      onClick={() => setLanguage('it')}
                      className={`px-2.5 py-1 text-xs font-bold rounded-full cursor-pointer transition-colors ${
                        state.language === 'it'
                          ? 'bg-[#FFB347] text-[#211710]'
                          : 'text-[#DDD1C2] hover:text-[#FFFCF7]'
                      }`}
                    >
                      IT
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={`px-2.5 py-1 text-xs font-bold rounded-full cursor-pointer transition-colors ${
                        state.language === 'en'
                          ? 'bg-[#FFB347] text-[#211710]'
                          : 'text-[#DDD1C2] hover:text-[#FFFCF7]'
                      }`}
                    >
                      EN
                    </button>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#FFB347]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#B6A593]">
          <span>
            Kynexa · Bologna · Modena · {state.language === 'it' ? 'Parigi' : 'Paris'} · Chicago
          </span>
          <span>{t.common.demoDataNote}</span>
        </div>
      </div>
    </footer>
  );
};
