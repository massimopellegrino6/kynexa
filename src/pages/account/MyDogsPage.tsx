import React, {useMemo, useState} from 'react';
import {PawPrint, Plus} from 'lucide-react';
import {PersonalDogCard} from '../../components/account/PersonalDogCard';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {
  getAccountGrantedDogs,
  getAccountOwnedDogs,
} from '../../utils/personalWorkspaceSelectors';

export const MyDogsPage: React.FC = () => {
  const {state, activeAccount, addDogProfile, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [showNewDog, setShowNewDog] = useState(false);
  const [newDogName, setNewDogName] = useState('');
  const [newDogBreed, setNewDogBreed] = useState('');
  const [newDogYear, setNewDogYear] = useState(2024);
  const [newDogSex, setNewDogSex] = useState<'M' | 'F'>('M');
  const [newDogOrigin, setNewDogOrigin] = useState<'adoption' | 'breeder' | 'unknown'>('adoption');
  const [showArchived, setShowArchived] = useState(false);

  const owned = useMemo(
    () => getAccountOwnedDogs(state.dogs, activeAccount.id),
    [state.dogs, activeAccount.id]
  );

  const granted = useMemo(
    () => getAccountGrantedDogs(state.dogs, activeAccount, state.trainers),
    [state.dogs, activeAccount, state.trainers]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDogName.trim()) return;
    addDogProfile({
      name: newDogName.trim(),
      birthYear: newDogYear,
      breedIt: newDogBreed.trim() || 'Meticcio',
      breedEn: newDogBreed.trim() || 'Mixed breed',
      sex: newDogSex,
      origin: newDogOrigin,
      experienceIt: 'Scheda creata dal proprietario.',
      experienceEn: 'Profile created by owner.',
    });
    setNewDogName('');
    setNewDogBreed('');
    setShowNewDog(false);
  };

  return (
    <div className="space-y-8">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#963818]">
            {isIt ? 'Area personale' : 'Personal area'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'I miei cani' : 'My dogs'}
          </h1>
          <p className="text-sm text-[#485361] max-w-2xl">
            {isIt
              ? 'Ogni scheda nasce privata. Gestisci diario, visibilità pubblica, archiviazione e permessi concessi ai professionisti.'
              : 'Every profile starts private. Manage diaries, public visibility, archiving, and specialist permissions.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewDog((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] self-start sm:self-auto shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Aggiungi scheda cane' : 'Add dog profile'}</span>
        </button>
      </header>

      {showNewDog && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-display font-bold text-[#171D26]">
            {isIt ? 'Nuova scheda cane' : 'New dog profile'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label
                htmlFor="new-dog-name"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Nome' : 'Name'}
              </label>
              <input
                id="new-dog-name"
                type="text"
                value={newDogName}
                onChange={(e) => setNewDogName(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              />
            </div>

            <div>
              <label
                htmlFor="new-dog-breed"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Razza (opzionale)' : 'Breed (optional)'}
              </label>
              <input
                id="new-dog-breed"
                type="text"
                value={newDogBreed}
                onChange={(e) => setNewDogBreed(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              />
            </div>

            <div>
              <label
                htmlFor="new-dog-year"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Anno di nascita' : 'Birth year'}
              </label>
              <input
                id="new-dog-year"
                type="number"
                value={newDogYear}
                onChange={(e) => setNewDogYear(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-dog-sex"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Sesso' : 'Sex'}
              </label>
              <select
                id="new-dog-sex"
                value={newDogSex}
                onChange={(e) => setNewDogSex(e.target.value as 'M' | 'F')}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              >
                <option value="M">{isIt ? 'Maschio' : 'Male'}</option>
                <option value="F">{isIt ? 'Femmina' : 'Female'}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-dog-origin"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Provenienza' : 'Origin'}
              </label>
              <select
                id="new-dog-origin"
                value={newDogOrigin}
                onChange={(e) =>
                  setNewDogOrigin(
                    e.target.value as 'adoption' | 'breeder' | 'unknown'
                  )
                }
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              >
                <option value="adoption">{isIt ? 'Adozione' : 'Adoption'}</option>
                <option value="breeder">{isIt ? 'Allevamento' : 'Breeder'}</option>
                <option value="unknown">{isIt ? 'Altro' : 'Other'}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
            >
              {t.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowNewDog(false)}
              className="px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Annulla' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {/* Owned dogs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {isIt ? 'Le mie schede attive' : 'My active profiles'} ({owned.active.length})
          </h2>
          {owned.archived.length > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="text-xs font-semibold text-[#963818] hover:underline cursor-pointer min-h-[36px]"
            >
              {showArchived
                ? isIt
                  ? 'Nascondi archiviati'
                  : 'Hide archived'
                : isIt
                ? `Mostra archiviati (${owned.archived.length})`
                : `Show archived (${owned.archived.length})`}
            </button>
          )}
        </div>

        {owned.active.length === 0 ? (
          <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E8EBEF] flex items-center justify-center mx-auto">
              <PawPrint className="w-6 h-6 text-[#963818]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-display font-bold text-[#171D26]">
              {isIt
                ? 'Non hai ancora schede cane attive'
                : 'You have no active dog profiles yet'}
            </h3>
            <p className="text-sm text-[#485361] max-w-md mx-auto">
              {isIt
                ? 'Puoi creare una scheda privata ora, oppure esplorare le cucciolate e il percorso di orientamento se stai valutando di accogliere un cane.'
                : 'Create a private profile now, or explore litters and the optional orientation check if you are considering welcoming a dog.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowNewDog(true)}
                className="px-4 py-2.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Crea scheda cane' : 'Create dog profile'}
              </button>
              <button
                type="button"
                onClick={() => navigate('litters')}
                className="px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Scopri cucciolate' : 'Browse litters'}
              </button>
              <button
                type="button"
                onClick={() => navigate('orientation')}
                className="px-4 py-2.5 rounded-[10px] border border-[#D9DEE5] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Orientamento privato' : 'Private orientation'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {owned.active.map((dog) => (
              <PersonalDogCard key={dog.id} dog={dog} mode="owned" />
            ))}
          </div>
        )}
      </section>

      {/* Archived owned dogs */}
      {showArchived && owned.archived.length > 0 && (
        <section className="space-y-4 pt-2 border-t border-[#D9DEE5]">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {isIt ? 'Archivio personale' : 'Personal archive'} ({owned.archived.length})
          </h2>
          <div className="grid grid-cols-1 gap-4">
            {owned.archived.map((dog) => (
              <PersonalDogCard key={dog.id} dog={dog} mode="owned" />
            ))}
          </div>
        </section>
      )}

      {/* Dogs owned by other accounts with active granted permissions */}
      {granted.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-[#CDD2D9]">
          <div className="space-y-1">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Cani di altri proprietari con permessi concessi'
                : 'Dogs shared with you by owners'} ({granted.length})
            </h2>
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Queste schede non appartengono al tuo account: puoi consultare solo le sezioni autorizzate.'
                : 'These profiles belong to other accounts: you can access only the authorized sections.'}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {granted.map(({dog, sections}) => (
              <PersonalDogCard
                key={dog.id}
                dog={dog}
                mode="granted"
                grantedSections={sections}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
