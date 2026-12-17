import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CARICATURE_IMAGES, IMAGES, STORY_SCENE_IMAGES, tr } from '../data/tripData';
import type { CrewRoleId, Lang } from '../types/trip';
import { CaricatureAvatar } from './Caricatures';

interface ToddlerStoryVideoSectionProps {
  lang: Lang;
}

interface StoryScene {
  id: string;
  weight: number;
  bgSrc: string;
  titleHi: string;
  titleEn: string;
  titleGu: string;
  subtitleHi: string;
  subtitleEn: string;
  subtitleGu: string;
  coStars: CrewRoleId[];
  accent: string;
  effect?: 'confetti' | 'flamingos' | 'embers' | 'sparkles';
}

const STORY_SCENES: StoryScene[] = [
  {
    id: 'scene-1',
    weight: 10.5,
    bgSrc: IMAGES.familyCaricatureBanner,
    titleHi: 'चलो कच्छ!',
    titleEn: 'Departure',
    titleGu: 'પ્રસ્થાન',
    subtitleHi: 'हेलो हेलो दोस्तों! देखो, मेरा बैग तैयार है! हम १९ दिसंबर को कच्छ घूमने जा रहे हैं! आप भी चलोगे?',
    subtitleEn: 'Hello friends! Look, my bag is ready! We’re going to Kutch on 19 Dec! Will you come too?',
    subtitleGu: 'હેલો દોસ્તો! જુઓ, મારી બેગ તૈયાર છે! આપણે ૧૯ ડિસેમ્બરે કચ્છ ફરવા જઈ રહ્યા છીએ! તમે પણ આવશો?',
    coStars: ['me', 'wife'],
    accent: '#C97D20',
    effect: 'sparkles',
  },
  {
    id: 'scene-2',
    weight: 9,
    bgSrc: STORY_SCENE_IMAGES.chaiSnacks,
    titleHi: 'चाय और स्नैक्स',
    titleEn: 'Chai & Snacks',
    titleGu: 'ચા અને નાસ્તો',
    subtitleHi: 'रास्ते में चाय का ब्रेक होगा, और मेरे स्नैक्स तो सबसे ज़रूरी हैं! यम्मी!',
    subtitleEn: 'There’ll be a chai break on the highway, and my snacks are the most important! Yummy!',
    subtitleGu: 'રસ્તામાં ચા નો બ્રેક હશે, અને મારો નાસ્તો તો સૌથી જરૂરી છે! યમ્મી!',
    coStars: ['me', 'fil'],
    accent: '#2E634D',
    effect: 'sparkles',
  },
  {
    id: 'scene-3',
    weight: 11,
    bgSrc: STORY_SCENE_IMAGES.templeDarshan,
    titleHi: 'मंदिर दर्शन',
    titleEn: 'Temple Darshan',
    titleGu: 'મંદિર દર્શન',
    subtitleHi: 'आज मैं पीला चनिया-चोली पहनकर नानी-मम्मा के साथ आशापुरा माता के दर्शन करूँगी! कितनी प्यारी लग रही हूँ ना?',
    subtitleEn: 'Wearing my yellow chaniya choli with Nani & Mamma for Ashapura Mata darshan! Don’t I look cute?',
    subtitleGu: 'આજે હું પીળી ચણિયા-ચોળી પહેરી નાની-મમ્મી સાથે આશાપુરા માતાના દર્શન કરીશ! કેટલી પ્યારી લાગું છું ને?',
    coStars: ['mil', 'wife'],
    accent: '#C4452B',
    effect: 'sparkles',
  },
  {
    id: 'scene-4',
    weight: 11,
    bgSrc: STORY_SCENE_IMAGES.mandviBeach,
    titleHi: 'मांडवी बीच',
    titleEn: 'Mandvi Beach',
    titleGu: 'માંડવી બીચ',
    subtitleHi: 'वाओ! ये है मांडवी बीच! रेत के महल बनाऊँगी, लहरों के साथ दौड़ूँगी! और मम्मा, मेरी क्यूट फोटो खींचना, ठीक है?',
    subtitleEn: 'Wow! Mandvi Beach! I’ll build sandcastles, race the waves—and Mamma, click my cute photos, okay?',
    subtitleGu: 'વાઉ! આ છે માંડવી બીચ! રેતીના મહેલ બનાવીશ, મોજાં સાથે દોડીશ! મમ્મી, મારા ક્યુટ ફોટા પાડજે હોં?',
    coStars: ['wife'],
    accent: '#1D3557',
    effect: 'sparkles',
  },
  {
    id: 'scene-5',
    weight: 9,
    bgSrc: STORY_SCENE_IMAGES.kutchiDabeli,
    titleHi: 'कच्छी दाबेली',
    titleEn: 'Kutchi Dabeli',
    titleGu: 'કચ્છી દાબેલી',
    subtitleHi: 'अब पेट में चूहे दौड़ रहे हैं! चलो, गरमागरम कच्छी दाबेली खाते हैं! म्म्म्म, यम्मी!',
    subtitleEn: 'My tummy is rumbling! Let’s eat piping-hot Kutchi Dabeli! Mmmm, yummy!',
    subtitleGu: 'હવે કકડીને ભૂખ લાગી છે! ચાલો, ગરમાગરમ કચ્છી દાબેલી ખાઈએ! મ્મ્મ, યમ્મી!',
    coStars: ['me', 'fil'],
    accent: '#C4452B',
    effect: 'sparkles',
  },
  {
    id: 'scene-6',
    weight: 10.5,
    bgSrc: STORY_SCENE_IMAGES.bhujMarket,
    titleHi: 'भुज का बाज़ार',
    titleEn: 'Bhuj Market',
    titleGu: 'ભુજ બજાર',
    subtitleHi: 'भुज के बाज़ार में कितने रंग-बिरंगे कपड़े और प्यारी-प्यारी चीज़ें हैं! मुझे भी एक रंगीन दुपट्टा चाहिए!',
    subtitleEn: 'So many colorful clothes and lovely handicrafts in Bhuj Market! I want a bright dupatta too!',
    subtitleGu: 'ભુજના બજારમાં કેટલા રંગબેરંગી કપડાં અને વસ્તુઓ છે! મને પણ એક રંગીન દુપટ્ટો જોઈએ!',
    coStars: ['wife', 'mil'],
    accent: '#C97D20',
    effect: 'sparkles',
  },
  {
    id: 'scene-7',
    weight: 9.5,
    bgSrc: STORY_SCENE_IMAGES.whiteRannBonfire,
    titleHi: 'सफेद रण बोनफायर',
    titleEn: 'White Rann Bonfire',
    titleGu: 'સફેદ રણ બોનફાયર',
    subtitleHi: 'और ये है सफेद रण! चारों तरफ बस सफेद ही सफेद! रात को बोनफायर होगा, बहुत मज़ा आएगा!',
    subtitleEn: 'And here’s the White Rann—endless white everywhere! Bonfire night will be so much fun!',
    subtitleGu: 'અને આ છે સફેદ રણ! ચારે બાજુ બસ સફેદ જ સફેદ! રાત્રે બોનફાયર થશે, બહુ મજા આવશે!',
    coStars: ['fil', 'mil'],
    accent: '#1D3557',
    effect: 'embers',
  },
  {
    id: 'scene-8',
    weight: 10,
    bgSrc: IMAGES.heroRoadToHeaven,
    titleHi: 'रोड टू हेवन',
    titleEn: 'Road to Heaven',
    titleGu: 'રોડ ટુ હેવન',
    subtitleHi: 'ये रोड टू हेवन है, सीधा स्वर्ग का रास्ता! और वहाँ पिंक फ्लेमिंगो को मैं हेलो बोलूँगी! हेलो फ्लेमिंगो!',
    subtitleEn: 'This is Road to Heaven—straight into the sky! I’ll wave hello to the pink flamingos! Hello flamingo!',
    subtitleGu: 'આ રોડ ટુ હેવન છે, સીધો સ્વર્ગનો રસ્તો! અને ત્યાં પિંક ફ્લેમિંગોને હું હેલો કહીશ! હેલો ફ્લેમિંગો!',
    coStars: ['me', 'wife'],
    accent: '#C97D20',
    effect: 'flamingos',
  },
  {
    id: 'scene-9',
    weight: 9.5,
    bgSrc: IMAGES.day5Dholavira,
    titleHi: 'धोलावीरा',
    titleEn: 'Dholavira',
    titleGu: 'ધોળાવીરા',
    subtitleHi: 'फिर चलेंगे धोलावीरा! वहाँ बहुत पुराना शहर है, नानाजी बोले हज़ारों साल पुराना! वाओ!',
    subtitleEn: 'Next we visit Dholavira! Nanaji says that ancient city is thousands of years old! Wow!',
    subtitleGu: 'પછી જઈશું ધોળાવીરા! ત્યાં બહુ જૂનું શહેર છે, નાનાજી કહે હજારો વર્ષ જૂનું! વાઉ!',
    coStars: ['fil', 'mil'],
    accent: '#7C4D3B',
    effect: 'sparkles',
  },
  {
    id: 'scene-10',
    weight: 10,
    bgSrc: IMAGES.familyCaricatureBanner,
    titleHi: 'चलो घर लौटें!',
    titleEn: 'Return Home',
    titleGu: 'ઘરે પરત!',
    subtitleHi: '२४ दिसंबर को ढेर सारी यादें लेकर घर लौट आएँगे! तो दोस्तों, बैग पैक करो और चलो कच्छ! बाय बाय!',
    subtitleEn: 'Returning home on 24 Dec with heaps of memories! Pack your bags friends, let’s go to Kutch! Bye bye!',
    subtitleGu: '૨૪ ડિસેમ્બરે ઢગલો યાદો લઈ ઘરે પાછા આવીશું! તો દોસ્તો, બેગ પેક કરો અને ચાલો કચ્છ! બાય બાય!',
    coStars: ['me', 'wife', 'fil', 'mil'],
    accent: '#C4452B',
    effect: 'confetti',
  },
];

const ROLE_RING_COLORS: Record<CrewRoleId, string> = {
  me: '#1D3557',
  wife: '#C4452B',
  toddler: '#C97D20',
  fil: '#2E634D',
  mil: '#7C4D3B',
};

const CANVAS_W = 1280;
const CANVAS_H = 720;
const FALLBACK_DURATION_SEC = 60;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scale: number,
  panX: number,
  panY: number,
) {
  const imgRatio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  const canvasRatio = CANVAS_W / CANVAS_H;

  let drawW = CANVAS_W;
  let drawH = CANVAS_H;
  if (imgRatio > canvasRatio) {
    drawH = CANVAS_H * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = CANVAS_W * scale;
    drawH = drawW / imgRatio;
  }

  const x = (CANVAS_W - drawW) / 2 + panX;
  const y = (CANVAS_H - drawH) / 2 + panY;
  ctx.drawImage(img, x, y, drawW, drawH);
}

function drawCircularSticker(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string,
  tiltRad: number,
  pulse = 0,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  if (pulse > 0.04) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 12 + pulse * 24, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(242, 183, 5, ${Math.min(0.75, 0.25 + pulse * 0.6)})`;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 22 + pulse * 36, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(250, 248, 244, ${Math.min(0.45, pulse * 0.45)})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Die-cut white paper sticker backing + shadow
  ctx.shadowColor = 'rgba(20, 16, 12, 0.38)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Role accent ring
  ctx.beginPath();
  ctx.arc(0, 0, radius + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  // Clipped caricature portrait
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  if (img && img.complete && img.naturalWidth > 0) {
    const size = radius * 2;
    ctx.drawImage(img, -radius, -radius, size, size);
  }
  ctx.restore();

  ctx.restore();
}

function drawFlyingPinkFlamingo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wingPhase: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Body
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 10, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Long graceful neck & head
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -2);
  ctx.quadraticCurveTo(34, -10, 44, -4);
  ctx.stroke();

  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc(46, -4, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Black-tipped beak
  ctx.fillStyle = '#1D1A17';
  ctx.beginPath();
  ctx.moveTo(50, -4);
  ctx.lineTo(58, 0);
  ctx.lineTo(50, 1);
  ctx.closePath();
  ctx.fill();

  // Trailing legs
  ctx.strokeStyle = '#EC4899';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-18, 3);
  ctx.lineTo(-44, 7);
  ctx.moveTo(-18, 5);
  ctx.lineTo(-42, 11);
  ctx.stroke();

  // Flapping wing
  const wingLift = Math.sin(wingPhase) * 20;
  ctx.fillStyle = '#F9A8D4';
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.quadraticCurveTo(2, -18 - wingLift, 14, -4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawMiniTataPunch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tSec: number,
  isPlaying: boolean,
) {
  const bounce = isPlaying ? Math.sin(tSec * 14) * 1.6 : 0;
  ctx.save();
  ctx.translate(x, y + bounce);

  if (isPlaying) {
    const p1 = (tSec * 2.2) % 1;
    ctx.beginPath();
    ctx.arc(-44 - p1 * 18, 6, 2.5 + p1 * 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(203, 224, 212, ${(1 - p1) * 0.85})`;
    ctx.fill();
  }

  // Roof bags
  ctx.fillStyle = '#C4452B';
  drawRoundedRect(ctx, -18, -22, 16, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#C97D20';
  drawRoundedRect(ctx, 0, -21, 13, 6, 3);
  ctx.fill();

  // Car body
  ctx.fillStyle = '#FAF8F4';
  ctx.strokeStyle = '#1D3557';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -34, -8, 68, 22, 7);
  ctx.fill();
  ctx.stroke();

  // Roof & windows
  ctx.fillStyle = '#1D3557';
  drawRoundedRect(ctx, -20, -17, 36, 11, 5);
  ctx.fill();

  ctx.fillStyle = '#D8E5F2';
  drawRoundedRect(ctx, -16, -15, 13, 8, 2);
  ctx.fill();
  drawRoundedRect(ctx, 0, -15, 13, 8, 2);
  ctx.fill();

  // Headlight & Kutch Trip badge
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(28, -2, 5, 5);
  ctx.fillStyle = '#2E634D';
  ctx.font = 'bold 7.5px "IBM Plex Mono", monospace';
  ctx.fillText('YATRA', -13, 6);

  // Spinning wheels
  const wheelSpin = isPlaying ? tSec * 10 : 0;
  for (const wx of [-19, 19]) {
    ctx.save();
    ctx.translate(wx, 14);
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#1D1A17';
    ctx.fill();
    ctx.rotate(wheelSpin);
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#E4DBCB';
    ctx.fill();
    ctx.strokeStyle = '#1D3557';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, 0);
    ctx.lineTo(3.5, 0);
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, 3.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function ToddlerStoryVideoSection({ lang }: ToddlerStoryVideoSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [audioLoading, setAudioLoading] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(FALLBACK_DURATION_SEC);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Compute 10-scene time boundaries proportional to spoken script weights
  const sceneTimeline = useMemo(() => {
    const totalWeight = STORY_SCENES.reduce((sum, s) => sum + s.weight, 0);
    let cursor = 0;
    return STORY_SCENES.map((scene) => {
      const len = (scene.weight / totalWeight) * duration;
      const start = cursor;
      cursor += len;
      return { ...scene, start, end: cursor };
    });
  }, [duration]);

  // Preload all 10 scene illustrations & family caricature avatars
  useEffect(() => {
    const urls = Array.from(
      new Set([
        ...STORY_SCENES.map((s) => s.bgSrc),
        ...Object.values(CARICATURE_IMAGES),
      ]),
    );

    const nextMap: Record<string, HTMLImageElement> = {};
    urls.forEach((url) => {
      const existing = imagesRef.current[url];
      if (existing) {
        nextMap[url] = existing;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      nextMap[url] = img;
    });
    imagesRef.current = nextMap;
  }, []);

  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const streamDest = ctx.createMediaStreamDestination();

      source.connect(analyser);
      analyser.connect(ctx.destination);
      source.connect(streamDest);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      streamDestRef.current = streamDest;
    }

    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
  }, []);

  const loadVoiceover = useCallback(async (regenerate = false): Promise<boolean> => {
    setAudioLoading(true);
    setAudioError(null);
    try {
      const res = await fetch(`/api/story/voiceover${regenerate ? '?regenerate=1' : ''}`);
      if (!res.ok) {
        let errText = 'Could not generate Hindi voiceover right now.';
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) errText = data.error;
        } catch {
          // ignore non-json error body
        }
        throw new Error(errText);
      }

      const blob = await res.blob();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(blob);
      audioUrlRef.current = nextUrl;

      const audio = audioRef.current;
      if (audio) {
        audio.src = nextUrl;
        audio.load();
        await new Promise<void>((resolve, reject) => {
          const onLoaded = () => {
            cleanup();
            if (Number.isFinite(audio.duration) && audio.duration > 2) {
              setDuration(audio.duration);
            }
            resolve();
          };
          const onErr = () => {
            cleanup();
            reject(new Error('Audio file failed to decode in browser.'));
          };
          const cleanup = () => {
            audio.removeEventListener('loadedmetadata', onLoaded);
            audio.removeEventListener('error', onErr);
          };
          audio.addEventListener('loadedmetadata', onLoaded);
          audio.addEventListener('error', onErr);
        });
      }

      setAudioReady(true);
      setAudioLoading(false);
      return true;
    } catch (err) {
      setAudioLoading(false);
      setAudioReady(false);
      setAudioError(err instanceof Error ? err.message : 'Unable to load Hindi voiceover.');
      return false;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      if (audioCtxRef.current) void audioCtxRef.current.close();
    };
  }, []);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (!audioReady) {
      const ok = await loadVoiceover(false);
      if (!ok) return;
    }

    ensureAudioGraph();
    if (audio.currentTime >= duration - 0.25) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setAudioError(
        tr(
          lang,
          'Tap Play again to start the Hindi voiceover.',
          'હિન્દી વૉઇસઓવર શરૂ કરવા ફરીથી પ્લે દબાવો.',
          'हिन्दी वॉइसओवर शुरू करने के लिए फिर से प्ले दबाएँ।',
        ),
      );
    }
  };

  const handleRestart = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audioReady) {
      const ok = await loadVoiceover(false);
      if (!ok) return;
    }
    ensureAudioGraph();
    audio.currentTime = 0;
    setCurrentTime(0);
    await audio.play();
    setIsPlaying(true);
  };

  const handleDownloadVideo = async () => {
    if (isExporting) return;
    const canvas = canvasRef.current;
    const audio = audioRef.current;
    if (!canvas || !audio) return;

    if (typeof MediaRecorder === 'undefined') {
      setExportStatus(
        tr(
          lang,
          'Video export is not supported in this browser.',
          'આ બ્રાઉઝરમાં વિડિયો ડાઉનલોડ સપોર્ટ નથી.',
          'इस ब्राउज़र में वीडियो डाउनलोड समर्थित नहीं है।',
        ),
      );
      return;
    }

    if (!audioReady) {
      const ok = await loadVoiceover(false);
      if (!ok) return;
    }

    ensureAudioGraph();
    const audioDest = streamDestRef.current;
    if (!audioDest) return;

    try {
      setIsExporting(true);
      setExportStatus(
        tr(
          lang,
          'Recording full 10-scene Hindi story video… please wait until playback finishes.',
          'પૂર્ણ ૧૦-દ્રશ્યોનો હિન્દી સ્ટોરી વિડિયો રેકોર્ડ થઈ રહ્યો છે… કૃપા કરીને પૂર્ણ થવા દો.',
          'पूरा 10-दृश्यों वाला हिन्दी स्टोरी वीडियो रिकॉर्ड हो रहा है… कृपया पूरा होने तक प्रतीक्षा करें।',
        ),
      );

      const canvasStream = canvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(combinedStream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const videoBlob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
        const dlUrl = URL.createObjectURL(videoBlob);
        const link = document.createElement('a');
        link.href = dlUrl;
        link.download = 'kutch-yatra-10scene-family-film.webm';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
        setIsExporting(false);
        setExportStatus(
          tr(
            lang,
            'Saved kutch-yatra-10scene-family-film.webm!',
            'વિડિયો ફાઇલ સેવ થઈ ગઈ છે!',
            'वीडियो फ़ाइल सेव हो गई है!',
          ),
        );
        window.setTimeout(() => setExportStatus(null), 4000);
      };

      mediaRecorderRef.current = recorder;
      audio.muted = false;
      setIsMuted(false);
      audio.currentTime = 0;
      setCurrentTime(0);
      recorder.start(250);
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsExporting(false);
      setExportStatus(
        tr(
          lang,
          'Could not record video in this browser.',
          'આ બ્રાઉઝરમાં વિડિયો રેકોર્ડ થઈ શક્યો નહીં.',
          'इस ब्राउज़र में वीडियो रिकॉर्ड नहीं हो सका।',
        ),
      );
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(duration);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };

    const onPause = () => {
      setIsPlaying(false);
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
    };
  }, [duration]);

  // 60fps HTML5 Canvas 10-Scene Storybook Renderer
  useEffect(() => {
    let rafId = 0;
    const freqData = new Uint8Array(128);

    const renderFrame = (nowMs: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const audio = audioRef.current;
        const playTime = audio && !audio.paused ? audio.currentTime : currentTime;
        if (audio && !audio.paused) {
          setCurrentTime(audio.currentTime);
        }

        const totalDuration = Math.max(duration, 1);
        const progress = Math.min(Math.max(playTime / totalDuration, 0), 1);

        let sceneIdx = sceneTimeline.findIndex((s) => playTime >= s.start && playTime < s.end);
        if (sceneIdx === -1) sceneIdx = sceneTimeline.length - 1;
        const scene = sceneTimeline[sceneIdx];
        const sceneLen = Math.max(scene.end - scene.start, 0.1);
        const sceneProgress = Math.min(Math.max((playTime - scene.start) / sceneLen, 0), 1);

        let voicePulse = 0;
        if (isPlaying && analyserRef.current) {
          analyserRef.current.getByteFrequencyData(freqData);
          let sum = 0;
          for (let i = 2; i < 42; i++) sum += freqData[i];
          voicePulse = Math.min(1, sum / (40 * 140));
        }

        const tSec = nowMs / 1000;

        // 1. Background caricature scene illustration with Ken Burns motion
        ctx.fillStyle = '#1B1714';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const bgImg = imagesRef.current[scene.bgSrc];
        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
          const zoom = 1.04 + sceneProgress * 0.1;
          const panX = (sceneIdx % 2 === 0 ? 1 : -1) * (sceneProgress - 0.5) * 42;
          const panY = (sceneProgress - 0.5) * -16;
          drawCoverImage(ctx, bgImg, zoom, panX, panY);
        }

        // Crossfade veil between scenes
        if (sceneProgress < 0.09 && sceneIdx > 0) {
          const fade = 1 - sceneProgress / 0.09;
          ctx.fillStyle = `rgba(250, 248, 244, ${fade * 0.45})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // 2. Cinema legibility gradients
        const topGrad = ctx.createLinearGradient(0, 0, 0, 165);
        topGrad.addColorStop(0, 'rgba(20, 16, 12, 0.7)');
        topGrad.addColorStop(1, 'rgba(20, 16, 12, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, CANVAS_W, 165);

        const botGrad = ctx.createLinearGradient(0, CANVAS_H - 275, 0, CANVAS_H);
        botGrad.addColorStop(0, 'rgba(20, 16, 12, 0)');
        botGrad.addColorStop(0.42, 'rgba(20, 16, 12, 0.74)');
        botGrad.addColorStop(1, 'rgba(18, 14, 11, 0.94)');
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, CANVAS_H - 275, CANVAS_W, 275);

        // 3. Scene-specific animated storybook effects (flamingos, bonfire embers, confetti, sparkles)
        if (scene.effect === 'flamingos') {
          for (let f = 0; f < 3; f++) {
            const fx = ((tSec * 95 + f * 390) % (CANVAS_W + 220)) - 110;
            const fy = 155 + f * 48 + Math.sin(tSec * 2.5 + f * 2) * 18;
            drawFlyingPinkFlamingo(ctx, fx, fy, 0.85 + f * 0.14, tSec * 7 + f * 1.9);
          }
        } else if (scene.effect === 'embers') {
          for (let i = 0; i < 28; i++) {
            const seed = i * 73.1;
            const px = 220 + ((seed * 19 + Math.sin(tSec * 2 + i) * 40) % (CANVAS_W - 440));
            const py = CANVAS_H - 180 - ((tSec * 58 + seed * 11) % 440);
            const r = 2 + (i % 4);
            ctx.save();
            ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : '#F97316';
            ctx.globalAlpha = Math.max(0.15, (py / CANVAS_H) * 0.9);
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else {
          const isConfetti = scene.effect === 'confetti';
          const count = isConfetti ? 40 : 14;
          const colors = ['#F2B705', '#FAF8F4', '#E67E5A', '#CBE0D4', '#F472B6'];
          for (let i = 0; i < count; i++) {
            const seed = i * 97.3 + sceneIdx * 31;
            const px = ((seed * 17 + tSec * (isConfetti ? 32 : 12)) % (CANVAS_W - 80)) + 40;
            const py =
              ((seed * 23 + tSec * (isConfetti ? 75 : -14) + CANVAS_H) % (CANVAS_H - 180)) + 40;
            const size = isConfetti ? 5 + (i % 4) * 2 : 2.5 + (i % 3);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(tSec * 2.2 + i);
            ctx.fillStyle = colors[i % colors.length];
            ctx.globalAlpha = isConfetti ? 0.88 : 0.4 + 0.35 * Math.sin(tSec * 3 + i);
            if (isConfetti) {
              ctx.fillRect(-size, -size * 0.45, size * 2, size * 0.9);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // 4. Top-Left Story Chapter Card
        ctx.save();
        drawRoundedRect(ctx, 44, 34, 380, 58, 16);
        ctx.fillStyle = 'rgba(250, 248, 244, 0.93)';
        ctx.fill();
        ctx.fillStyle = scene.accent;
        drawRoundedRect(ctx, 56, 46, 38, 34, 10);
        ctx.fill();
        ctx.fillStyle = '#FAF8F4';
        ctx.font = '700 15px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(sceneIdx + 1).padStart(2, '0'), 75, 69);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#1D1A17';
        ctx.font = '700 22px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(scene.titleHi, 106, 62);
        ctx.fillStyle = '#665E54';
        ctx.font = '600 13px "Plus Jakarta Sans", "Noto Sans Gujarati", sans-serif';
        ctx.fillText(
          `${lang === 'gu' ? scene.titleGu : scene.titleEn} · ${sceneIdx + 1}/${STORY_SCENES.length}`,
          106,
          81,
        );
        ctx.restore();

        // Top-right Kutch postage stamp
        ctx.save();
        ctx.translate(CANVAS_W - 120, 62);
        ctx.rotate(0.05);
        drawRoundedRect(ctx, -78, -26, 156, 52, 10);
        ctx.fillStyle = 'rgba(250, 248, 244, 0.92)';
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#C4452B';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#C4452B';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillText('KUTCH YATRA', 0, -3);
        ctx.fillStyle = '#1D3557';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillText('19–24 DEC 2026', 0, 15);
        ctx.restore();

        // 5. Floating Co-Star Family Caricature Stickers
        scene.coStars.forEach((role, idx) => {
          const total = scene.coStars.length;
          const baseX =
            total >= 4 ? CANVAS_W - 86 - idx * 96 : CANVAS_W - 108 - idx * 114;
          const baseY = 205 + (idx % 2 === 0 ? -10 : 14) + Math.sin(tSec * 2.4 + idx * 1.4) * 7;
          const tilt = (idx % 2 === 0 ? -1 : 1) * 0.08 + Math.sin(tSec * 1.6 + idx) * 0.03;
          const radius = total >= 4 ? 40 : 46;
          drawCircularSticker(
            ctx,
            imagesRef.current[CARICATURE_IMAGES[role]],
            baseX,
            baseY,
            radius,
            ROLE_RING_COLORS[role],
            tilt,
            0,
          );
        });

        // 6. Hero Narrator — Excited Toddler Caricature Sticker (Bottom-Left)
        const toddlerBob = isPlaying
          ? Math.sin(tSec * 6.5) * 6 - voicePulse * 14
          : Math.sin(tSec * 2.4) * 4;
        const toddlerTilt = Math.sin(tSec * 3.1) * 0.06;
        drawCircularSticker(
          ctx,
          imagesRef.current[CARICATURE_IMAGES.toddler],
          126,
          CANVAS_H - 146 + toddlerBob,
          72,
          '#C97D20',
          toddlerTilt,
          voicePulse,
        );

        ctx.save();
        drawRoundedRect(ctx, 56, CANVAS_H - 64, 140, 26, 13);
        ctx.fillStyle = '#C97D20';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('मेरी कच्छ स्टोरी ★', 126, CANVAS_H - 47);
        ctx.restore();

        // 7. Crisp Bilingual Subtitles Box
        if (showCaptions) {
          const boxX = 234;
          const boxW = CANVAS_W - 280;
          const boxY = CANVAS_H - 210;

          ctx.save();
          drawRoundedRect(ctx, boxX, boxY, boxW, 134, 18);
          ctx.fillStyle = 'rgba(20, 17, 14, 0.8)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(250, 248, 244, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FAF8F4';
          ctx.font = '700 23px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
          const hiLines = wrapCanvasText(ctx, scene.subtitleHi, boxW - 44).slice(0, 2);
          hiLines.forEach((line, i) => {
            ctx.fillText(line, boxX + 22, boxY + 34 + i * 29);
          });

          const secondaryText = lang === 'gu' ? scene.subtitleGu : scene.subtitleEn;
          ctx.fillStyle = '#F2C97D';
          ctx.font = '500 15px "Plus Jakarta Sans", "Noto Sans Gujarati", sans-serif';
          const secLines = wrapCanvasText(ctx, secondaryText, boxW - 44).slice(0, 2);
          const secStartY = boxY + (hiLines.length > 1 ? 92 : 68);
          secLines.forEach((line, i) => {
            ctx.fillText(line, boxX + 22, secStartY + i * 21);
          });
          ctx.restore();
        }

        // 8. Animated Highway Progress Bar
        const trackX = 240;
        const trackW = CANVAS_W - 292;
        const trackY = CANVAS_H - 44;

        ctx.save();
        ctx.strokeStyle = 'rgba(250, 248, 244, 0.25)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trackX, trackY);
        ctx.lineTo(trackX + trackW, trackY);
        ctx.stroke();

        ctx.strokeStyle = '#F2B705';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(trackX, trackY);
        ctx.lineTo(trackX + trackW * progress, trackY);
        ctx.stroke();

        const markerX = trackX + trackW * progress;
        ctx.beginPath();
        ctx.arc(markerX, trackY, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242, 183, 5, 0.28)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(markerX, trackY, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#F2B705';
        ctx.fill();
        ctx.strokeStyle = '#FAF8F4';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [currentTime, duration, isPlaying, lang, sceneTimeline, showCaptions]);

  const formatSec = (s: number) => {
    const clamped = Math.max(0, Math.floor(s));
    const m = Math.floor(clamped / 60);
    const rem = clamped % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <section id="story" className="py-12 lg:py-14 border-t border-[#E4DBCB] dark:border-[#302A24] bg-[#F5F0E6]/70 dark:bg-[#161412]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#847A6D] dark:text-[#9A9083] mb-1.5">
              {tr(lang, '01. Family Story Film', '૦૧. પરિવાર પ્રવાસ મૂવી', '01. पारिवारिक यात्रा फ़िल्म')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1A17] dark:text-[#F4EFE6]">
              {tr(
                lang,
                '“Chalo Kutch!” — 10-Scene Family Journey Film',
                '“ચાલો કચ્છ!” — ૧૦-દ્રશ્યોની પરિવાર પ્રવાસ મૂવી',
                '“चलो कच्छ!” — 10-दृश्यों की पारिवारिक यात्रा फ़िल्म',
              )}
            </h2>
            <p className="mt-1.5 text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              {tr(
                lang,
                'Animated Hindi travelogue from highway chai & Mandvi Beach to White Rann and Dholavira.',
                'ચા-નાસ્તો અને માંડવી બીચથી સફેદ રણ અને ધોળાવીરા સુધીની હિન્દી પ્રવાસ વાર્તા.',
                'हाईवे चाय और मांडवी बीच से सफ़ेद रण व धोलावीरा तक की हिन्दी यात्रा कहानी।',
              )}
            </p>
          </div>

          <div className="text-xs font-mono-num text-[#665E54] dark:text-[#A89E90] shrink-0">
            {tr(lang, 'Hindi Voiceover', 'હિન્દી અવાજ', 'हिन्दी वॉइसओवर')} · ~{Math.round(duration)}s · 10{' '}
            {tr(lang, 'scenes', 'દ્રશ્યો', 'दृश्य')}
          </div>
        </div>

        <audio ref={audioRef} muted={isMuted} preload="none" className="hidden" />

        {/* Storybook Video Stage Container */}
        <div className="p-2.5 sm:p-3 bg-white dark:bg-[#1B1815] rounded-3xl border border-[#E4DBCB] dark:border-[#302A24] shadow-[0_12px_32px_rgba(29,26,23,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="relative rounded-2xl overflow-hidden bg-[#1B1714] aspect-video">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-full block"
            />

            {!isPlaying && !audioLoading && (
              <div className="absolute inset-0 bg-black/22 flex items-center justify-center p-4">
                <button
                  type="button"
                  onClick={() => void handleTogglePlay()}
                  aria-label={tr(lang, 'Play story video', 'વાર્તા વિડિયો ચલાવો', 'स्टोरी वीडियो चलाएँ')}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#C4452B]/95 hover:bg-[#AA3720] text-[#FAF8F4] ring-4 ring-white/85 shadow-[0_12px_28px_rgba(20,16,12,0.45)] flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
                >
                  <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-current ml-1" />
                </button>
              </div>
            )}

            {audioLoading && (
              <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-[#FAF8F4]">
                <CaricatureAvatar role="toddler" size={84} animate variant="sticker" />
                <div className="mt-4 inline-flex items-center gap-2 text-sm sm:text-base font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin text-[#F2B705]" />
                  <span>
                    {tr(
                      lang,
                      'Preparing the 10-scene Hindi voiceover…',
                      '૧૦-દ્રશ્યોનો હિન્દી વૉઇસઓવર તૈયાર થઈ રહ્યો છે…',
                      '10-दृश्यों का हिन्दी वॉइसओवर तैयार हो रहा है…',
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#D6CEBE] max-w-sm">
                  {tr(
                    lang,
                    'Preparing the full storybook audio (~6–10 seconds on first play).',
                    'પ્રથમ વખત પ્લે કરવા માટે સંપૂર્ણ વાર્તાનો અવાજ તૈયાર થઈ રહ્યો છે.',
                    'पहली बार चलाने के लिए पूरी कहानी का ऑडियो तैयार किया जा रहा है (~6–10 सेकंड)।',
                  )}
                </p>
              </div>
            )}
          </div>

          {audioError && (
            <div className="mt-3 rounded-xl bg-[#FBECE8] dark:bg-[#2E1814] border border-[#EBC6BC] dark:border-[#532B24] px-4 py-3 text-xs sm:text-sm text-[#A23620] dark:text-[#F39B87] flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{audioError}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                className="px-3 py-1.5 rounded-lg bg-[#A23620] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {tr(lang, 'Retry', 'ફરી પ્રયાસ કરો', 'पुनः प्रयास करें')}
              </button>
            </div>
          )}

          {exportStatus && (
            <div className="mt-3 rounded-xl bg-[#EEF5F1] dark:bg-[#162921] border border-[#CBE0D4] dark:border-[#29493B] px-4 py-2.5 text-xs text-[#2E634D] dark:text-[#8CD4B5] flex items-center gap-2">
              <Film className="w-4 h-4 shrink-0" />
              <span>{exportStatus}</span>
            </div>
          )}

          {/* Player Control Bar */}
          <div className="mt-3 px-2 py-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                disabled={audioLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-xs sm:text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {isPlaying
                    ? tr(lang, 'Pause', 'રોકો', 'रोकें')
                    : tr(lang, 'Play', 'ચલાવો', 'चलाएँ')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleRestart()}
                disabled={audioLoading}
                title={tr(lang, 'Restart story from beginning', 'શરૂઆતથી ચલાવો', 'शुरुआत से चलाएँ')}
                className="p-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#26211C] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                title={isMuted ? tr(lang, 'Unmute', 'અવાજ ચાલુ કરો', 'आवाज़ चालू करें') : tr(lang, 'Mute', 'મ્યૂટ કરો', 'म्यूट करें')}
                className="p-2 rounded-lg border border-[#E4DBCB] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:text-[#1D1A17] dark:hover:text-[#F4EFE6] hover:bg-[#FAF8F4] dark:hover:bg-[#26211C] transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-[#C4452B] dark:text-[#F07C62]" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShowCaptions((c) => !c)}
                title={tr(
                  lang,
                  'Toggle Hindi & English/Gujarati subtitles',
                  'સબટાઇટલ ચાલુ/બંધ કરો',
                  'सबटाइटल चालू/बंद करें',
                )}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  showCaptions
                    ? 'border-[#1D3557] dark:border-[#4A76B0] bg-[#EAEFF5] dark:bg-[#1E2E42] text-[#1D3557] dark:text-[#88B4EB]'
                    : 'border-[#E4DBCB] dark:border-[#3A332B] text-[#5E564C] dark:text-[#B5AA9B] hover:bg-[#FAF8F4] dark:hover:bg-[#26211C]'
                }`}
              >
                <Subtitles className="w-4 h-4" />
              </button>

              <span className="ml-1 font-mono-num text-xs text-[#665E54] dark:text-[#A89E90]">
                {formatSec(currentTime)} / {formatSec(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadVideo()}
                disabled={audioLoading || isExporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C97D20] hover:bg-[#B06B18] text-white text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isExporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExporting
                    ? tr(lang, 'Saving Video…', 'સેવ થઈ રહ્યું છે…', 'वीडियो सेव हो रहा है…')
                    : tr(lang, 'Download Video', 'વિડિયો ડાઉનલોડ', 'वीडियो डाउनलोड करें')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
