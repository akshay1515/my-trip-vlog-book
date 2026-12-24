import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Clock, MapPin, Music, Navigation, Sparkles } from 'lucide-react';
import { t, tr } from '../data/tripData';
import { useIntersectionReveal } from '../hooks/useIntersectionReveal';
import { usePersistedState } from '../infrastructure/storage/usePersistedState';
import type { InAppNavTarget } from '../types/navigation';
import type { Lang, LocalizedText } from '../types/trip';

interface RannUtsavScheduleWidgetProps {
  lang: Lang;
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  onNavigateInApp: (target: InAppNavTarget) => void;
}

type RannShowDay = 4 | 5;
type ShowCategory = 'folk_dance' | 'folk_music' | 'laser_craft';
type ShowFilter = 'all' | 'folk_dance';

interface RannUtsavShowItem {
  id: string;
  dayNumber: RannShowDay;
  timeRange: string;
  category: ShowCategory;
  categoryLabel: LocalizedText;
  title: LocalizedText;
  venue: LocalizedText;
  performers: LocalizedText;
  familyTip: LocalizedText;
  mapsQuery: string;
}

const SAVED_SHOWS_STORAGE_KEY = 'kutch_yatra_rann_shows_v1';
const DEFAULT_SAVED_SHOWS = ['ru-d4-laser', 'ru-d4-raas'];

function normalizeSavedShows(stored: string[], baseFallback: string[]): string[] {
  return Array.isArray(stored)
    ? stored.filter((item): item is string => typeof item === 'string')
    : baseFallback;
}

const RANN_UTSAV_SHOWS: RannUtsavShowItem[] = [
  {
    id: 'ru-d4-sunset-folk',
    dayNumber: 4,
    timeRange: '05:15 – 06:15 PM',
    category: 'folk_music',
    categoryLabel: {
      en: 'Live Folk Music',
      gu: 'લાઇવ લોકસંગીત',
      hi: 'लाइव लोक संगीत',
    },
    title: {
      en: 'White Rann Sunset Welcome: Bhapang, Algoza & Sindhi Sarangi',
      gu: 'સફેદ રણ સૂર્યાસ્ત સ્વાગત: ભપંગ, અલગોઝા અને સિંધી સારંગી',
      hi: 'सफ़ेद रण सूर्यास्त स्वागत: भपंग, अलगोज़ा व सिंधी सारंगी',
    },
    venue: {
      en: 'Dhordo White Rann Salt-Flat Promenade',
      gu: 'ધોરડો સફેદ રણ વોચટાવર પ્રોમેનેડ',
      hi: 'धोरडो सफ़ेद रण वॉचटावर प्रोमेनेड',
    },
    performers: {
      en: 'Banni Manganiyar & Langha ensemble playing double-flute algoza, ravanhatha, and folk ballads as twilight settles over the salt desert.',
      gu: 'બન્નીના માંગણિયાર અને લંઘા કલાકારો દ્વારા અલગોઝા, રાવણહથ્થો અને કચ્છી લોકગીતોની સૂર્યાસ્ત પ્રસ્તુતિ.',
      hi: 'बन्नी के मांगणियार व लंघा कलाकारों द्वारा अलगोज़ा, रावणहत्था और कच्छी लोकगीतों की सूर्यास्त प्रस्तुति।',
    },
    familyTip: {
      en: 'Wind chill drops fast after 5:45 PM—put woolen caps and warm jackets on Little Star and senior parents before walking out.',
      gu: '૫:૪૫ PM પછી ઠંડો પવન વધે છે—નાના સિતારા અને વડીલોને ગરમ જેકેટ અને ટોપી પહેરાવીને જ અંદર જાઓ.',
      hi: '5:45 PM के बाद ठंडी हवा तेज़ होती है—नन्ही सितारा व बुजुर्गों को ऊनी टोपी और जैकेट पहनाकर ही बाहर जाएँ।',
    },
    mapsQuery: 'White Rann of Kutch, Dhordo, Gujarat',
  },
  {
    id: 'ru-d4-laser',
    dayNumber: 4,
    timeRange: '06:30 – 07:15 PM',
    category: 'laser_craft',
    categoryLabel: {
      en: 'Cultural Laser Show',
      gu: 'કલ્ચરલ લેસર શો',
      hi: 'कल्चरल लेज़र शो',
    },
    title: {
      en: 'Rann Utsav Cultural Laser & Kutch Heritage Projection',
      gu: 'રણ ઉત્સવ કલ્ચરલ લેસર અને કચ્છ વારસા શો',
      hi: 'रण उत्सव कल्चरल लेज़र व कच्छ विरासत शो',
    },
    venue: {
      en: 'Dhordo Main Cultural Amphitheatre',
      gu: 'ધોરડો મુખ્ય કલ્ચરલ એમ્ફિથિયેટર',
      hi: 'धोरडो मुख्य सांस्कृतिक एम्फ़ीथिएटर',
    },
    performers: {
      en: 'Choreographed light-and-sound chronicle tracing Dholavira’s Harappan ports, Mandvi’s shipbuilders, and nomadic pastoral traditions.',
      gu: 'ધોળાવીરાની હડપ્પન સંસ્કૃતિ, માંડવીના વહાણવટા અને કચ્છી લોકજીવનને રજૂ કરતો લાઇટ-એન્ડ-સાઉન્ડ લેસર શો.',
      hi: 'धोलावीरा की हड़प्पा संस्कृति, मांडवी के जहाज़ निर्माताओं और कच्छ की परंपराओं को दर्शाता लाइट-एंड-साउंड शो।',
    },
    familyTip: {
      en: 'Full chair-seated amphitheatre—ideal resting pause for senior parents after walking on the salt flats.',
      gu: 'આરામદાયક ખુરશી બેઠક વ્યવસ્થા—સફેદ રણમાં ચાલ્યા પછી વડીલો માટે બેસીને જોવાનો ઉત્તમ શો.',
      hi: 'आरामदायक कुर्सी बैठक—सफ़ेद रण में टहलने के बाद बुजुर्गों के लिए बैठकर देखने का बेहतरीन अवसर।',
    },
    mapsQuery: 'Rann Utsav Tent City, Dhordo, Gujarat',
  },
  {
    id: 'ru-d4-raas',
    dayNumber: 4,
    timeRange: '07:15 – 08:15 PM',
    category: 'folk_dance',
    categoryLabel: {
      en: 'Folk Dance Highlight',
      gu: 'લોકનૃત્ય મુખ્ય આકર્ષણ',
      hi: 'लोक नृत्य मुख्य आकर्षण',
    },
    title: {
      en: 'Kutchi Dandiya Raas, Garbi & Siddi Dhamal Fire-Hoop Dance',
      gu: 'કચ્છી દાંડિયા રાસ, ગરબી અને સિદ્દી ધમાલ લોકનૃત્ય',
      hi: 'कच्छी डांडिया रास, गरबी व सिद्दी धमाल लोक नृत्य',
    },
    venue: {
      en: 'Tent City Central Arena · Haat Bazaar Stage',
      gu: 'ટેન્ટ સિટી સેન્ટ્રલ એરેના · હાટ બજાર સ્ટેજ',
      hi: 'टेंट सिटी सेंट्रल एरेना · हाट बाज़ार स्टेज',
    },
    performers: {
      en: 'Mirror-work costumed Kutchi troupes performing brisk Dandiya Raas and traditional Garbi, followed by high-energy Siddi Dhamal drumming.',
      gu: 'આભલા ભરેલા પારંપરિક પોશાકમાં કચ્છી દાંડિયા રાસ, ગરબી અને ઊર્જાવાન સિદ્દી ધમાલ ઢોલ-નૃત્ય.',
      hi: 'पारंपरिक काँच-कढ़ाई वेशभूषा में कच्छी डांडिया रास, गरबी और ऊर्जावान सिद्दी धमाल ढोल नृत्य।',
    },
    familyTip: {
      en: 'Sit 5–6 rows back from the dhol speakers so Little Star enjoys the colorful spinning dances without harsh drum volume.',
      gu: 'ઢોલના સ્પીકરથી ૫–૬ હરોળ પાછળ બેસો જેથી નાનો સિતારો અવાજથી ગભરાયા વિના રંગબેરંગી નૃત્ય માણે.',
      hi: 'ढोल स्पीकर से 5–6 पंक्ति पीछे बैठें ताकि नन्ही सितारा तेज़ आवाज़ के बिना रंगारंग नृत्य का आनंद ले सके।',
    },
    mapsQuery: 'Rann Utsav Haat Bazaar, Dhordo, Gujarat',
  },
  {
    id: 'ru-d4-sufi',
    dayNumber: 4,
    timeRange: '08:30 – 09:30 PM',
    category: 'folk_music',
    categoryLabel: {
      en: 'Bonfire Folk Session',
      gu: 'બોનફાયર લોકસંગીત',
      hi: 'बोनफ़ायर लोक संगीत',
    },
    title: {
      en: 'Fireside Sufi Kalaam, Kutchi Lok Geet & Bhunga Acoustic Night',
      gu: 'બોનફાયર સૂફી કલામ, કચ્છી લોકગીત અને ભૂંગા સંગીત રાત્રિ',
      hi: 'बोनफ़ायर सूफ़ी कलाम, कच्छी लोकगीत व भुंगा संगीत संध्या',
    },
    venue: {
      en: 'Dhordo / Bhirandiyara Bhunga Resort Courtyard',
      gu: 'ધોરડો / ભીરંડિયારા ભૂંગા રિસોર્ટ આંગણું',
      hi: 'धोरडो / भिरंडियारा भुंगा रिज़ॉर्ट आँगन',
    },
    performers: {
      en: 'Intimate acoustic harmonium, dholak, and Shah Abdul Latif Sufi verses beside warm desert bonfires during dinner.',
      gu: 'રાત્રિ ભોજન સમયે ગરમ બોનફાયર પાસે હાર્મોનિયમ અને ઢોલક સાથે મધુર સૂફી કલામ અને કચ્છી લોકગીતો.',
      hi: 'रात्रि भोजन के दौरान गरम बोनफ़ायर के पास हारमोनियम व ढोलक पर मधुर सूफ़ी कलाम और कच्छी लोकगीत।',
    },
    familyTip: {
      en: 'Gentle acoustic pace pairs comfortably with warm khichdi-kadhi dinner before your 9:30 PM early sleep.',
      gu: 'હળવા સંગીત સાથે ગરમાગરમ ખીચડી-કઢી ડિનર લઈને ૯:૩૦ PM સુધીમાં આરામથી સૂઈ જવા માટે ઉત્તમ.',
      hi: 'हल्के संगीत के साथ गरम खिचड़ी-कढ़ी डिनर कर 9:30 PM तक आराम से विश्राम के लिए बिल्कुल उपयुक्त।',
    },
    mapsQuery: 'Bhirandiyara, Kutch, Gujarat',
  },
  {
    id: 'ru-d5-sunrise',
    dayNumber: 5,
    timeRange: '07:30 – 08:15 AM',
    category: 'folk_music',
    categoryLabel: {
      en: 'Morning Recital',
      gu: 'સવારનું સંગીત',
      hi: 'प्रातःकालीन संगीत',
    },
    title: {
      en: 'Rann Sunrise Prabhatiya & Shehnai Courtyard Send-Off',
      gu: 'રણ સૂર્યોદય પ્રભાતિયાં અને શરણાઈ સવારની પ્રસ્તુતિ',
      hi: 'रण सूर्योदय प्रभातिया और शहनाई प्रातःकालीन प्रस्तुति',
    },
    venue: {
      en: 'Dhordo Haat Courtyard (Before 8:30 AM Departure)',
      gu: 'ધોરડો હાટ પ્રાંગણ (સવારે ૮:૩૦ પ્રસ્થાન પહેલાં)',
      hi: 'धोरडो हाट प्रांगण (सुबह 8:30 प्रस्थान से पहले)',
    },
    performers: {
      en: 'Crisp morning ragas on shehnai, tabla, and traditional Prabhatiya folk hymns over hot ginger masala chai.',
      gu: 'ગરમ આદુવાળી ચા સાથે શરણાઈ અને તબલા પર સવારના મધુર રાગ અને પ્રભાતિયાંની શાંતિપૂર્ણ રજૂઆત.',
      hi: 'गरम अदरक चाय के साथ शहनाई और तबले पर सुबह के शांत राग व पारंपरिक प्रभातिया गायन।',
    },
    familyTip: {
      en: 'Enjoy right after breakfast while packing duffels, then roll out smoothly at 8:30 AM onto the Road to Heaven causeway.',
      gu: 'નાસ્તા પછી બેગ પેક કરતી વખતે માણો અને ૮:૩૦ AM વાગ્યે રોડ ટુ હેવન માટે સરળતાથી નીકળી જાઓ.',
      hi: 'नाश्ते के बाद बैग पैक करते समय सुनें और 8:30 AM पर रोड टू हेवन कॉज़वे के लिए निकल पड़ें।',
    },
    mapsQuery: 'Rann Utsav Tent City, Dhordo, Gujarat',
  },
  {
    id: 'ru-d5-dholavira-folk',
    dayNumber: 5,
    timeRange: '10:45 AM – 12:15 PM',
    category: 'folk_dance',
    categoryLabel: {
      en: 'Village Folk & Craft',
      gu: 'ગ્રામ્ય લોકનૃત્ય અને હસ્તકલા',
      hi: 'ग्रामीण लोक कला व नृत्य',
    },
    title: {
      en: 'Khadir Bet Algoza Folk Tunes, Garbi & Live Artisan Haat',
      gu: 'ખડીર બેટ અલગોઝા લોકસંગીત, ગરબી અને કારીગર હાટ',
      hi: 'खदीर बेट अलगोज़ा लोक धुनें, गरबी व लाइव शिल्प हाट',
    },
    venue: {
      en: 'Dholavira Museum Courtyard & Village Artisan Pavilion',
      gu: 'ધોળાવીરા મ્યુઝિયમ પ્રાંગણ અને વિલેજ આર્ટિઝન પેવિલિયન',
      hi: 'धोलावीरा संग्रहालय प्रांगण व ग्राम शिल्प मंडप',
    },
    performers: {
      en: 'Seasonal winter folk dancers, mud-mirror Lippan artists, and Banni weavers demonstrating live craft outside the Harappan museum.',
      gu: 'હડપ્પન મ્યુઝિયમની બહાર શિયાળુ લોકનૃત્ય, લીંપણ-આભલા કલાકારો અને કચ્છી વણકરોનું જીવંત પ્રદર્શન.',
      hi: 'हड़प्पा संग्रहालय के बाहर शीतकालीन लोक नृत्य, लिप्पन-काँच कला और कच्छी बुनकरों का सजीव प्रदर्शन।',
    },
    familyTip: {
      en: 'Flat shaded stone courtyard beside the cool AC museum—zero rocky climb needed for senior parents or stroller.',
      gu: 'ઠંડા AC મ્યુઝિયમની બાજુમાં જ સપાટ છાંયડાવાળું પ્રાંગણ—વડીલો માટે કોઈ પથરાળ ચઢાણ નહીં.',
      hi: 'एसी संग्रहालय के पास ही समतल छायादार प्रांगण—बुजुर्गों के लिए कोई पथरीली चढ़ाई नहीं।',
    },
    mapsQuery: 'Dholavira Archaeological Museum, Kutch, Gujarat',
  },
  {
    id: 'ru-d5-radhanpur-evening',
    dayNumber: 5,
    timeRange: '06:30 – 07:45 PM',
    category: 'laser_craft',
    categoryLabel: {
      en: 'Evening Unwind',
      gu: 'સાંજનો વિરામ',
      hi: 'संध्या विश्राम',
    },
    title: {
      en: 'North Gujarat Kutchi Folk Melodies & Thali Courtyard',
      gu: 'ઉત્તર ગુજરાત લોકસંગીત અને ગ્રાઉન્ડ-ફ્લોર થાળી સાંજ',
      hi: 'उत्तर गुजरात लोक संगीत व ग्राउंड-फ़्लोर थाली संध्या',
    },
    venue: {
      en: 'Radhanpur NH-27 Highway Heritage Dining Courtyard',
      gu: 'રાધનપુર NH-27 હાઇવે હેરિટેજ ડાઇનિંગ પ્રાંગણ',
      hi: 'राधनपुर NH-27 हाईवे हेरिटेज डाइनिंग आँगन',
    },
    performers: {
      en: 'Soft instrumental folk melodies and warm Kathiyawadi–Kutchi winter dinner after your 285 km Dholavira–NH-27 drive.',
      gu: 'ધોળાવીરાથી ૨૮૫ કિમીની સફર પછી હળવા લોકસંગીત સાથે ગરમ કાઠિયાવાડી-કચ્છી ભોજનનો શાંતિપૂર્ણ આનંદ.',
      hi: 'धोलावीरा से 285 किमी की यात्रा के बाद मधुर लोक धुनों के साथ गरम काठियावाड़ी-कच्छी भोजन।',
    },
    familyTip: {
      en: 'Calm ground-floor courtyard dining lets everyone unwind early for tomorrow’s short 175 km drive home.',
      gu: 'ગ્રાઉન્ડ-ફ્લોર ભોજન અને વહેલો આરામ આવતીકાલની માત્ર ૧૭૫ કિમીની ઘર વાપસીને એકદમ સરળ બનાવશે.',
      hi: 'ग्राउंड-फ़्लोर पर शांत भोजन और जल्दी विश्राम अगले दिन की 175 किमी की आसान वापसी के लिए उत्तम है।',
    },
    mapsQuery: 'Radhanpur Highway Hotel NH 27, Gujarat',
  },
];

export function RannUtsavScheduleWidget({
  lang,
  selectedDay,
  onSelectDay,
  onNavigateInApp,
}: RannUtsavScheduleWidgetProps) {
  const { ref: sectionRevealRef, isVisible: isSectionVisible } =
    useIntersectionReveal<HTMLElement>({
      threshold: 0.05,
      rootMargin: '0px 0px -24px 0px',
    });
  const [activeShowDay, setActiveShowDay] = useState<RannShowDay>(
    selectedDay === 5 ? 5 : 4,
  );
  const [showFilter, setShowFilter] = useState<ShowFilter>('all');
  const [savedShowIds, setSavedShowIds] = usePersistedState<string[]>(
    SAVED_SHOWS_STORAGE_KEY,
    DEFAULT_SAVED_SHOWS,
    normalizeSavedShows,
  );

  // Sync automatically when user switches to Day 4 or Day 5 in the main itinerary
  useEffect(() => {
    if (selectedDay === 4 || selectedDay === 5) {
      setActiveShowDay(selectedDay);
    }
  }, [selectedDay]);

  const toggleSavedShow = (id: string) => {
    setSavedShowIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const visibleShows = useMemo(() => {
    return RANN_UTSAV_SHOWS.filter((show) => {
      if (show.dayNumber !== activeShowDay) return false;
      if (showFilter === 'folk_dance') {
        return show.category === 'folk_dance' || show.category === 'folk_music';
      }
      return true;
    });
  }, [activeShowDay, showFilter]);

  const day4Count = useMemo(
    () => RANN_UTSAV_SHOWS.filter((s) => s.dayNumber === 4).length,
    [],
  );
  const day5Count = useMemo(
    () => RANN_UTSAV_SHOWS.filter((s) => s.dayNumber === 5).length,
    [],
  );

  return (
    <section
      ref={sectionRevealRef}
      id="rann-utsav-shows"
      aria-labelledby="rann-utsav-heading"
      className={`mt-8 bg-white dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#302A24] rounded-2xl p-5 sm:p-7 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
        isSectionVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      {/* Clean Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DBCB] dark:border-[#302A24]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#9A3412] dark:text-[#F07C62]">
            {tr(
              lang,
              'Rann Utsav Cultural Stage · Days 4 & 5',
              'રણ ઉત્સવ કલ્ચરલ સ્ટેજ · દિવસ ૪ અને ૫',
              'रण उत्सव सांस्कृतिक मंच · दिन 4 व 5',
            )}
          </p>
          <h3
            id="rann-utsav-heading"
            className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#1D1A17] dark:text-[#F4EFE6] [text-wrap:balance]"
          >
            {tr(
              lang,
              'Cultural Show Schedule & Kutchi Folk Dance Timings',
              'કલ્ચરલ શો ટાઇમટેબલ અને કચ્છી લોકનૃત્યનો સમય',
              'सांस्कृतिक कार्यक्रम और कच्छी लोक नृत्य समय-सारिणी',
            )}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
            {tr(
              lang,
              'Peak December evening slots across Dhordo Tent City and Dholavira’s artisan courtyard—planned around warm layers and comfortable family seating.',
              'ધોરડો ટેન્ટ સિટી અને ધોળાવીરા પ્રાંગણના ડિસેમ્બર સાંજના શો—વડીલો માટે આરામદાયક બેઠક અને ગરમ કપડાંની સલાહ સાથે.',
              'धोरडो टेंट सिटी और धोलावीरा प्रांगण के दिसंबर शाम के शो—बुजुर्गों के लिए आरामदायक बैठक व गर्म कपड़ों की सलाह सहित।',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E564C] dark:text-[#B5AA9B] shrink-0">
          <span className="font-mono-num tabular-nums font-semibold text-[#1D3557] dark:text-[#88B4EB]">
            {tr(
              lang,
              `${savedShowIds.length} / ${RANN_UTSAV_SHOWS.length} shows saved`,
              `${savedShowIds.length} / ${RANN_UTSAV_SHOWS.length} શો સાચવ્યા`,
              `${savedShowIds.length} / ${RANN_UTSAV_SHOWS.length} शो सहेजे गए`,
            )}
          </span>
          <span className="text-[#BDB2A1] dark:text-[#554C42]" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() => onSelectDay(activeShowDay)}
            className="font-medium text-[#1D3557] dark:text-[#88B4EB] hover:text-[#C4452B] dark:hover:text-[#F07C62] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
          >
            {tr(
              lang,
              `Open Day ${activeShowDay} Route →`,
              `દિવસ ${activeShowDay} રૂટ જુઓ →`,
              `दिन ${activeShowDay} रूट देखें →`,
            )}
          </button>
        </div>
      </div>

      {/* Controls Toolbar: Day 4 / Day 5 Switcher + Folk Dance Filter */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={tr(
            lang,
            'Select Rann Utsav cultural schedule day',
            'રણ ઉત્સવ દિવસ પસંદ કરો',
            'रण उत्सव दिन चुनें',
          )}
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeShowDay === 4}
            onClick={() => setActiveShowDay(4)}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeShowDay === 4
                ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-white/75 dark:hover:bg-[#2E2924]'
            }`}
          >
            {tr(
              lang,
              `Day 4 · Dhordo White Rann (${day4Count})`,
              `દિવસ ૪ · ધોરડો સફેદ રણ (${day4Count})`,
              `दिन 4 · धोरडो सफ़ेद रण (${day4Count})`,
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeShowDay === 5}
            onClick={() => setActiveShowDay(5)}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeShowDay === 5
                ? 'bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4]'
                : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-white/75 dark:hover:bg-[#2E2924]'
            }`}
          >
            {tr(
              lang,
              `Day 5 · Morning & Dholavira (${day5Count})`,
              `દિવસ ૫ · સવાર અને ધોળાવીરા (${day5Count})`,
              `दिन 5 · सुबह व धोलावीरा (${day5Count})`,
            )}
          </button>
        </div>

        <div
          role="tablist"
          aria-label={tr(lang, 'Filter show type', 'શો પ્રકાર ફિલ્ટર', 'शो प्रकार फ़िल्टर')}
          className="inline-flex self-start sm:self-auto items-center gap-1 p-1 rounded-lg bg-[#F2ECE1] dark:bg-[#231F1B] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={showFilter === 'all'}
            onClick={() => setShowFilter('all')}
            className={`px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showFilter === 'all'
                ? 'bg-white dark:bg-[#352E28] text-[#1D1A17] dark:text-[#F4EFE6]'
                : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
            }`}
          >
            {tr(lang, 'All Shows', 'બધા શો', 'सभी शो')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showFilter === 'folk_dance'}
            onClick={() => setShowFilter('folk_dance')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showFilter === 'folk_dance'
                ? 'bg-white dark:bg-[#352E28] text-[#1D1A17] dark:text-[#F4EFE6]'
                : 'text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6]'
            }`}
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{tr(lang, 'Folk Dance & Music', 'લોકનૃત્ય અને સંગીત', 'लोक नृत्य व संगीत')}</span>
          </button>
        </div>
      </div>

      {/* Hairline-Separated Cultural Show Schedule Rows */}
      <div className="mt-4 divide-y divide-[#EFE8DA] dark:divide-[#302A24]">
        {visibleShows.map((show) => {
          const isSaved = savedShowIds.includes(show.id);
          return (
            <article
              key={show.id}
              className="py-4 first:pt-3 last:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start"
            >
              {/* Left: Time Slot & Unboxed Category */}
              <div className="lg:col-span-3">
                <div className="inline-flex items-center gap-1.5 font-mono-num tabular-nums text-sm font-semibold text-[#1D3557] dark:text-[#88B4EB]">
                  <Clock className="w-3.5 h-3.5 text-[#9A3412] dark:text-[#F07C62] shrink-0" aria-hidden="true" />
                  <span>{show.timeRange}</span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#9A3412] dark:text-[#F07C62] flex items-center gap-1.5">
                  {show.category === 'laser_craft' ? (
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Music className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>{t(show.categoryLabel, lang)}</span>
                </p>
              </div>

              {/* Center: Title, Venue, Description & Seating/Warmth Note */}
              <div className="lg:col-span-6 min-w-0">
                <h4 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-snug">
                  {t(show.title, lang)}
                </h4>
                <p className="mt-0.5 text-xs text-[#6B6257] dark:text-[#A89E90] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#847A6D] dark:text-[#9A9083] shrink-0" aria-hidden="true" />
                  <span>{t(show.venue, lang)}</span>
                </p>
                <p className="mt-2 text-xs sm:text-[13px] text-[#463F37] dark:text-[#C9BFB1] leading-relaxed">
                  {t(show.performers, lang)}
                </p>
                <p className="mt-1.5 text-xs text-[#5E564C] dark:text-[#B5AA9B] leading-relaxed">
                  <span className="font-semibold text-[#2E634D] dark:text-[#6EC29E]">
                    {tr(lang, 'Family seating note: ', 'પરિવાર સલાહ: ', 'परिवार सुझाव: ')}
                  </span>
                  {t(show.familyTip, lang)}
                </p>
              </div>

              {/* Right: Watchlist Toggle & In-App Stage Navigation */}
              <div className="lg:col-span-3 flex flex-wrap lg:justify-end items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => toggleSavedShow(show.id)}
                  aria-pressed={isSaved}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSaved
                      ? 'bg-[#EEF5F1] dark:bg-[#162921] border-[#2E634D]/40 dark:border-[#2C5442] text-[#2E634D] dark:text-[#8CD4B5]'
                      : 'bg-[#FAF8F4] dark:bg-[#231F1B] border-[#E4DBCB] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:border-[#CBBFA8] dark:hover:border-[#52483E]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#2E634D] dark:fill-[#8CD4B5]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isSaved
                      ? tr(lang, 'Must-Watch', 'યાદીમાં', 'सहेजा गया')
                      : tr(lang, 'Save Show', 'સાચવો', 'सहेजें')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNavigateInApp({
                      mode: 'point',
                      dayNumber: show.dayNumber,
                      destinationQuery: show.mapsQuery,
                      destinationLabel: t(show.venue, lang),
                      preferGpsOrigin: true,
                      nonce: Date.now(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-white dark:bg-[#231F1B] text-xs font-semibold text-[#1D3557] dark:text-[#88B4EB] hover:bg-[#1D3557] dark:hover:bg-[#2A4D7D] hover:text-[#FAF8F4] hover:border-[#1D3557] dark:hover:border-[#4A76B0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tr(lang, 'Stage Map', 'સ્ટેજ મેપ', 'मंच मैप')}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Subtle Practical Notice */}
      <p className="mt-5 pt-4 border-t border-[#EFE8DA] dark:border-[#302A24] text-[11px] sm:text-xs text-[#6B6257] dark:text-[#A89E90] leading-relaxed">
        {tr(
          lang,
          'Note: December Rann Utsav show slots typically begin right after sunset (~5:30 PM); confirm exact Haat gate timings on your printed White Rann permit check-in.',
          'નોંધ: ડિસેમ્બરમાં રણ ઉત્સવના શો સામાન્ય રીતે સૂર્યાસ્ત (~૫:૩૦ PM) પછી તરત શરૂ થાય છે; પ્રવેશ સમયે હાટ ગેટ બોર્ડ પર ચોક્કસ સમય ચકાસી લેવો.',
          'नोट: दिसंबर में रण उत्सव के कार्यक्रम सामान्यतः सूर्यास्त (~5:30 PM) के तुरंत बाद शुरू होते हैं; प्रवेश के समय हाट गेट पर सटीक समय की पुष्टि अवश्य करें।',
        )}
      </p>
    </section>
  );
}
