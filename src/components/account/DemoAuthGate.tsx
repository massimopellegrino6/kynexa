import React from 'react';
import {ArrowLeft, ArrowRight, ShieldCheck, UserCheck} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {BrandMark} from '../BrandMark';

export const DemoAuthGate: React.FC = () => {
  const {state, loginDemoAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language];

  return (
    <div className="min-h-screen bg-[#F8F8F4] text-[#171D26] flex flex-col">
      <header className="sticky top-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="min-h-[44px] flex items-center"
            aria-label="KineXa Home"
          >
            <BrandMark variant="dark" />
          </a>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#D9DEE5] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] min-h-[40px] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
            <span>{isIt ? 'Torna alla home' : 'Back to home'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-2xl w-full kynexa-card-light p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#D9DEE5] pb-4">
            <p className="kynexa-eyebrow text-[#963818] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Accesso Demo Mode' : 'Demo Mode Sign In'}</span>
            </p>
            <h1 className="text-2xl font-display font-bold text-[#171D26]">
              {isIt
                ? 'Scegli un profilo per accedere a KineXa'
                : 'Choose a profile to sign in to KineXa'}
            </h1>
            <p className="text-sm text-[#485361] leading-relaxed">
              {isIt
                ? 'Dopo l’accesso verrai sempre portato nella tua area personalizzata (/area · vista Per te), da cui potrai scegliere eventuali ambienti professionali abilitati.'
                : 'After signing in you will always land on your personalized /area ("For you" view), where you can open any authorized workspace.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.values(state.accounts).map((acc) => {
              const orgMembership = state.organizationMemberships.find(
                (m) => m.accountId === acc.id && m.status === 'active'
              );
              const orgName = orgMembership
                ? state.adoptionOrganizations.find(
                    (o) => o.id === orgMembership.organizationId
                  )?.name
                : undefined;
              const subtitle = orgMembership
                ? `${
                    orgMembership.role === 'manager'
                      ? isIt
                        ? 'Referente'
                        : 'Manager'
                      : isIt
                      ? 'Volontario'
                      : 'Volunteer'
                  } · ${orgName || 'Ente'}`
                : acc.roles.map((r) => t.demoMenu.roles[r]).join(' + ');

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => loginDemoAccount(acc.id)}
                  className="text-left p-4 rounded-xl border border-[#D9DEE5] bg-white hover:border-[#963818] transition-colors flex items-center justify-between gap-3 min-h-[56px] cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-[#171D26] truncate flex items-center gap-1.5">
                      <UserCheck
                        className="w-3.5 h-3.5 text-[#963818] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{acc.name}</span>
                    </p>
                    <p className="text-xs text-[#485361] truncate">
                      {acc.city} · {subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[#963818] shrink-0"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
