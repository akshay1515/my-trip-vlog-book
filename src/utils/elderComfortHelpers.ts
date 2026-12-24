import { tr } from '../data/tripData';
import type { ElderComfortNudge, ElderNudgeKind, Lang } from '../types/trip';

export function getElderNudgeTitle(kind: ElderNudgeKind, lang: Lang): string {
  switch (kind) {
    case 'tea_rest':
      return tr(lang, 'Tea & Rest Stop', 'ચા અને આરામ બ્રેક', 'चाय और आराम ब्रेक');
    case 'washroom':
      return tr(lang, 'Washroom Break Soon', 'વોશરૂમ માટે રોકાણ', 'वॉशरूम के लिए रोकें');
    case 'water_stretch':
      return tr(lang, 'Water & Leg Stretch', 'પાણી અને પગ સીધા કરવા', 'पानी और स्ट्रेच ब्रेक');
    case 'slow_down':
      return tr(lang, 'Gentle Speed / Smooth Drive', 'ધીમે અને આરામથી ડ્રાઇવ', 'धीमी व आरामदायक ड्राइव');
    case 'all_good':
      return tr(lang, 'Feeling Comfortable · All Good', 'બધું બરાબર અને આરામદાયક છે', 'सब ठीक व आरामदायक है');
  }
}

export function getElderSenderLabel(
  role: ElderComfortNudge['senderRole'],
  customLabel: string | undefined,
  lang: Lang,
): string {
  if (customLabel?.trim()) return customLabel.trim();
  switch (role) {
    case 'nana_nani':
      return tr(lang, 'Nana & Nani', 'નાના-નાની', 'नाना-नानी');
    case 'dada_dadi':
      return tr(lang, 'Dada & Dadi', 'દાદા-દાદી', 'दादा-दादी');
    case 'fil':
      return tr(lang, 'Papa (FIL)', 'પપ્પા', 'पापाजी');
    case 'mil':
      return tr(lang, 'Mummy (MIL)', 'મમ્મી', 'मम्मीजी');
    default:
      return tr(lang, 'Elders Cabin', 'વડીલો તરફથી', 'बड़ों की ओर से');
  }
}

export function formatNudgeClock(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}
