import React, {useState} from 'react';
import {ArrowLeft, Bell, BellOff, BookOpen, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {formatLocalDate} from '../../utils/dateUtils';
import {
  getAdoptionCareStatusLabel,
  getPublicStoryUpdatesForDog,
} from '../../utils/adoptionUtils';

export const AdoptionFollowPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    followAdoptionDogStory,
    unfollowAdoptionDogStory,
  } = useKynexa();
  const isIt = state.language === 'it';

  const dog = state.adoptionDogs.find((d) => d.id === nav.detailId);
  const org = dog
    ? state.adoptionOrganizations.find((o) => o.id === dog.organizationId)
    : undefined;

  const [followerName, setFollowerName] = useState(activeAccount.name);
  const [followerEmail, setFollowerEmail] = useState(activeAccount.email);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!dog || !org) {
    return (
      <div className="bg-[#F7F5F0] min-h-[70vh] py-12 px-5">
        <div className="max-w-xl mx-auto bg-white border border-[#D5DDD8] rounded-[16px] p-6 text-center space-y-4">
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Storia non trovata' : 'Story not found'}
          </h1>
          <button
            type="button"
            onClick={() => navigate('adoptions')}
            className="px-5 py-2.5 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
          >
            {isIt ? 'Torna alle Adozioni' : 'Back to Adoptions'}
          </button>
        </div>
      </div>
    );
  }

  const updates = getPublicStoryUpdatesForDog(
    state.adoptionStoryUpdates,
    dog.id
  );
  const activeFollower = state.adoptionFollowers.find(
    (f) =>
      f.dogId === dog.id &&
      f.followerEmail.trim().toLowerCase() === followerEmail.trim().toLowerCase() &&
      f.status === 'active'
  );
  const totalActiveFollowers = state.adoptionFollowers.filter(
    (f) => f.dogId === dog.id && f.status === 'active'
  ).length;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await followAdoptionDogStory({
      dogId: dog.id,
      organizationId: org.id,
      followerName,
      followerEmail,
    });
    setFeedback(isIt ? res.messageIt : res.messageEn);
  };

  return (
    <div className="bg-[#F7F5F0] min-h-screen py-8 sm:py-10 px-5">
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('adoption_detail', dog.id)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? `Torna a ${dog.name}` : `Back to ${dog.name}`}</span>
        </button>

        <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-2">
          <p className="kynexa-eyebrow text-[#2D6A4F]">{org.name}</p>
          <h1 className="text-2xl font-display font-bold text-[#171D26]">
            {isIt
              ? `Segui la storia di ${dog.name}`
              : `Follow ${dog.name}’s story`}
          </h1>
          <p className="text-xs text-[#3D4E45] leading-relaxed">
            {isIt
              ? `Ricevi esclusivamente gli aggiornamenti pubblici condivisi da ${org.name} (${totalActiveFollowers} persone seguono questo percorso). Nessun accesso a candidature o note interne.`
              : `Receive only public updates shared by ${org.name} (${totalActiveFollowers} active followers). Strictly separated from applications and internal notes.`}
          </p>
        </header>

        <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
          <h2 className="text-base font-display font-bold text-[#171D26] inline-flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
            <span>
              {activeFollower
                ? isIt
                  ? 'Stai seguendo questa storia (simulato)'
                  : 'Following this story (simulated)'
                : isIt
                ? 'Attiva aggiornamenti pubblici (simulato)'
                : 'Enable public story updates (simulated)'}
            </span>
          </h2>

          <form onSubmit={handleSubscribe} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ado-fol-name"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'Nome' : 'Name'}
                </label>
                <input
                  id="ado-fol-name"
                  type="text"
                  required
                  value={followerName}
                  onChange={(e) => setFollowerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                />
              </div>
              <div>
                <label
                  htmlFor="ado-fol-email"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'E-mail (simulata)' : 'Email (simulated)'}
                </label>
                <input
                  id="ado-fol-email"
                  type="email"
                  required
                  value={followerEmail}
                  onChange={(e) => setFollowerEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#3D4E45]">
                <Lock className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                <span>
                  {isIt
                    ? 'Nessuna e-mail reale inviata in Demo Mode'
                    : 'No real emails sent in Demo Mode'}
                </span>
              </span>
              <div className="flex flex-wrap gap-2">
                {activeFollower && (
                  <button
                    type="button"
                    onClick={() => {
                      void (async () => {
                        const res = await unfollowAdoptionDogStory(
                          dog.id,
                          followerEmail
                        );
                        setFeedback(isIt ? res.messageIt : res.messageEn);
                      })();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-[#C6D1CA] bg-white hover:bg-[#F7F5F0] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px]"
                  >
                    <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isIt ? 'Disattiva aggiornamenti' : 'Unsubscribe'}</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  {activeFollower
                    ? isIt
                      ? 'Aggiorna iscrizione'
                      : 'Update subscription'
                    : isIt
                    ? 'Segui la storia'
                    : 'Follow story'}
                </button>
              </div>
            </div>
          </form>

          {feedback && (
            <p
              role="status"
              className="p-3 rounded-[10px] bg-[#EDF4F0] border border-[#B7D4C3] text-xs font-semibold text-[#1B4332]"
            >
              {feedback}
            </p>
          )}
        </section>

        <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
          <h2 className="text-base font-display font-bold text-[#171D26] inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
            <span>
              {isIt ? `Diario pubblico di ${dog.name}` : `${dog.name}’s public updates`}
            </span>
          </h2>

          {updates.length === 0 ? (
            <p className="text-xs text-[#3D4E45]">
              {isIt
                ? 'Ancora nessun aggiornamento pubblicato.'
                : 'No public updates posted yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {updates.map((upd) => (
                <article
                  key={upd.id}
                  className="p-4 rounded-[12px] border border-[#E5ECE8] bg-[#F7F5F0]/60 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3D4E45]">
                    <span className="font-semibold text-[#1B4332]">
                      {upd.authorName} ·{' '}
                      {getAdoptionCareStatusLabel(
                        upd.careStatusSnapshot,
                        state.language
                      )}
                    </span>
                    <span>{formatLocalDate(upd.publishedAt, state.language)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#171D26]">
                    {isIt ? upd.titleIt : upd.titleEn}
                  </h3>
                  <p className="text-xs text-[#3D4E45] leading-relaxed">
                    {isIt ? upd.bodyIt : upd.bodyEn}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
