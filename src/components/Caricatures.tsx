import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Coffee, Disc, Heart, Sparkles } from 'lucide-react';
import { CARICATURE_IMAGES, tr } from '../data/tripData';
import type { CrewRoleId, Lang, LocalizedText } from '../types/trip';

interface CaricatureProps {
  role: CrewRoleId;
  lang?: Lang;
  size?: number;
  animate?: boolean;
  variant?: 'avatar' | 'sticker';
  showCornerBadge?: boolean;
  tilt?: number;
  className?: string;
}

const ROLE_THEME: Record<
  CrewRoleId,
  { border: string; bg: string; badgeBg: string; label: LocalizedText }
> = {
  me: {
    border: '#1D3557',
    bg: '#EAEFF5',
    badgeBg: '#1D3557',
    label: {
      en: 'Driver 1 (Me) family portrait',
      gu: 'મુખ્ય ડ્રાઇવર (હું) પરિવાર ચિત્ર',
      hi: 'मुख्य ड्राइवर (मैं) परिवार चित्र',
    },
  },
  wife: {
    border: '#C4452B',
    bg: '#FBECE8',
    badgeBg: '#C4452B',
    label: {
      en: 'Wife family portrait',
      gu: 'મારી પત્ની પરિવાર ચિત્ર',
      hi: 'मेरी पत्नी परिवार चित्र',
    },
  },
  toddler: {
    border: '#C97D20',
    bg: '#FDF3DF',
    badgeBg: '#C97D20',
    label: {
      en: 'Little Star family portrait',
      gu: 'નાના સિતારાનું પરિવાર ચિત્ર',
      hi: 'नन्हा सितारा परिवार चित्र',
    },
  },
  fil: {
    border: '#2E634D',
    bg: '#EAF2EE',
    badgeBg: '#2E634D',
    label: {
      en: 'Father-in-law (Driver 2) family portrait',
      gu: 'પપ્પા (સસરાજી) પરિવાર ચિત્ર',
      hi: 'पापा (ससुरजी) परिवार चित्र',
    },
  },
  mil: {
    border: '#7C4D3B',
    bg: '#F4EDE8',
    badgeBg: '#7C4D3B',
    label: {
      en: 'Mother-in-law family portrait',
      gu: 'મમ્મી (સાસુમા) પરિવાર ચિત્ર',
      hi: 'मम्मी (सासुमाँ) परिवार चित्र',
    },
  },
};

function RoleCornerIcon({ role }: { role: CrewRoleId }) {
  const cls = 'w-3 h-3 text-[#FAF8F4]';
  if (role === 'me') return <Disc className={cls} />;
  if (role === 'wife') return <Camera className={cls} />;
  if (role === 'toddler') return <Sparkles className={cls} />;
  if (role === 'fil') return <Coffee className={cls} />;
  return <Heart className={cls} />;
}

export function CaricatureAvatar({
  role,
  lang = 'en',
  size = 84,
  animate = true,
  variant = 'avatar',
  showCornerBadge = false,
  tilt = 0,
  className = '',
}: CaricatureProps) {
  const [imgError, setImgError] = useState(false);
  const isToddler = role === 'toddler';
  const isSticker = variant === 'sticker';
  const theme = ROLE_THEME[role];
  const roleLabel = tr(lang, theme.label.en, theme.label.gu, theme.label.hi ?? theme.label.en);
  const imgSrc = CARICATURE_IMAGES[role];

  useEffect(() => {
    setImgError(false);
  }, [imgSrc]);

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      initial={tilt !== 0 ? { rotate: tilt } : undefined}
      animate={
        animate && isToddler
          ? { y: [0, -4.5, 0], rotate: [tilt, tilt - 2.5, tilt + 2.5, tilt] }
          : tilt !== 0
            ? { rotate: tilt }
            : undefined
      }
      transition={
        animate && isToddler
          ? { duration: 2.3, repeat: Infinity, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 320, damping: 22 }
      }
      whileHover={
        animate
          ? {
              scale: 1.09,
              rotate: isToddler ? 4 : tilt === 0 ? -3 : 0,
              transition: { type: 'spring', stiffness: 380, damping: 18 },
            }
          : undefined
      }
    >
      <div
        className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center ${
          isSticker ? 'shadow-[0_6px_16px_rgba(29,26,23,0.14)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)] ring-[3.5px] ring-white dark:ring-[#2A241E]' : ''
        }`}
        style={{
          backgroundColor: theme.bg,
          border: `${isSticker ? 2.5 : size >= 56 ? 2.5 : 1.5}px solid ${theme.border}`,
        }}
      >
        {!imgError && imgSrc ? (
          <img
            key={imgSrc}
            src={imgSrc}
            alt={roleLabel}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-top select-none"
          />
        ) : (
          <svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={roleLabel}
          >
            {role === 'me' && (
              <>
                <circle cx="50" cy="50" r="46" fill="#EAEFF5" stroke="#1D3557" strokeWidth="2" />
            {/* Shoulders & casual collared road-trip shirt */}
            <path d="M22 90 C24 72 35 66 50 66 C65 66 76 72 78 90 Z" fill="#1D3557" />
            <path d="M41 66 L50 77 L59 66" fill="#FAF8F4" />
            {/* Neck & Head */}
            <rect x="44" y="57" width="12" height="11" rx="4" fill="#E3B087" />
            <circle cx="30" cy="46" r="4.5" fill="#E3B087" />
            <circle cx="70" cy="46" r="4.5" fill="#E3B087" />
            <ellipse cx="50" cy="44" rx="19" ry="21" fill="#EBC09A" stroke="#2D231C" strokeWidth="1.6" />
            {/* Styled hair */}
            <path d="M31 41 C30 24 41 19 53 20 C65 21 71 29 69 42 C66 34 60 31 50 31 C40 31 35 35 31 41 Z" fill="#231D1A" />
            {/* Aviator sunglasses */}
            <rect x="35" y="38" width="13" height="8" rx="3.5" fill="#1D3557" stroke="#1D1A17" strokeWidth="1.5" />
            <rect x="52" y="38" width="13" height="8" rx="3.5" fill="#1D3557" stroke="#1D1A17" strokeWidth="1.5" />
            <line x1="48" y1="41" x2="52" y2="41" stroke="#1D1A17" strokeWidth="1.8" />
            <line x1="37" y1="40.5" x2="41" y2="40.5" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="54" y1="40.5" x2="58" y2="40.5" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" />
            {/* Light stubble & confident grin */}
            <path d="M42 53 Q50 59 58 53" stroke="#2D231C" strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* Mini steering wheel badge */}
            <circle cx="78" cy="76" r="11" fill="#FAF8F4" stroke="#1D3557" strokeWidth="2" />
            <circle cx="78" cy="76" r="6.5" stroke="#1D3557" strokeWidth="1.8" />
            <line x1="72" y1="76" x2="84" y2="76" stroke="#1D3557" strokeWidth="1.6" />
            <line x1="78" y1="76" x2="78" y2="82.5" stroke="#1D3557" strokeWidth="1.6" />
          </>
        )}

        {role === 'fil' && (
          <>
            <circle cx="50" cy="50" r="46" fill="#EAF2EE" stroke="#2E634D" strokeWidth="2" />
            {/* Classic safari/linen shirt */}
            <path d="M21 90 C23 72 35 66 50 66 C65 66 77 72 79 90 Z" fill="#2E634D" />
            <path d="M43 66 L50 76 L57 66" fill="#F2ECE1" />
            <rect x="44" y="57" width="12" height="11" rx="4" fill="#DCAA82" />
            <circle cx="30" cy="46" r="4.5" fill="#DCAA82" />
            <circle cx="70" cy="46" r="4.5" fill="#DCAA82" />
            <ellipse cx="50" cy="45" rx="19" ry="20" fill="#E6BA95" stroke="#2D231C" strokeWidth="1.6" />
            {/* Silver-gray distinguished hair + travel cap */}
            <path d="M31 37 C32 23 42 19 50 19 C58 19 68 23 69 37 Z" fill="#C97D20" stroke="#2D231C" strokeWidth="1.5" />
            <path d="M28 35 Q50 28 74 35" stroke="#9A5C12" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M31 39 C31 44 33 46 33 46" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            <path d="M69 39 C69 44 67 46 67 46" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            {/* Warm reading glasses */}
            <circle cx="42" cy="44" r="5.5" fill="#FFFFFF" fillOpacity="0.55" stroke="#2D231C" strokeWidth="1.5" />
            <circle cx="58" cy="44" r="5.5" fill="#FFFFFF" fillOpacity="0.55" stroke="#2D231C" strokeWidth="1.5" />
            <line x1="47.5" y1="44" x2="52.5" y2="44" stroke="#2D231C" strokeWidth="1.5" />
            <circle cx="42" cy="44" r="1.7" fill="#1D1A17" />
            <circle cx="58" cy="44" r="1.7" fill="#1D1A17" />
            {/* Friendly silver mustache & warm smile */}
            <path d="M41 53 Q50 49 59 53" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
            <path d="M45 56 Q50 60 55 56" stroke="#2D231C" strokeWidth="1.6" strokeLinecap="round" />
            {/* Chai cup badge */}
            <circle cx="78" cy="76" r="11" fill="#FAF8F4" stroke="#2E634D" strokeWidth="2" />
            <rect x="73" y="73" width="8.5" height="7" rx="1.8" fill="#C97D20" />
            <path d="M81.5 74.5 C84 74.5 84 78.5 81.5 78.5" stroke="#C97D20" strokeWidth="1.6" />
          </>
        )}

        {role === 'wife' && (
          <>
            <circle cx="50" cy="50" r="46" fill="#FBECE8" stroke="#C4452B" strokeWidth="2" />
            {/* Back hair */}
            <path d="M26 48 C25 25 36 17 50 17 C64 17 75 25 74 48 L72 68 L28 68 Z" fill="#261C18" />
            {/* Bandhani / Kutchi kurta & dupatta */}
            <path d="M22 90 C24 72 35 66 50 66 C65 66 76 72 78 90 Z" fill="#C4452B" />
            <path d="M32 68 C42 78 58 78 68 68" stroke="#F2B705" strokeWidth="3" strokeDasharray="3 3" strokeLinecap="round" />
            <rect x="44.5" y="57" width="11" height="10" rx="4" fill="#EAC19D" />
            <ellipse cx="50" cy="45" rx="17.5" ry="19.5" fill="#F1CAA6" stroke="#2D231C" strokeWidth="1.5" />
            {/* Side-parted hair front */}
            <path d="M32 42 C34 28 45 25 56 26 C64 27 68 35 68 42 C63 34 55 32 47 32 C39 33 35 37 32 42 Z" fill="#261C18" />
            {/* Cute Kutchi bindi */}
            <circle cx="50" cy="37.5" r="1.7" fill="#C4452B" />
            {/* Bright smiling eyes */}
            <circle cx="43" cy="44" r="2" fill="#1D1A17" />
            <circle cx="57" cy="44" r="2" fill="#1D1A17" />
            <circle cx="38" cy="49" r="2.8" fill="#F29B88" fillOpacity="0.45" />
            <circle cx="62" cy="49" r="2.8" fill="#F29B88" fillOpacity="0.45" />
            {/* Jhumka earrings */}
            <circle cx="31.5" cy="51" r="2.6" fill="#D9822B" />
            <circle cx="68.5" cy="51" r="2.6" fill="#D9822B" />
            <path d="M43 53 Q50 59 57 53" stroke="#2D231C" strokeWidth="1.9" strokeLinecap="round" />
            {/* Camera badge */}
            <circle cx="78" cy="76" r="11" fill="#FAF8F4" stroke="#C4452B" strokeWidth="2" />
            <rect x="72.5" y="72.5" width="11" height="7.5" rx="1.8" fill="#C4452B" />
            <circle cx="78" cy="76.2" r="2.1" fill="#FAF8F4" />
          </>
        )}

        {role === 'toddler' && (
          <>
            <circle cx="50" cy="50" r="46" fill="#FDF3DF" stroke="#C97D20" strokeWidth="2" />
            {/* Playful mini superhero cape */}
            <path d="M24 89 L32 67 L68 67 L76 89 Z" fill="#C4452B" />
            {/* Mustard graphic tee */}
            <path d="M29 90 C31 74 39 69 50 69 C61 69 69 74 71 90 Z" fill="#C97D20" />
            {/* Star emblem */}
            <polygon points="50,74 52,79 57,79 53,82 54.5,87 50,84 45.5,87 47,82 43,79 48,79" fill="#FAF8F4" />
            {/* Big adorable toddler head */}
            <circle cx="31" cy="48" r="4.5" fill="#F3CCA8" />
            <circle cx="69" cy="48" r="4.5" fill="#F3CCA8" />
            <circle cx="50" cy="47" r="20" fill="#F5D3B3" stroke="#2D231C" strokeWidth="1.6" />
            {/* Bouncy curly hair tufts */}
            <path d="M31 41 C31 27 42 22 50 23 C59 22 69 27 69 41 C65 34 59 32 50 32 C41 32 35 34 31 41 Z" fill="#2A201A" />
            <path d="M46 24 C45 17 53 15 55 21" stroke="#2A201A" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M53 24 C56 18 62 19 60 25" stroke="#2A201A" strokeWidth="2.6" strokeLinecap="round" />
            {/* Big sparkly excited eyes */}
            <circle cx="42" cy="46" r="3" fill="#1D1A17" />
            <circle cx="43" cy="45" r="1" fill="#FFFFFF" />
            <circle cx="58" cy="46" r="3" fill="#1D1A17" />
            <circle cx="59" cy="45" r="1" fill="#FFFFFF" />
            {/* Rosy cheeks */}
            <circle cx="36" cy="52" r="3.4" fill="#F28482" fillOpacity="0.5" />
            <circle cx="64" cy="52" r="3.4" fill="#F28482" fillOpacity="0.5" />
            {/* Big open giggling smile */}
            <path d="M42 54 Q50 63 58 54 Z" fill="#C4452B" stroke="#2D231C" strokeWidth="1.4" />
            {/* Energy lightning badge */}
            <circle cx="78" cy="76" r="11" fill="#FAF8F4" stroke="#C97D20" strokeWidth="2" />
            <path d="M79 69 L74 76.5 H78 L77 83 L82 75.5 H78 Z" fill="#C97D20" />
          </>
        )}

        {role === 'mil' && (
          <>
            <circle cx="50" cy="50" r="46" fill="#F4EDE8" stroke="#7C4D3B" strokeWidth="2" />
            {/* Neat low hair bun */}
            <circle cx="50" cy="21" r="8" fill="#4B4643" stroke="#2D231C" strokeWidth="1.3" />
            {/* Warm Kutchi shawl & traditional saree */}
            <path d="M21 90 C23 71 35 65 50 65 C65 65 77 71 79 90 Z" fill="#7C4D3B" />
            <path d="M29 69 L65 89" stroke="#EAB308" strokeWidth="2.5" strokeDasharray="3 2" />
            <rect x="44.5" y="57" width="11" height="10" rx="4" fill="#E3B690" />
            <ellipse cx="50" cy="45" rx="18" ry="19.5" fill="#EBC29F" stroke="#2D231C" strokeWidth="1.5" />
            {/* Hair with graceful silver streak */}
            <path d="M32 42 C32 27 42 23 50 23 C58 23 68 27 68 42 C63 34 56 32 50 32 C44 32 37 34 32 42 Z" fill="#4B4643" />
            <path d="M38 29 Q45 26 50 28" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            {/* Traditional bindi */}
            <circle cx="50" cy="37.5" r="2.1" fill="#C4452B" />
            {/* Kind smiling eyes & soft glasses */}
            <circle cx="42.5" cy="44.5" r="4.8" stroke="#574B45" strokeWidth="1.3" fill="#FFFFFF" fillOpacity="0.4" />
            <circle cx="57.5" cy="44.5" r="4.8" stroke="#574B45" strokeWidth="1.3" fill="#FFFFFF" fillOpacity="0.4" />
            <line x1="47.3" y1="44.5" x2="52.7" y2="44.5" stroke="#574B45" strokeWidth="1.3" />
            <circle cx="42.5" cy="44.5" r="1.7" fill="#1D1A17" />
            <circle cx="57.5" cy="44.5" r="1.7" fill="#1D1A17" />
            <path d="M43 53.5 Q50 58.5 57 53.5" stroke="#2D231C" strokeWidth="1.8" strokeLinecap="round" />
            {/* Temple diya / kalash badge */}
            <circle cx="78" cy="76" r="11" fill="#FAF8F4" stroke="#7C4D3B" strokeWidth="2" />
            <path d="M73 78 Q78 82.5 83 78 Z" fill="#C4452B" />
            <path d="M78 71 C76.5 74 76.5 76.5 78 77 C79.5 76.5 79.5 74 78 71 Z" fill="#D9822B" />
          </>
        )}
      </svg>
        )}
      </div>

      {showCornerBadge && size >= 44 && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-[#1B1815] shadow-xs"
          style={{ backgroundColor: theme.badgeBg }}
        >
          <RoleCornerIcon role={role} />
        </span>
      )}
    </motion.div>
  );
}

interface TataPunchProps {
  width?: number;
  isDriving?: boolean;
  facingLeft?: boolean;
  showRoad?: boolean;
  lang?: Lang;
}

export function TataPunchCaricature({
  width = 128,
  isDriving = false,
  facingLeft = false,
  showRoad = false,
  lang = 'en',
}: TataPunchProps) {
  const height = Math.round(width * 0.56);

  return (
    <motion.div
      className="inline-flex items-center justify-center"
      style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
      animate={isDriving ? { y: [0, -1.8, 0, -1.2, 0] } : undefined}
      transition={isDriving ? { duration: 0.45, repeat: Infinity, ease: 'easeInOut' } : undefined}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 160 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={tr(lang, 'Family road-trip car illustration', 'પરિવાર રોડ-ટ્રિપ કાર ચિત્ર', 'पारिवारिक रोड-ट्रिप कार चित्र')}
      >
        {/* Optional animated Kutch highway road dashes */}
        {showRoad && (
          <g>
            <line x1="6" y1="82" x2="154" y2="82" stroke="#D8CDB9" strokeWidth="2.2" strokeLinecap="round" />
            <motion.line
              x1="14"
              y1="86"
              x2="146"
              y2="86"
              stroke="#C97D20"
              strokeWidth="1.6"
              strokeDasharray="10 10"
              strokeLinecap="round"
              animate={isDriving ? { strokeDashoffset: [0, 20] } : undefined}
              transition={isDriving ? { duration: 0.65, repeat: Infinity, ease: 'linear' } : undefined}
            />
          </g>
        )}

        {/* Playful eco-CNG breeze puffs behind rear bumper when driving */}
        {isDriving && (
          <g>
            <motion.circle
              cx="14"
              cy="64"
              r="3.2"
              fill="#CBE0D4"
              animate={{ cx: [18, 7], opacity: [0.85, 0], r: [2.2, 4.6] }}
              transition={{ duration: 0.85, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.circle
              cx="10"
              cy="59"
              r="2.4"
              fill="#E5D3B3"
              animate={{ cx: [16, 4], opacity: [0.75, 0], r: [1.8, 3.8] }}
              transition={{ duration: 0.85, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
            />
          </g>
        )}

        {/* Ground shadow */}
        <ellipse cx="80" cy="81" rx="64" ry="5" fill="#1D1A17" fillOpacity="0.14" />

        {/* Roof luggage rack with soft duffel bags */}
        <rect x="44" y="16" width="52" height="4" rx="2" fill="#2D2A26" />
        <rect x="50" y="9" width="22" height="9" rx="4" fill="#C4452B" stroke="#1D1A17" strokeWidth="1.4" />
        <rect x="74" y="10" width="18" height="8" rx="3.5" fill="#C97D20" stroke="#1D1A17" strokeWidth="1.4" />

        {/* Main Tata Punch SUV Body (Warm White / Tropical Mist with Dark Roof) */}
        <path
          d="M22 65 L24 44 C25 39 30 37 35 37 L44 23 C46 20 50 19 55 19 L98 19 C104 19 109 22 114 29 L123 39 L137 42 C142 43 145 47 145 53 L145 65 C145 69 142 71 138 71 L28 71 C24 71 22 69 22 65 Z"
          fill="#FAF8F4"
          stroke="#1D3557"
          strokeWidth="2.2"
        />

        {/* Dual-Tone Dark Indigo Roof */}
        <path
          d="M44 23 C46 20 50 19 55 19 L98 19 C104 19 109 22 114 29 L118 35 L39 35 Z"
          fill="#1D3557"
        />

        {/* Cabin Windows with happy family silhouettes */}
        <path d="M47 24 H71 V38 H41 Z" fill="#D8E5F2" stroke="#1D3557" strokeWidth="1.5" />
        <path d="M75 24 H97 C101 24 105 26 108 31 L113 38 H75 Z" fill="#D8E5F2" stroke="#1D3557" strokeWidth="1.5" />
        {/* Tiny smiling silhouettes inside */}
        <circle cx="56" cy="33" r="3.4" fill="#E3B690" />
        <circle cx="65" cy="34.5" r="2.7" fill="#F5D3B3" />
        <circle cx="91" cy="33" r="3.6" fill="#EBC09A" />

        {/* Chunky SUV Lower Cladding & Wheel Arches */}
        <path d="M22 62 H145 V67 C145 70 142 71 138 71 H28 C24 71 22 69 22 66 Z" fill="#2A2724" />
        {/* Punch Split Eyebrow DRL & Headlamp */}
        <path d="M132 43 H142" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="135" y="49" width="8" height="6" rx="2" fill="#FEF08A" stroke="#1D1A17" strokeWidth="1.2" />
        {/* Tail lamp */}
        <rect x="23" y="44" width="5" height="9" rx="1.5" fill="#C4452B" />

        {/* iCNG Eco Badge on door */}
        <rect x="74" y="45" width="32" height="12" rx="3" fill="#EAF2EE" stroke="#2E634D" strokeWidth="1.2" />
        <text
          x="90"
          y="54"
          textAnchor="middle"
          fontSize="7.5"
          fontWeight="700"
          fill="#2E634D"
          fontFamily="IBM Plex Mono, monospace"
        >
          iCNG
        </text>

        {/* Rear Wheel */}
        <g transform="translate(46, 70)">
          <circle r="12" fill="#1D1A17" />
          <motion.g
            animate={isDriving ? { rotate: 360 } : undefined}
            transition={isDriving ? { duration: 0.75, repeat: Infinity, ease: 'linear' } : undefined}
          >
            <circle r="6.5" fill="#E4DBCB" />
            <line x1="-5" y1="0" x2="5" y2="0" stroke="#1D3557" strokeWidth="1.6" />
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#1D3557" strokeWidth="1.6" />
          </motion.g>
          <circle r="2.2" fill="#1D3557" />
        </g>

        {/* Front Wheel */}
        <g transform="translate(116, 70)">
          <circle r="12" fill="#1D1A17" />
          <motion.g
            animate={isDriving ? { rotate: 360 } : undefined}
            transition={isDriving ? { duration: 0.75, repeat: Infinity, ease: 'linear' } : undefined}
          >
            <circle r="6.5" fill="#E4DBCB" />
            <line x1="-5" y1="0" x2="5" y2="0" stroke="#1D3557" strokeWidth="1.6" />
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#1D3557" strokeWidth="1.6" />
          </motion.g>
          <circle r="2.2" fill="#1D3557" />
        </g>
      </svg>
    </motion.div>
  );
}
