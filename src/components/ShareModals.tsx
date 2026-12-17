import type { ReactNode } from 'react';
import { Check, Copy, Download, ExternalLink, Map as MapIcon, Navigation, Share2, X } from 'lucide-react';
import { OSM_OFFLINE_AREA_URL, buildFullJourneyOsmUrl, tr } from '../data/tripData';
import { getShareableGrandparentsUrl, isDevPreviewHost } from '../utils/shareUrl';
import type { Lang } from '../types/trip';

interface ModalShellProps {
  lang: Lang;
  ariaLabel: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  iconClassName: string;
  onClose: () => void;
  children: ReactNode;
}

function ModalDialogShell({
  lang,
  ariaLabel,
  title,
  subtitle,
  icon,
  iconClassName,
  onClose,
  children,
}: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#FAF8F4] dark:bg-[#1B1815] border border-[#E4DBCB] dark:border-[#3A332B] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white dark:bg-[#231F1B] px-6 py-4 border-b border-[#E4DBCB] dark:border-[#302A24] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconClassName}`}>
              {icon}
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D1A17] dark:text-[#F4EFE6] leading-tight">
                {title}
              </h3>
              <p className="text-xs text-[#665E54] dark:text-[#A89E90]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Close', 'બંધ કરો', 'बंद करें')}
            className="p-1.5 rounded-lg text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

interface OfflineMapModalProps {
  lang: Lang;
  onClose: () => void;
}

export function OfflineMapModal({ lang, onClose }: OfflineMapModalProps) {
  return (
    <ModalDialogShell
      lang={lang}
      ariaLabel={tr(
        lang,
        'Free Offline Map Guide (OpenStreetMap)',
        'મફત ઓફલાઇન મેપ ગાઇડ (OpenStreetMap)',
        'मुफ़्त ऑफ़लाइन मैप गाइड (OpenStreetMap)',
      )}
      title={tr(
        lang,
        '100% Free Offline Maps for Kutch',
        'કચ્છ માટે ૧૦૦% મફત ઓફલાઇન મેપ',
        'कच्छ के लिए 100% मुफ़्त ऑफ़लाइन मैप',
      )}
      subtitle={tr(
        lang,
        'Ahmedabad ↔ Bhuj ↔ Koteshwar ↔ Mandvi ↔ White Rann ↔ Dholavira',
        'અમદાવાદ ↔ ભુજ ↔ કોટેશ્વર ↔ માંડવી ↔ સફેદ રણ ↔ ધોળાવીરા',
        'अहमदाबाद ↔ भुज ↔ कोटेश्वर ↔ मांडवी ↔ सफ़ेद रण ↔ धोलावीरा',
      )}
      icon={<Download className="w-4 h-4" />}
      iconClassName="bg-[#EAF2EE] dark:bg-[#162921] text-[#2E634D] dark:text-[#6EC29E]"
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="rounded-xl bg-white dark:bg-[#231F1B] border border-[#E4DBCB] dark:border-[#302A24] p-4 space-y-3 text-xs sm:text-sm text-[#3E3832] dark:text-[#D5CCC0]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#847A6D] dark:text-[#9A9083]">
            {tr(
              lang,
              'How to Keep Kutch Maps Offline (Zero Cost)',
              'કચ્છના મેપ્સ ઓફલાઇન કેવી રીતે રાખવા (સંપૂર્ણ મફત)',
              'कच्छ मैप्स ऑफ़लाइन कैसे रखें (बिल्कुल मुफ़्त)',
            )}
          </p>
          <ol className="space-y-2.5 list-decimal list-inside">
            <li>
              {lang === 'gu' ? (
                <>
                  આ એપમાં પહેલેથી જ <strong>તમામ ૫૮ કચ્છ અને CNG સ્થળોના GPS કોઓર્ડિનેટ્સ</strong> ઓફલાઇન સેવ છે—ઇન્ટરનેટ વગર પણ સીધો અંદાજિત રૂટ બતાવે છે.
                </>
              ) : lang === 'hi' ? (
                <>
                  इस ऐप में <strong>सभी 58 कच्छ व CNG स्थानों के GPS निर्देशांक</strong> पहले से ऑफ़लाइन सेव हैं—बिना इंटरनेट के भी मार्ग दिखता है।
                </>
              ) : (
                <>
                  All <strong>58 Kutch stops, temples &amp; CNG hubs</strong> have built-in coordinates right inside this app—including offline route fallback near White Rann &amp; Dholavira.
                </>
              )}
            </li>
            <li>
              {lang === 'gu' ? (
                <>
                  ફોનમાં સંપૂર્ણ ઓફલાઇન ટર્ન-બાય-ટર્ન માટે મફત <strong>Organic Maps</strong> અથવા <strong>OsmAnd</strong> એપ ઇન્સ્ટોલ કરીને <strong>Gujarat, India</strong> મેપ ડાઉનલોડ કરો.
                </>
              ) : lang === 'hi' ? (
                <>
                  फ़ोन में पूर्ण ऑफ़लाइन नेविगेशन के लिए मुफ़्त <strong>Organic Maps</strong> या <strong>OsmAnd</strong> ऐप इंस्टॉल करें और <strong>Gujarat, India</strong> मैप डाउनलोड करें।
                </>
              ) : (
                <>
                  For full phone-wide offline turn-by-turn maps, install free open-source <strong>Organic Maps</strong> or <strong>OsmAnd</strong> and download <strong>Gujarat, India</strong> (~180 MB on Wi-Fi).
                </>
              )}
            </li>
            <li>
              {lang === 'gu' ? (
                <>
                  નીચે આપેલ <strong>OpenStreetMap</strong> લિંકથી કચ્છ–અમદાવાદ કોરિડોર અને દરેક સ્ટોપના પિન તરત ખોલી શકો છો.
                </>
              ) : lang === 'hi' ? (
                <>
                  नीचे दिए <strong>OpenStreetMap</strong> लिंक से कच्छ–अहमदाबाद कॉरिडोर और सभी पड़ाव सीधे खोल सकते हैं।
                </>
              ) : (
                <>
                  You can also open the full <strong>OpenStreetMap</strong> Kutch corridor or jump straight into our live in-app navigator anytime.
                </>
              )}
            </li>
          </ol>
        </div>

        <div className="flex flex-col gap-2.5">
          <a
            href={OSM_OFFLINE_AREA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#24503E] transition-colors"
          >
            <MapIcon className="w-4 h-4" />
            <span>
              {tr(
                lang,
                'Open Kutch & Gujarat Area in OpenStreetMap',
                'OpenStreetMap માં કચ્છ–ગુજરાત વિસ્તાર ખોલો',
                'OpenStreetMap में कच्छ–गुजरात क्षेत्र खोलें',
              )}
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <a
            href={buildFullJourneyOsmUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors"
          >
            <Navigation className="w-4 h-4" />
            <span>
              {tr(
                lang,
                'Open Ahmedabad ↔ Bhuj Route in OpenStreetMap',
                'OpenStreetMap માં અમદાવાદ ↔ ભુજ રૂટ ખોલો',
                'OpenStreetMap में अहमदाबाद ↔ भुज रूट खोलें',
              )}
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>
        </div>
      </div>
    </ModalDialogShell>
  );
}

interface ShareGrandparentsModalProps {
  lang: Lang;
  copiedGrandparentsLink: boolean;
  onClose: () => void;
  onOpenGrandparentsNow: () => void;
  onDownloadOfflineHtml: () => void;
  onCopyLink: () => void;
}

export function ShareGrandparentsModal({
  lang,
  copiedGrandparentsLink,
  onClose,
  onOpenGrandparentsNow,
  onDownloadOfflineHtml,
  onCopyLink,
}: ShareGrandparentsModalProps) {
  return (
    <ModalDialogShell
      lang={lang}
      ariaLabel={tr(
        lang,
        'Share Grandparents View',
        'વડીલો માટે સરળ વ્યૂ શેર કરો',
        'बड़ों के लिए सरल व्यू शेयर करें',
      )}
      title={tr(
        lang,
        'Share Grandparents View',
        'વડીલો માટે સરળ વ્યૂ શેર કરો',
        'बड़ों के लिए सरल व्यू शेयर करें',
      )}
      subtitle={tr(
        lang,
        'Large-font, distraction-free schedule for Nani & Nanaji',
        'નાની-નાના માટે મોટા અક્ષરે સરળ અને સ્પષ્ટ કાર્યક્રમ',
        'नाना-नानी के लिए बड़े अक्षरों वाला आसान कार्यक्रम',
      )}
      icon={<Share2 className="w-4 h-4" />}
      iconClassName="bg-[#FDF4E2] dark:bg-[#2B2112] text-[#C4452B] dark:text-[#F07C62]"
      onClose={onClose}
    >
      <div className="space-y-4">
        {isDevPreviewHost() && (
          <div className="rounded-xl border border-[#ECD5AC] dark:border-[#4D3B1D] bg-[#FDF5E7] dark:bg-[#2B2112] px-4 py-3 text-xs text-[#7D470C] dark:text-[#F4C983] leading-relaxed">
            <strong>
              {tr(
                lang,
                'Best way for family phones:',
                'પરિવારના ફોન માટે શ્રેષ્ઠ રીત:',
                'परिवार के फ़ोन के लिए आसान तरीका:',
              )}
            </strong>{' '}
            {tr(
              lang,
              'This private draft link is tied to your current sign-in. For Nani & Nanaji’s phone, tap “Download Offline HTML Guide” below and send that file on WhatsApp—it opens in one tap with large text and works without internet across Kutch!',
              'આ ખાનગી ડ્રાફ્ટ લિંક ફક્ત તમારા હાલના લૉગિન પૂરતી છે. નાની-નાનાજીના ફોન માટે નીચે “ઓફલાઇન HTML ગાઇડ ડાઉનલોડ કરો” પર ટૅપ કરી વ્હોટ્સએપ પર ફાઇલ મોકલો—તે કોઈપણ ફોનમાં ઇન્ટરનેટ વગર સીધી ખૂલશે!',
              'यह निजी ड्राफ़्ट लिंक केवल आपके वर्तमान लॉगिन के लिए है। नाना-नानी के फ़ोन के लिए नीचे “ऑफ़लाइन HTML गाइड डाउनलोड करें” दबाकर व्हाट्सऐप पर फ़ाइल भेजें—यह बिना इंटरनेट किसी भी फ़ोन में तुरंत खुल जाएगी!',
            )}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onOpenGrandparentsNow}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>
              {tr(lang, 'Open Grandparents View Now', 'અહીં જ સરળ વ્યૂ ખોલો', 'यहीं सरल व्यू खोलें')}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadOfflineHtml}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E634D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#24503E] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {tr(
                lang,
                'Download Offline HTML Guide (Send on WhatsApp)',
                'ઓફલાઇન HTML ગાઇડ ડાઉનલોડ કરો (WhatsApp માટે)',
                'ऑफ़लाइन HTML गाइड डाउनलोड करें (WhatsApp के लिए)',
              )}
            </span>
          </button>

          <div className="rounded-xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#231F1B] p-3 space-y-2">
            <div className="text-[11px] font-mono-num text-[#665E54] dark:text-[#A89E90] break-all">
              {getShareableGrandparentsUrl()}
            </div>
            <button
              type="button"
              onClick={onCopyLink}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#D8CDB9] dark:border-[#3D352E] bg-[#FAF8F4] dark:bg-[#1B1815] text-[#1D3557] dark:text-[#88B4EB] text-xs font-semibold hover:bg-[#EFEAE0] dark:hover:bg-[#2C2722] transition-colors cursor-pointer"
            >
              {copiedGrandparentsLink ? (
                <Check className="w-3.5 h-3.5 text-[#2E634D] dark:text-[#6EC29E]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedGrandparentsLink
                  ? tr(lang, 'Shared Link Copied!', 'શેર લિંક કોપી થઈ!', 'शेयर लिंक कॉपी हुआ!')
                  : tr(
                      lang,
                      'Copy Family Web Link',
                      'ફેમિલી વેબ લિંક કોપી કરો',
                      'फ़ैमिली वेब लिंक कॉपी करें',
                    )}
              </span>
            </button>
          </div>
        </div>
      </div>
    </ModalDialogShell>
  );
}
