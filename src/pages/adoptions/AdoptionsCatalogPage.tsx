import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  HeartHandshake,
  MapPin,
  Search,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {AdoptionLivingContextTag} from '../../types/adoptions';
import {
  getAdoptionCareStatusLabel,
  getAdoptionListingStatusLabel,
} from '../../utils/adoptionUtils';

export const AdoptionsCatalogPage: React.FC = () => {
  const {state, nav, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const [query, setQuery] = useState(nav.prefilledFilters?.query || '');
  const [city, setCity] = useState(nav.prefilledFilters?.city || 'Tutte');
  const [size, setSize] = useState(nav.prefilledFilters?.adoptionSize || 'all');
  const [ageBand, setAgeBand] = useState(
    nav.prefilledFilters?.adoptionAgeBand || 'all'
  );
  const [contextTag, setContextTag] = useState(
    nav.prefilledFilters?.adoptionContext || 'all'
  );
  const [orgId, setOrgId] = useState(
    nav.prefilledFilters?.adoptionOrgId || 'all'
  );
  const [onlyOpen, setOnlyOpen] = useState(false);

  const cities = useMemo(() => {
    const unique = Array.from(
      new Set(state.adoptionListings.map((l) => l.city).filter(Boolean))
    ).sort();
    return unique;
  }, [state.adoptionListings]);

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.adoptionListings
      .filter((listing) => listing.status !== 'draft')
      .map((listing) => {
        const dog = state.adoptionDogs.find((d) => d.id === listing.dogId);
        const org = state.adoptionOrganizations.find(
          (o) => o.id === listing.organizationId
        );
        return dog && org ? {listing, dog, org} : null;
      })
      .filter(
        (
          entry
        ): entry is NonNullable<typeof entry> => Boolean(entry)
      )
      .filter(({listing, dog, org}) => {
        if (onlyOpen && listing.status !== 'published') return false;
        if (city !== 'Tutte' && listing.city !== city) return false;
        if (size !== 'all' && dog.size !== size) return false;
        if (ageBand !== 'all' && dog.ageBand !== ageBand) return false;
        if (
          contextTag !== 'all' &&
          !dog.livingContextTags.includes(
            contextTag as AdoptionLivingContextTag
          )
        ) {
          return false;
        }
        if (orgId !== 'all' && org.id !== orgId) return false;
        if (q) {
          const hay = [
            dog.name,
            dog.breedLabelIt,
            dog.breedLabelEn,
            listing.city,
            listing.headlineIt,
            listing.headlineEn,
            org.name,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    state.adoptionListings,
    state.adoptionDogs,
    state.adoptionOrganizations,
    onlyOpen,
    city,
    size,
    ageBand,
    contextTag,
    orgId,
    query,
  ]);

  const sizeLabel = (s: 'small' | 'medium' | 'large') =>
    s === 'small'
      ? isIt
        ? 'Taglia piccola'
        : 'Small size'
      : s === 'medium'
      ? isIt
        ? 'Taglia media'
        : 'Medium size'
      : isIt
      ? 'Taglia grande'
      : 'Large size';

  const ageLabel = (a: 'puppy' | 'young' | 'adult' | 'senior') =>
    a === 'puppy'
      ? isIt
        ? 'Cucciolo'
        : 'Puppy'
      : a === 'young'
      ? isIt
        ? 'Giovane'
        : 'Young'
      : a === 'adult'
      ? isIt
        ? 'Adulto'
        : 'Adult'
      : 'Senior';

  return (
    <div className="bg-[#F7F5F0] min-h-screen">
      {/* Calm Institutional Hero */}
      <section className="bg-[#1B4332] text-[#F7F5F0] border-b border-[#2D6A4F]/40">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-10 sm:py-14 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#D8F3DC]">
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'KineXa Adozioni · Area Tutela' : 'KineXa Adoptions · Care Network'}</span>
          </div>
          <div className="max-w-3xl space-y-3">
            <h1 className="kynexa-section-title text-[#F7F5F0]">
              {isIt
                ? 'Conosci i cani accompagnati da associazioni e stalli del territorio'
                : 'Meet dogs cared for by local shelters and foster networks'}
            </h1>
            <p className="text-sm sm:text-base text-[#E2ECE6] leading-relaxed">
              {isIt
                ? 'Un percorso calmo e trasparente tra volontari, associazioni e famiglie. La candidatura non genera graduatorie automatiche né garantisce l’affido: ogni incontro nasce dall’ascolto reciproco.'
                : 'A calm, transparent journey between volunteers, organizations, and families. Applying never generates automated rankings or guarantees placement: each match grows from mutual listening.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('adoption_status', 'ado_dog_arturo')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#D8F3DC] hover:bg-[#B7E4C7] text-[#1B4332] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>
                {isIt
                  ? 'Verifica stato candidatura con codice'
                  : 'Check application status with reference'}
              </span>
            </button>
            <span className="text-xs text-[#D8F3DC]">
              {isIt
                ? 'Candidatura aperta anche senza account'
                : 'Applications open even without an account'}
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-8 sm:py-10 space-y-7">
        {/* Filters */}
        <section
          aria-label={isIt ? 'Filtri ricerca cani in adozione' : 'Adoption filters'}
          className="bg-white border border-[#D5DDD8] rounded-[16px] p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2">
              <label
                htmlFor="ado-search-q"
                className="block text-xs font-semibold text-[#3D4E45] mb-1"
              >
                {isIt ? 'Cerca per nome, tipologia o ente' : 'Search by name, type, or org'}
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#3D4E45] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="ado-search-q"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isIt ? 'Es. Arturo, Setter, Bologna…' : 'e.g. Arturo, Setter, Bologna…'}
                  className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-[#F7F5F0]/50 text-sm text-[#171D26] min-h-[42px]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ado-filter-city"
                className="block text-xs font-semibold text-[#3D4E45] mb-1"
              >
                {isIt ? 'Città' : 'City'}
              </label>
              <select
                id="ado-filter-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26] min-h-[42px]"
              >
                <option value="Tutte">{isIt ? 'Tutte le città' : 'All cities'}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ado-filter-size"
                className="block text-xs font-semibold text-[#3D4E45] mb-1"
              >
                {isIt ? 'Taglia' : 'Size'}
              </label>
              <select
                id="ado-filter-size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26] min-h-[42px]"
              >
                <option value="all">{isIt ? 'Tutte' : 'All'}</option>
                <option value="small">{isIt ? 'Piccola' : 'Small'}</option>
                <option value="medium">{isIt ? 'Media' : 'Medium'}</option>
                <option value="large">{isIt ? 'Grande' : 'Large'}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ado-filter-age"
                className="block text-xs font-semibold text-[#3D4E45] mb-1"
              >
                {isIt ? 'Età' : 'Age'}
              </label>
              <select
                id="ado-filter-age"
                value={ageBand}
                onChange={(e) => setAgeBand(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26] min-h-[42px]"
              >
                <option value="all">{isIt ? 'Tutte' : 'All'}</option>
                <option value="puppy">{isIt ? 'Cucciolo' : 'Puppy'}</option>
                <option value="young">{isIt ? 'Giovane' : 'Young'}</option>
                <option value="adult">{isIt ? 'Adulto' : 'Adult'}</option>
                <option value="senior">Senior</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ado-filter-org"
                className="block text-xs font-semibold text-[#3D4E45] mb-1"
              >
                {isIt ? 'Associazione' : 'Organization'}
              </label>
              <select
                id="ado-filter-org"
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26] min-h-[42px]"
              >
                <option value="all">{isIt ? 'Tutte' : 'All'}</option>
                {state.adoptionOrganizations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E5ECE8]">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171D26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyOpen}
                  onChange={(e) => setOnlyOpen(e.target.checked)}
                  className="rounded border-[#C6D1CA] accent-[#1B4332]"
                />
                <span>
                  {isIt
                    ? 'Mostra solo appelli con candidature aperte'
                    : 'Show only open appeals'}
                </span>
              </label>

              <select
                aria-label={isIt ? 'Contesto consigliato' : 'Suggested living context'}
                value={contextTag}
                onChange={(e) => setContextTag(e.target.value)}
                className="px-3 py-1.5 rounded-[8px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[36px]"
              >
                <option value="all">
                  {isIt ? 'Qualsiasi contesto familiare' : 'Any household context'}
                </option>
                <option value="first_dog_ok">
                  {isIt ? 'Adatto anche a prima esperienza' : 'Suitable for first-time families'}
                </option>
                <option value="quiet_context">
                  {isIt ? 'Contesto tranquillo' : 'Quiet environment'}
                </option>
                <option value="apartment_ok">
                  {isIt ? 'Compatibile con appartamento' : 'Apartment compatible'}
                </option>
                <option value="garden_preferred">
                  {isIt ? 'Preferibile spazio esterno' : 'Outdoor yard preferred'}
                </option>
              </select>
            </div>

            <p className="text-xs text-[#3D4E45] tabular-nums">
              {cards.length}{' '}
              {cards.length === 1
                ? isIt
                  ? 'storia trovata'
                  : 'story found'
                : isIt
                ? 'storie trovate'
                : 'stories found'}
            </p>
          </div>
        </section>

        {/* Grid of Dog Stories */}
        {cards.length === 0 ? (
          <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-8 text-center space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt
                ? 'Nessun cane corrisponde ai filtri attuali'
                : 'No dogs match the current filters'}
            </h2>
            <p className="text-sm text-[#3D4E45]">
              {isIt
                ? 'Prova ad ampliare città o caratteristiche per leggere altre storie.'
                : 'Try clearing some filters to read other dog stories.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCity('Tutte');
                setSize('all');
                setAgeBand('all');
                setContextTag('all');
                setOrgId('all');
                setOnlyOpen(false);
              }}
              className="px-4 py-2 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt ? 'Ripristina filtri' : 'Reset filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map(({listing, dog, org}) => {
              const listingOpen = listing.status === 'published';
              return (
                <article
                  key={dog.id}
                  className="bg-white border border-[#D5DDD8] rounded-[16px] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#2D6A4F]"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#EDF4F0] overflow-hidden">
                      <img
                        src={dog.photoUrl}
                        alt={`${dog.name} — ${isIt ? dog.breedLabelIt : dog.breedLabelEn}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className={`px-2.5 py-1 rounded-[4px] font-semibold ${
                            listingOpen
                              ? 'bg-[#EDF4F0] text-[#1B4332] border border-[#B7D4C3]'
                              : 'bg-[#F0EFEA] text-[#3D4E45] border border-[#D5DDD8]'
                          }`}
                        >
                          {getAdoptionListingStatusLabel(
                            listing.status,
                            state.language
                          )}
                        </span>
                        <span className="text-[#3D4E45] font-medium">
                          {getAdoptionCareStatusLabel(dog.careStatus, state.language)}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-xl font-display font-bold text-[#171D26]">
                          {dog.name}
                        </h2>
                        <p className="text-xs text-[#3D4E45] mt-0.5">
                          {isIt ? dog.breedLabelIt : dog.breedLabelEn} ·{' '}
                          {ageLabel(dog.ageBand)} · {sizeLabel(dog.size)}
                        </p>
                      </div>

                      <p className="text-sm text-[#171D26] font-medium leading-snug">
                        {isIt ? listing.headlineIt : listing.headlineEn}
                      </p>
                      <p className="text-xs text-[#3D4E45] leading-relaxed line-clamp-3">
                        {isIt ? listing.appealSummaryIt : listing.appealSummaryEn}
                      </p>

                      <div className="pt-2 border-t border-[#E5ECE8] flex flex-wrap items-center gap-3 text-xs text-[#3D4E45]">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                          <span>{org.name}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                          <span>{listing.city}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('adoption_detail', dog.id)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
                    >
                      <span>{isIt ? 'Leggi scheda e storia' : 'Read profile & story'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
