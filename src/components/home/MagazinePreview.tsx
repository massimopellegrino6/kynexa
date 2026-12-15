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
    <section className="bg-[#F8F8F4] text-[#171D26] border-t border-[#D9DEE5] py-12 sm:py-16 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-8 sm:space-y-10">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          subtitle={t.subtitle}
          actionLabel={t.ctaAll}
          onAction={() => navigate('magazine')}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-7 kynexa-card-light overflow-hidden flex flex-col justify-between group">
            <div>
              <div className="aspect-[16/10] overflow-hidden bg-[#E8EBEF]">
                <ImageWithFallback
                  src={leadArticle.imageUrl}
                  alt={isIt ? leadArticle.titleIt : leadArticle.titleEn}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 sm:p-8 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#BD431A]">
                  {isIt ? leadArticle.categoryIt : leadArticle.categoryEn} ·{' '}
                  {leadArticle.city} ·{' '}
                  <span className="tabular-nums">{leadArticle.readTimeMin} min</span>
                </p>

                <h3 className="text-2xl sm:text-[26px] font-semibold text-[#171D26] leading-snug tracking-[-0.02em]">
                  {isIt ? leadArticle.titleIt : leadArticle.titleEn}
                </h3>

                <p className="text-sm sm:text-base text-[#485361] leading-relaxed">
                  {isIt ? leadArticle.subtitleIt : leadArticle.subtitleEn}
                </p>
              </div>
            </div>

            <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-4 border-t border-[#D9DEE5] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#626D7B]">
                <strong className="text-[#171D26]">{leadArticle.authorName}</strong> ·{' '}
                {formatLocalDate(leadArticle.publishedAt, state.language)}
              </span>

              <button
                type="button"
                onClick={() => navigate('article_detail', leadArticle.slug)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                <span>{common.readArticle}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FF6B35]" aria-hidden="true" />
              </button>
            </div>
          </article>

          <div className="lg:col-span-5 flex flex-col gap-6">
            {secondaryArticles.map((art) => (
              <article
                key={art.slug}
                className="kynexa-card-light overflow-hidden flex-1 flex flex-col justify-between p-5 sm:p-6 group"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="sm:w-36 h-40 sm:h-32 rounded-xl overflow-hidden shrink-0 bg-[#E8EBEF]">
                    <ImageWithFallback
                      src={art.imageUrl}
                      alt={isIt ? art.titleIt : art.titleEn}
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, 160px"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#BD431A]">
                      {isIt ? art.categoryIt : art.categoryEn} ·{' '}
                      <span className="tabular-nums">{art.readTimeMin} min</span>
                    </p>
                    <h3 className="text-lg font-semibold text-[#171D26] leading-snug">
                      {isIt ? art.titleIt : art.titleEn}
                    </h3>
                    <p className="text-xs text-[#485361] line-clamp-2 leading-relaxed">
                      {isIt ? art.subtitleIt : art.subtitleEn}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#D9DEE5] flex items-center justify-between gap-2">
                  <span className="text-xs text-[#626D7B] truncate">
                    {art.authorName}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigate('article_detail', art.slug)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer shrink-0 min-h-[36px]"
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
