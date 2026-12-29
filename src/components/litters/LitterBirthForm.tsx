import React, {useState} from 'react';
import {AlertCircle, Baby, Upload} from 'lucide-react';
import {IMAGES} from '../../data/seedData';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Language, Litter} from '../../types/kynexa';
import type {LitterBirthInput} from '../../types/litters';
import {getCurrentIsoDate} from '../../utils/dateUtils';
import {saveLitterMediaBlob} from '../../utils/litterImageStorage';

const COLLAR_PRESETS = [
  'Arancio',
  'Verde Bosco',
  'Blu Notte',
  'Giallo Ocra',
  'Rosso',
  'Azzurro',
  'Viola',
  'Beige',
];

const TEMP_NAMES = [
  'Bruma',
  'Ginepro',
  'Timo',
  'Castagna',
  'Mirtillo',
  'Nocciolo',
  'Luce',
  'Bosco',
  'Salvia',
  'Cedro',
];

interface EditableBirthRow {
  temporaryName: string;
  sex: 'M' | 'F';
  collarColor: string;
  coatIt: string;
  coatEn: string;
  birthWeightGrams?: number;
  photoUrl: string;
  notesPrivateIt: string;
}

const buildInitialRows = (
  total: number,
  males: number,
  fallbackPhoto: string
): EditableBirthRow[] => {
  const count = Math.max(1, Math.min(16, total));
  return Array.from({length: count}, (_, i) => {
    const sex: 'M' | 'F' = i < males ? 'M' : 'F';
    return {
      temporaryName: TEMP_NAMES[i % TEMP_NAMES.length],
      sex,
      collarColor: COLLAR_PRESETS[i % COLLAR_PRESETS.length],
      coatIt: sex === 'M' ? 'Marrone roano' : 'Bianco arancio',
      coatEn: sex === 'M' ? 'Brown roan' : 'White & orange',
      birthWeightGrams: 270 + ((i * 15) % 60),
      photoUrl: fallbackPhoto,
      notesPrivateIt: '',
    };
  });
};

interface LitterBirthFormProps {
  litter: Litter;
  language: Language;
  onSubmitBirth: (input: LitterBirthInput) => {ok: boolean};
  onCancel?: () => void;
}

export const LitterBirthForm: React.FC<LitterBirthFormProps> = ({
  litter,
  language,
  onSubmitBirth,
  onCancel,
}) => {
  const isIt = language === 'it';
  const t = litterCopy[language].birthForm;
  const today = getCurrentIsoDate();

  const initialTotal = Math.max(1, Math.min(16, litter.expectedPuppiesCount || 6));
  const initialMales = Math.floor(initialTotal / 2);

  const [birthDate, setBirthDate] = useState(
    litter.actualBirthDate || today
  );
  const [totalCount, setTotalCount] = useState(initialTotal);
  const [maleCount, setMaleCount] = useState(initialMales);
  const [femaleCount, setFemaleCount] = useState(initialTotal - initialMales);
  const [openAppsAfterBirth, setOpenAppsAfterBirth] = useState(false);
  const [rows, setRows] = useState<EditableBirthRow[]>(() =>
    buildInitialRows(
      initialTotal,
      initialMales,
      litter.coverImageUrl || IMAGES.breedersLagottoLitter
    )
  );
  const [dateError, setDateError] = useState('');

  if (litter.birthConfirmed) {
    return (
      <div className="p-5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] flex items-start gap-3 text-sm text-[#171D26]">
        <AlertCircle className="w-5 h-5 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t.alreadyRegisteredNote}</p>
      </div>
    );
  }

  const regenerateRows = (nextTotal: number, nextMales: number) => {
    const safeTotal = Math.max(1, Math.min(16, nextTotal));
    const safeMales = Math.max(0, Math.min(safeTotal, nextMales));
    setTotalCount(safeTotal);
    setMaleCount(safeMales);
    setFemaleCount(safeTotal - safeMales);
    setRows(
      buildInitialRows(
        safeTotal,
        safeMales,
        litter.coverImageUrl || IMAGES.breedersLagottoLitter
      )
    );
  };

  const handleRowPhotoUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ref = await saveLitterMediaBlob(
      `pup_${litter.id}_${idx}_${Date.now()}`,
      file
    );
    if (ref) {
      setRows((prev) =>
        prev.map((row, i) => (i === idx ? {...row, photoUrl: ref} : row))
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!birthDate || birthDate.slice(0, 10) > today) {
      setDateError(
        isIt
          ? 'La data di nascita non può essere successiva ad oggi.'
          : 'Birth date cannot be in the future.'
      );
      return;
    }
    setDateError('');

    onSubmitBirth({
      litterId: litter.id,
      actualBirthDate: birthDate,
      totalPuppies: totalCount,
      maleCount,
      femaleCount,
      openApplicationsAfterBirth: openAppsAfterBirth,
      puppies: rows.map((r) => ({
        temporaryName: r.temporaryName,
        sex: r.sex,
        collarColor: r.collarColor,
        coatIt: r.coatIt,
        coatEn: r.coatEn || r.coatIt,
        birthWeightGrams: r.birthWeightGrams,
        photoUrl: r.photoUrl,
        notesPrivateIt: r.notesPrivateIt || undefined,
      })),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="kynexa-card-light p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#BD431A]">
            <Baby className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? litter.titleIt : litter.titleEn}</span>
          </div>
          <h2 className="text-xl font-display font-bold text-[#171D26]">
            {t.title}
          </h2>
          <p className="text-xs text-[#485361] leading-relaxed">{t.subtitle}</p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold text-[#485361] hover:text-[#171D26] cursor-pointer"
          >
            {isIt ? 'Chiudi' : 'Close'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="birth-date-input"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {t.birthDateLabel}
          </label>
          <input
            id="birth-date-input"
            type="date"
            max={today}
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            required
            className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
          />
        </div>

        <div>
          <label
            htmlFor="birth-total-input"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {t.totalCountLabel}
          </label>
          <input
            id="birth-total-input"
            type="number"
            min={1}
            max={16}
            value={totalCount}
            onChange={(e) => {
              const val = Math.max(1, Math.min(16, Number(e.target.value) || 1));
              const nextMales = Math.min(maleCount, val);
              setTotalCount(val);
              setMaleCount(nextMales);
              setFemaleCount(val - nextMales);
            }}
            className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="birth-males-input"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {t.malesLabel}
          </label>
          <input
            id="birth-males-input"
            type="number"
            min={0}
            max={totalCount}
            value={maleCount}
            onChange={(e) => {
              const m = Math.max(0, Math.min(totalCount, Number(e.target.value) || 0));
              setMaleCount(m);
              setFemaleCount(totalCount - m);
            }}
            className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="birth-females-input"
            className="block text-xs font-semibold text-[#171D26] mb-1"
          >
            {t.femalesLabel}
          </label>
          <input
            id="birth-females-input"
            type="number"
            min={0}
            max={totalCount}
            value={femaleCount}
            onChange={(e) => {
              const f = Math.max(0, Math.min(totalCount, Number(e.target.value) || 0));
              setFemaleCount(f);
              setMaleCount(totalCount - f);
            }}
            className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
          />
        </div>
      </div>

      {dateError && (
        <p className="text-xs font-semibold text-[#B91C1C]">{dateError}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171D26] cursor-pointer">
          <input
            type="checkbox"
            checked={openAppsAfterBirth}
            onChange={(e) => setOpenAppsAfterBirth(e.target.checked)}
            className="w-4 h-4 accent-[#963818]"
          />
          <span>{t.openAppsAfterBirth}</span>
        </label>

        <button
          type="button"
          onClick={() => regenerateRows(totalCount, maleCount)}
          className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer"
        >
          {t.generateRowsBtn} ({totalCount})
        </button>
      </div>

      {/* Editable Individual Puppy Rows */}
      <div className="space-y-3 border-t border-[#E8EBEF] pt-4">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                {isIt ? `Nome provvisorio #${idx + 1}` : `Temp name #${idx + 1}`}
              </label>
              <input
                type="text"
                value={row.temporaryName}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? {...r, temporaryName: e.target.value} : r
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
                  setRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? {...r, sex: e.target.value as 'M' | 'F'}
                        : r
                    )
                  )
                }
                className="w-full h-9 px-2 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              >
                <option value="M">{isIt ? 'Maschio' : 'Male'}</option>
                <option value="F">{isIt ? 'Femmina' : 'Female'}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                {isIt ? 'Collarino' : 'Collar'}
              </label>
              <input
                type="text"
                value={row.collarColor}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? {...r, collarColor: e.target.value} : r
                    )
                  )
                }
                className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                {isIt ? 'Mantello' : 'Coat'}
              </label>
              <input
                type="text"
                value={row.coatIt}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? {...r, coatIt: e.target.value, coatEn: e.target.value}
                        : r
                    )
                  )
                }
                className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                {isIt ? 'Peso nascita (g)' : 'Birth wt (g)'}
              </label>
              <input
                type="number"
                min={50}
                max={1500}
                value={row.birthWeightGrams || ''}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? {
                            ...r,
                            birthWeightGrams: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          }
                        : r
                    )
                  )
                }
                className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
              />
            </div>

            <div className="sm:col-span-1 flex justify-end">
              <label
                className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] cursor-pointer"
                title={isIt ? 'Carica foto (IndexedDB)' : 'Upload photo (IndexedDB)'}
              >
                <Upload className="w-3.5 h-3.5 text-[#171D26]" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleRowPhotoUpload(idx, e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px]"
          >
            {isIt ? 'Annulla' : 'Cancel'}
          </button>
        )}
        <button
          type="submit"
          className="px-6 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px]"
        >
          {t.submitBirthBtn}
        </button>
      </div>
    </form>
  );
};
