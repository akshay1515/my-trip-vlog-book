import type { Lang, ReviewCategory, ReviewVerdict } from '../../types/trip';

export const CATEGORY_LABELS: Record<ReviewCategory, { en: string; gu: string; hi: string }> = {
  place: { en: 'Place / Stop Review', gu: 'સ્થળ રિવ્યુ', hi: 'स्थान / स्टॉप रिव्यू' },
  road: { en: 'Road & Highway Tip', gu: 'રોડ અને હાઇવે ટિપ', hi: 'रोड और हाईवे टिप' },
  food: { en: 'Food & Chai Spot', gu: 'ભોજન અને ચા', hi: 'खाना और चाय स्पॉट' },
  stay: { en: 'Hotel / Stay Review', gu: 'હોટેલ / રોકાણ રિવ્યુ', hi: 'होटल / ठहरने का रिव्यू' },
  family: { en: 'Family Comfort Tip', gu: 'પરિવાર સુવિધા ટિપ', hi: 'परिवार सुविधा टिप' },
};

export const VERDICT_LABELS: Record<
  ReviewVerdict,
  { en: string; gu: string; hi: string; tone: string }
> = {
  must_do: {
    en: 'Must-Do',
    gu: 'અવશ્ય જુઓ',
    hi: 'ज़रूर देखें',
    tone: 'text-[#2E634D] dark:text-[#6EC29E]',
  },
  worth_it: {
    en: 'Worth a Visit',
    gu: 'સારું છે',
    hi: 'अच्छा विकल्प',
    tone: 'text-[#1D3557] dark:text-[#88B4EB]',
  },
  skip: {
    en: 'Skip / Caution',
    gu: 'ટાળી શકાય',
    hi: 'छोड़ सकते हैं / सावधानी',
    tone: 'text-[#C4452B] dark:text-[#F07C62]',
  },
};

export const AUTHOR_PRESETS: Array<{ value: string; en: string; gu: string; hi: string }> = [
  { value: 'Me (Driver 1)', en: 'Me (Driver 1)', gu: 'હું (ડ્રાઇવર ૧)', hi: 'मैं (ड्राइवर 1)' },
  { value: 'Wife', en: 'Wife', gu: 'પત્ની', hi: 'पत्नी' },
  { value: 'FIL (Driver 2)', en: 'FIL (Driver 2)', gu: 'પપ્પા (ડ્રાઇવર ૨)', hi: 'पापा (ड्राइवर 2)' },
  { value: 'MIL', en: 'MIL', gu: 'મમ્મી (સાસુમા)', hi: 'मम्मी (सासुमाँ)' },
  { value: 'Family Crew', en: 'Family Crew', gu: 'સંપૂર્ણ પરિવાર', hi: 'पूरा परिवार' },
];

export function formatLocalizedDateTime(iso: string | undefined, lang: Lang): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(
      lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
      {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      },
    );
  } catch {
    return '';
  }
}
