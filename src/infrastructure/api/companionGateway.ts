import { requestJson } from './httpClient';
import type { DriverId, Lang } from '../../types/trip';

export interface CompanionAskInput {
  question: string;
  lang: Lang;
  dayNumber: number;
  dayTitle: string;
  stopTitle: string;
  stopSubtitle?: string;
  cngStatus?: string;
  activeDriver?: DriverId;
  vehicleName?: string;
  tripTitle?: string;
  destination?: string;
  crewSummary?: string;
  isKutchTrip?: boolean;
}

export interface CompanionGuideReply {
  headline: string;
  answer: string;
  heritageStory: string;
  familyTip: string;
  kutchiPhrase: string;
}

export interface PhotoCaptionInput {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  lang: Lang;
  dayNumber: number;
  dayTitle: string;
  stopTitle: string;
  existingNote?: string;
  tripTitle?: string;
  destination?: string;
}

export interface PhotoCaptionReply {
  caption: string;
  memoryTag: string;
}

export interface DailyHighlightInput {
  lang: Lang;
  dayNumber: number;
  dayTitle: string;
  crossedStopTitles: string[];
  dayNote?: string;
  photoCaptions: string[];
  reviewSnippets: string[];
  tripTitle?: string;
  destination?: string;
}

export interface DailyHighlightReply {
  headline: string;
  highlight: string;
}

export const companionGateway = {
  ask(input: CompanionAskInput): Promise<CompanionGuideReply> {
    return requestJson<CompanionGuideReply>(
      '/api/companion/ask',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      'Could not reach Kutch AI Companion right now.',
    );
  },

  captionPhoto(input: PhotoCaptionInput): Promise<PhotoCaptionReply> {
    return requestJson<PhotoCaptionReply>(
      '/api/companion/caption-photo',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      'Could not generate a caption for this photo.',
    );
  },

  generateDailyHighlight(input: DailyHighlightInput): Promise<DailyHighlightReply> {
    return requestJson<DailyHighlightReply>(
      '/api/companion/daily-highlight',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      'Could not generate daily highlight right now.',
    );
  },
};
