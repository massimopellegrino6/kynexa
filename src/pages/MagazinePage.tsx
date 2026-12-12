import React, {useState} from 'react';
import {ArrowLeft, ArrowRight, BookOpen} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {formatLocalDate} from '../utils/dateUtils';

export const MagazinePage: React.FC<{isDetail?: boolean}> = ({isDetail}) => {
  const {state, nav, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [cityFilter, setCityFilter] = useState('Tutte');

  if (isDetail && nav.detailId) {
    const article =
      state.articles.find((a) => a.slug === nav.detailId) || state.articles[0];
    const paragraphs = isIt ? article.bodyIt : article.bodyEn;

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate('magazine')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Torna al Magazine' : 'Back to Magazine'}</span>
        </button>

        <header className="space-y-4">
          <div className="text-xs font-semibold text-[#4A576D]">
            <span className="text-[#087F75]">
              {isIt ? article.categoryIt : article.categoryEn}
            </span>{' '}
            · {article.discipline} · {article.city} ·{' '}
            <span className="tabular-nums">
              {formatLocalDate(article.publishedAt, state.language)}
            </span>{' '}
            · <span className="tabular-nums">{article.readTimeMin} min</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101D35] leading-tight">
            {isIt ? article.titleIt : article.titleEn}
          </h1>

          <p className="text-lg text-[#344259] leading-relaxed">
            {isIt ? article.subtitleIt : article.subtitleEn}
          </p>

          <div className="pt-2 border-t border-[#DCE1D9] text-xs text-[#4A576D] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[#101D35]">{article.authorName}</strong> ·{' '}
              {isIt ? article.authorRoleIt : article.authorRoleEn}
            </span>
            <span>
              {t.common.source}: {isIt ? article.sourcesIt : article.sourcesEn}
            </span>
          </div>
        </header>

        <div className="rounded-2xl overflow-hidden border border-[#DCE1D9] max-h-[420px]">
          <ImageWithFallback
            src={article.imageUrl}
            alt={isIt ? article.titleIt : article.titleEn}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="max-w-2xl space-y-5 text-base leading-relaxed text-[#101D35]">
          {paragraphs.map((p, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'first-letter:text-4xl first-letter:font-extrabold first-letter:text-[#087F75] first-letter:mr-2 first-letter:float-left first-letter:leading-none'
                  : ''
              }
            >
              {p}
            </p>
          ))}
        </div>

        {/* Concrete Action Links from Editorial Content */}
        <aside className="bg-white border border-[#DCE1D9] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? 'Passa dalla guida alla pratica sul campo'
              : 'Move from guide to field practice'}
          </h2>
          <p className="text-sm text-[#4A576D]">
            {isIt
              ? 'Ogni articolo Kynexa rimanda direttamente a un professionista verificato, a una domanda attiva nella tua zona o agli eventi pertinenti.'
              : 'Every Kynexa article links directly to a verified specialist, an active local demand, or related workshops.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {article.linkedTrainerId && (
              <button
                type="button"
                onClick={() => navigate('trainer_detail', article.linkedTrainerId)}
                className="px-4 py-2.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Vedi profilo dell’autore' : 'View author profile'}
              </button>
            )}
            {article.linkedBreederId && (
              <button
                type="button"
                onClick={() => navigate('breeder_detail', article.linkedBreederId)}
                className="px-4 py-2.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Vedi profilo allevamento' : 'View breeder profile'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                navigate('requests', undefined, {
                  discipline: article.discipline,
                  city: article.city === 'Emilia-Romagna' ? 'Bologna' : article.city,
                  date: '2027-05-15',
                  language: state.language === 'it' ? 'IT' : 'EN',
                })
              }
              className="px-4 py-2.5 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt
                ? `Apri richiesta per ${article.discipline} (${article.city})`
                : `Open demand for ${article.discipline} (${article.city})`}
            </button>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt ? 'Esplora eventi collegati' : 'Explore related events'}
            </button>
          </div>
        </aside>
      </article>
    );
  }

  const filtered = state.articles.filter(
    (a) =>
      cityFilter === 'Tutte' ||
      a.city.toLowerCase().includes(cityFilter.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35] flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-[#087F75]" aria-hidden="true" />
            <span>{t.nav.magazine}</span>
          </h1>
          <p className="text-sm text-[#4A576D] mt-1">
            {isIt
              ? 'Guide pratiche moderate e firmate da professionisti ed allevatori, collegate a richieste reali.'
              : 'Moderated practical guides written by trainers and breeders, linked to active local demands.'}
          </p>
        </div>

        <select
          aria-label={t.home.searchCity}
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-[#CBD3C7] text-xs font-medium bg-white self-start sm:self-auto"
        >
          <option value="Tutte">{t.home.allCities}</option>
          <option value="Bologna">Bologna</option>
          <option value="Emilia-Romagna">Emilia-Romagna</option>
          <option value="Parigi">Parigi / Paris</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filtered.map((art) => (
          <article
            key={art.slug}
            className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="h-48">
                <ImageWithFallback
                  src={art.imageUrl}
                  alt={isIt ? art.titleIt : art.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="text-xs text-[#4A576D]">
                  <span className="font-semibold text-[#087F75]">
                    {isIt ? art.categoryIt : art.categoryEn}
                  </span>{' '}
                  · {art.city} · <span className="tabular-nums">{art.readTimeMin} min</span>
                </div>
                <h2 className="text-lg font-bold text-[#101D35] mt-2 leading-snug">
                  {isIt ? art.titleIt : art.titleEn}
                </h2>
                <p className="text-sm text-[#344259] mt-2">
                  {isIt ? art.subtitleIt : art.subtitleEn}
                </p>
                <p className="text-xs text-[#4A576D] mt-3 tabular-nums">
                  {art.authorName} · {formatLocalDate(art.publishedAt, state.language)}
                </p>
              </div>
            </div>
            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={() => navigate('article_detail', art.slug)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                <span>{t.common.readArticle}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
