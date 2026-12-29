import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {IMAGES} from '../../data/seedData';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Litter} from '../../types/kynexa';
import type {
  IndividualPuppyStatus,
  LitterCreationInput,
  LitterParentReference,
  LitterStatus,
  LitterVisibility,
  LitterVisibilitySettings as VisibilitySettingsType,
  ParentLinkMode,
} from '../../types/litters';
import {getCurrentIsoDate} from '../../utils/dateUtils';
import {saveLitterMediaBlob} from '../../utils/litterImageStorage';
import {
  DEFAULT_VISIBILITY_SETTINGS,
  getLitterVisibility,
  getLitterVisibilitySettings,
} from '../../utils/litterPermissions';
import {
  findPotentialDuplicateDogs,
  validateParentPairing,
} from '../../utils/litterRelationships';
import {getLinkedBreederProfile} from '../../navigation/navigationPermissions';
import {validateLitterCreationInput} from '../../utils/litterUtils';
import {ImageWithFallback} from '../ImageWithFallback';

interface LitterCreationWizardProps {
  mode: 'create' | 'edit';
  initialHistorical?: boolean;
  existingLitter?: Litter;
  onDone: (litterId?: string) => void;
  onCancel: () => void;
}

const COVER_PRESETS = [
  {
    labelIt: 'Cucciolata nel prato',
    labelEn: 'Puppies on grass',
    url: IMAGES.breedersLagottoLitter,
  },
  {
    labelIt: 'Allevatore e natura',
    labelEn: 'Breeder & meadow',
    url: IMAGES.lagottoBreeder,
  },
  {
    labelIt: 'Cucciolo tra le braccia',
    labelEn: 'Puppy in arms',
    url: IMAGES.lagottoPuppyArms,
  },
  {
    labelIt: 'Cucciolo in casa',
    labelEn: 'Puppy at home',
    url: IMAGES.academyPuppyHome,
  },
  {
    labelIt: 'Border Collie sul campo',
    labelEn: 'Border Collie outdoors',
    url: IMAGES.academyBorderCollie,
  },
];

export const LitterCreationWizard: React.FC<LitterCreationWizardProps> = ({
  mode,
  initialHistorical = false,
  existingLitter,
  onDone,
  onCancel,
}) => {
  const {state, activeAccount, createLitter, updateLitter} = useKynexa();
  const isIt = state.language === 'it';
  const t = litterCopy[state.language];
  const today = getCurrentIsoDate();

  const breeder =
    getLinkedBreederProfile(activeAccount, state.breeders) || undefined;

  const [step, setStep] = useState(0);
  const [creationMode, setCreationMode] = useState<'active' | 'historical'>(
    existingLitter?.isHistorical
      ? 'historical'
      : initialHistorical
      ? 'historical'
      : 'active'
  );

  // Step 1: Identity
  const [titleIt, setTitleIt] = useState(existingLitter?.titleIt || '');
  const [titleEn, setTitleEn] = useState(existingLitter?.titleEn || '');
  const [breed, setBreed] = useState(
    existingLitter?.breed || breeder?.breeds[0] || 'Lagotto Romagnolo'
  );
  const [city, setCity] = useState(
    existingLitter?.city || breeder?.city || 'Bologna'
  );
  const [region, setRegion] = useState(
    existingLitter?.region || breeder?.region || 'Emilia-Romagna'
  );
  const [country, setCountry] = useState(
    existingLitter?.country || breeder?.country || 'Italia'
  );
  const [plannedPeriod, setPlannedPeriod] = useState(
    existingLitter?.plannedPeriod || ''
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    existingLitter?.coverImageUrl || IMAGES.breedersLagottoLitter
  );

  // Step 2: Parents
  const [motherRef, setMotherRef] = useState<LitterParentReference>(
    existingLitter?.motherRef || {
      role: 'mother',
      mode: 'external',
      externalName: '',
      breed: breeder?.breeds[0] || 'Lagotto Romagnolo',
    }
  );
  const [fatherRef, setFatherRef] = useState<LitterParentReference>(
    existingLitter?.fatherRef || {
      role: 'father',
      mode: 'external',
      externalName: '',
      breed: breeder?.breeds[0] || 'Lagotto Romagnolo',
    }
  );

  // Step 3: Status & Dates
  const [status, setStatus] = useState<LitterStatus>(
    existingLitter?.status || (initialHistorical ? 'historical' : 'planned')
  );
  const [applicationsOpen, setApplicationsOpen] = useState(
    existingLitter ? Boolean(existingLitter.applicationsOpen) : false
  );
  const [matingDate, setMatingDate] = useState(existingLitter?.matingDate || '');
  const [expectedDate, setExpectedDate] = useState(
    existingLitter?.expectedDate || ''
  );
  const [actualBirthDate, setActualBirthDate] = useState(
    existingLitter?.actualBirthDate || ''
  );

  // Step 4: Numbers & Initial puppies (historical / already born)
  const [expectedPuppiesCount, setExpectedPuppiesCount] = useState(
    existingLitter?.expectedPuppiesCount || 6
  );
  const [maleCount, setMaleCount] = useState(existingLitter?.maleCount || 3);
  const [femaleCount, setFemaleCount] = useState(
    existingLitter?.femaleCount || 3
  );
  const [initialPuppies, setInitialPuppies] = useState<
    NonNullable<LitterCreationInput['initialPuppies']>
  >(() =>
    existingLitter
      ? []
      : initialHistorical
      ? [
          {
            name: 'Zafferano',
            sex: 'M',
            coatIt: 'Bianco arancio',
            coatEn: 'White & orange',
            status: 'placement_completed',
          },
          {
            name: 'Viola',
            sex: 'F',
            coatIt: 'Marrone roano',
            coatEn: 'Brown roan',
            status: 'placement_completed',
          },
        ]
      : []
  );
  const [confirmHistoricalDuplicates, setConfirmHistoricalDuplicates] =
    useState(false);

  // Step 5: Story
  const [storyIt, setStoryIt] = useState(existingLitter?.storyIt || '');
  const [storyEn, setStoryEn] = useState(existingLitter?.storyEn || '');
  const [selectionCriteriaIt, setSelectionCriteriaIt] = useState(
    existingLitter?.selectionCriteriaIt || ''
  );
  const [selectionCriteriaEn, setSelectionCriteriaEn] = useState(
    existingLitter?.selectionCriteriaEn || ''
  );

  // Step 6: Visibility
  const [visibility, setVisibility] = useState<LitterVisibility>(
    existingLitter ? getLitterVisibility(existingLitter) : 'public'
  );
  const [visibilitySettings, setVisibilitySettings] =
    useState<VisibilitySettingsType>(
      existingLitter
        ? getLitterVisibilitySettings(existingLitter)
        : {...DEFAULT_VISIBILITY_SETTINGS}
    );

  const [formError, setFormError] = useState('');

  const femaleDogs = useMemo(
    () => state.dogs.filter((d) => d.sex === 'F' && !d.archived),
    [state.dogs]
  );
  const maleDogs = useMemo(
    () => state.dogs.filter((d) => d.sex === 'M' && !d.archived),
    [state.dogs]
  );

  const existingDogIds = useMemo(
    () =>
      existingLitter
        ? existingLitter.puppies
            .map((p) => p.dogId)
            .filter((id): id is string => Boolean(id))
        : [],
    [existingLitter]
  );

  const parentValidation = useMemo(
    () =>
      validateParentPairing(
        motherRef,
        fatherRef,
        state.dogs,
        state.litters,
        breeder,
        existingDogIds,
        actualBirthDate || undefined
      ),
    [
      motherRef,
      fatherRef,
      state.dogs,
      state.litters,
      breeder,
      existingDogIds,
      actualBirthDate,
    ]
  );

  const duplicateWarnings = useMemo(() => {
    if (creationMode !== 'historical' || initialPuppies.length === 0) return [];
    const targetYear = actualBirthDate
      ? Number(actualBirthDate.slice(0, 4))
      : undefined;
    return initialPuppies.flatMap((p) =>
      findPotentialDuplicateDogs(
        {name: p.name, breed, birthYear: targetYear},
        state.dogs
      )
    );
  }, [creationMode, initialPuppies, actualBirthDate, breed, state.dogs]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ref = await saveLitterMediaBlob(`cover_${Date.now()}`, file);
    if (ref) setCoverImageUrl(ref);
  };

  const switchMode = (nextMode: 'active' | 'historical') => {
    if (mode === 'edit') return;
    setCreationMode(nextMode);
    if (nextMode === 'historical') {
      setStatus('historical');
      setApplicationsOpen(false);
    } else if (status === 'historical') {
      setStatus('planned');
    }
  };

  const buildPayload = (
    overrideVisibility?: LitterVisibility
  ): LitterCreationInput => ({
    mode: creationMode,
    titleIt: titleIt.trim() || titleEn.trim(),
    titleEn: titleEn.trim() || titleIt.trim(),
    breed: breed.trim(),
    city: city.trim(),
    region: region.trim(),
    country: country.trim() || 'Italia',
    plannedPeriod:
      plannedPeriod.trim() ||
      (actualBirthDate ? actualBirthDate.slice(0, 7) : 'Da definire'),
    status: creationMode === 'historical' ? 'historical' : status,
    applicationsOpen:
      creationMode === 'historical' ? false : applicationsOpen,
    matingDate: matingDate || undefined,
    expectedDate: expectedDate || undefined,
    actualBirthDate: actualBirthDate || undefined,
    expectedPuppiesCount,
    maleCount,
    femaleCount,
    storyIt:
      storyIt.trim() ||
      (isIt
        ? 'Cucciolata seguita con attenzione alla socializzazione e alla crescita equilibrata.'
        : 'Litter raised with thoughtful socialization and balanced early development.'),
    storyEn:
      storyEn.trim() ||
      storyIt.trim() ||
      'Litter raised with thoughtful socialization and balanced early development.',
    selectionCriteriaIt: selectionCriteriaIt.trim() || undefined,
    selectionCriteriaEn:
      selectionCriteriaEn.trim() || selectionCriteriaIt.trim() || undefined,
    coverImageUrl,
    visibility: overrideVisibility || visibility,
    visibilitySettings,
    motherRef:
      motherRef.externalName || motherRef.dogId || motherRef.parentDogId
        ? motherRef
        : undefined,
    fatherRef:
      fatherRef.externalName || fatherRef.dogId || fatherRef.parentDogId
        ? fatherRef
        : undefined,
    allowDuplicateHistoricalDogs: confirmHistoricalDuplicates,
    initialPuppies:
      mode === 'create' && initialPuppies.length > 0
        ? initialPuppies
        : undefined,
  });

  const handleSubmit = (overrideVisibility?: LitterVisibility) => {
    const payload = buildPayload(overrideVisibility);
    const inputCheck = validateLitterCreationInput(payload, today);
    if (!inputCheck.valid) {
      setFormError(
        (isIt ? inputCheck.messageIt : inputCheck.messageEn) ||
          'Controlla i dati inseriti.'
      );
      return;
    }
    if (!parentValidation.valid) {
      setFormError(
        (isIt ? parentValidation.messageIt : parentValidation.messageEn) ||
          'Relazione genitori non valida.'
      );
      return;
    }
    if (
      mode === 'create' &&
      duplicateWarnings.length > 0 &&
      !confirmHistoricalDuplicates
    ) {
      setFormError(
        isIt
          ? 'Conferma di aver verificato le possibili schede cane già esistenti prima di salvare.'
          : 'Please confirm that you reviewed potential duplicate dog profiles before saving.'
      );
      return;
    }

    setFormError('');
    if (mode === 'edit' && existingLitter) {
      const res = updateLitter(existingLitter.id, {
        titleIt: payload.titleIt,
        titleEn: payload.titleEn,
        breed: payload.breed,
        city: payload.city,
        region: payload.region,
        country: payload.country,
        plannedPeriod: payload.plannedPeriod,
        matingDate: payload.matingDate,
        expectedDate: payload.expectedDate,
        actualBirthDate: payload.actualBirthDate,
        expectedPuppiesCount: payload.expectedPuppiesCount,
        maleCount: payload.maleCount,
        femaleCount: payload.femaleCount,
        storyIt: payload.storyIt,
        storyEn: payload.storyEn,
        selectionCriteriaIt: payload.selectionCriteriaIt,
        selectionCriteriaEn: payload.selectionCriteriaEn,
        coverImageUrl: payload.coverImageUrl,
        visibility: payload.visibility,
        visibilitySettings: payload.visibilitySettings,
        motherRef: payload.motherRef,
        fatherRef: payload.fatherRef,
      });
      if (res.ok) onDone(existingLitter.id);
    } else {
      const res = createLitter(payload);
      if (res.ok) onDone(res.litterId);
    }
  };

  const renderParentEditor = (
    role: 'mother' | 'father',
    value: LitterParentReference,
    onChange: (next: LitterParentReference) => void
  ) => {
    const dogList = role === 'mother' ? femaleDogs : maleDogs;
    const kennelParents = (breeder?.parentDogs || []).filter((pd) =>
      role === 'mother' ? pd.role === 'Dam' : pd.role === 'Sire'
    );
    const label =
      role === 'mother'
        ? isIt
          ? 'Madre (Dam)'
          : 'Mother (Dam)'
        : isIt
        ? 'Padre (Sire)'
        : 'Father (Sire)';

    return (
      <div className="p-5 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-3">
        <p className="text-sm font-display font-bold text-[#171D26]">{label}</p>

        <div className="flex flex-wrap gap-2">
          {(
            [
              {
                id: 'linked_dog' as ParentLinkMode,
                label: isIt ? 'Cane su KineXa' : 'KineXa dog',
              },
              {
                id: 'kennel_parent' as ParentLinkMode,
                label: isIt ? 'Riproduttore allevamento' : 'Kennel dog',
              },
              {
                id: 'external' as ParentLinkMode,
                label: isIt ? 'Esterno documentato' : 'External dog',
              },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                onChange({
                  role,
                  mode: m.id,
                  breed: breed,
                })
              }
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border cursor-pointer ${
                value.mode === m.id
                  ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]'
                  : 'bg-white text-[#343D49] border-[#CDD2D9]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {value.mode === 'linked_dog' && (
          <div>
            <label className="block text-xs font-semibold text-[#171D26] mb-1">
              {isIt ? 'Seleziona profilo cane registrato' : 'Select registered dog'}
            </label>
            <select
              value={value.dogId || ''}
              onChange={(e) =>
                onChange({...value, dogId: e.target.value || undefined})
              }
              className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            >
              <option value="">
                {isIt ? '— Seleziona un cane —' : '— Select a dog —'}
              </option>
              {dogList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.breedIt}, {d.birthYear})
                </option>
              ))}
            </select>
          </div>
        )}

        {value.mode === 'kennel_parent' && (
          <div>
            <label className="block text-xs font-semibold text-[#171D26] mb-1">
              {isIt ? 'Riproduttore dell’allevamento' : 'Kennel breeding dog'}
            </label>
            <select
              value={value.parentDogId || ''}
              onChange={(e) =>
                onChange({...value, parentDogId: e.target.value || undefined})
              }
              className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            >
              <option value="">
                {isIt ? '— Seleziona riproduttore —' : '— Select kennel dog —'}
              </option>
              {kennelParents.map((pd) => (
                <option key={pd.id} value={pd.id}>
                  {pd.name} ({pd.breed})
                </option>
              ))}
            </select>
          </div>
        )}

        {value.mode === 'external' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Nome genitore esterno' : 'External parent name'}
              </label>
              <input
                type="text"
                value={value.externalName || ''}
                onChange={(e) =>
                  onChange({...value, externalName: e.target.value})
                }
                placeholder={role === 'mother' ? 'Luna' : 'Argo'}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Affisso / Provenienza' : 'Kennel / Origin'}
              </label>
              <input
                type="text"
                value={value.kennelName || ''}
                onChange={(e) =>
                  onChange({...value, kennelName: e.target.value})
                }
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#171D26] mb-1">
              {isIt ? 'Test sanitari e salute' : 'Health checks summary'}
            </label>
            <input
              type="text"
              value={value.healthSummaryIt || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  healthSummaryIt: e.target.value,
                  healthSummaryEn: e.target.value,
                })
              }
              placeholder="HD A, ED 0, JE Clear"
              className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171D26] mb-1">
              {isIt ? 'Anno di nascita (check cronologico)' : 'Birth year'}
            </label>
            <input
              type="number"
              min={2008}
              max={Number(today.slice(0, 4))}
              value={value.birthYear || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  birthYear: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
            />
          </div>
        </div>
      </div>
    );
  };

  const titleText =
    mode === 'edit'
      ? t.wizard.editTitle
      : creationMode === 'historical'
      ? t.wizard.historicalTitle
      : t.wizard.createTitle;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Torna all’area allevatore' : 'Back to breeder area'}</span>
        </button>

        {mode === 'create' && (
          <div className="inline-flex rounded-[10px] border border-[#CDD2D9] bg-white p-1">
            <button
              type="button"
              onClick={() => switchMode('active')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                creationMode === 'active'
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'text-[#485361]'
              }`}
            >
              {t.wizard.modeSwitchActive}
            </button>
            <button
              type="button"
              onClick={() => switchMode('historical')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                creationMode === 'historical'
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'text-[#485361]'
              }`}
            >
              {t.wizard.modeSwitchHistorical}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {breeder?.kennelName || t.workspace.eyebrow}
        </p>
        <h1 className="kynexa-h2 text-[#171D26]">{titleText}</h1>
      </div>

      {/* 7-Step Stepper */}
      <nav aria-label={isIt ? 'Fasi guidate' : 'Wizard steps'}>
        <ol className="grid grid-cols-2 sm:grid-cols-7 gap-2">
          {t.wizard.steps.map((label, idx) => {
            const isCurrent = idx === step;
            const isDone = idx < step;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`w-full px-3 py-2 rounded-[10px] border text-left text-xs cursor-pointer transition-colors ${
                    isCurrent
                      ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] font-bold dark-focus-surface'
                      : isDone
                      ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0] font-semibold'
                      : 'bg-white text-[#485361] border-[#CDD2D9]'
                  }`}
                >
                  <span className="block text-[10px] opacity-75 tabular-nums">
                    {idx + 1}/7
                  </span>
                  <span className="truncate block">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step Content */}
      <div className="kynexa-card-light p-6 sm:p-8 space-y-6">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              1. {t.wizard.steps[0]}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Titolo cucciolata (IT)' : 'Litter title (IT)'}
                </label>
                <input
                  type="text"
                  value={titleIt}
                  onChange={(e) => setTitleIt(e.target.value)}
                  placeholder="Es. Cucciolata Autunno — Luna × Argo"
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Titolo inglese (opzionale)' : 'English title (optional)'}
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="E.g. Autumn Litter — Luna × Argo"
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Razza' : 'Breed'}
                </label>
                <input
                  type="text"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Città' : 'City'}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Regione / Area' : 'Region / Area'}
                </label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Paese' : 'Country'}
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Periodo previsto o storico' : 'Expected / historical period'}
                </label>
                <input
                  type="text"
                  value={plannedPeriod}
                  onChange={(e) => setPlannedPeriod(e.target.value)}
                  placeholder="Es. Maggio 2027 / Primavera 2024"
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-xs font-semibold text-[#171D26]">
                {isIt ? 'Immagine di copertina' : 'Cover image'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setCoverImageUrl(preset.url)}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border cursor-pointer ${
                      coverImageUrl === preset.url
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9]'
                    }`}
                  >
                    {isIt ? preset.labelIt : preset.labelEn}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#626D7B] bg-white text-xs font-semibold text-[#171D26] cursor-pointer hover:bg-[#E8EBEF]">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isIt ? 'Carica foto (locale)' : 'Upload photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="h-44 rounded-xl overflow-hidden border border-[#CDD2D9] bg-[#E8EBEF]">
                <ImageWithFallback
                  src={coverImageUrl}
                  alt={titleIt || breed}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              2. {t.wizard.steps[1]}
            </h2>
            {renderParentEditor('mother', motherRef, setMotherRef)}
            {renderParentEditor('father', fatherRef, setFatherRef)}

            {!parentValidation.valid && (
              <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isIt ? parentValidation.messageIt : parentValidation.messageEn}
                </span>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              3. {t.wizard.steps[2]}
            </h2>

            {creationMode === 'historical' ? (
              <div className="p-4 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26]">
                {isIt
                  ? 'Modalità storica attiva: stato impostato su "Storica" e candidature disattivate automaticamente.'
                  : 'Historical mode active: status set to "Historical" and new applications disabled.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#171D26] mb-1">
                    {isIt ? 'Stato iniziale cucciolata' : 'Initial litter status'}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => {
                      const next = e.target.value as LitterStatus;
                      setStatus(next);
                      if (next === 'applications_open') setApplicationsOpen(true);
                    }}
                    className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                  >
                    {(
                      [
                        'planned',
                        'pregnancy_confirmed',
                        'expecting',
                        'applications_open',
                        'born',
                        'growing',
                      ] as LitterStatus[]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {t.statuses[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171D26] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applicationsOpen}
                      onChange={(e) => setApplicationsOpen(e.target.checked)}
                      className="w-4 h-4 accent-[#963818]"
                    />
                    <span>
                      {isIt
                        ? 'Accetta candidature conoscitive delle famiglie'
                        : 'Open introductory family applications'}
                    </span>
                  </label>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Data accoppiamento' : 'Mating date'}
                </label>
                <input
                  type="date"
                  value={matingDate}
                  onChange={(e) => setMatingDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Data prevista nascita' : 'Expected birth date'}
                </label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Data nascita effettiva' : 'Actual birth date'}
                </label>
                <input
                  type="date"
                  max={today}
                  value={actualBirthDate}
                  onChange={(e) => setActualBirthDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              4. {t.wizard.steps[3]}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Cuccioli totali / attesi' : 'Total / expected puppies'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={expectedPuppiesCount}
                  onChange={(e) =>
                    setExpectedPuppiesCount(
                      Math.max(0, Math.min(18, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Maschi' : 'Males'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={maleCount}
                  onChange={(e) =>
                    setMaleCount(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171D26] mb-1">
                  {isIt ? 'Femmine' : 'Females'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={femaleCount}
                  onChange={(e) =>
                    setFemaleCount(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
                />
              </div>
            </div>

            {mode === 'create' && (
              <div className="pt-4 border-t border-[#E8EBEF] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#171D26]">
                      {creationMode === 'historical'
                        ? isIt
                          ? 'Cani della cucciolata storica (identità 1:1)'
                          : 'Dogs from historical litter (1:1 profiles)'
                        : isIt
                        ? 'Schede cuccioli iniziali (opzionale se già nati)'
                        : 'Initial puppy cards (optional if already born)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInitialPuppies((prev) => [
                        ...prev,
                        {
                          name: '',
                          sex: prev.length % 2 === 0 ? 'M' : 'F',
                          coatIt: 'Marrone roano',
                          coatEn: 'Brown roan',
                          status:
                            creationMode === 'historical'
                              ? 'placement_completed'
                              : 'available_for_application',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isIt ? 'Aggiungi soggetto' : 'Add puppy / dog'}</span>
                  </button>
                </div>

                {initialPuppies.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                  >
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                        {isIt ? 'Nome cane / cucciolo' : 'Dog / puppy name'}
                      </label>
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          setInitialPuppies((prev) =>
                            prev.map((item, i) =>
                              i === idx ? {...item, name: e.target.value} : item
                            )
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                        {isIt ? 'Sesso' : 'Sex'}
                      </label>
                      <select
                        value={row.sex}
                        onChange={(e) =>
                          setInitialPuppies((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {...item, sex: e.target.value as 'M' | 'F'}
                                : item
                            )
                          )
                        }
                        className="w-full h-9 px-2 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                      >
                        <option value="M">M</option>
                        <option value="F">F</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                        {isIt ? 'Mantello' : 'Coat'}
                      </label>
                      <input
                        type="text"
                        value={row.coatIt}
                        onChange={(e) =>
                          setInitialPuppies((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    coatIt: e.target.value,
                                    coatEn: e.target.value,
                                  }
                                : item
                            )
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                        {isIt ? 'Stato' : 'Status'}
                      </label>
                      <select
                        value={row.status || 'placement_completed'}
                        onChange={(e) =>
                          setInitialPuppies((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    status: e.target.value as IndividualPuppyStatus,
                                  }
                                : item
                            )
                          )
                        }
                        className="w-full h-9 px-2 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                      >
                        <option value="placement_completed">
                          {t.puppyStatuses.placement_completed}
                        </option>
                        <option value="retained_by_breeder">
                          {t.puppyStatuses.retained_by_breeder}
                        </option>
                        <option value="available_for_application">
                          {t.puppyStatuses.available_for_application}
                        </option>
                        <option value="under_evaluation">
                          {t.puppyStatuses.under_evaluation}
                        </option>
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setInitialPuppies((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label={isIt ? 'Rimuovi riga' : 'Remove row'}
                        className="w-9 h-9 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}

                {duplicateWarnings.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#FFF3ED] border border-[#F8C4AD] space-y-2 text-xs text-[#963818]">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.wizard.duplicateWarningTitle}</span>
                    </p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {duplicateWarnings.map((w) => (
                        <li key={w.dog.id}>
                          {isIt ? w.reasonIt : w.reasonEn}
                        </li>
                      ))}
                    </ul>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={confirmHistoricalDuplicates}
                        onChange={(e) =>
                          setConfirmHistoricalDuplicates(e.target.checked)
                        }
                        className="w-4 h-4 accent-[#963818]"
                      />
                      <span>{t.wizard.confirmHistoricalDuplicates}</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              5. {t.wizard.steps[4]}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt
                  ? 'Racconto della cucciolata (IT)'
                  : 'Litter story (IT)'}
              </label>
              <textarea
                rows={4}
                value={storyIt}
                onChange={(e) => setStoryIt(e.target.value)}
                placeholder={
                  isIt
                    ? 'Descrivi la scelta di questo abbinamento, l’ambiente di crescita e gli obiettivi caratteriali...'
                    : 'Describe the pairing rationale, rearing environment, and temperament goals...'
                }
                className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt
                  ? 'Racconto in inglese (opzionale)'
                  : 'English story (optional)'}
              </label>
              <textarea
                rows={3}
                value={storyEn}
                onChange={(e) => setStoryEn(e.target.value)}
                className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt
                  ? 'Criteri di abbinamento e colloquio famiglie'
                  : 'Family matching & interview criteria'}
              </label>
              <textarea
                rows={2}
                value={selectionCriteriaIt}
                onChange={(e) => {
                  setSelectionCriteriaIt(e.target.value);
                  setSelectionCriteriaEn(e.target.value);
                }}
                className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              />
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              6. {t.wizard.steps[5]}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['public', 'community', 'breeder', 'private'] as LitterVisibility[]).map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setVisibility(opt)}
                    className={`p-4 rounded-xl border text-left cursor-pointer ${
                      visibility === opt
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#171D26] border-[#CDD2D9]'
                    }`}
                  >
                    <p className="text-sm font-bold">{t.visibilityLabels[opt]}</p>
                    <p
                      className={`text-xs mt-1 ${
                        visibility === opt ? 'text-[#D9DEE5]' : 'text-[#485361]'
                      }`}
                    >
                      {t.visibilityDescs[opt]}
                    </p>
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {(
                [
                  ['showParents', t.workspace.settingsPanel.showParents],
                  ['showPuppies', t.workspace.settingsPanel.showPuppies],
                  [
                    'showIndividualNames',
                    t.workspace.settingsPanel.showIndividualNames,
                  ],
                  [
                    'showLifecycleHistory',
                    t.workspace.settingsPanel.showLifecycleHistory,
                  ],
                  ['showFamilyCount', t.workspace.settingsPanel.showFamilyCount],
                  [
                    'allowCommunityTeaser',
                    t.workspace.settingsPanel.allowCommunityTeaser,
                  ],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs text-[#171D26] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={visibilitySettings[key]}
                    onChange={(e) =>
                      setVisibilitySettings((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-[#963818]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              7. {t.wizard.steps[6]}
            </h2>
            <div className="p-5 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-2.5 text-xs text-[#343D49]">
              <p className="text-base font-display font-bold text-[#171D26]">
                {titleIt || titleEn || (isIt ? 'Titolo mancante' : 'Missing title')}
              </p>
              <p>
                <strong>{isIt ? 'Razza e luogo:' : 'Breed & place:'}</strong>{' '}
                {breed} · {city}, {region} ({country})
              </p>
              <p>
                <strong>{isIt ? 'Stato & visibilità:' : 'Status & visibility:'}</strong>{' '}
                {t.statuses[creationMode === 'historical' ? 'historical' : status]} ·{' '}
                {t.visibilityLabels[visibility]}
              </p>
              <p>
                <strong>{isIt ? 'Cuccioli previsti/inseriti:' : 'Puppies count:'}</strong>{' '}
                {Math.max(expectedPuppiesCount, initialPuppies.length)}
              </p>
            </div>
          </div>
        )}

        {formError && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
            {formError}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] disabled:opacity-45 text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.wizard.prevStep}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {step === 6 && mode === 'create' && (
              <button
                type="button"
                onClick={() => handleSubmit('private')}
                className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px]"
              >
                {t.wizard.saveDraft}
              </button>
            )}

            {step < 6 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(6, s + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] dark-focus-surface"
              >
                <span>{t.wizard.nextStep}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px]"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  {mode === 'edit' ? t.wizard.saveChanges : t.wizard.publishLitter}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
