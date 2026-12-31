import React from 'react';
import {ArrowLeft, Lock} from 'lucide-react';
import {useKynexa} from '../../../context/KynexaContext';
import {copy} from '../../../i18n/translations';
import type {
  AdoptionOrganization,
  OrganizationMembership,
} from '../../../types/adoptions';
import {getAuthorizedOrgMemberships} from '../../../utils/adoptionUtils';

interface AdoptionGuardProps {
  requireManager?: boolean;
  children: (ctx: {
    memberships: OrganizationMembership[];
    primaryMembership: OrganizationMembership;
    organizations: AdoptionOrganization[];
    isManager: boolean;
  }) => React.ReactNode;
}

export const AdoptionWorkspaceGuard: React.FC<AdoptionGuardProps> = ({
  requireManager = false,
  children,
}) => {
  const {state, activeAccount, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const memberships = getAuthorizedOrgMemberships(
    activeAccount,
    state.organizationMemberships
  );
  const isManager = memberships.some((m) => m.role === 'manager');

  if (memberships.length === 0 || (requireManager && !isManager)) {
    return (
      <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 sm:p-8 space-y-4 max-w-2xl">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1B4332]">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Area Adozioni Ente' : 'Organization Adoptions Workspace'}</span>
        </div>
        <h1 className="kynexa-h3 text-[#171D26]">
          {memberships.length === 0
            ? isIt
              ? 'Accesso riservato a referenti e volontari di un’associazione'
              : 'Access restricted to organization managers and volunteers'
            : isIt
            ? 'Sezione riservata ai referenti dell’associazione'
            : 'Section restricted to organization managers'}
        </h1>
        <p className="text-sm text-[#3D4E45] leading-relaxed">
          {memberships.length === 0
            ? isIt
              ? `L’account attivo (${activeAccount.name}) non appartiene ad alcuna associazione di adozione. Puoi cambiare account dimostrativo dal menu Demo in alto.`
              : `The active account (${activeAccount.name}) does not belong to an adoption organization. Switch demo account from the top Demo menu.`
            : isIt
            ? `L’account attivo (${activeAccount.name}) opera come volontario: può gestire solo le candidature assegnate, mentre schede cani e appelli sono gestiti dal referente.`
            : `The active account (${activeAccount.name}) operates as a volunteer: you can manage assigned applications, while dog profiles and listings are managed by organization managers.`}
        </p>
        <div className="pt-2 flex flex-wrap gap-2.5">
          {memberships.length > 0 ? (
            <button
              type="button"
              onClick={() => navigate('adoption_workspace')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{isIt ? 'Torna alle candidature' : 'Back to applications'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('adoptions')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{isIt ? 'Vai alle Adozioni pubbliche' : 'Go to public Adoptions'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-[#C6D1CA] bg-white hover:bg-[#EDF4F0] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
          >
            <span>{t.nav.personalArea}</span>
          </button>
        </div>
      </div>
    );
  }

  const orgIds = new Set(memberships.map((m) => m.organizationId));
  const organizations = state.adoptionOrganizations.filter((o) =>
    orgIds.has(o.id)
  );
  const primaryMembership =
    memberships.find((m) => m.role === 'manager') || memberships[0];

  return (
    <>
      {children({
        memberships,
        primaryMembership,
        organizations,
        isManager,
      })}
    </>
  );
};
