import React, {useState} from 'react';
import {ArrowLeft, ArrowRight, BookOpen, GraduationCap} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {ACADEMY_INSTRUCTORS, ACADEMY_RAW_COURSES} from '../data/academyData';
import {copy} from '../i18n/translations';
import {formatLocalDate} from '../utils/dateUtils';
import {
  getRelatedArticlesForArticle,
  getRelatedCoursesForArticle,
} from '../utils/discoverySelectors';

export const MagazinePage: React.FC<{isDetail?: boolean}> = ({isDetail}) => {
  const {state, nav, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [cityFilter, setCityFilter] = useState('Tutte');

  if (isDetail && nav.detailId) {
    const article = state.articles.find((a) => a.slug === nav.detailId);
    if (!article) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
          <Breadcrumbs detailLabel={isIt ? 'Non trovato' : 'Not found'} />
          <div className="kynexa-card-light p-8 space-y-3">
            <h1 className="kynexa-h3 text-[#171D26]">
              {isIt ? 'Articolo non trovato' : 'Article not found'}
            </h1>
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'L’articolo richiesto non esiste o è stato spostato.'
                : 'The requested article does not exist or has moved.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('magazine')}
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer"
            >
              {isIt ? 'Torna al Magazine' : 'Back to Magazine'}
            </button>
          </div>
        </div>
      );
    }
    const paragraphs = isIt ? article.bodyIt : article.bodyEn;
    const relatedCourses = getRelatedCoursesForArticle(
      article,
      ACADEMY_RAW_COURSES,
      ACADEMY_INSTRUCTORS
    );
    const otherArticles = getRelatedArticlesForArticle(article, state.articles);
    const activityCity =
      article.city === 'Emilia-Romagna' ? 'Bologna' : article.city;

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-6">
        <Breadcrumbs detailLabel={isIt ? article.titleIt : article.titleEn} />
        <button
          type="button"
          onClick={() => navigate('magazine')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[40px]"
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
              ? 'Ogni articolo KineXa rimanda direttamente ai professionisti collegati, alle attività pertinenti o a una nuova richiesta sul territorio.'
              : 'Every KineXa article links directly to connected specialists, related activities, or a new local request.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {article.linkedTrainerId && (
              <button
                type="button"
                onClick={() => navigate('trainer_detail', article.linkedTrainerId)}
                className="px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] dark-focus-surface transition-colors"
              >
                {isIt ? 'Vedi profilo dell’autore' : 'View author profile'}
              </button>
            )}
            {article.linkedBreederId && (
              <button
                type="button"
                onClick={() => navigate('breeder_detail', article.linkedBreederId)}
                className="px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] dark-focus-surface transition-colors"
              >
                {isIt ? 'Vedi profilo allevamento' : 'View breeder profile'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                navigate('events', undefined, {
                  discipline: article.discipline,
                  city: activityCity,
                })
              }
              className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#F8F8F4] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
            >
              {isIt ? 'Vedi attività correlate' : 'View related activities'}
            </button>
            <button
              type="button"
              onClick={() =>
                navigate('requests', undefined, {
                  discipline: article.discipline,
                  city: activityCity,
                  language: state.language === 'it' ? 'IT' : 'EN',
                  requestMode: 'group',
                })
              }
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
            >
              {isIt
                ? `Richiedi un'attività di ${article.discipline}`
                : `Request a ${article.discipline} activity`}
            </button>
          </div>
        </aside>

        {/* Related Academy Courses (only genuinely linked) */}
        {relatedCourses.length > 0 && (
          <section className="space-y-4 pt-2">
            <h2 className="text-lg font-display font-bold text-[#171D26] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#BD431A]" aria-hidden="true" />
              <span>
                {isIt ? 'Corsi correlati in Academy' : 'Related Academy courses'}
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedCourses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => navigate('academy_course_detail', course.slug)}
                  className="text-left kynexa-card-light p-4 space-y-2 hover:border-[#BD431A]/60 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BD431A]">
                    Academy
                  </p>
                  <p className="text-sm font-bold text-[#171D26] leading-snug">
                    {isIt ? course.titleIt : course.titleEn}
                  </p>
                  <p className="text-xs text-[#485361] line-clamp-2">
                    {isIt ? course.subtitleIt : course.subtitleEn}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Other Editorial Articles */}
        {otherArticles.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-[#D9DEE5]">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt ? 'Altri articoli dal Magazine' : 'More from the Magazine'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {otherArticles.map((other) => (
                <button
                  key={other.slug}
                  type="button"
                  onClick={() => navigate('article_detail', other.slug)}
                  className="text-left kynexa-card-light p-4 space-y-1.5 hover:border-[#BD431A]/60 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-semibold text-[#BD431A]">
                    {isIt ? other.categoryIt : other.categoryEn}
                  </p>
                  <p className="text-sm font-bold text-[#171D26] leading-snug">
                    {isIt ? other.titleIt : other.titleEn}
                  </p>
                  <p className="text-xs text-[#485361]">
                    {other.authorName} · {other.readTimeMin} min
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  const filtered = state.articles.filter(
    (a) =>
      cityFilter === 'Tutte' ||
      a.city.toLowerCase().includes(cityFilter.toLowerCase())
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs />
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
