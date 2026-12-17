import type { Lang, LocalizedText, VehicleFuelType, VehicleProfile } from '../types/trip';

export const DEFAULT_VEHICLE_PROFILE: VehicleProfile = {
  id: 'dual-fuel-cng',
  name: 'CNG + Petrol (Dual Fuel)',
  fuelType: 'cng_petrol',
  seats: 5,
  bootLiters: 210,
  cngMileage: 24.0,
  liquidMileage: 17.5,
  usableCngKg: 8.5,
  tankCapacity: 37,
  defaultCngSharePct: 75,
  luggageNote: 'Pack 3–4 soft duffel bags + an easy-reach snack & water tote for smooth 6-day touring.',
};

export const VEHICLE_PRESETS: VehicleProfile[] = [
  DEFAULT_VEHICLE_PROFILE,
  {
    id: 'dual-fuel-touring',
    name: 'CNG + Petrol (Extended Range)',
    fuelType: 'cng_petrol',
    seats: 7,
    bootLiters: 550,
    cngMileage: 23.5,
    liquidMileage: 16.5,
    usableCngKg: 9.5,
    tankCapacity: 45,
    defaultCngSharePct: 75,
    luggageNote: 'Extra luggage capacity for long desert runs and spacious family comfort across all 6 days.',
  },
  {
    id: 'diesel-touring',
    name: 'Diesel (Long Range)',
    fuelType: 'diesel',
    seats: 7,
    bootLiters: 300,
    cngMileage: 0,
    liquidMileage: 14.5,
    usableCngKg: 0,
    tankCapacity: 55,
    defaultCngSharePct: 0,
    luggageNote: 'Long highway range (~750+ km/tank) with effortless cruising on White Rann & Dholavira runs.',
  },
  {
    id: 'petrol-standard',
    name: 'Petrol (Highway Profile)',
    fuelType: 'petrol',
    seats: 5,
    bootLiters: 382,
    cngMileage: 0,
    liquidMileage: 17.0,
    usableCngKg: 0,
    tankCapacity: 44,
    defaultCngSharePct: 0,
    luggageNote: 'Simple single-fuel refueling across Gujarat highways and remote Kutch corridors.',
  },
  {
    id: 'diesel-suv-touring',
    name: 'Diesel (High Capacity Tank)',
    fuelType: 'diesel',
    seats: 7,
    bootLiters: 460,
    cngMileage: 0,
    liquidMileage: 15.0,
    usableCngKg: 0,
    tankCapacity: 60,
    defaultCngSharePct: 0,
    luggageNote: 'Generous 60L fuel reserve makes Dholavira & desert highway stretches completely stress-free.',
  },
  {
    id: 'electric-ev',
    name: 'Electric (45 kWh EV)',
    fuelType: 'ev',
    seats: 5,
    bootLiters: 350,
    cngMileage: 0,
    liquidMileage: 7.5, // km per kWh
    usableCngKg: 0,
    tankCapacity: 45, // kWh battery
    defaultCngSharePct: 0,
    luggageNote: 'Plan DC fast-charge halts at Halvad, Bhuj & Radhanpur; carry a 15A portable charger for stays.',
  },
];

export const FUEL_TYPE_LABELS: Record<VehicleFuelType, { en: string; gu: string; hi: string }> = {
  cng_petrol: { en: 'CNG + Petrol', gu: 'CNG + પેટ્રોલ', hi: 'CNG + पेट्रोल' },
  petrol: { en: 'Petrol', gu: 'પેટ્રોલ', hi: 'पेट्रोल' },
  diesel: { en: 'Diesel', gu: 'ડીઝલ', hi: 'डीज़ल' },
  ev: { en: 'Electric (EV)', gu: 'ઇલેક્ટ્રિક (EV)', hi: 'इलेक्ट्रिक (EV)' },
};

const VEHICLE_PRESET_TRANSLATIONS: Record<
  string,
  { name: LocalizedText; luggageNote: LocalizedText }
> = {
  'dual-fuel-cng': {
    name: {
      en: 'CNG + Petrol (Dual Fuel)',
      gu: 'CNG + પેટ્રોલ (ડ્યુઅલ ફ્યુઅલ)',
      hi: 'CNG + पेट्रोल (डुअल फ़्यूल)',
    },
    luggageNote: {
      en: 'Pack 3–4 soft duffel bags + an easy-reach snack & water tote for smooth 6-day touring.',
      gu: 'સરળ ૬-દિવસની મુસાફરી માટે ૩–૪ સોફ્ટ ડફલ બેગ + હાથવગી નાસ્તા અને પાણીની બેગ પેક કરો.',
      hi: 'आसान 6-दिवसीय यात्रा के लिए 3–4 सॉफ्ट डफ़ल बैग + हाथ के पास स्नैक और पानी की बैग पैक करें।',
    },
  },
  'dual-fuel-touring': {
    name: {
      en: 'CNG + Petrol (Extended Range)',
      gu: 'CNG + પેટ્રોલ (વધુ રેન્જ)',
      hi: 'CNG + पेट्रोल (विस्तारित रेंज)',
    },
    luggageNote: {
      en: 'Extra luggage capacity for long desert runs and spacious family comfort across all 6 days.',
      gu: 'લાંબી રણ મુસાફરી માટે વધારાની સામાન ક્ષમતા અને તમામ ૬ દિવસ માટે મોકળાશભર્યો પરિવાર આરામ.',
      hi: 'लंबी रेगिस्तानी यात्रा के लिए अतिरिक्त सामान क्षमता और सभी 6 दिनों के लिए आरामदायक जगह।',
    },
  },
  'diesel-touring': {
    name: {
      en: 'Diesel (Long Range)',
      gu: 'ડીઝલ (લોંગ રેન્જ)',
      hi: 'डीज़ल (लॉन्ग रेंज)',
    },
    luggageNote: {
      en: 'Long highway range (~750+ km/tank) with effortless cruising on White Rann & Dholavira runs.',
      gu: 'લાંબી હાઇવે રેન્જ (~૭૫૦+ કિમી/ટેન્ક) સાથે સફેદ રણ અને ધોળાવીરાની સરળ મુસાફરી.',
      hi: 'लंबी हाईवे रेंज (~750+ किमी/टैंक) के साथ सफ़ेद रण और धोलावीरा की सहज यात्रा।',
    },
  },
  'petrol-standard': {
    name: {
      en: 'Petrol (Highway Profile)',
      gu: 'પેટ્રોલ (હાઇવે પ્રોફાઇલ)',
      hi: 'पेट्रोल (हाईवे प्रोफ़ाइल)',
    },
    luggageNote: {
      en: 'Simple single-fuel refueling across Gujarat highways and remote Kutch corridors.',
      gu: 'ગુજરાતના હાઇવે અને દૂરના કચ્છ વિસ્તારોમાં સરળ સિંગલ-ફ્યુઅલ રિફ્યુઅલિંગ.',
      hi: 'गुजरात के हाईवे और दूरदराज़ कच्छ मार्गों पर सरल सिंगल-फ़्यूल रिफ़्यूलिंग।',
    },
  },
  'diesel-suv-touring': {
    name: {
      en: 'Diesel (High Capacity Tank)',
      gu: 'ડીઝલ (મોટી ટેન્ક ક્ષમતા)',
      hi: 'डीज़ल (बड़ी टैंक क्षमता)',
    },
    luggageNote: {
      en: 'Generous 60L fuel reserve makes Dholavira & desert highway stretches completely stress-free.',
      gu: '૬૦ લિ. ફ્યુઅલ ક્ષમતા ધોળાવીરા અને રણના લાંબા રસ્તાઓને સંપૂર્ણ તણાવમુક્ત બનાવે છે.',
      hi: '60L का बड़ा ईंधन टैंक धोलावीरा और रेगिस्तानी रास्तों को पूरी तरह चिंतामुक्त बनाता है।',
    },
  },
  'electric-ev': {
    name: {
      en: 'Electric (45 kWh EV)',
      gu: 'ઇલેક્ટ્રિક (45 kWh EV)',
      hi: 'इलेक्ट्रिक (45 kWh EV)',
    },
    luggageNote: {
      en: 'Plan DC fast-charge halts at Halvad, Bhuj & Radhanpur; carry a 15A portable charger for stays.',
      gu: 'હળવદ, ભુજ અને રાધનપુરમાં DC ફાસ્ટ-ચાર્જ પ્લાન કરો; રાત્રિ રોકાણ માટે ૧૫A પોર્ટેબલ ચાર્જર રાખો.',
      hi: 'हलवद, भुज और राधनपुर में DC फ़ास्ट-चार्ज की योजना बनाएँ; ठहरने के लिए 15A पोर्टेबल चार्जर रखें।',
    },
  },
};

export function getLocalizedVehicleName(vehicle: VehicleProfile, lang: Lang): string {
  const entry = VEHICLE_PRESET_TRANSLATIONS[vehicle.id];
  if (!entry) return vehicle.name;
  return lang === 'gu' ? entry.name.gu : lang === 'hi' ? (entry.name.hi ?? entry.name.en) : entry.name.en;
}

export function getLocalizedLuggageNote(vehicle: VehicleProfile, lang: Lang): string {
  const entry = VEHICLE_PRESET_TRANSLATIONS[vehicle.id];
  if (!entry || (vehicle.luggageNote && vehicle.luggageNote !== entry.luggageNote.en)) {
    return vehicle.luggageNote;
  }
  return lang === 'gu'
    ? entry.luggageNote.gu
    : lang === 'hi'
      ? (entry.luggageNote.hi ?? entry.luggageNote.en)
      : entry.luggageNote.en;
}
