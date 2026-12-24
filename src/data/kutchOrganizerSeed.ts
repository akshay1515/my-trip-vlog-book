import coverRoadToHeaven from '../assets/images/hero_rann_road_heaven_1797178911216.jpg';
import coverDhordo from '../assets/images/day4_dhordo_white_rann_1797178913174.jpg';
import coverMandvi from '../assets/images/day3_mandvi_palace_beach_1797178911652.jpg';
import type { OrganizerTripBook } from '../types/organizerBook';

export function createKutchSeedBook(): OrganizerTripBook {
  const now = new Date().toISOString();
  return {
    id: 'kutch-editorial-book',
    title: 'MyKutchTrip',
    subtitle: 'White Salt Horizons, Craft Villages & Arabian Coastline',
    region: 'Rann of Kutch, Gujarat',
    coverImage: coverRoadToHeaven,
    startDate: '2026-12-26',
    endDate: '2026-12-30',
    travelerCount: 4,
    travelerSummary: 'Family & Friends',
    seasonNote:
      'Winter in Kutch brings crisp sunlit days (24°C) and chilly desert nights (9°C–12°C). Windproof shawls and socks make White Rann moonrise far more comfortable.',
    sunriseTime: '07:14 AM',
    sunsetTime: '06:04 PM',
    rannUtsavNote:
      'Rann Utsav Festival (Nov–Feb): Evening cultural folk performances start ~07:00 PM at Dhordo Tent City; arrive by 04:45 PM for golden-hour salt flat light.',
    budgetTrackingEnabled: true,
    sourcePin: {
      id: 'pin-source',
      label: 'Bhuj, Gujarat (Starting Hub)',
      lat: 23.242,
      lng: 69.6669,
      address: 'Bhuj Heritage Town, Kutch, Gujarat',
    },
    destinationPin: {
      id: 'pin-destination',
      label: 'White Rann, Dhordo',
      lat: 23.8318,
      lng: 69.5015,
      address: 'Great Rann of Kutch Sunset Point, Dhordo',
    },
    intermediatePins: [
      {
        id: 'pin-kaladungar',
        label: 'Kala Dungar & Craft Villages (Nirona / Bhujodi)',
        lat: 23.9278,
        lng: 69.8114,
        address: 'Kalo Dungar Panorama Ridge & Nirona Corridor',
      },
      {
        id: 'pin-dholavira',
        label: 'Dholavira & Road to Heaven',
        lat: 23.8866,
        lng: 70.2125,
        address: 'Road to Heaven Causeway & Harappan Citadel, Khadir Bet',
      },
      {
        id: 'pin-mandvi',
        label: 'Mandvi Beach & Vijay Vilas Palace',
        lat: 22.8245,
        lng: 69.3471,
        address: 'Vijay Vilas Estate & Windfarm Beach, Mandvi',
      },
    ],
    days: [
      {
        dayNumber: 1,
        dateLabel: 'Day 1 · Dec 26 · Bhuj',
        title: 'Bhuj Heritage Sites & Hilltop Sunset',
        summary:
          'Arrive in Bhuj, walk the sandstone courtyards of Prag Mahal & Aina Mahal, and watch sunset from Smritivan on Bhujiyo Hill.',
        stops: [
          {
            id: 'kutch-d1-s1',
            timeSlot: '09:30 AM',
            title: 'Arrive Bhuj & Courtyard Check-In',
            locationTag: 'Bhuj',
            duration: '1.5 hrs',
            notes: 'Settle in, unpack winter layers, and confirm permit copies.',
            status: 'Booked',
            estimatedCost: 0,
            lat: 23.242,
            lng: 69.6669,
          },
          {
            id: 'kutch-d1-s2',
            timeSlot: '11:30 AM',
            title: 'Prag Mahal Clocktower & Aina Mahal Museum',
            locationTag: 'Darbargadh, Bhuj',
            duration: '2 hrs',
            notes: 'Admire Italian-Gothic bell tower views and antique Venetian mirrorwork.',
            status: 'Planned',
            estimatedCost: 400,
            lat: 23.2546,
            lng: 69.6673,
          },
          {
            id: 'kutch-d1-s3',
            timeSlot: '04:30 PM',
            title: 'Smritivan Earthquake Memorial Sunset Walk',
            locationTag: 'Bhujiyo Hill, Bhuj',
            duration: '2 hrs',
            notes: 'Golden hour over Bhuj town and quiet reflection along the hill paths.',
            status: 'Planned',
            estimatedCost: 800,
            lat: 23.2405,
            lng: 69.6967,
          },
        ],
      },
      {
        dayNumber: 2,
        dateLabel: 'Day 2 · Dec 27 · Dhordo',
        title: 'White Rann & Dhordo Sunset',
        summary:
          'Cross Banni grasslands past Bhirandiyara Checkpost for your Rann permit and step onto the endless white salt crust before dusk.',
        stops: [
          {
            id: 'kutch-d2-s1',
            timeSlot: '10:30 AM',
            title: 'Bhirandiyara Checkpost & Fresh Mawa Halt',
            locationTag: 'Bhirandiyara, Banni',
            duration: '45 mins',
            notes: 'Present printed Rann entry permit + original Govt IDs and pick up warm sweet mawa.',
            status: 'Booked',
            estimatedCost: 450,
            lat: 23.6431,
            lng: 69.7212,
          },
          {
            id: 'kutch-d2-s2',
            timeSlot: '01:00 PM',
            title: 'Dhordo Bhunga Village Check-In & Lunch',
            locationTag: 'Dhordo',
            duration: '2 hrs',
            notes: 'Settle into traditional mud-architecture cottages and rest before golden hour.',
            status: 'Booked',
            estimatedCost: 0,
            lat: 23.8167,
            lng: 69.5167,
          },
          {
            id: 'kutch-d2-s3',
            timeSlot: '04:45 PM',
            title: 'Great White Rann Salt Flats Sunset & Cultural Evening',
            locationTag: 'White Rann, Dhordo',
            duration: '3 hrs',
            notes: 'Walk out onto crystalline salt pans for sunset; carry jacket for crisp evening air.',
            status: 'Planned',
            estimatedCost: 900,
            lat: 23.8318,
            lng: 69.5015,
          },
        ],
      },
      {
        dayNumber: 3,
        dateLabel: 'Day 3 · Dec 28 · Kala Dungar & Crafts',
        title: 'Kala Dungar & Craft Villages (Nirona / Bhujodi)',
        summary:
          'Morning panoramic views from Kutch’s highest peak followed by living artisan studios in Nirona and Bhujodi.',
        stops: [
          {
            id: 'kutch-d3-s1',
            timeSlot: '08:30 AM',
            title: 'Kala Dungar (Black Hill) Panoramic Ridge',
            locationTag: 'Khavda Hills',
            duration: '1.5 hrs',
            notes: '462m viewpoint overlooking the salt horizon and historic Dattatreya temple courtyard.',
            status: 'Planned',
            estimatedCost: 200,
            lat: 23.9278,
            lng: 69.8114,
          },
          {
            id: 'kutch-d3-s2',
            timeSlot: '11:30 AM',
            title: 'Nirona Village: Rogan Art & Copper Bells',
            locationTag: 'Nirona',
            duration: '2 hrs',
            notes: 'Watch 300-year-old castor-oil Rogan painting and hand-tuned iron/copper bell making.',
            status: 'Planned',
            estimatedCost: 1500,
            lat: 23.452,
            lng: 69.521,
          },
          {
            id: 'kutch-d3-s3',
            timeSlot: '04:00 PM',
            title: 'Bhujodi Weaving Studios & Ajrakhpur',
            locationTag: 'Bhujodi',
            duration: '2 hrs',
            notes: 'Visit pit-loom Kala cotton weavers and natural-dye Ajrakh block-print workshops.',
            status: 'Planned',
            estimatedCost: 1800,
            lat: 23.2269,
            lng: 69.7549,
          },
        ],
      },
      {
        dayNumber: 4,
        dateLabel: 'Day 4 · Dec 29 · Dholavira',
        title: 'Dholavira & Road to Heaven Causeway',
        summary:
          'Drive the elevated ribbon highway cutting straight across the shimmering Rann lake bed to 4,500-year-old Harappan ruins.',
        stops: [
          {
            id: 'kutch-d4-s1',
            timeSlot: '08:00 AM',
            title: 'Road to Heaven Salt Lake Causeway Drive',
            locationTag: 'Khavda–Dholavira Road',
            duration: '1.5 hrs',
            notes: 'Fill tank in Bhuj/Khavda first; pause safely at pull-outs flanked by white salt waters.',
            status: 'Planned',
            estimatedCost: 0,
            lat: 23.8602,
            lng: 70.0562,
          },
          {
            id: 'kutch-d4-s2',
            timeSlot: '10:30 AM',
            title: 'Dholavira UNESCO Harappan Citadel & Museum',
            locationTag: 'Dholavira, Khadir Bet',
            duration: '2.5 hrs',
            notes: 'Explore ancient stone step-wells, water conservation channels, and Indus signboards.',
            status: 'Planned',
            estimatedCost: 600,
            lat: 23.8866,
            lng: 70.2125,
          },
          {
            id: 'kutch-d4-s3',
            timeSlot: '04:30 PM',
            title: 'Khadir Bet Cliffside & Wood Fossil Sunset',
            locationTag: 'Dholavira Coastline',
            duration: '1.5 hrs',
            notes: 'Quiet geological trail overlooking the northern salt expanse before dusk.',
            status: 'Planned',
            estimatedCost: 0,
            lat: 23.899,
            lng: 70.205,
          },
        ],
      },
      {
        dayNumber: 5,
        dateLabel: 'Day 5 · Dec 30 · Mandvi Coast',
        title: 'Mandvi Beach & Vijay Vilas Palace',
        summary:
          'Slow coastal finale with intricately carved sandstone balconies at Vijay Vilas Palace and sunset camel silhouettes at Mandvi Beach.',
        stops: [
          {
            id: 'kutch-d5-s1',
            timeSlot: '09:30 AM',
            title: '72 Jinalaya Marble Temple Complex',
            locationTag: 'Koday, Mandvi Road',
            duration: '1 hr',
            notes: 'Peaceful carved marble & sandstone courtyards en route to the coast.',
            status: 'Planned',
            estimatedCost: 0,
            lat: 22.8939,
            lng: 69.3935,
          },
          {
            id: 'kutch-d5-s2',
            timeSlot: '11:30 AM',
            title: 'Vijay Vilas Palace & Palm Estate',
            locationTag: 'Mandvi',
            duration: '2 hrs',
            notes: '1929 royal coastal summer palace with rooftop dome views over the Arabian Sea.',
            status: 'Booked',
            estimatedCost: 600,
            lat: 22.8266,
            lng: 69.2638,
          },
          {
            id: 'kutch-d5-s3',
            timeSlot: '04:45 PM',
            title: 'Mandvi Beach Windfarm Sunset & Dabeli Trail',
            locationTag: 'Mandvi Beach',
            duration: '2 hrs',
            notes: 'Barefoot shoreline walk at golden hour followed by warm Kutchi Dabeli in Main Bazaar.',
            status: 'Planned',
            estimatedCost: 450,
            lat: 22.8245,
            lng: 69.3471,
          },
        ],
      },
    ],
    stays: [
      {
        id: 'stay-1',
        name: 'Bhuj Heritage Courtyard Inn',
        location: 'Hospital Road, Bhuj',
        checkIn: '2026-12-26',
        checkOut: '2026-12-27',
        confirmationCode: 'BHUJ-8419',
        contactPhone: '+91 98250 44120',
        status: 'Confirmed',
        notes: 'Ground-floor courtyard room requested; early breakfast included.',
      },
      {
        id: 'stay-2',
        name: 'Dhordo Bhunga Mud-Cottage Retreat',
        location: 'Dhordo Tent Village Zone, White Rann',
        checkIn: '2026-12-27',
        checkOut: '2026-12-29',
        confirmationCode: 'RANN-3024',
        contactPhone: '+91 97264 11805',
        status: 'Confirmed',
        notes: 'Includes evening folk music, hot water kettles, and extra winter blankets.',
      },
      {
        id: 'stay-3',
        name: 'Mandvi Coastal Villa Resort',
        location: 'Vijay Vilas Road, Mandvi',
        checkIn: '2026-12-29',
        checkOut: '2026-12-30',
        confirmationCode: 'MAND-5112',
        contactPhone: '+91 94272 50911',
        status: 'Pending',
        notes: 'Request sea-breeze veranda room close to beach access.',
      },
    ],
    transports: [
      {
        id: 'tr-1',
        vehicleOrMode: 'Private SUV / Innova Crysta (5-Day Loop)',
        driverOrOperator: 'Rameshbhai Jadeja (Kutch Route Specialist)',
        phone: '+91 98791 33482',
        pickupDetails: 'Bhuj Station / Airport · Dec 26 · 09:00 AM',
        notes: 'Full fuel tank top-up in Bhuj mandatory before Khavda & Dholavira causeway.',
      },
    ],
    permits: [
      {
        id: 'perm-1',
        title: 'Rann of Kutch Entry Permit',
        authorityOrLocation: 'Bhirandiyara Checkpost (rannpermit.com)',
        permitDate: '2026-12-27',
        status: 'Ready',
        requiredDocs: 'Printed Permit Slip + Original Govt Photo ID (Aadhaar / Passport / DL)',
        referenceNumber: 'KTC-RANN-2026-9941',
        idReminderChecked: true,
      },
      {
        id: 'perm-2',
        title: 'Dholavira & Border Checkpost ID Verification',
        authorityOrLocation: 'Khavda – Dholavira BSF Corridor',
        permitDate: '2026-12-29',
        status: 'Ready',
        requiredDocs: 'Physical Original Govt IDs for all adults (digital copies often declined)',
        referenceNumber: '4 Original IDs Verified',
        idReminderChecked: true,
      },
    ],
    plannedBudgets: {
      Stay: 28000,
      Transport: 17500,
      'Permits & Entry': 2500,
      Food: 9000,
      'Handicraft Shopping': 8000,
    },
    expenses: [
      {
        id: 'exp-1',
        title: 'Bhuj Heritage Inn (1 Night)',
        category: 'Stay',
        amount: 6400,
        dayNumber: 1,
        paidBy: 'Traveler 1',
        note: 'Confirmed advance booking',
        createdAt: now,
      },
      {
        id: 'exp-2',
        title: 'Dhordo Bhunga Cottage (2 Nights)',
        category: 'Stay',
        amount: 14200,
        dayNumber: 2,
        paidBy: 'Traveler 2',
        note: 'Includes Kutchi dinner thalis',
        createdAt: now,
      },
      {
        id: 'exp-3',
        title: 'Rann of Kutch Entry Permit + Vehicle Pass',
        category: 'Permits & Entry',
        amount: 550,
        dayNumber: 2,
        paidBy: 'Traveler 1',
        note: '4 Adults + SUV at Bhirandiyara',
        createdAt: now,
      },
      {
        id: 'exp-4',
        title: 'SUV Fuel & Highway Tolls',
        category: 'Transport',
        amount: 5400,
        dayNumber: 1,
        paidBy: 'Traveler 2',
        note: 'Full tank in Bhuj before Dhordo/Dholavira',
        createdAt: now,
      },
      {
        id: 'exp-5',
        title: 'Kutchi Dabeli & Gujarati Thali Dinners',
        category: 'Food',
        amount: 2150,
        dayNumber: 1,
        paidBy: 'Traveler 1',
        note: 'Bhuj + Mandvi local kitchens',
        createdAt: now,
      },
    ],
    packingList: [
      {
        id: 'pack-1',
        group: 'Clothing',
        label: 'Thermal layers, fleece jacket & windproof shawl for desert nights',
        packed: false,
        note: 'Dhordo & Kala Dungar drop near 10°C after sundown',
      },
      {
        id: 'pack-2',
        group: 'Clothing',
        label: 'Breathable cotton daywear & comfortable walking sneakers',
        packed: true,
      },
      {
        id: 'pack-3',
        group: 'Documents & Permits',
        label: 'Printed Rann of Kutch Entry Permit (2 copies)',
        packed: true,
        note: 'Keep copy in car glovebox for Bhirandiyara checkpost',
      },
      {
        id: 'pack-4',
        group: 'Documents & Permits',
        label: 'Original Government Photo IDs (Aadhaar / DL / Passport)',
        packed: true,
      },
      {
        id: 'pack-5',
        group: 'Camera & Tech',
        label: 'Camera / spare batteries, 20,000 mAh powerbank & car USB-C charger',
        packed: false,
      },
      {
        id: 'pack-6',
        group: 'Camera & Tech',
        label: 'Offline OpenStreetMap area & saved hotel contacts',
        packed: false,
        note: 'Network weakens along Road to Heaven',
      },
      {
        id: 'pack-7',
        group: 'Health & Essentials',
        label: 'Sunscreen, sunglasses, lip balm & moisturizer for dry salt air',
        packed: true,
      },
      {
        id: 'pack-8',
        group: 'Health & Essentials',
        label: 'Reusable thermal water flasks & basic motion/first-aid pouch',
        packed: false,
      },
    ],
    journalEntries: [
      {
        id: 'j-1',
        dayNumber: 1,
        dateLabel: 'Day 1 Evening',
        headline: 'Sandstone Courtyards & Golden Bell Tower',
        reflection:
          'Started in Bhuj walking beneath the carved balconies of Prag Mahal before catching orange evening light from Bhujiyo Hill.',
        photoCaption: 'Evening light over Prag Mahal tower, Bhuj',
      },
      {
        id: 'j-2',
        dayNumber: 2,
        dateLabel: 'Day 2 Night',
        headline: 'Silver Salt Flats Under Winter Moonrise',
        reflection:
          'Stepping out onto the crisp hexagonal salt crust at Dhordo felt like walking into a quiet desert ocean under clear stars.',
        photoCaption: 'White Rann horizon after sunset',
      },
    ],
    foodSpots: [
      {
        id: 'food-1',
        name: 'Shankar / Main Bazaar Dabeli',
        town: 'Mandvi',
        mustTryDish: 'Kutchi Dabeli (Warm Spiced Potato, Pomegranate & Roasted Peanuts)',
        tried: false,
        notes: 'Iconic evening snack right after Mandvi Beach.',
      },
      {
        id: 'food-2',
        name: 'Umiyaji Dining Hall / City Kitchen',
        town: 'Bhuj',
        mustTryDish: 'Traditional Gujarati Thali & Bajri Rotlo with Lasaniya Bataka',
        tried: false,
        notes: 'Unfussy, authentic seasonal thali lunch.',
      },
      {
        id: 'food-3',
        name: 'Bhirandiyara Mawa Stalls',
        town: 'Bhirandiyara',
        mustTryDish: 'Fresh Slow-Simmered Sweet Kutchi Mawa',
        tried: false,
        notes: 'Pick up a warm box right after permit verification.',
      },
    ],
    shoppingList: [
      {
        id: 'shop-1',
        item: 'Ajrakh Block-Print Dupatta / Fabric',
        villageOrMarket: 'Ajrakhpur / Bhujodi',
        forWhom: 'Keepsake & Gifts',
        bought: false,
      },
      {
        id: 'shop-2',
        item: 'Original Rogan Art Fabric Frame',
        villageOrMarket: 'Nirona Craft Village',
        forWhom: 'Living Room Art',
        bought: false,
      },
      {
        id: 'shop-3',
        item: 'Handcrafted Kutchi Mirror-Work Embroidery',
        villageOrMarket: 'Hodka / Shroff Bazaar, Bhuj',
        forWhom: 'Home Cushions / Stole',
        bought: false,
      },
    ],
    updatedAt: now,
  };
}

export const SAMPLE_COVER_OPTIONS = [
  coverRoadToHeaven,
  coverDhordo,
  coverMandvi,
];

export interface NewTripSeedPayload {
  title: string;
  region: string;
  startDate: string;
  endDate: string;
  travelerCount: number;
  sourceLabel?: string;
  destinationLabel?: string;
  budgetTrackingEnabled?: boolean;
  customPrompt?: string;
  subtitle?: string;
  sourceCoord?: { lat: number; lng: number };
  destinationCoord?: { lat: number; lng: number };
  intermediatePins?: Array<{
    label: string;
    lat: number;
    lng: number;
    address?: string;
  }>;
  generatedDays?: OrganizerTripBook['days'];
}

export function createBlankOrganizerBook(params: NewTripSeedPayload): OrganizerTripBook {
  const now = new Date().toISOString();
  const id = `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const start = new Date(`${params.startDate}T00:00:00`);
  const end = new Date(`${params.endDate}T00:00:00`);
  const rawDiff =
    !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
      ? Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
      : 3;
  const totalDays = Math.min(Math.max(rawDiff, 1), 12);

  const days =
    params.generatedDays && params.generatedDays.length > 0
      ? params.generatedDays
      : Array.from({ length: totalDays }, (_, idx) => ({
          dayNumber: idx + 1,
          dateLabel: `Day ${idx + 1}`,
          title:
            idx === 0
              ? `Arrival & Orientation — ${params.sourceLabel || params.region}`
              : idx === totalDays - 1
                ? `Closing Morning & Return`
                : `Exploring ${params.region} — Day ${idx + 1}`,
          summary: 'Add stops manually or use the AI Plan / Suggest Stops tool.',
          stops: [],
        }));

  return {
    id,
    title: params.title.trim() || 'Untitled Journey',
    subtitle: params.subtitle?.trim() || `Editorial Trip Book · ${params.region}`,
    region: params.region.trim() || 'Custom Destination',
    coverImage: coverDhordo,
    startDate: params.startDate,
    endDate: params.endDate,
    travelerCount: Math.max(1, params.travelerCount),
    travelerSummary: params.travelerCount === 1 ? 'Solo Traveler' : `${params.travelerCount} Travelers`,
    seasonNote: params.customPrompt?.trim()
      ? `Trip preferences: ${params.customPrompt.trim()}`
      : 'Add local season tips, golden-hour notes, and transit advisories here.',
    sunriseTime: '06:45 AM',
    sunsetTime: '06:00 PM',
    rannUtsavNote: 'Local festival / seasonal viewing highlights and arrival windows.',
    budgetTrackingEnabled: params.budgetTrackingEnabled ?? true,
    sourcePin: {
      id: 'pin-source',
      label: params.sourceLabel?.trim() || 'Starting Point',
      lat: params.sourceCoord?.lat ?? 23.0225,
      lng: params.sourceCoord?.lng ?? 72.5714,
      address: params.sourceLabel?.trim() || 'Set via Map Search or Pin Click',
    },
    destinationPin: {
      id: 'pin-destination',
      label: params.destinationLabel?.trim() || params.region.trim() || 'Destination',
      lat: params.destinationCoord?.lat ?? 23.242,
      lng: params.destinationCoord?.lng ?? 69.6669,
      address: params.destinationLabel?.trim() || 'Set via Map Search or Pin Click',
    },
    intermediatePins: (params.intermediatePins ?? []).map((p, idx) => ({
      id: `pin-mid-${Date.now()}-${idx}`,
      label: p.label,
      lat: p.lat,
      lng: p.lng,
      address: p.address,
    })),
    days,
    stays: [],
    transports: [],
    permits: [],
    plannedBudgets: {
      Stay: 15000,
      Transport: 8000,
      'Permits & Entry': 1500,
      Food: 6000,
      'Handicraft Shopping': 3500,
    },
    expenses: [],
    packingList: [
      {
        id: `pack-${Date.now()}-1`,
        group: 'Documents & Permits',
        label: 'Original Government Photo IDs & Booking Confirmations',
        packed: false,
      },
      {
        id: `pack-${Date.now()}-2`,
        group: 'Camera & Tech',
        label: 'Powerbank & Offline Route Cache',
        packed: false,
      },
    ],
    journalEntries: [],
    foodSpots: [],
    shoppingList: [],
    updatedAt: now,
  };
}
