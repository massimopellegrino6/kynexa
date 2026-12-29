import React, {useState} from 'react';
import {Lock, Send} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {computeTrainerEconomics} from '../../utils/economicsUtils';
import {getLinkedTrainerProfile} from '../../navigation/navigationPermissions';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  computeProposalCapacity,
} from '../../utils/matchingUtils';

type TrainerTab = 'opportunities' | 'proposals' | 'requests' | 'economics';

export const TrainerDashboard: React.FC = () => {
  const {
    state,
    activeAccount,
    getAggregatedStats,
    createStageProposal,
    simulateCompatibleAdherents,
    updateProposalConditions,
    confirmProposalAsTrainer,
    markProposalCompleted,
    toggleParticipationAttendance,
    toggleParticipationPayment,
    toggleTrainerAvailability,
    proposeColleagueReferral,
    respondColleagueReferral,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<TrainerTab>('opportunities');
  const [propVenue, setPropVenue] = useState('Parco Villa Ghigi — Bologna');
  const [propDate, setPropDate] = useState('2027-05-15');
  const [propPrice, setPropPrice] = useState(120);
  const [propMin, setPropMin] = useState(8);
  const [propMaxDogs, setPropMaxDogs] = useState(10);
  const [propMaxAuditors, setPropMaxAuditors] = useState(3);
  const [simulateSeven, setSimulateSeven] = useState(true);

  const [editPriceMap, setEditPriceMap] = useState<Record<string, number>>({});
  const [editVenueMap, setEditVenueMap] = useState<Record<string, string>>({});

  const trainer = getLinkedTrainerProfile(activeAccount, state.trainers);

  if (!trainer) {
    return (
      <div className="kynexa-card-light p-6 sm:p-8 space-y-2">
        <h2 className="text-lg font-display font-bold text-[#171D26]">
          {isIt
            ? 'Profilo addestratore non associato'
            : 'No linked trainer profile'}
        </h2>
        <p className="text-sm text-[#485361]">
          {isIt
            ? `L’account ${activeAccount.name} ha il ruolo Addestratore ma non risulta ancora collegato a una scheda addestratore valida.`
            : `Account ${activeAccount.name} has the Trainer role but is not linked to a valid trainer profile.`}
        </p>
      </div>
    );
  }

  const bolognaAgg = getAggregatedStats(
    'Mantrailing',
    'Bologna',
    propDate,
    propPrice,
    'IT',
    trainer.id,
    undefined,
    false
  );
  const chicagoAgg = getAggregatedStats(
    'Mantrailing',
    'Chicago',
    '2027-06-15',
    140,
    'EN',
    undefined,
    undefined,
    false
  );

  const trainerProposals = state.stageProposals.filter(
    (p) => p.trainerId === trainer.id
  );
  const econ = computeTrainerEconomics(trainerProposals, state.pilotFeeEur);

  const trainerIndRequests = state.individualRequests.filter(
    (r) =>
      r.targetTrainerId === trainer.id ||
      r.referrals.some((ref) => ref.toColleagueId === trainer.id)
  );
  const colleagues = state.trainers.filter((tr) =>
    trainer.colleagueIds.includes(tr.id)
  );

  const tabs: {id: TrainerTab; label: string}[] = [
    {id: 'opportunities', label: isIt ? 'Opportunità' : 'Opportunities'},
    {
      id: 'proposals',
      label: isIt
        ? `Proposte ed eventi (${trainerProposals.length})`
        : `Proposals & events (${trainerProposals.length})`,
    },
    {
      id: 'requests',
      label: isIt
        ? `Incarichi e rete (${trainerIndRequests.length})`
        : `Requests & network (${trainerIndRequests.length})`,
    },
    {id: 'economics', label: isIt ? 'Economia pilota' : 'Pilot economics'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#CDD2D9] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'opportunities' && (
        <div className="space-y-6">
          {/* Service Availability */}
          <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold text-[#171D26]">
                  {isIt ? 'Disponibilità per servizio' : 'Service availability'}
                </h2>
                <p className="text-xs text-[#485361]">
                  {isIt
                    ? 'L’assenza di posti per l’accoglienza cani non blocca le proposte di stage.'
                    : 'Full boarding capacity does not block group workshops.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  ['lessons', isIt ? 'Lezioni individuali' : '1-on-1 lessons'],
                  ['boarding', isIt ? 'Accoglienza cani' : 'Dog boarding'],
                  ['workshops', isIt ? 'Trasferte e stage' : 'Workshops & travel'],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs"
                >
                  <span className="font-semibold text-[#171D26]">{label}</span>
                  <button
                    type="button"
                    onClick={() => toggleTrainerAvailability(trainer.id, key)}
                    className={`px-3.5 py-1.5 rounded-[10px] font-bold cursor-pointer min-h-[36px] transition-colors ${
                      trainer.availability[key]
                        ? 'bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF]'
                        : 'bg-white border border-[#626D7B] text-[#343D49]'
                    }`}
                  >
                    {trainer.availability[key]
                      ? isIt
                        ? 'Attivo'
                        : 'Active'
                      : isIt
                      ? 'Sospeso'
                      : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Aggregated Demand Opportunities (>=5 threshold enforced) + Create Proposal */}
          <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {isIt
                  ? `Opportunità da domanda aggregata (soglia ${ANONYMIZATION_MIN_THRESHOLD}+)`
                  : `Aggregated demand opportunities (${ANONYMIZATION_MIN_THRESHOLD}+ threshold)`}
              </h2>
              <p className="text-xs text-[#485361] mt-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                <span>
                  {isIt
                    ? 'I segmenti sotto le 5 persone sono soppressi. I singoli budget privati e i recapiti non sono mai visibili.'
                    : 'Segments below 5 people are suppressed. Individual private budgets and contacts are never shown.'}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-3">
                <div className="p-4 rounded-2xl border border-[#FF6B35] bg-[#171D26] text-[#F8F8F4] space-y-2.5 dark-focus-surface">
                  <p className="text-xs font-bold text-[#FF6B35]">
                    Mantrailing · Bologna
                  </p>
                  <p className="text-sm font-bold text-[#F8F8F4]">
                    {isIt ? 'Domanda territoriale attiva' : 'Active local demand'}
                  </p>
                  {bolognaAgg.visibleToTrainer && bolognaAgg.totalInterested !== null ? (
                    <dl className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-[#343D49] text-xs">
                      <div>
                        <dt className="text-[#D9DEE5]">
                          {isIt ? 'Interessati' : 'Interested'}
                        </dt>
                        <dd className="text-lg font-extrabold text-[#F8F8F4] tabular-nums">
                          {bolognaAgg.totalInterested}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#D9DEE5]">{isIt ? 'Data ok' : 'Date ok'}</dt>
                        <dd className="text-lg font-extrabold text-[#F8F8F4] tabular-nums">
                          {bolognaAgg.dateSegmentVisible && bolognaAgg.dateCompatible !== null
                            ? bolognaAgg.dateCompatible
                            : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#D9DEE5]">
                          {isIt ? `Accettano ${propPrice}€` : `Accept €${propPrice}`}
                        </dt>
                        <dd className="text-lg font-extrabold text-[#D5E86C] tabular-nums">
                          {bolognaAgg.priceSegmentVisible &&
                          bolognaAgg.priceAndDateCompatible !== null
                            ? bolognaAgg.priceAndDateCompatible
                            : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-xs text-[#D9DEE5] pt-2 border-t border-[#343D49]">
                      {isIt
                        ? `Segmento soppresso: meno di ${ANONYMIZATION_MIN_THRESHOLD} richieste compatibili per preservare l’anonimato.`
                        : `Segment suppressed: fewer than ${ANONYMIZATION_MIN_THRESHOLD} compatible requests to preserve anonymity.`}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-[#CDD2D9] bg-[#E8EBEF] text-xs space-y-1">
                  <p className="font-bold text-[#171D26]">
                    Mantrailing · Chicago (
                    {chicagoAgg.visibleToTrainer && chicagoAgg.totalInterested !== null
                      ? `${chicagoAgg.totalInterested} ${isIt ? 'interessati' : 'interested'}`
                      : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                    )
                  </p>
                  <p className="text-[#343D49]">
                    {chicagoAgg.visibleToTrainer
                      ? isIt
                        ? 'Soglia 5+ raggiunta · In attesa di docente locale.'
                        : '5+ threshold reached · Awaiting local trainer proposal.'
                      : isIt
                      ? 'Sotto la soglia di 5 richieste.'
                      : 'Below 5-request visibility threshold.'}
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createStageProposal({
                    trainerId: trainer.id,
                    discipline: 'Mantrailing',
                    titleIt: `Stage Mantrailing — ${propVenue.split('—')[0].trim()}`,
                    titleEn: `Mantrailing Workshop — Bologna`,
                    city: 'Bologna',
                    venue: propVenue,
                    date: propDate,
                    timeRange: '09:30 – 16:30',
                    language: 'IT',
                    currency: 'EUR',
                    price: propPrice,
                    minParticipants: propMin,
                    maxDogSpots: propMaxDogs,
                    maxAuditorSpots: propMaxAuditors,
                    deadline: '2027-05-05',
                    notesIt:
                      'Proposta creata dalla domanda aggregata su Bologna. Il docente conferma al raggiungimento del minimo.',
                    notesEn:
                      'Proposal created from aggregated Bologna demand. Trainer confirms once minimum threshold is met.',
                    simulateSevenCompatible: simulateSeven,
                  });
                  setTab('proposals');
                }}
                className="lg:col-span-7 p-4 sm:p-5 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-3"
              >
                <h3 className="text-sm font-display font-bold text-[#171D26]">
                  {isIt
                    ? 'Definisci condizioni dello stage (Bologna)'
                    : 'Set workshop terms (Bologna)'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Sede / Luogo' : 'Venue'}
                    </label>
                    <input
                      type="text"
                      value={propVenue}
                      onChange={(e) => setPropVenue(e.target.value)}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Data' : 'Date'}
                    </label>
                    <input
                      type="date"
                      value={propDate}
                      onChange={(e) => setPropDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Prezzo (€)' : 'Price (€)'}
                    </label>
                    <input
                      type="number"
                      value={propPrice}
                      onChange={(e) => setPropPrice(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Minimo aderenti' : 'Min spots'}
                    </label>
                    <input
                      type="number"
                      value={propMin}
                      onChange={(e) => setPropMin(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Max con cane' : 'Max dogs'}
                    </label>
                    <input
                      type="number"
                      value={propMaxDogs}
                      onChange={(e) => setPropMaxDogs(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#171D26] mb-1">
                      {isIt ? 'Max uditori' : 'Max auditors'}
                    </label>
                    <input
                      type="number"
                      value={propMaxAuditors}
                      onChange={(e) => setPropMaxAuditors(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#343D49] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateSeven}
                    onChange={(e) => setSimulateSeven(e.target.checked)}
                    className="accent-[#963818]"
                  />
                  <span>
                    {isIt
                      ? 'Simula subito 7 aderenti compatibili (così manca l’8° per la conferma)'
                      : 'Simulate 7 compatible adherents immediately (awaiting 8th to confirm)'}
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full px-4 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
                >
                  {isIt
                    ? 'Pubblica proposta e invita i compatibili'
                    : 'Publish proposal & invite compatible users'}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {tab === 'proposals' && (
        <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {isIt ? 'Proposte ed eventi del docente' : 'Trainer proposals & events'}
          </h2>

          <div className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
            {trainerProposals.map((prop) => {
              const cap = computeProposalCapacity(prop);
              const currentEditPrice = editPriceMap[prop.id] ?? prop.price;
              const currentEditVenue = editVenueMap[prop.id] ?? prop.venue;

              return (
                <div key={prop.id} className="py-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#BD431A]">
                        {t.collectiveCard.states[cap.displayStatus]} · {prop.city} ·{' '}
                        <span className="tabular-nums">
                          {formatLocalDate(prop.date, state.language)}
                        </span>{' '}
                        · v{prop.priceOrVenueVersion}
                      </div>
                      <h3 className="text-base font-bold text-[#171D26] mt-0.5">
                        {isIt ? prop.titleIt : prop.titleEn}
                      </h3>
                      <p className="text-xs text-[#485361]">
                        {prop.venue} ·{' '}
                        <strong className="tabular-nums text-[#171D26]">
                          {prop.price} {prop.currency}
                        </strong>{' '}
                        ·{' '}
                        <span className="tabular-nums font-bold text-[#171D26]">
                          {cap.validAdheredCount} / {prop.minParticipants}{' '}
                          {t.collectiveCard.explicitAdhesions.toLowerCase()}
                        </span>{' '}
                        · {t.common.withDog}: {cap.dogRemaining}/{prop.maxDogSpots} ·{' '}
                        {isIt ? 'Uditori' : 'Auditors'}: {cap.auditorRemaining}/
                        {prop.maxAuditorSpots}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {prop.status === 'proposed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => simulateCompatibleAdherents(prop.id, 7)}
                            className="px-3.5 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px] transition-colors"
                          >
                            {isIt ? 'Simula altri compatibili' : 'Simulate compatible'}
                          </button>
                          <button
                            type="button"
                            disabled={!cap.thresholdReached}
                            onClick={() => confirmProposalAsTrainer(prop.id)}
                            className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] disabled:bg-[#E8EBEF] disabled:text-[#485361] text-[#FFFFFF] text-xs font-bold cursor-pointer disabled:cursor-not-allowed min-h-[40px] transition-colors"
                          >
                            {cap.thresholdReached
                              ? isIt
                                ? 'Conferma stage'
                                : 'Confirm workshop'
                              : isIt
                              ? `Conferma bloccata (${cap.validAdheredCount}/${prop.minParticipants})`
                              : `Locked (${cap.validAdheredCount}/${prop.minParticipants})`}
                          </button>
                        </>
                      )}

                      {prop.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => markProposalCompleted(prop.id)}
                          className="px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-bold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                        >
                          {isIt
                            ? 'Segna evento svolto (49 € pilota)'
                            : 'Mark completed (€49 pilot)'}
                        </button>
                      )}
                    </div>
                  </div>

                  {prop.status !== 'completed' && (
                    <div className="pt-3 border-t border-[#E8EBEF] grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-[#343D49] mb-1">
                          {isIt ? 'Modifica sede' : 'Edit venue'}
                        </label>
                        <input
                          type="text"
                          value={currentEditVenue}
                          onChange={(e) =>
                            setEditVenueMap((prev) => ({
                              ...prev,
                              [prop.id]: e.target.value,
                            }))
                          }
                          className="w-full h-9 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#343D49] mb-1">
                          {isIt ? 'Modifica prezzo' : 'Edit price'}
                        </label>
                        <input
                          type="number"
                          value={currentEditPrice}
                          onChange={(e) =>
                            setEditPriceMap((prev) => ({
                              ...prev,
                              [prop.id]: Number(e.target.value),
                            }))
                          }
                          className="w-full h-9 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateProposalConditions(prop.id, {
                              price: currentEditPrice,
                              venue: currentEditVenue,
                            })
                          }
                          className="w-full h-9 px-3 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer transition-colors"
                        >
                          {isIt
                            ? 'Aggiorna condizioni (richiede riconferma)'
                            : 'Update terms (requires re-confirm)'}
                        </button>
                      </div>
                    </div>
                  )}

                  {prop.participations.length > 0 && (
                    <div className="pt-3 border-t border-[#E8EBEF] space-y-2">
                      <p className="text-[11px] font-bold text-[#343D49]">
                        {isIt
                          ? 'Elenco partecipanti (adesione, pagamento dichiarato, presenza)'
                          : 'Participant roster (adhesion, declared payment, attendance)'}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {prop.participations.map((part) => (
                          <div
                            key={part.id}
                            className="p-2.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="font-semibold text-[#171D26]">
                              {part.displayName} (
                              {part.spotType === 'with_dog'
                                ? t.common.withDog
                                : t.common.auditor}
                              ) ·{' '}
                              <span className="text-[#BD431A]">
                                {t.statuses[part.state]}
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleParticipationPayment(prop.id, part.accountId)
                                }
                                className={`px-2.5 py-1 rounded-[8px] border cursor-pointer transition-colors ${
                                  part.organizerPaymentDeclared
                                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534] font-semibold'
                                    : 'bg-white border-[#626D7B] text-[#343D49]'
                                }`}
                              >
                                {part.organizerPaymentDeclared
                                  ? isIt
                                    ? 'Quota ok'
                                    : 'Paid'
                                  : isIt
                                  ? 'Segna quota'
                                  : 'Mark paid'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleParticipationAttendance(
                                    prop.id,
                                    part.accountId,
                                    part.attendance === 'present' ? 'absent' : 'present'
                                  )
                                }
                                className={`px-2.5 py-1 rounded-[8px] border cursor-pointer transition-colors ${
                                  part.attendance === 'present'
                                    ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4] font-semibold'
                                    : 'bg-white border-[#626D7B] text-[#343D49]'
                                }`}
                              >
                                {part.attendance === 'present'
                                  ? isIt
                                    ? 'Presente'
                                    : 'Present'
                                  : isIt
                                  ? 'Presenza'
                                  : 'Attendance'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'requests' && (
        <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Richieste individuali e rinvio a colleghi (solo con consenso)'
                : 'Individual requests & colleague referrals (consent-gated)'}
            </h2>
            <p className="text-xs text-[#485361] mt-1">
              {isIt
                ? 'Un collega riceve i dettagli di un incarico solo dopo esplicita autorizzazione del richiedente.'
                : 'Colleagues receive request details only after explicit client consent.'}
            </p>
          </div>

          <div className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
            {trainerIndRequests.map((req) => {
              const isDirectTarget = req.targetTrainerId === trainer.id;
              const incomingReferral = req.referrals.find(
                (ref) => ref.toColleagueId === trainer.id
              );
              const detailsVisible =
                isDirectTarget || incomingReferral?.clientConsent === 'authorized';

              if (!detailsVisible) {
                return (
                  <div key={req.id} className="py-4 space-y-2 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-[#171D26]">
                          {isIt
                            ? `Segnalazione proposta da ${incomingReferral?.fromTrainerName || 'collega'} (in attesa di consenso cliente)`
                            : `Referral proposed by ${incomingReferral?.fromTrainerName || 'colleague'} (awaiting client consent)`}
                        </p>
                        <p className="text-[#343D49] mt-0.5">
                          {isIt
                            ? 'I dettagli della richiesta, il nome del cane e i recapiti restano nascosti finché il richiedente non autorizza il passaggio.'
                            : 'Request details, dog name, and contact info stay hidden until the client authorizes the referral.'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={req.id} className="py-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#171D26]">
                        {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                      </p>
                      <p className="text-[#485361]">
                        {req.dogName ? `${req.dogName} · ` : ''}
                        {req.dateWindow} ·{' '}
                        {isIt
                          ? 'Recapiti protetti fino ad autorizzazione'
                          : 'Contacts protected until authorization'}
                      </p>
                    </div>
                    <span className="font-bold text-[#BD431A]">
                      {t.statuses[req.status]}
                    </span>
                  </div>

                  {isDirectTarget && req.referrals.length === 0 && colleagues.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {colleagues.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() =>
                            proposeColleagueReferral({
                              requestId: req.id,
                              toColleagueId: col.id,
                              reasonIt: `Agenda piena nella data richiesta: ${col.name} (${col.city}) segue lo stesso approccio collaborativo.`,
                              reasonEn: `Schedule full on requested date: ${col.name} (${col.city}) uses the same collaborative approach.`,
                              financialDisclosureIt:
                                'Nessun compenso commerciale tra colleghi per questa segnalazione.',
                              financialDisclosureEn:
                                'No commercial referral fee between colleagues.',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px] transition-colors"
                        >
                          <Send className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                          <span>
                            {isIt
                              ? `Proponi rinvio a ${col.name} (${col.city})`
                              : `Propose referral to ${col.name}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {req.referrals.map((ref) => (
                    <div
                      key={ref.id}
                      className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-1.5"
                    >
                      <p className="font-bold text-[#171D26]">
                        {isIt ? 'Rinvio proposto a:' : 'Referral to:'}{' '}
                        {ref.toColleagueName} ({ref.toColleagueCity})
                      </p>
                      <p className="text-[#485361]">
                        {isIt ? 'Consenso cliente:' : 'Client consent:'}{' '}
                        <strong className="text-[#171D26]">{t.statuses[ref.clientConsent]}</strong> ·{' '}
                        {isIt ? 'Esito collega:' : 'Colleague response:'}{' '}
                        <strong className="text-[#171D26]">{t.statuses[ref.colleagueResponse]}</strong>
                      </p>
                      {ref.clientConsent === 'authorized' &&
                        ref.colleagueResponse === 'pending' && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                respondColleagueReferral(req.id, ref.id, 'accepted')
                              }
                              className="px-3.5 py-1.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] font-bold cursor-pointer min-h-[36px] transition-colors"
                            >
                              {isIt
                                ? 'Simula accettazione collega'
                                : 'Simulate colleague accept'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                respondColleagueReferral(req.id, ref.id, 'declined')
                              }
                              className="px-3.5 py-1.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[36px] transition-colors"
                            >
                              {isIt
                                ? 'Simula rinuncia (torna al richiedente)'
                                : 'Simulate decline (returns to owner)'}
                            </button>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'economics' && (
        <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Economia pilota (nessun addebito automatico)'
                : 'Pilot economics (no automatic billing)'}
            </h2>
            <p className="text-xs text-[#485361] mt-1">
              {isIt
                ? 'Separazione trasparente tra volume potenziale da adesioni, quote dichiarate dall’organizzatore, presenze sul campo e costo pilota di 49 € applicato solo agli eventi svolti.'
                : 'Clear separation between potential adhesion volume, organizer-declared payments, field attendance, and the €49 pilot fee applied strictly to completed events.'}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9]">
              <dt className="text-xs text-[#485361]">
                {isIt ? 'Volume potenziale delle vendite' : 'Potential sales volume'}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#171D26] tabular-nums mt-1">
                {econ.potentialSalesVolume} €
              </dd>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9]">
              <dt className="text-xs text-[#485361]">
                {isIt ? 'Adesioni confermate' : 'Confirmed adhesions'}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#171D26] tabular-nums mt-1">
                {econ.confirmedAdhesionsCount}
              </dd>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9]">
              <dt className="text-xs text-[#485361]">
                {isIt ? 'Pagamenti dichiarati' : 'Declared payments'}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#171D26] tabular-nums mt-1">
                {econ.declaredPaymentsCount}
              </dd>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9]">
              <dt className="text-xs text-[#485361]">
                {isIt ? 'Presenze registrate' : 'Recorded attendance'}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#171D26] tabular-nums mt-1">
                {econ.recordedAttendanceCount}
              </dd>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9]">
              <dt className="text-xs text-[#485361]">
                {isIt ? 'Ricavi effettivamente dichiarati' : 'Declared revenue'}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#171D26] tabular-nums mt-1">
                {econ.declaredRevenue} €
              </dd>
            </div>

            <div className="p-4 rounded-2xl bg-[#171D26] border border-[#343D49] text-[#F8F8F4] dark-focus-surface">
              <dt className="text-xs font-semibold text-[#D5E86C]">
                {isIt
                  ? `Costi della piattaforma (49 € × ${econ.completedEventsCount} svolti)`
                  : `Platform pilot cost (€49 × ${econ.completedEventsCount} completed)`}
              </dt>
              <dd className="text-2xl font-display font-extrabold text-[#F8F8F4] tabular-nums mt-1">
                {econ.platformPilotCost} €
              </dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
};
