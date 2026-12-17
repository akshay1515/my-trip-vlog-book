import type { FormEvent } from 'react';
import { MessageSquarePlus, Star } from 'lucide-react';
import { t, tr } from '../../data/tripData';
import type { Lang, ReviewCategory, ReviewVerdict, TripDay, TripStop } from '../../types/trip';
import { AUTHOR_PRESETS, CATEGORY_LABELS, VERDICT_LABELS } from './reviewLabels';

interface ReviewComposerCardProps {
  lang: Lang;
  tripDays: TripDay[];
  activeDayStops: TripStop[];
  category: ReviewCategory;
  verdict: ReviewVerdict;
  selectedDayNum: number;
  selectedStopId: string;
  title: string;
  content: string;
  author: string;
  rating: number;
  submitting: boolean;
  formError: string | null;
  onChangeCategory: (category: ReviewCategory) => void;
  onChangeVerdict: (verdict: ReviewVerdict) => void;
  onChangeSelectedDayNum: (dayNum: number) => void;
  onChangeSelectedStopId: (stopId: string) => void;
  onChangeTitle: (title: string) => void;
  onChangeContent: (content: string) => void;
  onChangeAuthor: (author: string) => void;
  onChangeRating: (rating: number) => void;
  onSubmit: (e: FormEvent) => void;
}

export function ReviewComposerCard({
  lang,
  tripDays,
  activeDayStops,
  category,
  verdict,
  selectedDayNum,
  selectedStopId,
  title,
  content,
  author,
  rating,
  submitting,
  formError,
  onChangeCategory,
  onChangeVerdict,
  onChangeSelectedDayNum,
  onChangeSelectedStopId,
  onChangeTitle,
  onChangeContent,
  onChangeAuthor,
  onChangeRating,
  onSubmit,
}: ReviewComposerCardProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-5 bg-white dark:bg-[#1B1815] rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-[#EFE8DA] dark:border-[#302A24]">
        <p className="text-xs font-semibold text-[#C4452B] dark:text-[#F07C62] inline-flex items-center gap-1.5">
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>{tr(lang, 'Add a Tip or Place Review', 'નવી ટિપ અથવા રિવ્યુ ઉમેરો', 'नई टिप या स्थान रिव्यू जोड़ें')}</span>
        </p>
        <h4 className="mt-1 font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6]">
          {tr(
            lang,
            'Share What Worked (or What to Skip)',
            'તમારો અનુભવ અને સૂચનો લખો',
            'अपना अनुभव और सुझाव साझा करें',
          )}
        </h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="review-category" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Category', 'શ્રેણી', 'श्रेणी')}
          </label>
          <select
            id="review-category"
            value={category}
            onChange={(e) => onChangeCategory(e.target.value as ReviewCategory)}
            className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
          >
            {(Object.keys(CATEGORY_LABELS) as ReviewCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {t(CATEGORY_LABELS[cat], lang)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="review-verdict" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Recommendation', 'સૂચન', 'सुझाव')}
          </label>
          <select
            id="review-verdict"
            value={verdict}
            onChange={(e) => onChangeVerdict(e.target.value as ReviewVerdict)}
            className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
          >
            {(Object.keys(VERDICT_LABELS) as ReviewVerdict[]).map((v) => (
              <option key={v} value={v}>
                {t(VERDICT_LABELS[v], lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Optional Link to Trip Day & Stop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="review-day" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Link to Day', 'દિવસ પસંદ કરો', 'दिन चुनें')}
          </label>
          <select
            id="review-day"
            value={selectedDayNum}
            onChange={(e) => {
              onChangeSelectedDayNum(Number.parseInt(e.target.value, 10));
              onChangeSelectedStopId('');
            }}
            className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
          >
            {tripDays.map((d) => (
              <option key={d.dayNumber} value={d.dayNumber}>
                {tr(lang, `Day ${d.dayNumber}`, `દિવસ ${d.dayNumber}`, `दिन ${d.dayNumber}`)} · {t(d.dateShort, lang)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="review-stop" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Specific Stop (Optional)', 'ચોક્કસ સ્થળ (વૈકલ્પિક)', 'विशेष स्थान (वैकल्पिक)')}
          </label>
          <select
            id="review-stop"
            value={selectedStopId}
            onChange={(e) => onChangeSelectedStopId(e.target.value)}
            className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
          >
            <option value="">{tr(lang, 'General / Whole Day', 'સામાન્ય / આખો દિવસ', 'सामान्य / पूरा दिन')}</option>
            {activeDayStops.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.title, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="review-title" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
          {tr(lang, 'Tip or Review Headline', 'શીર્ષક', 'शीर्षक')}
        </label>
        <input
          id="review-title"
          type="text"
          required
          maxLength={120}
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder={tr(
            lang,
            'e.g. Reach Mandvi Beach before 4:30 PM for calm waves',
            'દા.ત. માંડવી બીચ પર સાંજે ૪:૩૦ પહેલા પહોંચો',
            'उदा. शांत लहरों के लिए शाम 4:30 से पहले मांडवी बीच पहुँचें',
          )}
          className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
        />
      </div>

      <div>
        <label htmlFor="review-content" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
          {tr(lang, 'Detailed Tip / Honest Review', 'વિગતવાર રિવ્યુ / ટિપ', 'विस्तृत रिव्यू / टिप')}
        </label>
        <textarea
          id="review-content"
          rows={3}
          required
          maxLength={1000}
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          placeholder={tr(
            lang,
            'Road condition, parking ease, food quality, fuel stops, or family comfort...',
            'રોડની સ્થિતિ, પાર્કિંગ, ભોજન, ફ્યુઅલ સ્ટોપ અથવા પરિવારની સુવિધા વિશે લખો...',
            'सड़क की स्थिति, पार्किंग, भोजन, ईंधन स्टॉप या परिवार की सुविधा के बारे में लिखें...',
          )}
          className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-sm text-[#1D1A17] dark:text-[#F4EFE6] placeholder:text-[#847A6D] dark:placeholder:text-[#8C8274] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB] resize-y"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 items-center">
        <div>
          <label htmlFor="review-author" className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Written By', 'લખનાર', 'लेखक')}
          </label>
          <select
            id="review-author"
            value={author}
            onChange={(e) => onChangeAuthor(e.target.value)}
            className="w-full rounded-lg border border-[#D8CDB9] dark:border-[#3A332B] bg-[#FAF8F4] dark:bg-[#231F1B] px-3 py-2 text-xs sm:text-sm text-[#1D1A17] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1D3557] dark:focus:border-[#88B4EB]"
          >
            {AUTHOR_PRESETS.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {tr(lang, preset.en, preset.gu, preset.hi)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#1D1A17] dark:text-[#F4EFE6] mb-1">
            {tr(lang, 'Rating', 'રેટિંગ', 'रेटिंग')}
          </span>
          <div className="flex items-center gap-0.5 py-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => onChangeRating(star)}
                className="p-1 cursor-pointer"
                aria-label={tr(lang, `${star} stars`, `${star} સ્ટાર`, `${star} स्टार`)}
              >
                <Star
                  className={`w-4 h-4 ${
                    star <= rating
                      ? 'fill-[#C97D20] text-[#C97D20] dark:fill-[#F4B972] dark:text-[#F4B972]'
                      : 'text-[#D8CDB9] dark:text-[#4A4137]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {formError && <p className="text-xs text-[#C4452B] dark:text-[#F07C62] font-medium">{formError}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 px-4 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-50 transition-colors cursor-pointer"
      >
        {submitting
          ? tr(lang, 'Saving...', 'સાચવી રહ્યા છીએ...', 'सहेजा जा रहा है...')
          : tr(lang, 'Publish Tip / Review', 'ટિપ / રિવ્યુ ઉમેરો', 'टिप / रिव्यू जोड़ें')}
      </button>
    </form>
  );
}
