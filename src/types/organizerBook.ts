export type BookChapterId =
  | 'cover'
  | 'itinerary'
  | 'map'
  | 'bookings'
  | 'budget'
  | 'packing'
  | 'journal';

export type StopStatus = 'Planned' | 'Booked' | 'Visited';
export type BookLifecycleStatus = 'planning' | 'active' | 'completed';

export interface BookAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeKb: number;
}

export interface RoutePin {
  id: string;
  label: string;
  lat: number;
  lng: number;
  address?: string;
}

export interface BookItineraryStop {
  id: string;
  timeSlot: string;
  title: string;
  locationTag: string;
  duration: string;
  notes: string;
  status: StopStatus;
  estimatedCost: number;
  lat?: number;
  lng?: number;
}

export interface BookItineraryDay {
  dayNumber: number;
  dateLabel: string;
  title: string;
  summary: string;
  stops: BookItineraryStop[];
}

export interface BookStayItem {
  id: string;
  name: string;
  location: string;
  checkIn: string;
  checkOut: string;
  confirmationCode: string;
  contactPhone: string;
  status: 'Confirmed' | 'Pending';
  notes: string;
  attachment?: BookAttachment;
}

export interface BookTransportItem {
  id: string;
  vehicleOrMode: string;
  driverOrOperator: string;
  phone: string;
  pickupDetails: string;
  notes: string;
  attachment?: BookAttachment;
}

export interface BookPermitItem {
  id: string;
  title: string;
  authorityOrLocation: string;
  permitDate: string;
  status: 'Ready' | 'Pending' | 'Not Needed';
  requiredDocs: string;
  referenceNumber: string;
  idReminderChecked?: boolean;
  attachment?: BookAttachment;
}

export type BudgetCategoryKey =
  | 'Stay'
  | 'Transport'
  | 'Permits & Entry'
  | 'Food'
  | 'Handicraft Shopping';

export interface BookExpenseItem {
  id: string;
  title: string;
  category: BudgetCategoryKey;
  amount: number;
  dayNumber: number;
  paidBy: string;
  note: string;
  createdAt: string;
}

export type PackingGroupName =
  | 'Clothing'
  | 'Documents & Permits'
  | 'Camera & Tech'
  | 'Health & Essentials';

export interface BookPackingItem {
  id: string;
  group: PackingGroupName;
  label: string;
  packed: boolean;
  note?: string;
}

export interface BookJournalEntry {
  id: string;
  dayNumber: number;
  dateLabel: string;
  headline: string;
  reflection: string;
  photoCaption?: string;
  photoDataUrl?: string;
  photoSizeKb?: number;
}

export interface BookFoodSpot {
  id: string;
  name: string;
  town: string;
  mustTryDish: string;
  tried: boolean;
  notes: string;
}

export interface BookShoppingItem {
  id: string;
  item: string;
  villageOrMarket: string;
  forWhom: string;
  bought: boolean;
}

export interface OrganizerTripBook {
  id: string;
  title: string;
  subtitle: string;
  region: string;
  coverImage: string;
  startDate: string;
  endDate: string;
  travelerCount: number;
  travelerSummary: string;
  seasonNote: string;
  sunriseTime: string;
  sunsetTime: string;
  rannUtsavNote: string;
  budgetTrackingEnabled: boolean;
  status?: BookLifecycleStatus;
  shareToken?: string;
  ownerUid?: string;
  sharedFromName?: string;
  sourcePin: RoutePin;
  destinationPin: RoutePin;
  intermediatePins: RoutePin[];
  days: BookItineraryDay[];
  stays: BookStayItem[];
  transports: BookTransportItem[];
  permits: BookPermitItem[];
  plannedBudgets: Record<BudgetCategoryKey, number>;
  expenses: BookExpenseItem[];
  packingList: BookPackingItem[];
  journalEntries: BookJournalEntry[];
  foodSpots: BookFoodSpot[];
  shoppingList: BookShoppingItem[];
  updatedAt: string;
}
