import React, {useState} from 'react';
import {ArrowLeft, ArrowRight, BookOpen} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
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
      <article className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate('magazine')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Torna al Magazine' : 'Back to Magazine'}</span>
        </button>

        <header className="space-y-4">
          <div className="text-xs font-semibold text-[#485361]">
            <span className="text-[#BD431A]">
              {isIt ? article.categoryIt : article.categoryEn}
            </span>{' '}
            · {article.discipline} · {article.city} ·{' '}
            <span className="tabular-nums">
              {formatLocalDate(article.publishedAt, state.language)}
            </span>{' '}
            · <span className="tabular-nums">{article.readTimeMin} min</span>
          </div>

          <h1 className="kynexa-h2 text-[#171D26]">
            {isIt ? article.titleIt : article.titleEn}
          </h1>

          <p className="text-lg text-[#343D49] leading-relaxed">
            {isIt ? article.subtitleIt : article.subtitleEn}
          </p>

          <div className="pt-3 border-t border-[#CDD2D9] text-xs text-[#485361] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[#171D26]">{article.authorName}</strong> ·{' '}
              {isIt ? article.authorRoleIt : article.authorRoleEn}
            </span>
            <span>
              {t.common.source}: {isIt ? article.sourcesIt : article.sourcesEn}
            </span>
          </div>
        </header>

        <div className="rounded-2xl overflow-hidden border border-[#CDD2D9] max-h-[440px]">
          <ImageWithFallback
            src={article.imageUrl}
            alt={isIt ? article.titleIt : article.titleEn}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="max-w-2xl space-y-5 text-base sm:text-lg leading-relaxed text-[#171D26]">
          {paragraphs.map((p, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'first-letter:text-5xl first-letter:font-display first-letter:font-extrabold first-letter:text-[#BD431A] first-letter:mr-2.5 first-letter:float-left first-letter:leading-none'
                  : ''
              }
            >
              {p}
            </p>
          ))}
        </div>

        {/* Concrete Action Links from Editorial Content */}
        <aside className="bg-[#E8EBEF] border border-[#CDD2D9] rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {isIt
              ? 'Passa dalla guida alla pratica sul campo'
              : 'Move from guide to field practice'}
          </h2>
          <p className="text-sm text-[#343D49]">
            {isIt
              ? 'Ogni articolo Kynexa rimanda direttamente a un professionista verificato, a una domanda attiva nella tua zona o agli eventi pertinenti.'
              : 'Every Kynexa article links directly to a verified specialist, an active local demand, or related workshops.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {article.linkedTrainerId && (
              <button
                type="button"
                onClick={() => navigate('trainer_detail', article.linkedTrainerId)}
                className="px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
              >
                {isIt ? 'Vedi profilo dell’autore' : 'View author profile'}
              </button>
            )}
            {article.linkedBreederId && (
              <button
                type="button"
                onClick={() => navigate('breeder_detail', article.linkedBreederId)}
                className="px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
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
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt
                ? `Apri richiesta per ${article.discipline} (${article.city})`
                : `Open demand for ${article.discipline} (${article.city})`}
            </button>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#F8F8F4] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#BD431A]">
            {t.home.magazineSection.eyebrow}
          </p>
          <h1 className="kynexa-h2 text-[#171D26] flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-[#BD431A]" aria-hidden="true" />
            <span>{t.nav.magazine}</span>
          </h1>
          <p className="text-base text-[#485361]">
            {isIt
              ? 'Guide pratiche moderate e firmate da professionisti ed allevatori, collegate a richieste reali.'
              : 'Moderated practical guides written by trainers and breeders, linked to active local demands.'}
          </p>
        </div>

        <select
          aria-label={t.home.searchCity}
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 px-3 rounded-[8px] border border-[#626D7B] text-xs font-medium bg-white text-[#171D26] self-start sm:self-auto"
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
            className="kynexa-card-light overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/10]">
                <ImageWithFallback
                  src={art.imageUrl}
                  alt={isIt ? art.titleIt : art.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <div className="text-xs text-[#485361]">
                  <span className="font-semibold text-[#BD431A]">
                    {isIt ? art.categoryIt : art.categoryEn}
                  </span>{' '}
                  · {art.city} · <span className="tabular-nums">{art.readTimeMin} min</span>
                </div>
                <h2 className="text-xl font-display font-bold text-[#171D26] mt-2 leading-snug">
                  {isIt ? art.titleIt : art.titleEn}
                </h2>
                <p className="text-sm text-[#343D49] mt-2 leading-relaxed">
                  {isIt ? art.subtitleIt : art.subtitleEn}
                </p>
                <p className="text-xs text-[#485361] mt-3 tabular-nums">
                  {art.authorName} · {formatLocalDate(art.publishedAt, state.language)}
                </p>
              </div>
            </div>
            <div className="px-6 pb-6">
              <button
                type="button"
                onClick={() => navigate('article_detail', art.slug)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] dark-focus-surface transition-colors"
              >
                <span>{t.common.readArticle}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FF6B35]" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
