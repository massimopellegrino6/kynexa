import React, {useEffect, useMemo, useState} from 'react';
import {AlertCircle, Send} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import type {BreederProfile, Litter} from '../../types/kynexa';
import {
  getEligibleHandoverRecipients,
  getTransferablePuppiesForLitter,
} from '../../utils/professionalWorkspaceSelectors';

interface HandoverInvitePanelProps {
  breeder: BreederProfile;
  litters: Litter[];
  initialLitterId?: string;
  initialPuppyId?: string;
  lockLitter?: boolean;
  onSuccess?: () => void;
}

export const HandoverInvitePanel: React.FC<HandoverInvitePanelProps> = ({
  breeder,
  litters,
  initialLitterId,
  initialPuppyId,
  lockLitter = false,
  onSuccess,
}) => {
  const {state, activeAccount, sendHandoverInvite} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const littersWithTransferable = useMemo(
    () =>
      litters.filter(
        (l) => getTransferablePuppiesForLitter(l, state.handoverInvites).length > 0
      ),
    [litters, state.handoverInvites]
  );

  const defaultLitterId = useMemo(() => {
    if (
      initialLitterId &&
      litters.some((l) => l.id === initialLitterId)
    ) {
      return initialLitterId;
    }
    return littersWithTransferable[0]?.id || litters[0]?.id || '';
  }, [initialLitterId, litters, littersWithTransferable]);

  const [selectedLitterId, setSelectedLitterId] = useState(defaultLitterId);
  const [selectedPuppyId, setSelectedPuppyId] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [showDemoRecipients, setShowDemoRecipients] = useState(false);

  useEffect(() => {
    if (initialLitterId && litters.some((l) => l.id === initialLitterId)) {
      setSelectedLitterId(initialLitterId);
    }
  }, [initialLitterId, litters]);

  const selectedLitter = useMemo(
    () => litters.find((l) => l.id === selectedLitterId),
    [litters, selectedLitterId]
  );

  const transferablePuppies = useMemo(
    () =>
      selectedLitter
        ? getTransferablePuppiesForLitter(selectedLitter, state.handoverInvites)
        : [],
    [selectedLitter, state.handoverInvites]
  );

  useEffect(() => {
    if (
      initialPuppyId &&
      transferablePuppies.some((p) => p.puppy.id === initialPuppyId)
    ) {
      setSelectedPuppyId(initialPuppyId);
      return;
    }
    if (!transferablePuppies.some((p) => p.puppy.id === selectedPuppyId)) {
      const firstAvailable = transferablePuppies.find(
        (p) => !p.hasActivePendingInvite
      );
      setSelectedPuppyId(
        firstAvailable?.puppy.id || transferablePuppies[0]?.puppy.id || ''
      );
    }
  }, [initialPuppyId, transferablePuppies, selectedPuppyId]);

  const eligibleRecipients = useMemo(
    () =>
      selectedLitter
        ? getEligibleHandoverRecipients(
            selectedLitter.id,
            breeder.id,
            state.breederApplications,
            state.accounts,
            activeAccount.id
          )
        : [],
    [
      selectedLitter,
      breeder.id,
      state.breederApplications,
      state.accounts,
      activeAccount.id,
    ]
  );

  const demoFallbackRecipients = useMemo(
    () =>
      Object.values(state.accounts).filter(
        (a) =>
          a.id !== activeAccount.id &&
          !eligibleRecipients.some((r) => r.account.id === a.id)
      ),
    [state.accounts, activeAccount.id, eligibleRecipients]
  );

  const displayedRecipients = useMemo(() => {
    const base = eligibleRecipients.map((r) => ({
      account: r.account,
      label:
        r.source === 'litter_application'
          ? isIt
            ? 'Candidatura cucciolata'
            : 'Litter application'
          : isIt
          ? 'Candidatura allevamento'
          : 'Kennel application',
    }));
    if (showDemoRecipients) {
      for (const acc of demoFallbackRecipients) {
        base.push({
          account: acc,
          label: isIt ? 'Account demo' : 'Demo account',
        });
      }
    }
    return base;
  }, [eligibleRecipients, showDemoRecipients, demoFallbackRecipients, isIt]);

  useEffect(() => {
    if (!displayedRecipients.some((r) => r.account.id === selectedRecipientId)) {
      setSelectedRecipientId(displayedRecipients[0]?.account.id || '');
    }
  }, [displayedRecipients, selectedRecipientId]);

  const selectedPuppyEntry = transferablePuppies.find(
    (p) => p.puppy.id === selectedPuppyId
  );

  const canSubmit = Boolean(
    selectedLitter &&
      selectedPuppyEntry &&
      !selectedPuppyEntry.hasActivePendingInvite &&
      selectedRecipientId
  );

  if (litters.length === 0) {
    return (
      <div className="p-4 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs text-[#485361]">
        {isIt
          ? 'Nessuna cucciolata disponibile per questo allevamento.'
          : 'No litters available for this kennel.'}
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit || !selectedLitter) return;
        const res = sendHandoverInvite(
          selectedLitter.id,
          selectedPuppyId,
          selectedRecipientId
        );
        if (res.ok && onSuccess) onSuccess();
      }}
      className="p-4 sm:p-5 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <label
            htmlFor="handover-litter"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {isIt ? '1. Cucciolata autorizzata' : '1. Authorized litter'}
          </label>
          <select
            id="handover-litter"
            value={selectedLitterId}
            disabled={lockLitter}
            onChange={(e) => setSelectedLitterId(e.target.value)}
            className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] disabled:bg-[#E8EBEF]"
          >
            {litters.map((lit) => (
              <option key={lit.id} value={lit.id}>
                {isIt ? lit.titleIt : lit.titleEn} ({lit.breed})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="handover-puppy"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {isIt ? '2. Cucciolo trasferibile' : '2. Transferable puppy'}
          </label>
          <select
            id="handover-puppy"
            value={selectedPuppyId}
            onChange={(e) => setSelectedPuppyId(e.target.value)}
            disabled={transferablePuppies.length === 0}
            className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] disabled:bg-[#E8EBEF]"
          >
            {transferablePuppies.length === 0 ? (
              <option value="">
                {isIt
                  ? 'Nessun cucciolo trasferibile'
                  : 'No transferable puppies'}
              </option>
            ) : (
              transferablePuppies.map(({puppy, hasActivePendingInvite}) => (
                <option key={puppy.id} value={puppy.id}>
                  {puppy.name} ({puppy.sex}) — {t.statuses[puppy.status]}
                  {hasActivePendingInvite
                    ? isIt
                      ? ' [Invito attivo]'
                      : ' [Pending invite]'
                    : ''}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="handover-recipient"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {isIt ? '3. Famiglia destinataria' : '3. Recipient family'}
          </label>
          <select
            id="handover-recipient"
            value={selectedRecipientId}
            onChange={(e) => setSelectedRecipientId(e.target.value)}
            disabled={displayedRecipients.length === 0}
            className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] disabled:bg-[#E8EBEF]"
          >
            {displayedRecipients.length === 0 ? (
              <option value="">
                {isIt
                  ? 'Nessuna candidatura collegata'
                  : 'No linked application'}
              </option>
            ) : (
              displayedRecipients.map(({account, label}) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.city}) · {label}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {selectedPuppyEntry?.hasActivePendingInvite && (
        <p className="text-xs text-[#963818] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {isIt
              ? 'Questo cucciolo ha già un invito di affido attivo. Revocalo prima di crearne uno nuovo.'
              : 'This puppy already has an active handover invite. Revoke it before creating a new one.'}
          </span>
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-[11px] text-[#485361] cursor-pointer">
          <input
            type="checkbox"
            checked={showDemoRecipients}
            onChange={(e) => setShowDemoRecipients(e.target.checked)}
            className="accent-[#171D26]"
          />
          <span>
            {isIt
              ? 'Modalità demo: mostra altri account di prova oltre alle candidature attive'
              : 'Demo mode: include other test accounts beyond active applications'}
          </span>
        </label>

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] disabled:bg-[#E8EBEF] disabled:text-[#626D7B] text-[#171D26] text-xs font-bold cursor-pointer disabled:cursor-not-allowed min-h-[42px] transition-colors shrink-0"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isIt ? 'Crea invito di affido' : 'Create handover invite'}</span>
        </button>
      </div>
    </form>
  );
};
