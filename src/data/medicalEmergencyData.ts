import type { LatLngPoint } from '../types/navigation';
import type { LocalizedText } from '../types/trip';

export type MedicalSeverity = 'critical' | 'urgent' | 'mild';
export type PatientGroup = 'all' | 'toddler' | 'elders' | 'driver';
export type MedicalStopLevel = 'trauma_24x7' | 'chc_phc' | 'highway_clinic' | 'pharmacy_hub';

export interface EmergencyHelpline {
  id: string;
  number: string;
  title: LocalizedText;
  detail: LocalizedText;
}

export interface MedicalEmergencyStop {
  id: string;
  name: LocalizedText;
  corridor: LocalizedText;
  dayTags: number[];
  level: MedicalStopLevel;
  open24x7: boolean;
  facilities: LocalizedText;
  roadTip: LocalizedText;
  mapsQuery: string;
  coords: LatLngPoint;
  phone?: string;
}

export interface SeverityProtocol {
  severity: MedicalSeverity;
  title: LocalizedText;
  subtitle: LocalizedText;
  targetTimeframe: LocalizedText;
  recommendedTargetLabel: LocalizedText;
  avoidNote: LocalizedText;
  signsByGroup: Record<PatientGroup, LocalizedText[]>;
  stepsByGroup: Record<PatientGroup, LocalizedText[]>;
}

export const EMERGENCY_HELPLINES: EmergencyHelpline[] = [
  {
    id: 'emri-108',
    number: '108',
    title: {
      en: '108 Gujarat Ambulance',
      gu: '૧૦૮ ગુજરાત એમ્બ્યુલન્સ',
      hi: '108 गुजरात एम्बुलेंस',
    },
    detail: {
      en: 'Free 24×7 ICU/paramedic intercept across Kutch & highways',
      gu: 'કચ્છ અને હાઇવે પર ૨૪×૭ મફત પેરામેડિક એમ્બ્યુલન્સ',
      hi: 'कच्छ व हाईवे पर 24×7 मुफ़्त पैरामेडिक एम्बुलेंस',
    },
  },
  {
    id: 'sos-112',
    number: '112',
    title: {
      en: '112 Unified Emergency',
      gu: '૧૧૨ ઇમરજન્સી હેલ્પ',
      hi: '112 राष्ट्रीय आपातकाल',
    },
    detail: {
      en: 'Works even on weak signal · links Police, Fire & Medical',
      gu: 'નબળા સિગ્નલમાં પણ ચાલે · પોલીસ, ફાયર અને મેડિકલ મદદ',
      hi: 'कमज़ोर सिग्नल में भी काम करे · पुलिस व मेडिकल सहायता',
    },
  },
  {
    id: 'health-104',
    number: '104',
    title: {
      en: '104 Doctor Helpline',
      gu: '૧૦૪ ડૉક્ટર સલાહ',
      hi: '104 डॉक्टर हेल्पलाइन',
    },
    detail: {
      en: 'Gujarat 24×7 doctor tele-triage for fever, BP, toddler & elder care',
      gu: 'તાવ, BP, બાળક કે વડીલની તાત્કાલિક ડૉક્ટર સલાહ',
      hi: 'बुखार, BP, शिशु व बुजुर्ग देखभाल हेतु डॉक्टर परामर्श',
    },
  },
  {
    id: 'nhai-1033',
    number: '1033',
    title: {
      en: '1033 Highway Trauma',
      gu: '૧૦૩૩ હાઇવે ટ્રોમા',
      hi: '1033 हाईवे ट्रॉमा',
    },
    detail: {
      en: 'NH-27 / Samakhiali–Radhanpur–Ahmedabad highway rescue & patrol',
      gu: 'NH-27 / સામખિયાળી–રાધનપુર હાઇવે અકસ્માત અને પેટ્રોલ મદદ',
      hi: 'NH-27 / सामाखियाली–राधनपुर हाईवे दुर्घटना व रेस्क्यू मदद',
    },
  },
];

export const MEDICAL_STOP_LEVEL_LABELS: Record<MedicalStopLevel, LocalizedText> = {
  trauma_24x7: {
    en: '24×7 Trauma & ICU',
    gu: '૨૪×૭ ટ્રોમા અને ICU',
    hi: '24×7 ट्रॉमा व ICU',
  },
  chc_phc: {
    en: '24×7 Govt CHC / PHC',
    gu: '૨૪×૭ સરકારી હોસ્પિટલ',
    hi: '24×7 सरकारी CHC/PHC',
  },
  highway_clinic: {
    en: 'Desert Camp / Clinic',
    gu: 'રણ કેમ્પ / ક્લિનિક',
    hi: 'कैंप / हाईवे क्लिनिक',
  },
  pharmacy_hub: {
    en: 'Hospital & Medical Hub',
    gu: 'મેડિકલ અને દવા હબ',
    hi: 'मेडिकल व दवा केंद्र',
  },
};

export const MEDICAL_EMERGENCY_STOPS: MedicalEmergencyStop[] = [
  {
    id: 'med-bhuj-gk-general',
    name: {
      en: 'GK General Hospital (Adani GAIMS)',
      gu: 'જી.કે. જનરલ હોસ્પિટલ (અદાણી), ભુજ',
      hi: 'जी.के. जनरल हॉस्पिटल (अदाणी), भुज',
    },
    corridor: {
      en: 'Lotus Colony, Bhuj · Main Kutch Referral Hub',
      gu: 'લોટસ કોલોની, ભુજ · કચ્છની મુખ્ય હોસ્પિટલ',
      hi: 'लोटस कॉलोनी, भुज · कच्छ का मुख्य रेफ़रल केंद्र',
    },
    dayTags: [1, 2, 3, 4],
    level: 'trauma_24x7',
    open24x7: true,
    facilities: {
      en: '24×7 Casualty, ICU, Cardiac, Pediatric Emergency, Oxygen & Blood Bank',
      gu: '૨૪×૭ ઇમરજન્સી, ICU, હાર્ટ, બાળકોનો વિભાગ, ઓક્સિજન અને બ્લડ બેંક',
      hi: '24×7 कैज़ुअल्टी, ICU, हृदय, शिशु आपातकाल, ऑक्सीजन व ब्लड बैंक',
    },
    roadTip: {
      en: 'Primary tertiary hospital for all of West & Central Kutch. Direct ambulance & trauma wing inside campus.',
      gu: 'સમગ્ર પશ્ચિમ અને મધ્ય કચ્છ માટે મુખ્ય મોટી હોસ્પિટલ. સીધો એમ્બ્યુલન્સ અને ટ્રોમા વિભાગ.',
      hi: 'पूरे पश्चिम व मध्य कच्छ के लिए मुख्य बड़ा अस्पताल। सीधा ट्रॉमा और शिशु विंग उपलब्ध।',
    },
    mapsQuery: 'GK General Hospital Bhuj, Kutch, Gujarat',
    coords: { lat: 23.2498, lng: 69.6716 },
  },
  {
    id: 'med-bhuj-hospital-road',
    name: {
      en: 'Hospital Road Specialty & Pharmacy Cluster',
      gu: 'હોસ્પિટલ રોડ મલ્ટી-સ્પેશિયાલિટી અને મેડિકલ, ભુજ',
      hi: 'हॉस्पिटल रोड मल्टी-स्पेशियलिटी व मेडिकल, भुज',
    },
    corridor: {
      en: 'Hospital Road / Jubilee Circle, Central Bhuj',
      gu: 'હોસ્પિટલ રોડ / જ્યુબિલી સર્કલ, ભુજ',
      hi: 'हॉस्पिटल रोड / जुबली सर्कल, भुज',
    },
    dayTags: [1, 2, 3, 4],
    level: 'pharmacy_hub',
    open24x7: true,
    facilities: {
      en: '24×7 Medical Stores, Pediatric Clinics, Private Cardiac & Orthopedic Care',
      gu: '૨૪×૭ મેડિકલ સ્ટોર, બાળકોના ડૉક્ટર, હાર્ટ અને હાડકાંની ક્લિનિક',
      hi: '24×7 मेडिकल स्टोर, शिशु रोग क्लिनिक, हृदय व हड्डी रोग विशेषज्ञ',
    },
    roadTip: {
      en: 'Fastest Bhuj hub for midnight toddler fever syrup, nebulizer, ORS, or elder BP/diabetes medicines.',
      gu: 'રાત્રે બાળકની દવા, નેબ્યુલાઇઝર, ORS કે વડીલોની BP/સુગરની દવા માટે ભુજમાં સૌથી ઝડપી જગ્યા.',
      hi: 'रात में बच्चे की दवा, नेब्युलाइज़र, ORS या बड़ों की BP/शुगर दवा के लिए सबसे तेज़ केंद्र।',
    },
    mapsQuery: 'Hospital Road, Bhuj, Gujarat',
    coords: { lat: 23.2462, lng: 69.6694 },
  },
  {
    id: 'med-khavda-chc',
    name: {
      en: 'Khavda Community Health Centre (CHC)',
      gu: 'ખાવડા સામૂહિક આરોગ્ય કેન્દ્ર (CHC)',
      hi: 'खावड़ा सामुदायिक स्वास्थ्य केंद्र (CHC)',
    },
    corridor: {
      en: 'Khavda Town · Gateway to White Rann & Kalo Dungar',
      gu: 'ખાવડા · સફેદ રણ અને કાળો ડુંગર પહેલાંનું મુખ્ય કેન્દ્ર',
      hi: 'खावड़ा · सफ़ेद रण और कालो डूंगर से पहले मुख्य केंद्र',
    },
    dayTags: [4, 5],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Emergency Stabilization, IV Fluids, Oxygen, Snake/Scorpion Antivenom & 108 Base',
      gu: '૨૪×૭ પ્રાથમિક સારવાર, બાટલા, ઓક્સિજન, ઝેરી દંશ સારવાર અને ૧૦૮ બેઝ',
      hi: '24×7 प्राथमिक देखभाल, IV फ्लूइड, ऑक्सीजन, एंटीवेनम व 108 बेस',
    },
    roadTip: {
      en: 'CRITICAL CHECKPOINT: Last staffed 24×7 Govt hospital before White Rann, Kalo Dungar, and Road to Heaven.',
      gu: 'ખાસ નોંધ: સફેદ રણ, કાળો ડુંગર અને રોડ ટુ હેવન પહેલાંની છેલ્લી ૨૪×૭ સરકારી હોસ્પિટલ.',
      hi: 'महत्वपूर्ण: सफ़ेद रण, कालो डूंगर व रोड टू हेवन से पहले आख़िरी 24×7 सरकारी अस्पताल।',
    },
    mapsQuery: 'Khavda CHC Hospital, Kutch, Gujarat',
    coords: { lat: 23.8414, lng: 69.7267 },
  },
  {
    id: 'med-dhordo-camp',
    name: {
      en: 'Dhordo Rann Utsav Medical Camp & 108 Point',
      gu: 'ધોરડો રણ ઉત્સવ મેડિકલ કેમ્પ અને ૧૦૮ પોઇન્ટ',
      hi: 'धोरडो रण उत्सव मेडिकल कैंप व 108 पॉइंट',
    },
    corridor: {
      en: 'Tent City Gate / Bhirandiyara–Dhordo Road',
      gu: 'ટેન્ટ સિટી ગેટ / ભિરંડિયારા–ધોરડો રોડ',
      hi: 'टेंट सिटी गेट / भिरंडियारा–धोरडो रोड',
    },
    dayTags: [4, 5],
    level: 'highway_clinic',
    open24x7: true,
    facilities: {
      en: 'First Aid, Nebulizer, Oxygen Cylinder, Cold/Dehydration Care & 108 Standby (Winter Season)',
      gu: 'ફર્સ્ટ એઇડ, નેબ્યુલાઇઝર, ઓક્સિજન, ઠંડી/ડીહાઇડ્રેશન સારવાર અને ૧૦૮ સ્ટેન્ડબાય',
      hi: 'प्राथमिक उपचार, नेब्युलाइज़र, ऑक्सीजन, ठंड/डिहाइड्रेशन देखभाल व 108 स्टैंडबाय',
    },
    roadTip: {
      en: 'For red-flag chest pain or severe distress at Dhordo, summon 108 immediately to intercept toward Khavda/Bhuj.',
      gu: 'ધોરડોમાં ગંભીર તકલીફ હોય તો તરત ૧૦૮ બોલાવી ખાવડા/ભુજ તરફ આગળ વધો.',
      hi: 'धोरडो में गंभीर स्थिति में तुरंत 108 बुलाकर खावड़ा/भुज की ओर निकलें।',
    },
    mapsQuery: 'Dhordo, Kutch, Gujarat',
    coords: { lat: 23.8167, lng: 69.5167 },
  },
  {
    id: 'med-dholavira-phc',
    name: {
      en: 'Dholavira Primary Health Centre (Khadir PHC)',
      gu: 'ધોળાવીરા પ્રાથમિક આરોગ્ય કેન્દ્ર (ખડીર PHC)',
      hi: 'धोलावीरा प्राथमिक स्वास्थ्य केंद्र (खडीर PHC)',
    },
    corridor: {
      en: 'Dholavira Village · Khadir Bet Island (Day 5)',
      gu: 'ધોળાવીરા ગામ · ખડીર બેટ ટાપુ (દિવસ ૫)',
      hi: 'धोलावीरा गाँव · खडीर बेट द्वीप (दिन 5)',
    },
    dayTags: [5],
    level: 'chc_phc',
    open24x7: false,
    facilities: {
      en: 'Basic Stabilization, ORS, Fever/Wound Dressing & 108 Dispatch Link across Causeway',
      gu: 'પ્રાથમિક સારવાર, ORS, તાવ/પાટાપિંડી અને ૧૦૮ સંપર્ક',
      hi: 'प्राथमिक उपचार, ORS, बुखार/पट्टी व 108 एम्बुलेंस समन्वय',
    },
    roadTip: {
      en: 'Zero/low cellular stretch along Road to Heaven. Nearest full referral hospital from Khadir is Rapar CHC (~92 km east).',
      gu: 'રોડ ટુ હેવન પર નેટવર્ક નબળું હોય છે. મોટી સારવાર માટે પૂર્વમાં રાપર CHC (~૯૨ કિમી) સૌથી નજીક છે.',
      hi: 'रोड टू हेवन पर सिग्नल कमज़ोर रहता है। बड़े इलाज के लिए पूर्व में रापर CHC (~92 किमी) सबसे पास है।',
    },
    mapsQuery: 'Dholavira PHC, Kutch, Gujarat',
    coords: { lat: 23.8861, lng: 70.2192 },
  },
  {
    id: 'med-nakhatrana-chc',
    name: {
      en: 'Nakhatrana CHC & Highway Medical Stores',
      gu: 'નખત્રાણા સરકારી CHC અને હાઇવે મેડિકલ',
      hi: 'नखत्राणा सरकारी CHC व हाईवे मेडिकल',
    },
    corridor: {
      en: 'SH-42, Nakhatrana · Day 2 West Kutch Midpoint',
      gu: 'SH-42, નખત્રાણા · દિવસ ૨ પશ્ચિમ કચ્છ મધ્યબિંદુ',
      hi: 'SH-42, नखत्राणा · दिन 2 पश्चिम कच्छ मध्य केंद्र',
    },
    dayTags: [2],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Govt Casualty, Oxygen, IV Drip, Lab & Adjacent Private Clinics/Pharmacies',
      gu: '૨૪×૭ સરકારી ઇમરજન્સી, ઓક્સિજન, બાટલા અને નજીકના મેડિકલ સ્ટોર',
      hi: '24×7 सरकारी कैज़ुअल्टी, ऑक्सीजन, ड्रिप व पास में मेडिकल स्टोर',
    },
    roadTip: {
      en: 'Best midpoint stop between Mata no Madh, Kadiya Dhro, and Bhuj.',
      gu: 'માતાના મઢ, કડિયા ધ્રો અને ભુજ વચ્ચે સૌથી વિશ્વસનીય મેડિકલ સ્ટોપ.',
      hi: 'माता नो मढ़, कड़िया ध्रो और भुज के बीच सबसे भरोसेमंद मेडिकल पड़ाव।',
    },
    mapsQuery: 'Nakhatrana CHC Hospital, Kutch, Gujarat',
    coords: { lat: 23.3518, lng: 69.2608 },
  },
  {
    id: 'med-dayapar-chc',
    name: {
      en: 'Dayapar Community Health Centre (Lakhpat Taluka)',
      gu: 'દયાપર સરકારી CHC હોસ્પિટલ (લખપત તાલુકો)',
      hi: 'दयापर सरकारी CHC अस्पताल (लखपत तालुका)',
    },
    corridor: {
      en: 'Dayapar · Mata no Madh to Koteshwar Corridor',
      gu: 'દયાપર · માતાના મઢથી કોટેશ્વર કોરિડોર',
      hi: 'दयापर · माता नो मढ़ से कोटेश्वर मार्ग',
    },
    dayTags: [2],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Emergency Bed, IV Hydration, Antivenom, Oxygen & 108 Ambulance Point',
      gu: '૨૪×૭ ઇમરજન્સી બેડ, બાટલા, ઓક્સિજન અને ૧૦૮ પોઇન્ટ',
      hi: '24×7 इमरजेंसी बेड, ड्रिप, ऑक्सीजन व 108 एम्बुलेंस पॉइंट',
    },
    roadTip: {
      en: 'Closest 24×7 medical backup when visiting Ashapura Mata no Madh or Koteshwar Sea Temple.',
      gu: 'માતાના મઢ અને કોટેશ્વર દરિયાકિનારા માટે સૌથી નજીકનું ૨૪×૭ મેડિકલ કેન્દ્ર.',
      hi: 'माता नो मढ़ और कोटेश्वर मंदिर के पास सबसे नज़दीकी 24×7 मेडिकल केंद्र।',
    },
    mapsQuery: 'Dayapar CHC Hospital, Kutch, Gujarat',
    coords: { lat: 23.6215, lng: 68.8675 },
  },
  {
    id: 'med-mandvi-hospital',
    name: {
      en: 'Mandvi Govt Sub-District Hospital & Pharmacies',
      gu: 'માંડવી સબ-ડિસ્ટ્રિક્ટ હોસ્પિટલ અને મેડિકલ',
      hi: 'मांडवी उप-जिला अस्पताल व मेडिकल',
    },
    corridor: {
      en: 'Mandvi Town · Vijay Vilas & Windfarm Beach Zone (Day 3)',
      gu: 'માંડવી શહેર · વિજય વિલાસ અને બીચ વિસ્તાર (દિવસ ૩)',
      hi: 'मांडवी शहर · विजय विलास और बीच क्षेत्र (दिन 3)',
    },
    dayTags: [3],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Emergency Ward, Pediatric/Maternal Unit, Oxygen & Multiple Town Pharmacies',
      gu: '૨૪×૭ ઇમરજન્સી વોર્ડ, બાળકોનો વિભાગ, ઓક્સિજન અને શહેરના મેડિકલ સ્ટોર',
      hi: '24×7 इमरजेंसी वार्ड, शिशु इकाई, ऑक्सीजन व शहर के मेडिकल स्टोर',
    },
    roadTip: {
      en: 'Only 10–15 min from Mandvi Beach and Vijay Vilas Palace; well-stocked pharmacies near Main Bazaar.',
      gu: 'માંડવી બીચ અને વિજય વિલાસ પેલેસથી માત્ર ૧૦–૧૫ મિનિટના અંતરે.',
      hi: 'मांडवी बीच और विजय विलास पैलेस से केवल 10–15 मिनट की दूरी पर।',
    },
    mapsQuery: 'Mandvi Government Hospital, Kutch, Gujarat',
    coords: { lat: 22.8339, lng: 69.3518 },
  },
  {
    id: 'med-samakhiali-chc',
    name: {
      en: 'Samakhiali CHC & NH-27 Highway Pharmacies',
      gu: 'સામખિયાળી CHC અને NH-27 હાઇવે મેડિકલ',
      hi: 'सामाखियाली CHC व NH-27 हाईवे मेडिकल',
    },
    corridor: {
      en: 'NH-27 Junction (Gateway between Saurashtra, Kutch & Radhanpur)',
      gu: 'NH-27 જંક્શન (ભચાઉ–હળવદ–રાધનપુર હાઇવે)',
      hi: 'NH-27 जंक्शन (भचाऊ–हलवद–राधनपुर हाईवे)',
    },
    dayTags: [1, 5],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Highway Stabilization, Trauma First Aid, 108/1033 Dispatch & Pharmacy Strip',
      gu: '૨૪×૭ હાઇવે સારવાર, ફર્સ્ટ એઇડ, ૧૦૮/૧૦૩૩ પોઇન્ટ અને દવાની દુકાનો',
      hi: '24×7 हाईवे प्राथमिक उपचार, 108/1033 पॉइंट व दवा की दुकानें',
    },
    roadTip: {
      en: 'Major NH-27 junction; easy highway turnoff without driving deep into narrow town lanes.',
      gu: 'NH-27 મુખ્ય જંક્શન પર જ આવેલું છે, સાંકડી ગલીઓમાં જવાની જરૂર નથી.',
      hi: 'मुख्य NH-27 जंक्शन पर ही स्थित, संकरी गलियों में जाने की ज़रूरत नहीं।',
    },
    mapsQuery: 'Samakhiali CHC, Kutch, Gujarat',
    coords: { lat: 23.3016, lng: 70.5111 },
  },
  {
    id: 'med-rapar-chc',
    name: {
      en: 'Rapar Sub-District Referral Hospital',
      gu: 'રાપર સબ-ડિસ્ટ્રિક્ટ રેફરલ હોસ્પિટલ',
      hi: 'रापर उप-जिला रेफ़रल अस्पताल',
    },
    corridor: {
      en: 'Rapar, East Kutch · Dholavira Return Corridor (Day 5)',
      gu: 'રાપર, પૂર્વ કચ્છ · ધોળાવીરા પરત ફરવાનો રસ્તો (દિવસ ૫)',
      hi: 'रापर, पूर्व कच्छ · धोलावीरा वापसी मार्ग (दिन 5)',
    },
    dayTags: [5],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Casualty, Oxygen, IV Therapy, X-Ray & 24-hr Medical Stores Outside Gate',
      gu: '૨૪×૭ ઇમરજન્સી, ઓક્સિજન, બાટલા, એક્સ-રે અને ગેટ બહાર ૨૪ કલાક મેડિકલ',
      hi: '24×7 कैज़ुअल्टी, ऑक्सीजन, X-Ray व गेट के बाहर 24 घंटे मेडिकल',
    },
    roadTip: {
      en: 'First full multi-doctor hospital after leaving Dholavira / Khadir Island before joining NH-27.',
      gu: 'ધોળાવીરા / ખડીર ટાપુથી બહાર નીકળ્યા પછીની પહેલી પૂર્ણ સુવિધાવાળી હોસ્પિટલ.',
      hi: 'धोलावीरा / खडीर से बाहर निकलने के बाद पहला पूर्ण सुविधाओं वाला अस्पताल।',
    },
    mapsQuery: 'Rapar Government Hospital, Kutch, Gujarat',
    coords: { lat: 23.5718, lng: 70.6462 },
  },
  {
    id: 'med-halvad-hospital',
    name: {
      en: 'Halvad Sub-District Hospital (NH-27 / SH-7)',
      gu: 'હળવદ સબ-ડિસ્ટ્રિક્ટ હોસ્પિટલ',
      hi: 'हलवद उप-जिला अस्पताल',
    },
    corridor: {
      en: 'Halvad Bypass Corridor · Day 1 Mid-Highway Stop',
      gu: 'હળવદ બાયપાસ · દિવસ ૧ હાઇવે મધ્ય સ્ટોપ',
      hi: 'हलवद बाईपास · दिन 1 हाईवे मध्य पड़ाव',
    },
    dayTags: [1],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Casualty, Pediatric/General Doctor, Highway Accident Stabilization',
      gu: '૨૪×૭ ઇમરજન્સી, જનરલ અને બાળકોની સારવાર, હાઇવે અકસ્માત સહાય',
      hi: '24×7 कैज़ुअल्टी, सामान्य व शिशु देखभाल, हाईवे दुर्घटना सहायता',
    },
    roadTip: {
      en: 'Reliable mid-route stop between Viramgam/Dasada and Samakhiali on Day 1.',
      gu: 'દિવસ ૧ પર દસાડા અને સામખિયાળી વચ્ચે વિશ્વસનીય મેડિકલ સ્ટોપ.',
      hi: 'दिन 1 पर दसाड़ा और सामाखियाली के बीच भरोसेमंद मेडिकल पड़ाव।',
    },
    mapsQuery: 'Halvad Government Hospital, Morbi, Gujarat',
    coords: { lat: 23.0185, lng: 71.1812 },
  },
  {
    id: 'med-radhanpur-hospital',
    name: {
      en: 'Radhanpur Referral Hospital & NH-27 Trauma Point',
      gu: 'રાધનપુર રેફરલ હોસ્પિટલ અને NH-27 ટ્રોમા પોઇન્ટ',
      hi: 'राधनपुर रेफ़रल अस्पताल व NH-27 ट्रॉमा केंद्र',
    },
    corridor: {
      en: 'Radhanpur Highway Junction · Day 5 Night Halt & Day 6 Start',
      gu: 'રાધનપુર હાઇવે · દિવસ ૫ રાત્રિ રોકાણ અને દિવસ ૬',
      hi: 'राधनपुर हाईवे · दिन 5 रात्रि विश्राम व दिन 6',
    },
    dayTags: [5, 6],
    level: 'chc_phc',
    open24x7: true,
    facilities: {
      en: '24×7 Emergency Stabilization, Highway Trauma Care, Oxygen & Town Pharmacies',
      gu: '૨૪×૭ ઇમરજન્સી, હાઇવે ટ્રોમા કેર, ઓક્સિજન અને દવાની દુકાનો',
      hi: '24×7 इमरजेंसी, हाईवे ट्रॉमा केयर, ऑक्सीजन व दवा की दुकानें',
    },
    roadTip: {
      en: 'Key medical backup for Day 5 overnight halt before heading toward Modhera/Mehsana.',
      gu: 'દિવસ ૫ ના રાત્રિ રોકાણ દરમિયાન મુખ્ય મેડિકલ સપોર્ટ.',
      hi: 'दिन 5 के रात्रि विश्राम के दौरान मुख्य मेडिकल सहायता केंद्र।',
    },
    mapsQuery: 'Radhanpur Government Hospital, Patan, Gujarat',
    coords: { lat: 23.8318, lng: 71.6022 },
  },
  {
    id: 'med-mehsana-civil',
    name: {
      en: 'Mehsana Civil & Multi-Specialty Corridor',
      gu: 'મહેસાણા સિવિલ અને મલ્ટી-સ્પેશિયાલિટી હોસ્પિટલ',
      hi: 'मेहसाणा सिविल व मल्टी-स्पेशियलिटी अस्पताल',
    },
    corridor: {
      en: 'Mehsana Highway / Radhanpur Road · Day 6 Return',
      gu: 'મહેસાણા હાઇવે / રાધનપુર રોડ · દિવસ ૬ પરત',
      hi: 'मेहसाणा हाईवे / राधनपुर रोड · दिन 6 वापसी',
    },
    dayTags: [6],
    level: 'trauma_24x7',
    open24x7: true,
    facilities: {
      en: '24×7 Trauma, ICU, Cardiac Care, Pediatricians & Multi-Specialty Hospitals',
      gu: '૨૪×૭ ટ્રોમા, ICU, હાર્ટ કેર, બાળકોના નિષ્ણાત અને મોટી હોસ્પિટલો',
      hi: '24×7 ट्रॉमा, ICU, हृदय व शिशु रोग विशेषज्ञ अस्पताल',
    },
    roadTip: {
      en: 'Full urban multi-specialty medical hub ~25 km after Modhera Sun Temple.',
      gu: 'મોઢેરા સૂર્ય મંદિરથી ~૨૫ કિમી આગળ પૂર્ણ સુવિધાવાળું મેડિકલ હબ.',
      hi: 'मोढेरा सूर्य मंदिर से ~25 किमी आगे पूर्ण शहरी मेडिकल हब।',
    },
    mapsQuery: 'Mehsana Civil Hospital, Gujarat',
    coords: { lat: 23.5912, lng: 72.3785 },
  },
  {
    id: 'med-ahm-sola-kd',
    name: {
      en: 'Sola Civil & SG Highway Trauma Hospitals (KD / Zydus)',
      gu: 'સોલા સિવિલ અને SG હાઇવે ટ્રોમા હોસ્પિટલ, અમદાવાદ',
      hi: 'सोला सिविल व SG हाईवे ट्रॉमा अस्पताल, अहमदाबाद',
    },
    corridor: {
      en: 'SG Highway, Ahmedabad · Trip Start & Finish Corridor',
      gu: 'SG હાઇવે, અમદાવાદ · પ્રારંભ અને અંત કોરિડોર',
      hi: 'SG हाईवे, अहमदाबाद · यात्रा आरंभ व समाप्ति मार्ग',
    },
    dayTags: [1, 6],
    level: 'trauma_24x7',
    open24x7: true,
    facilities: {
      en: '24×7 Level-1 Trauma, Cardiac Cath Lab, NICU/PICU, Stroke Unit & Airway ICU',
      gu: '૨૪×૭ લેવલ-૧ ટ્રોમા, હાર્ટ કેથ લેબ, PICU, સ્ટ્રોક યુનિટ અને ICU',
      hi: '24×7 लेवल-1 ट्रॉमा, कार्डियक कैथ लैब, PICU, स्ट्रोक यूनिट व ICU',
    },
    roadTip: {
      en: 'Immediate SG Highway access on Day 1 morning departure and Day 6 evening arrival.',
      gu: 'દિવસ ૧ અને દિવસ ૬ પર SG હાઇવે પર સીધું સરળ એક્સેસ.',
      hi: 'दिन 1 और दिन 6 पर SG हाईवे से सीधी व तेज़ पहुँच।',
    },
    mapsQuery: 'Sola Civil Hospital SG Highway, Ahmedabad, Gujarat',
    coords: { lat: 23.0764, lng: 72.5174 },
  },
];

export const SEVERITY_PROTOCOLS: Record<MedicalSeverity, SeverityProtocol> = {
  critical: {
    severity: 'critical',
    title: {
      en: 'Red · Life-Threatening Emergency',
      gu: 'લાલ · અતિ ગંભીર ઇમરજન્સી',
      hi: 'लाल · अति गंभीर आपातकाल',
    },
    subtitle: {
      en: 'Call 108 / 112 immediately and head straight to a 24×7 Trauma & ICU hospital',
      gu: 'તરત ૧૦૮ / ૧૧૨ પર કૉલ કરો અને સીધા ૨૪×૭ ટ્રોમા / ICU હોસ્પિટલ જાઓ',
      hi: 'तुरंत 108 / 112 पर कॉल करें और सीधे 24×7 ट्रॉमा / ICU अस्पताल जाएँ',
    },
    targetTimeframe: {
      en: 'Act within 0–5 minutes · Do NOT drive solo in panic without calling 108',
      gu: '૦–૫ મિનિટમાં પગલાં લો · ૧૦૮ બોલાવ્યા વગર ગભરાટમાં એકલા ડ્રાઇવ ન કરો',
      hi: '0–5 मिनट में कार्रवाई करें · घबराहट में बिना 108 बुलाए तेज़ गाड़ी न चलाएँ',
    },
    recommendedTargetLabel: {
      en: 'Nearest 24×7 Trauma / ICU or 108 Highway Intercept',
      gu: 'નજીકની ૨૪×૭ ટ્રોમા / ICU હોસ્પિટલ અથવા ૧૦૮ ઇન્ટરસેપ્ટ',
      hi: 'नज़दीकी 24×7 ट्रॉमा / ICU या 108 एम्बुलेंस इंटरसेप्ट',
    },
    avoidNote: {
      en: 'Do NOT give water, food, or oral tablets to an unconscious, drowsy, choking, or chest-pain patient.',
      gu: 'બેભાન, ખૂબ સુસ્ત, ગૂંગળાતી કે છાતીમાં દુખાવાવાળી વ્યક્તિને પાણી, ખોરાક કે ગોળી ન આપો.',
      hi: 'बेहोश, गहरे सुस्त, दम घुटने या सीने में दर्द वाले मरीज़ को पानी, खाना या गोली न दें।',
    },
    signsByGroup: {
      all: [
        { en: 'Unconscious, fainting, or not responding to voice/touch', gu: 'બેભાન થવું અથવા અવાજ/સ્પર્શનો જવાબ ન આપવો', hi: 'बेहोशी या आवाज़/स्पर्श पर प्रतिक्रिया न देना' },
        { en: 'Chest pressure, jaw/left-arm pain, or sudden severe breathlessness', gu: 'છાતીમાં દબાણ/દુખાવો, ડાબા હાથમાં દુખાવો કે અચાનક શ્વાસ રૂંધાવો', hi: 'सीने में जकड़न/दर्द, बाएँ हाथ में दर्द या अचानक गंभीर साँस फूलना' },
        { en: 'Seizure/fits, face drooping, slurred speech, or heavy bleeding', gu: 'તાણ/આંચકી, મોં વાંકું વળવું, જીભ લથડવી કે વધુ રક્તસ્રાવ', hi: 'दौरा पड़ना, चेहरा टेढ़ा होना, बोलने में लड़खड़ाहट या भारी रक्तस्राव' },
      ],
      toddler: [
        { en: 'Ribs pulling in while breathing, flaring nostrils, or bluish lips', gu: 'શ્વાસ લેતી વખતે પાંસળીઓ અંદર ખેંચાવી કે હોઠ ભૂરા પડવા', hi: 'साँस लेते समय पसलियाँ धँसना या होंठ नीले पड़ना' },
        { en: 'High fever seizure (convulsion), extreme limpness, or unable to wake up', gu: 'વધુ તાવ સાથે આંચકી, શરીર સાવ ઢીલું પડવું કે જાગવું નહીં', hi: 'तेज़ बुखार से झटके, शरीर बिल्कुल ढीला पड़ना या न जागना' },
        { en: 'Choking (no cough/sound) or head injury followed by drowsiness/vomiting', gu: 'ગળામાં ફસાઈ જવું (અવાજ બંધ) કે માથામાં વાગ્યા પછી ઊલટી/સુસ્તી', hi: 'गले में अटकना (आवाज़ बंद) या सिर में चोट के बाद उल्टी/सुस्ती' },
      ],
      elders: [
        { en: 'Chest tightness, sweating, dizziness, or pain radiating to jaw/back/arm', gu: 'છાતીમાં ભાર, પરસેવો, ચક્કર કે જડબા/પીઠ/હાથમાં દુખાવો', hi: 'सीने में भारीपन, पसीना, चक्कर या जबड़े/पीठ/हाथ में दर्द' },
        { en: 'Sudden one-sided arm/leg weakness, slurred words, or confusion (FAST)', gu: 'અચાનક એક બાજુનો હાથ/પગ નબળો પડવો કે બોલવામાં તકલીફ', hi: 'अचानक एक तरफ़ का हाथ/पैर सुन्न होना या बोलने में दिक्कत' },
        { en: 'Severe wheezing/low oxygen or sudden fainting with slow pulse', gu: 'શ્વાસ લેવામાં તીવ્ર તકલીફ કે ધીમા ધબકારા સાથે બેહોશી', hi: 'तेज़ साँस फूलना या धीमी नब्ज़ के साथ बेहोश होना' },
      ],
      driver: [
        { en: 'Highway collision with head/neck/chest impact or suspected fracture', gu: 'હાઇવે અકસ્માતમાં માથા/ગળા/છાતીમાં ઈજા કે ફ્રેક્ચરની શંકા', hi: 'हाईवे दुर्घटना में सिर/गर्दन/सीने में चोट या फ्रैक्चर की आशंका' },
        { en: 'Heavy bleeding, heatstroke confusion, or sudden blackout while driving', gu: 'વધુ લોહી વહેવું, લૂ લાગવાથી ભ્રમ કે અચાનક આંખે અંધારા', hi: 'भारी खून बहना, लू से भ्रम या गाड़ी चलाते समय अचानक अंधेरा छाना' },
      ],
    },
    stepsByGroup: {
      all: [
        { en: 'Pull safely onto the left highway shoulder, switch ON hazard blinkers, and keep AC airflow clear.', gu: 'કાર ડાબી બાજુ સલામત જગ્યાએ રોકો, હેઝાર્ડ લાઇટ ચાલુ કરો અને AC ચાલુ રાખો.', hi: 'कार को सुरक्षित किनारे रोकें, हैज़र्ड लाइट चालू करें और AC हवा खुली रखें।' },
        { en: 'Call 108 (Gujarat Ambulance) or 112 right away. Share your exact GPS coordinates using the WhatsApp/copy button below.', gu: 'તરત ૧૦૮ અથવા ૧૧૨ પર કૉલ કરો અને નીચેના બટનથી તમારું GPS લોકેશન જણાવો.', hi: 'तुरंत 108 या 112 पर कॉल करें और नीचे के बटन से अपनी GPS लोकेशन साझा करें।' },
        { en: 'If unconscious & breathing: place gently on their left side (recovery position), loosen collars/belts, and do NOT move neck after a crash.', gu: 'બેભાન હોય પણ શ્વાસ ચાલુ હોય તો ડાબા પડખે સુવડાવો, કપડાં ઢીલાં કરો. અકસ્માતમાં ગરદન હલાવશો નહીં.', hi: 'बेहोश पर साँस चल रही हो तो बाईं करवट लिटाएँ, कपड़े ढीले करें। दुर्घटना में गर्दन न हिलाएँ।' },
      ],
      toddler: [
        { en: 'Call 108 immediately and ask for Pediatric/Neonatal ambulance intercept toward GK General Bhuj or nearest Trauma hub.', gu: 'તરત ૧૦૮ બોલાવો અને બાળકોની સુવિધાવાળી એમ્બ્યુલન્સ માટે જણાવો.', hi: 'तुरंत 108 बुलाएँ और शिशु सहायता वाली एम्बुलेंस का अनुरोध करें।' },
        { en: 'For febrile seizure: lay toddler on soft side on flat seat, time the fit, do NOT restrain limbs or put anything in mouth.', gu: 'આંચકીમાં બાળકને પડખે સુવડાવો, સમય નોંધો; મોંમાં કંઈ મૂકશો નહીં કે પકડી રાખશો નહીં.', hi: 'झटकों में बच्चे को करवट लिटाएँ, समय देखें; मुँह में कुछ न डालें।' },
        { en: 'For choking infant/toddler unable to cry/cough: 5 firm back blows between shoulder blades angled downward until object clears.', gu: 'શ્વાસ અટકી જાય તો બાળકને ઊંધું નમાવી ખભાની વચ્ચે ૫ હળવા છતાં મક્કમ થપાટ મારો.', hi: 'गला अटकने पर बच्चे को नीचे झुकाकर दोनों कंधों के बीच 5 सधे हुए थपेड़े दें।' },
      ],
      elders: [
        { en: 'Keep elder seated upright (or 45° reclined) for breathlessness/chest discomfort; do NOT force them to walk.', gu: 'છાતીમાં ભાર કે શ્વાસ ચડે તો વડીલને સીધા બેસાડી રાખો; ચલાવશો નહીં.', hi: 'सीने में जकड़न या साँस फूलने पर बुजुर्ग को सीधा बैठाकर रखें; पैदल न चलाएँ।' },
        { en: 'Call 108 for cardiac/stroke intercept — from Dhordo/Khavda/Dholavira, 108 ambulance meets your car halfway to save golden minutes.', gu: 'ધોરડો/ખાવડા/ધોળાવીરામાં હોય તો ૧૦૮ બોલાવીને રસ્તામાં એમ્બ્યુલન્સને મળો.', hi: 'धोरडो/खावड़ा/धोलावीरा में हों तो 108 बुलाकर रास्ते में एम्बुलेंस से मिलें।' },
        { en: 'Keep blood-sugar/BP med list & ID ready for casualty desk while second family member navigates to GK General / nearest 24×7 Trauma.', gu: 'દવાઓની યાદી અને આધાર કાર્ડ તૈયાર રાખો અને બીજો સભ્ય ટ્રોમા હોસ્પિટલનું નેવિગેશન ચાલુ કરે.', hi: 'दवाओं की सूची और पहचान पत्र तैयार रखें व दूसरा सदस्य ट्रॉमा अस्पताल का नेविगेशन चलाए।' },
      ],
      driver: [
        { en: 'Call 108 + 1033 (NHAI Highway Patrol). Place warning triangle/hazard blinkers so approaching trucks see the car.', gu: '૧૦૮ અને ૧૦૩૩ હાઇવે હેલ્પલાઇન પર કૉલ કરો અને હેઝાર્ડ લાઇટ ચાલુ રાખો.', hi: '108 और 1033 हाईवे हेल्पलाइन पर कॉल करें व हैज़र्ड लाइट चालू रखें।' },
        { en: 'Apply steady firm pressure on bleeding wounds with clean cloth/gauze; do NOT pull out embedded objects.', gu: 'લોહી વહેતું હોય ત્યાં સ્વચ્છ કપડાથી સતત દબાણ આપો.', hi: 'खून बहने वाले घाव पर साफ़ कपड़े से लगातार दबाव बनाए रखें।' },
        { en: 'Do NOT move anyone with suspected neck or spine pain unless the vehicle is in fire/traffic danger.', gu: 'જો ગળા કે કમરમાં દુખાવો હોય તો આગ જેવો ખતરો ન હોય ત્યાં સુધી દર્દીને હલાવશો નહીં.', hi: 'गर्दन या रीढ़ में चोट की आशंका हो तो आग जैसा ख़तरा न हो तब तक न हिलाएँ।' },
      ],
    },
  },
  urgent: {
    severity: 'urgent',
    title: {
      en: 'Amber · Doctor Visit Within 1–2 Hours',
      gu: 'પીળો · ૧–૨ કલાકમાં ડૉક્ટર / CHC મુલાકાત',
      hi: 'पीला · 1–2 घंटे में डॉक्टर / CHC जाँच',
    },
    subtitle: {
      en: 'Stable & conscious, but needs a doctor, IV fluids, stitches, or prescription care soon',
      gu: 'ભાનમાં અને સ્થિર છે, પરંતુ ડૉક્ટર, બાટલા, ટાંકા કે તપાસની જરૂર છે',
      hi: 'होश में व स्थिर हैं, लेकिन डॉक्टर, ड्रिप, टांके या जाँच की आवश्यकता है',
    },
    targetTimeframe: {
      en: 'Pause sightseeing · Navigate to nearest 24×7 CHC or Sub-District Hospital',
      gu: 'ફરવાનું અટકાવો · નજીકની ૨૪×૭ CHC અથવા સબ-ડિસ્ટ્રિક્ટ હોસ્પિટલ જાઓ',
      hi: 'घूमना रोकें · नज़दीकी 24×7 CHC या उप-जिला अस्पताल जाएँ',
    },
    recommendedTargetLabel: {
      en: 'Nearest 24×7 Govt CHC / Sub-District Hospital (Khavda, Nakhatrana, Dayapar, Mandvi, Rapar, Bhuj)',
      gu: 'નજીકની ૨૪×૭ CHC / હોસ્પિટલ (ખાવડા, નખત્રાણા, દયાપર, માંડવી, રાપર, ભુજ)',
      hi: 'नज़दीकी 24×7 CHC / अस्पताल (खावड़ा, नखत्राणा, दयापर, मांडवी, रापर, भुज)',
    },
    avoidNote: {
      en: 'Do NOT wait until late night on desert stretches (Dhordo / Dholavira / Koteshwar) when clinics close or fog reduces speed.',
      gu: 'ધોરડો, ધોળાવીરા કે કોટેશ્વર જેવા વિસ્તારમાં રાત પડવાની રાહ ન જુઓ — દિવસના ઉજાસમાં જ CHC પહોંચો.',
      hi: 'धोरडो, धोलावीरा या कोटेश्वर जैसे सुनसान मार्गों पर रात होने का इंतज़ार न करें।',
    },
    signsByGroup: {
      all: [
        { en: 'Persistent fever > 101°F (38.3°C), repeated vomiting, or dizziness in heat', gu: '૧૦૧°F થી વધુ સતત તાવ, વારંવાર ઊલટી કે ગરમીમાં ચક્કર', hi: '101°F से अधिक लगातार बुखार, बार-बार उल्टी या धूप में चक्कर' },
        { en: 'Deep cut needing stitches, painful ankle sprain, or scorpion/insect sting swelling', gu: 'ઊંડો ઘા જેમાં ટાંકાની જરૂર હોય, પગ મચકોડાવો કે જીવજંતુનો દંશ', hi: 'गहरा कट (टांके की ज़रूरत), मोच या कीड़े/बिच्छू के डंक से सूजन' },
      ],
      toddler: [
        { en: 'Dry lips/crying without tears, < 3 wet diapers in 12 hrs, or refusing fluids', gu: 'સૂકા હોઠ, આંસુ વગર રડવું, ઓછો પેશાબ કે પ્રવાહી ન પીવું', hi: 'सूखे होंठ, कम गीले डायपर या पानी/तरल पीने से मना करना' },
        { en: 'Persistent fever > 101°F, ear tugging/screaming, or 3+ loose motions/vomits', gu: '૧૦૧°F થી વધુ તાવ, કાનમાં દુખાવો કે ૩ થી વધુ ઝાડા-ઊલટી', hi: '101°F से तेज़ बुखार, कान में दर्द या 3+ बार दस्त/उल्टी' },
      ],
      elders: [
        { en: 'Low sugar shakiness/cold sweat (hypoglycemia) or high BP > 170/100 with headache', gu: 'સુગર ઘટવાથી ધ્રુજારી/ઠંડો પરસેવો કે BP વધવાથી માથામાં દુખાવો', hi: 'शुगर घटने से कंपकंपी/ठंडा पसीना या सिरदर्द के साथ बढ़ा हुआ BP' },
        { en: 'Severe leg/knee swelling, persistent wheezing, or prolonged exhaustion after walking', gu: 'પગ/ઘૂંટણમાં વધુ સોજો, શ્વાસની ખાંસી કે ચાલ્યા પછી ભારે થાક', hi: 'पैर/घुटने में सूजन, घरघराहट या चलने के बाद अत्यधिक थकान' },
      ],
      driver: [
        { en: 'Acute back spasm, eye dust/foreign body pain, or dehydration cramps preventing safe driving', gu: 'કમરમાં અચાનક ખેંચાણ, આંખમાં કચરો/દુખાવો કે ડીહાઇડ્રેશન ક્રેમ્પ્સ', hi: 'कमर में तेज़ ऐंठन, आँख में कण/दर्द या डिहाइड्रेशन से मांसपेशियों में खिंचाव' },
      ],
    },
    stepsByGroup: {
      all: [
        { en: 'Stop driving and shift the person to shaded AC seating; loosen shoes and extra woolens/layers.', gu: 'કાર છાંયડામાં રોકી AC માં આરામ આપો; બૂટ અને ભારે કપડાં ઢીલાં કરો.', hi: 'कार छाया में रोककर AC में बैठाएँ; जूते और भारी कपड़े ढीले करें।' },
        { en: 'Hydrate slowly with small sips of ORS / salted nimbu pani every 5 minutes (avoid heavy fried or dairy food).', gu: 'દર ૫ મિનિટે ORS કે લીંબુ પાણીની નાની ઘૂંટ પીવડાવો (તળેલું કે દૂધ ટાળો).', hi: 'हर 5 मिनट में ORS या नींबू पानी की छोटी घूँट दें (तला या भारी भोजन न दें)।' },
        { en: 'Navigate directly to the nearest 24×7 CHC / Sub-District Hospital below (Khavda, Nakhatrana, Dayapar, Mandvi, or Bhuj).', gu: 'નીચે આપેલ નજીકની ૨૪×૭ CHC / હોસ્પિટલ માટે નેવિગેશન ચાલુ કરો.', hi: 'नीचे दिए गए नज़दीकी 24×7 CHC / अस्पताल के लिए नेविगेशन शुरू करें।' },
      ],
      toddler: [
        { en: 'Check temperature with thermometer; give doctor-prescribed weight-based Paracetamol drops/syrup only if fever > 100.4°F.', gu: 'થર્મોમીટરથી તાવ માપો; ૧૦૦.૪°F થી વધુ તાવ હોય તો ડૉક્ટરે લખેલી માત્રા મુજબ પેરાસિટામોલ ડ્રોપ્સ આપો.', hi: 'थर्मामीटर से बुखार मापें; 100.4°F से ऊपर डॉक्टर की बताई मात्रा में पैरासिटामोल दें।' },
        { en: 'Offer 1–2 teaspoons of ORS every 5 minutes using a spoon/dropper so the stomach accepts fluids without vomiting.', gu: 'ઊલટી ન થાય તે માટે ચમચીથી દર ૫ મિનિટે થોડું થોડું ORS આપતા રહો.', hi: 'उल्टी से बचाने के लिए चम्मच से हर 5 मिनट में थोड़ा-थोड़ा ORS पिलाते रहें।' },
        { en: 'Call 104 (Gujarat Doctor Helpline) for tele-advice while navigating to Bhuj / Mandvi / Khavda CHC.', gu: 'હોસ્પિટલ જતી વખતે તાત્કાલિક સલાહ માટે ૧૦૪ પર ડૉક્ટર સાથે વાત કરો.', hi: 'अस्पताल जाते समय डॉक्टर परामर्श के लिए 104 हेल्पलाइन पर बात करें।' },
      ],
      elders: [
        { en: 'If diabetic & shaky/sweating (and fully conscious): give 2 teaspoons sugar/glucose water or sweet biscuit immediately, re-check in 15 min.', gu: 'જો ડાયાબિટીસ હોય અને ધ્રુજારી/પરસેવો થાય (અને પૂર્ણ ભાનમાં હોય) તો તરત ગ્લુકોઝ/ખાંડનું પાણી આપો.', hi: 'मधुमेह मरीज़ को कंपकंपी/पसीना हो (और पूरे होश में हों) तो तुरंत ग्लूकोज़/शक्कर पानी दें।' },
        { en: 'If dizzy or BP feels high: rest flat/reclined in cool AC for 15 min; do NOT double-dose blood pressure tablets without doctor advice.', gu: 'ચક્કર કે BP લાગે તો AC માં આરામ કરાવો; ડૉક્ટરની સલાહ વગર BP ની બીજી ગોળી ન આપો.', hi: 'चक्कर या उच्च BP लगे तो AC में आराम कराएँ; डॉक्टर सलाह बिना अतिरिक्त BP गोली न दें।' },
        { en: 'Head to Hospital Road Bhuj, Nakhatrana CHC, or Mandvi Govt Hospital for ECG/sugar/BP check.', gu: 'ECG, સુગર અને BP ની તપાસ માટે નજીકની CHC અથવા ભુજ હોસ્પિટલ રોડ જાઓ.', hi: 'ECG, शुगर व BP जाँच के लिए नज़दीकी CHC या भुज हॉस्पिटल रोड जाएँ।' },
      ],
      driver: [
        { en: 'Swap drivers immediately using the Driver Shift tracker — never push through blurred vision or dehydration cramps.', gu: 'તરત ડ્રાઇવર બદલો — ચક્કર કે આંખોમાં થાક સાથે ડ્રાઇવ ન કરો.', hi: 'तुरंत ड्राइवर बदलें — चक्कर या थकान के साथ बिल्कुल ड्राइव न करें।' },
        { en: 'For highway dust in eye: flush gently with clean drinking water/saline drops; do NOT rub the eye.', gu: 'આંખમાં ધૂળ પડે તો ચોખ્ખા પાણીથી હળવેથી ધોવો; આંખ ચોળશો નહીં.', hi: 'आँख में धूल जाने पर साफ़ पानी से धीरे धोएँ; आँख मसलें नहीं।' },
      ],
    },
  },
  mild: {
    severity: 'mild',
    title: {
      en: 'Green · Mild Issue & Pharmacy Stop',
      gu: 'લીલો · સામાન્ય તકલીફ અને ફર્સ્ટ-એઇડ / દવા',
      hi: 'हरा · हल्की समस्या व फ़र्स्ट-एड / मेडिकल',
    },
    subtitle: {
      en: 'Manageable inside the car with rest, hydration, first-aid kit, or a quick medical store stop',
      gu: 'કારમાં આરામ, પાણી-ORS, ફર્સ્ટ-એઇડ કિટ કે નજીકના મેડિકલ સ્ટોરથી ઠીક થઈ શકે',
      hi: 'आराम, ORS, फ़र्स्ट-एड किट या पास के मेडिकल स्टोर से संभाली जा सकने वाली स्थिति',
    },
    targetTimeframe: {
      en: '15-min rest break + Car First-Aid Kit or Town Pharmacy pickup',
      gu: '૧૫ મિનિટનો બ્રેક + કાર ફર્સ્ટ-એઇડ કિટ અથવા મેડિકલ સ્ટોર મુલાકાત',
      hi: '15 मिनट का ब्रेक + कार फ़र्स्ट-एड किट या नज़दीकी मेडिकल स्टोर',
    },
    recommendedTargetLabel: {
      en: 'Car First-Aid Kit + Next Town Pharmacy (Bhuj, Mandvi, Nakhatrana, Samakhiali, Rapar)',
      gu: 'કાર ફર્સ્ટ-એઇડ કિટ + આગામી શહેરનો મેડિકલ સ્ટોર',
      hi: 'कार फ़र्स्ट-एड किट + अगले कस्बे का मेडिकल स्टोर',
    },
    avoidNote: {
      en: 'Monitor for 1–2 hours — switch to Amber/Urgent immediately if vomiting persists, fever rises, or elders feel faint.',
      gu: '૧–૨ કલાક ધ્યાન રાખો — જો ઊલટી ચાલુ રહે, તાવ વધે કે વડીલોને ચક્કર આવે તો તરત પીળો (Urgent) વિકલ્પ પસંદ કરો.',
      hi: '1–2 घंटे निगरानी रखें — उल्टी न रुके, बुखार बढ़े या चक्कर आएँ तो तुरंत पीला (Urgent) स्तर चुनें।',
    },
    signsByGroup: {
      all: [
        { en: 'Car motion sickness on Kalo Dungar curves, mild acidity, or sun headache', gu: 'કાળો ડુંગરના વળાંક પર ઉબકા, સામાન્ય એસિડિટી કે તડકાથી માથું દુખવું', hi: 'कालो डूंगर मोड़ पर मितली, हल्की एसिडिटी या धूप से सिरदर्द' },
        { en: 'Dry Rann salt-dust throat irritation, minor scrape, or tired calf muscles', gu: 'રણની ધૂળથી ગળામાં ખરાશ, નાનો ઉઝરડો કે પગ દુખવા', hi: 'रण की धूल से गले में खराश, मामूली खरोंच या पैरों में थकान' },
      ],
      toddler: [
        { en: 'Cranky from bumpy roads, mild nasal dryness, or slight car sickness', gu: 'ખરાબ રસ્તાથી ચીડિયાપણું, નાક સુકાઈ જવું કે મુસાફરીમાં ઉબકા', hi: 'ख़राब सड़क से चिड़चिड़ापन, नाक सूखना या हल्की मितली' },
      ],
      elders: [
        { en: 'Mild joint stiffness after sitting, dry cough from evening Rann chill, or mild acidity', gu: 'લાંબુ બેસવાથી સાંધા જકડાવા, સાંજની ઠંડીથી સૂકી ઉધરસ કે એસિડિટી', hi: 'लंबे सफ़र से जोड़ों में जकड़न, शाम की ठंड से सूखी खांसी या एसिडिटी' },
      ],
      driver: [
        { en: 'Sun glare headache, stiff shoulders, or dry eyes from highway wind', gu: 'તડકાના ચમકારાથી માથાનો દુખાવો કે ખભા જકડાવા', hi: 'धूप की चमक से सिरदर्द या कंधों में जकड़न' },
      ],
    },
    stepsByGroup: {
      all: [
        { en: 'Take a 15-min Chai & Stretch break (use Elder Comfort nudge if cabin needs fresh air).', gu: '૧૫ મિનિટનો ચા-નાસ્તા અને સ્ટ્રેચ બ્રેક લો; ખુલ્લી હવામાં થોડું ચાલો.', hi: '15 मिनट का चाय व स्ट्रेच ब्रेक लें; ताज़ी हवा में थोड़ा टहलें।' },
        { en: 'For motion sickness: seat the person in front/middle looking forward at the horizon, crack windows slightly, pause phone screens.', gu: 'ઉબકા આવે તો આગળ/વચ્ચેની સીટ પર દૂર રસ્તા સામે જોવડાવો, થોડી બારી ખોલો, ફોન સ્ક્રીન બંધ રાખો.', hi: 'मितली होने पर आगे की ओर देखने को कहें, थोड़ी खिड़की खोलें और फ़ोन स्क्रीन बंद रखें।' },
        { en: 'For minor scrapes: clean with bottled water + antiseptic wipe from glovebox kit and cover with clean bandage.', gu: 'નાના ઉઝરડા પર બોટલના પાણી અને એન્ટિસેપ્ટિકથી સાફ કરી બેન્ડેજ લગાવો.', hi: 'हल्की खरोंच को बोतल के पानी और एंटीसेप्टिक वाइप से साफ़ कर पट्टी लगाएँ।' },
      ],
      toddler: [
        { en: 'Use saline nasal drops for dry desert air, dress in warm cotton layer before dusk, and offer familiar light khakhra/banana.', gu: 'રણની સૂકી હવા માટે સેલાઇન નાકના ટીપાં વાપરો અને સાંજ પહેલાં ગરમ કપડાં પહેરાવો.', hi: 'सूखी हवा के लिए सलाइन नेज़ल ड्रॉप्स इस्तेमाल करें और शाम से पहले गर्म कपड़े पहनाएँ।' },
      ],
      elders: [
        { en: '5-minute gentle leg walk outside the car every 90 minutes to prevent ankle swelling, plus warm water / ajwain or ginger tea.', gu: 'દર ૯૦ મિનિટે ૫ મિનિટ હળવું ચાલો જેથી પગમાં સોજો ન આવે અને ગરમ પાણી કે આદુવાળી ચા પીવો.', hi: 'हर 90 मिनट में 5 मिनट टहलें ताकि पैरों में सूजन न आए और गुनगुना पानी/अदरक चाय लें।' },
      ],
      driver: [
        { en: 'Wear UV sunglasses, wash face with cool water at next halt, and use neck pillow/back stretch before next leg.', gu: 'તડકામાં સનગ્લાસ પહેરો, આગામી સ્ટોપ પર ઠંડા પાણીથી મોં ધોઈ સ્ટ્રેચ કરો.', hi: 'धूप में सनग्लास पहनें, अगले पड़ाव पर ठंडे पानी से मुँह धोकर स्ट्रेच करें।' },
      ],
    },
  },
};

export const CAR_FIRST_AID_KIT_ITEMS: LocalizedText[] = [
  { en: 'ORS packets & bottled water', gu: 'ORS પેકેટ અને પાણીની બોટલ', hi: 'ORS पैकेट और पानी की बोतल' },
  { en: 'Digital thermometer + toddler Paracetamol drops', gu: 'થર્મોમીટર + બાળકના તાવના ડ્રોપ્સ', hi: 'थर्मामीटर + बच्चे की बुखार की दवा' },
  { en: 'Elder BP / Diabetes / regular meds + glucose powder', gu: 'વડીલોની BP/સુગર દવા + ગ્લુકોઝ પાવડર', hi: 'बड़ों की BP/शुगर दवा + ग्लूकोज़ पाउडर' },
  { en: 'Antiseptic wipes, gauze pads & adhesive bandages', gu: 'એન્ટિસેપ્ટિક વાઇપ્સ, પાટા અને બેન્ડેજ', hi: 'एंटीसेप्टिक वाइप्स, गॉज़ व बैंडेज' },
  { en: 'Saline nasal drops + Volini/pain relief gel', gu: 'સેલાઇન નાકના ટીપાં + દુખાવાની જેલ', hi: 'सलाइन नेज़ल ड्रॉप्स + दर्द निवारक जेल' },
  { en: 'Printed/saved IDs + doctor-prescribed nausea syrup', gu: 'ઓળખપત્ર + ઉબકા/ઉલટીની દવા', hi: 'पहचान पत्र + मितली/उल्टी की दवा' },
];
