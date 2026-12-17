import type { Lang, LocalizedText } from '../types/trip';

export interface WeatherRouteStop {
  id: string;
  dayNumber: number;
  plannedDateIso: string;
  lat: number;
  lon: number;
  name: LocalizedText;
  regionTag: LocalizedText;
  microclimateNote: LocalizedText;
}

export const WEATHER_ROUTE_STOPS: WeatherRouteStop[] = [
  {
    id: 'ahmedabad',
    dayNumber: 1,
    plannedDateIso: '2026-12-19',
    lat: 23.0225,
    lon: 72.5714,
    name: {
      en: 'Ahmedabad',
      gu: 'અમદાવાદ',
      hi: 'अहमदाबाद',
    },
    regionTag: {
      en: 'Start & Return',
      gu: 'પ્રસ્થાન અને પરત',
      hi: 'प्रस्थान और वापसी',
    },
    microclimateNote: {
      en: 'Crisp early morning departure on NH-27; dry plains warmth by midday.',
      gu: 'NH-27 પર સવારે ઠંડુ હવામાન; બપોરે સૂકી અને હળવી ગરમી.',
      hi: 'NH-27 पर सुबह हल्की ठंड; दोपहर में शुष्क और सुहावना मौसम।',
    },
  },
  {
    id: 'bhuj',
    dayNumber: 1,
    plannedDateIso: '2026-12-19',
    lat: 23.242,
    lon: 69.6669,
    name: {
      en: 'Bhuj',
      gu: 'ભુજ',
      hi: 'भुज',
    },
    regionTag: {
      en: 'Days 1–3 Base',
      gu: 'દિવસ ૧–૩ રોકાણ',
      hi: 'दिन 1–3 बेस',
    },
    microclimateNote: {
      en: 'Arid Kutch heartland—sunny winter afternoons and noticeably cool nights.',
      gu: 'સૂકો કચ્છી વિસ્તાર—દિવસે સુખદ તડકો અને રાત્રે સારી ઠંડી.',
      hi: 'शुष्क कच्छ क्षेत्र—दोपहर में सुहानी धूप और रात में अच्छी ठंड।',
    },
  },
  {
    id: 'mata-no-madh',
    dayNumber: 2,
    plannedDateIso: '2026-12-20',
    lat: 23.5416,
    lon: 68.9478,
    name: {
      en: 'Mata no Madh',
      gu: 'માતાનો મઢ',
      hi: 'माता नो मढ़',
    },
    regionTag: {
      en: 'Day 2 Temple',
      gu: 'દિવસ ૨ દર્શન',
      hi: 'दिन 2 मंदिर',
    },
    microclimateNote: {
      en: 'Sheltered western Kutch hills—pleasantly cool during morning darshan.',
      gu: 'પશ્ચિમ કચ્છની ટેકરીઓ વચ્ચે—સવારના દર્શન માટે ખુશનુમા ઠંડક.',
      hi: 'पश्चिमी कच्छ की पहाड़ियों के बीच—सुबह के दर्शन के लिए सुहावनी ठंडक।',
    },
  },
  {
    id: 'koteshwar',
    dayNumber: 2,
    plannedDateIso: '2026-12-20',
    lat: 23.6869,
    lon: 68.5269,
    name: {
      en: 'Koteshwar Coast',
      gu: 'કોટેશ્વર કિનારો',
      hi: 'कोटेश्वर तट',
    },
    regionTag: {
      en: 'Day 2 West Tip',
      gu: 'દિવસ ૨ પશ્ચિમ છેડો',
      hi: 'दिन 2 पश्चिमी छोर',
    },
    microclimateNote: {
      en: 'Open Arabian Sea promontory—steady coastal breeze and strong glare.',
      gu: 'ખુલ્લો અરબી સમુદ્ર કિનારો—સતત દરિયાઈ પવન અને તેજ તડકો.',
      hi: 'खुला अरब सागर तट—लगातार समुद्री हवा और तेज़ धूप।',
    },
  },
  {
    id: 'mandvi',
    dayNumber: 3,
    plannedDateIso: '2026-12-21',
    lat: 22.8328,
    lon: 69.3526,
    name: {
      en: 'Mandvi Beach',
      gu: 'માંડવી બીચ',
      hi: 'मांडवी बीच',
    },
    regionTag: {
      en: 'Day 3 Coast',
      gu: 'દિવસ ૩ દરિયાકિનારો',
      hi: 'दिन 3 समुद्र तट',
    },
    microclimateNote: {
      en: 'Moderated coastal winter—mild sea breeze ideal for sunset on the sand.',
      gu: 'સમતોલ દરિયાઈ શિયાળો—સાંજે બીચ પર સૂર્યાસ્ત માટે ઉત્તમ પવન.',
      hi: 'सुहावनी तटीय सर्दी—शाम को बीच पर सूर्यास्त के लिए उत्तम हवा।',
    },
  },
  {
    id: 'dhordo',
    dayNumber: 4,
    plannedDateIso: '2026-12-22',
    lat: 23.8167,
    lon: 69.5167,
    name: {
      en: 'Dhordo · White Rann',
      gu: 'ધોરડો · સફેદ રણ',
      hi: 'धोरडो · सफ़ेद रण',
    },
    regionTag: {
      en: 'Day 4 Salt Desert',
      gu: 'દિવસ ૪ સફેદ રણ',
      hi: 'दिन 4 सफ़ेद रण',
    },
    microclimateNote: {
      en: 'Wide-open salt flats—temperatures drop swiftly right after sunset.',
      gu: 'ખુલ્લું સફેદ રણ—સૂર્યાસ્ત પછી તાપમાન ઝડપથી નીચે જાય છે.',
      hi: 'खुला नमक का रेगिस्तान—सूर्यास्त के तुरंत बाद तापमान तेज़ी से गिरता है।',
    },
  },
  {
    id: 'dholavira',
    dayNumber: 5,
    plannedDateIso: '2026-12-23',
    lat: 23.8866,
    lon: 70.2125,
    name: {
      en: 'Dholavira',
      gu: 'ધોળાવીરા',
      hi: 'धोलावीरा',
    },
    regionTag: {
      en: 'Day 5 Khadir Bet',
      gu: 'દિવસ ૫ ખદીર બેટ',
      hi: 'दिन 5 खदीर बेट',
    },
    microclimateNote: {
      en: 'Exposed Road to Heaven causeway & Harappan site—carry hats and wind layers.',
      gu: 'રોડ ટુ હેવન અને પ્રાચીન સ્થળ ખુલ્લું છે—ટોપી અને હળવું જેકેટ સાથે રાખો.',
      hi: 'रोड टू हेवन और पुरातात्विक स्थल खुला है—टोपी और हल्का जैकेट साथ रखें।',
    },
  },
  {
    id: 'modhera',
    dayNumber: 6,
    plannedDateIso: '2026-12-24',
    lat: 23.5835,
    lon: 72.133,
    name: {
      en: 'Modhera · North Gujarat',
      gu: 'મોઢેરા · ઉત્તર ગુજરાત',
      hi: 'मोढेरा · उत्तर गुजरात',
    },
    regionTag: {
      en: 'Day 6 Return',
      gu: 'દિવસ ૬ પરત માર્ગ',
      hi: 'दिन 6 वापसी मार्ग',
    },
    microclimateNote: {
      en: 'Bright sandstone Sun Temple courtyard—comfortable winter morning light.',
      gu: 'મોઢેરા સૂર્યમંદિરનું પટાંગણ—સવારના શિયાળુ તડકામાં આરામદાયક.',
      hi: 'सूर्य मंदिर का खुला प्रांगण—सुबह की सर्द धूप में बेहद सुहावना।',
    },
  },
];

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'partly-cloudy'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'storm';

export interface WmoDescription {
  icon: WeatherIconKind;
  label: LocalizedText;
}

export function describeWmoCode(code: number, isDay = true): WmoDescription {
  if (code === 0) {
    return {
      icon: isDay ? 'sun' : 'moon',
      label: { en: 'Clear sky', gu: 'સ્વચ્છ આકાશ', hi: 'साफ़ आसमान' },
    };
  }
  if (code === 1 || code === 2) {
    return {
      icon: isDay ? 'partly-cloudy' : 'partly-cloudy-night',
      label: { en: 'Partly cloudy', gu: 'આંશિક વાદળછાયું', hi: 'आंशिक बादल' },
    };
  }
  if (code === 3) {
    return {
      icon: 'cloudy',
      label: { en: 'Overcast', gu: 'વાદળછાયું', hi: 'घने बादल' },
    };
  }
  if (code === 45 || code === 48) {
    return {
      icon: 'fog',
      label: { en: 'Morning mist', gu: 'સવારનું ધુમ્મસ', hi: 'सुबह का कोहरा' },
    };
  }
  if (code >= 51 && code <= 57) {
    return {
      icon: 'drizzle',
      label: { en: 'Light drizzle', gu: 'હળવા છાંટા', hi: 'हल्की बूंदाबांदी' },
    };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      icon: 'rain',
      label: { en: 'Rain showers', gu: 'વરસાદી ઝાપટાં', hi: 'बारिश की बौछार' },
    };
  }
  if (code >= 95) {
    return {
      icon: 'storm',
      label: { en: 'Thunderstorm', gu: 'ગાજવીજ સાથે વરસાદ', hi: 'गरज के साथ बारिश' },
    };
  }
  return {
    icon: isDay ? 'partly-cloudy' : 'partly-cloudy-night',
    label: { en: 'Fair weather', gu: 'સુખદ હવામાન', hi: 'सुहावना मौसम' },
  };
}

export function resolveVisualWeatherIcon(
  weatherCode: number,
  tempCelsius: number,
  phase: 'dawn' | 'day' | 'evening' | 'night',
): WeatherIconKind {
  const base = describeWmoCode(weatherCode, phase !== 'night').icon;
  if (base === 'storm' || base === 'rain' || base === 'drizzle' || base === 'fog') {
    return base;
  }

  if (phase === 'night') {
    if (weatherCode === 0 || (weatherCode <= 2 && tempCelsius <= 21)) {
      return 'moon';
    }
    if (weatherCode === 3) {
      return 'cloudy';
    }
    return 'partly-cloudy-night';
  }

  if (weatherCode === 0 || (weatherCode <= 2 && tempCelsius >= 24)) {
    return 'sun';
  }

  if (weatherCode === 3) {
    return 'cloudy';
  }

  if ((phase === 'dawn' || phase === 'evening') && tempCelsius <= 18 && weatherCode >= 2) {
    return 'cloudy';
  }

  return 'partly-cloudy';
}

export interface StopDailyForecast {
  date: string; // YYYY-MM-DD
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipProbMax: number;
  uvIndexMax: number;
  windSpeedMax: number;
  sunrise: string; // HH:MM
  sunset: string; // HH:MM
}

export interface StopHourlyForecast {
  time: string; // YYYY-MM-DDTHH:MM
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
  isDay: boolean;
}

export type WeatherProviderId = 'openweather' | 'openmeteo';

export interface StopWeatherSnapshot {
  stopId: string;
  current: {
    time: string;
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    weatherCode: number;
    windSpeed: number;
    windDirection?: number;
    windGusts?: number;
    pressureHpa?: number;
    visibilityKm?: number;
    isDay: boolean;
    liveProvider?: WeatherProviderId;
  };
  daily: StopDailyForecast[];
  hourly?: StopHourlyForecast[];
}

export interface RouteWeatherResponse {
  fetchedAt: string;
  source?: string;
  activeProvider?: WeatherProviderId;
  cached?: boolean;
  stops: Record<string, StopWeatherSnapshot>;
}

const COMPASS_POINTS: Array<{ en: string; gu: string; hi: string }> = [
  { en: 'N', gu: 'ઉ', hi: 'उ' },
  { en: 'NE', gu: 'ઈ', hi: 'उ-पू' },
  { en: 'E', gu: 'પૂ', hi: 'पू' },
  { en: 'SE', gu: 'અ', hi: 'द-पू' },
  { en: 'S', gu: 'દ', hi: 'द' },
  { en: 'SW', gu: 'નૈ', hi: 'द-प' },
  { en: 'W', gu: 'પ', hi: 'प' },
  { en: 'NW', gu: 'વા', hi: 'उ-प' },
];

export function formatWindDirection(deg: number | undefined, lang: Lang): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return '';
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  const entry = COMPASS_POINTS[idx];
  if (lang === 'gu') return entry.gu;
  if (lang === 'hi') return entry.hi;
  return entry.en;
}

export function buildWeatherAdvisory(
  snapshot: StopWeatherSnapshot,
  lang: Lang,
): string {
  const minNight = Math.min(...snapshot.daily.map((d) => d.tempMin));
  const maxDay = Math.max(...snapshot.daily.map((d) => d.tempMax));
  const maxRain = Math.max(...snapshot.daily.map((d) => d.precipProbMax));
  const maxWind = Math.max(...snapshot.daily.map((d) => d.windSpeedMax));

  if (maxRain >= 40) {
    return lang === 'gu'
      ? 'આ સપ્તાહે હળવા વરસાદની શક્યતા છે—રેઇન-જૅકેટ અને છત્રી સાથે રાખો.'
      : lang === 'hi'
        ? 'इस सप्ताह हल्की बारिश की संभावना है—रेन जैकेट और छाता साथ रखें।'
        : 'Light showers possible this week—keep a compact umbrella and light rain shell handy.';
  }
  if (minNight <= 13) {
    return lang === 'gu'
      ? `રાત્રે તાપમાન ~${Math.round(minNight)}°C સુધી ઘટી શકે છે—સાંજ પછી સ્વેટર, શાલ અને ટોપી અવશ્ય રાખો.`
      : lang === 'hi'
        ? `रात में तापमान ~${Math.round(minNight)}°C तक गिर सकता है—शाम के बाद स्वेटर, शॉल और ऊनी टोपी ज़रूर रखें।`
        : `Nights dip near ${Math.round(minNight)}°C—pack warm sweaters, shawls, and a light beanie for evenings.`;
  }
  if (maxWind >= 24) {
    return lang === 'gu'
      ? `દરિયાઈ/રણના પવન ~${Math.round(maxWind)} km/h સુધી રહેશે—હળવું વિન્ડ-જૅકેટ અને સનગ્લાસ ઉપયોગી રહેશે.`
      : lang === 'hi'
        ? `हवा की रफ़्तार ~${Math.round(maxWind)} km/h तक रह सकती है—हल्का विंडब्रेकर और धूप का चश्मा रखें।`
        : `Breezy stretches up to ${Math.round(maxWind)} km/h—a light windbreaker and sunglasses make open stops comfortable.`;
  }
  if (maxDay >= 31) {
    return lang === 'gu'
      ? `બપોરે ~${Math.round(maxDay)}°C સુધી તડકો રહેશે—સૂતરાઉ કપડાં, ટોપી અને પૂરતું પાણી સાથે રાખો.`
      : lang === 'hi'
        ? `दोपहर में ~${Math.round(maxDay)}°C तक धूप रहेगी—सूती कपड़े, टोपी और पर्याप्त पानी साथ रखें।`
        : `Warm afternoons near ${Math.round(maxDay)}°C—breathable cottons, sun hats, and chilled water are ideal.`;
  }
  return lang === 'gu'
    ? 'સ્વચ્છ અને આરામદાયક શિયાળુ હવામાન—દિવસે હળવા કપડાં અને સાંજે પતલું જૅકેટ પૂરતું છે.'
    : lang === 'hi'
      ? 'साफ़ और सुहावना सर्द मौसम—दिन में हल्के कपड़े और शाम को हल्का जैकेट बिल्कुल सही रहेगा।'
      : 'Crisp, clear winter driving weather—comfortable cottons by day and a light sweater after sunset.';
}
