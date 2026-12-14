import React from 'react';
import {ArrowRight} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {ImageWithFallback} from '../ImageWithFallback';
import {SectionHeading} from '../SectionHeading';

export const MagazinePreview: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.magazine;
  const common = copy[state.language].common;

  const leadArticle = state.articles[0];
  const secondaryArticles = state.articles.slice(1, 3);

  if (!leadArticle) return null;

  return (
    <section className="bg-[#FAF7F1] text-[#241A15] border-t border-[#E9DFD2] py-12 sm:py-16 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-8 sm:space-y-10">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          subtitle={t.subtitle}
          actionLabel={t.ctaAll}
          onAction={() => navigate('magazine')}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lead Editorial Story */}
          <article className="lg:col-span-7 kynexa-card-light overflow-hidden flex flex-col justify-between group">
            <div>
              <div className="aspect-[16/10] overflow-hidden bg-[#F3EBDD]">
                <ImageWithFallback
                  src={leadArticle.imageUrl}
                  alt={isIt ? leadArticle.titleIt : leadArticle.titleEn}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 sm:p-8 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                  {isIt ? leadArticle.categoryIt : leadArticle.categoryEn} ·{' '}
                  {leadArticle.city} ·{' '}
                  <span className="tabular-nums">{leadArticle.readTimeMin} min</span>
                </p>

                <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#241A15] leading-snug tracking-[-0.02em]">
                  {isIt ? leadArticle.titleIt : leadArticle.titleEn}
                </h3>

                <p className="text-sm sm:text-base text-[#5A4C42] leading-relaxed">
                  {isIt ? leadArticle.subtitleIt : leadArticle.subtitleEn}
                </p>
              </div>
            </div>

            <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-4 border-t border-[#E9DFD2] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5A4C42]">
                <strong className="text-[#241A15]">{leadArticle.authorName}</strong> ·{' '}
                {formatLocalDate(leadArticle.publishedAt, state.language)}
              </span>

              <button
                type="button"
                onClick={() => navigate('article_detail', leadArticle.slug)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                <span>{common.readArticle}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FFB347]" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Secondary Editorial Stories */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {secondaryArticles.map((art) => (
              <article
                key={art.slug}
                className="kynexa-card-light overflow-hidden flex-1 flex flex-col justify-between p-5 sm:p-6 group"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="sm:w-36 h-40 sm:h-32 rounded-xl overflow-hidden shrink-0 bg-[#F3EBDD]">
                    <ImageWithFallback
                      src={art.imageUrl}
                      alt={isIt ? art.titleIt : art.titleEn}
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, 160px"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                      {isIt ? art.categoryIt : art.categoryEn} ·{' '}
                      <span className="tabular-nums">{art.readTimeMin} min</span>
                    </p>
                    <h3 className="text-lg font-bold text-[#241A15] leading-snug">
                      {isIt ? art.titleIt : art.titleEn}
                    </h3>
                    <p className="text-xs text-[#5A4C42] line-clamp-2 leading-relaxed">
                      {isIt ? art.subtitleIt : art.subtitleEn}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#E9DFD2] flex items-center justify-between gap-2">
                  <span className="text-xs text-[#5A4C42] truncate">
                    {art.authorName}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigate('article_detail', art.slug)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E4702] hover:underline cursor-pointer shrink-0 min-h-[36px]"
                  >
                    <span>{common.readArticle}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
