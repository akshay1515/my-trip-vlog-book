import type { LatLngPoint } from '../types/navigation';

export type { LatLngPoint };

/**
 * Instant, offline-ready geographic coordinates for all 6-day Kutch Yatra stops,
 * verified CNG stations, and Kutchi eateries so routing and pins resolve immediately
 * without requiring any paid API key.
 */
export const KUTCH_PLACE_COORDS: Record<string, LatLngPoint> = {
  // Day 1: Ahmedabad -> Halvad -> Bhachau -> Bhuj
  'Changodar, Ahmedabad, Gujarat': { lat: 22.9278, lng: 72.4292 },
  'Dasada Highway Restaurant, Gujarat': { lat: 23.3095, lng: 71.7518 },
  'Halvad Bypass CNG Pump, Gujarat': { lat: 23.0211, lng: 71.1862 },
  'Samakhiali Highway Food Plaza, Kutch, Gujarat': { lat: 23.2981, lng: 70.5114 },
  'Sunrise Mall Chirai Bhachau, Gujarat': { lat: 23.2371, lng: 70.2738 },
  'Kukma Highway, Bhuj, Gujarat': { lat: 23.2254, lng: 69.7824 },
  'Bhuj, Gujarat': { lat: 23.242, lng: 69.6669 },
  'Smritivan Earthquake Memorial and Museum, Bhuj': { lat: 23.2405, lng: 69.6967 },
  'Shree Swaminarayan Temple Bhuj, Gujarat': { lat: 23.2519, lng: 69.6697 },

  // Day 2: Bhuj -> Mata no Madh -> Koteshwar -> Kadiya Dhro -> Bhuj
  'Bhuj Nakhatrana Highway SH 42, Gujarat': { lat: 23.2985, lng: 69.4712 },
  'Umiya Mataji Temple Vandhay Vankai, Kutch, Gujarat': { lat: 23.2584, lng: 69.4139 },
  'Nakhatrana CNG Pump, Kutch, Gujarat': { lat: 23.3502, lng: 69.2618 },
  'Ashapura Mata No Madh, Kutch, Gujarat': { lat: 23.5416, lng: 68.9478 },
  'Dayapar, Kutch, Gujarat': { lat: 23.6215, lng: 68.8675 },
  'Koteshwar Mahadev Temple, Kutch, Gujarat': { lat: 23.6869, lng: 68.5269 },
  'Nakhatrana, Kutch, Gujarat': { lat: 23.3506, lng: 69.2602 },
  'Kadiya Dhro, Kotda Jadodar, Kutch, Gujarat': { lat: 23.3521, lng: 69.3651 },
  'Hamirsar Lake, Bhuj, Gujarat': { lat: 23.2508, lng: 69.6631 },

  // Day 3: Bhuj -> 72 Jinalaya -> Mandvi Beach -> Bhuj
  'Prag Mahal, Bhuj, Gujarat': { lat: 23.2546, lng: 69.6673 },
  'Bauter Jinalaya Koday, Mandvi, Gujarat': { lat: 22.8939, lng: 69.3935 },
  'Vijay Vilas Palace, Mandvi, Gujarat': { lat: 22.8266, lng: 69.2638 },
  'Shyamji Krishna Varma Memorial Kranti Teerth, Mandvi, Gujarat': { lat: 22.8178, lng: 69.3074 },
  'Mandvi Windfarm Beach Road, Gujarat': { lat: 22.8251, lng: 69.3422 },
  'Mandvi Beach, Kutch, Gujarat': { lat: 22.8245, lng: 69.3471 },
  'CNG Pump Bhuj, Gujarat': { lat: 23.2375, lng: 69.6852 },

  // Day 4: Bhuj -> Bhujodi -> Kalo Dungar -> Dhordo White Rann
  'Bhujodi Craft Village, Bhuj, Gujarat': { lat: 23.2269, lng: 69.7549 },
  'Bhirandiyara White Rann Check Post, Kutch, Gujarat': { lat: 23.6431, lng: 69.7212 },
  'Kalo Dungar, Kutch, Gujarat': { lat: 23.9278, lng: 69.8114 },
  'Dhordo, Kutch, Gujarat': { lat: 23.8167, lng: 69.5167 },
  'White Rann of Kutch, Dhordo, Gujarat': { lat: 23.8318, lng: 69.5015 },
  'Bhirandiyara, Kutch, Gujarat': { lat: 23.6425, lng: 69.7205 },

  // Day 5: Dhordo -> Road to Heaven -> Dholavira -> Radhanpur
  'Road to Heaven, Khavda Dholavira Highway, Gujarat': { lat: 23.8485, lng: 69.9261 },
  'Road to Heaven View Point, Kutch, Gujarat': { lat: 23.8602, lng: 70.0562 },
  'Dholavira Archaeological Museum, Kutch, Gujarat': { lat: 23.8866, lng: 70.2125 },
  'Rapar, Kutch, Gujarat': { lat: 23.5705, lng: 70.6426 },
  'Santalpur NH 27 Highway, Gujarat': { lat: 23.7582, lng: 71.1695 },
  'Radhanpur NH 27 CNG Pump, Gujarat': { lat: 23.8305, lng: 71.6088 },
  'Radhanpur Highway Hotel NH 27, Gujarat': { lat: 23.8331, lng: 71.6045 },

  // Day 6: Radhanpur -> Modhera Sun Temple -> Mehsana -> Ahmedabad
  'Radhanpur, Gujarat': { lat: 23.8331, lng: 71.6045 },
  'Harij Highway, Patan, Gujarat': { lat: 23.6947, lng: 71.8944 },
  'Modhera Sun Temple, Gujarat': { lat: 23.5835, lng: 72.133 },
  'Mehsana Highway Restaurant CNG, Gujarat': { lat: 23.5879, lng: 72.3693 },
  'Kalol Highway Restaurant, Gujarat': { lat: 23.2371, lng: 72.4959 },
  'SG Highway, Ahmedabad, Gujarat': { lat: 23.0355, lng: 72.5078 },

  // CNG Refuel Hubs
  'CNG Pump Changodar Sanand Highway Ahmedabad': { lat: 22.9278, lng: 72.4292 },
  'CNG Pump Halvad Bypass Gujarat': { lat: 23.0211, lng: 71.1862 },
  'CNG Pump Dhaneti Bhachau Highway Gujarat': { lat: 23.2498, lng: 69.9275 },
  'CNG Pump Nakhatrana Kutch Gujarat': { lat: 23.3502, lng: 69.2618 },
  'CNG Pump Kodaypul Mandvi Kutch Gujarat': { lat: 22.8935, lng: 69.3921 },
  'CNG Pump Bhuj Gujarat': { lat: 23.2375, lng: 69.6852 },
  'Petrol Pump Rapar Kutch Gujarat': { lat: 23.5705, lng: 70.6426 },
  'BPCL CNG Pump Radhanpur NH 27 Gujarat': { lat: 23.8305, lng: 71.6088 },

  // Kutchi Cuisine Eateries
  'Shankar Dabeli, Mandvi, Kutch, Gujarat': { lat: 22.8331, lng: 69.3526 },
  'Original Kutchi Dabeli, Main Bazaar, Mandvi, Gujarat': { lat: 22.8325, lng: 69.3519 },
  'Jubilee Circle Dabeli, Bhuj, Gujarat': { lat: 23.2471, lng: 69.6691 },
  'Dal Pakwan, Station Road, Bhuj, Gujarat': { lat: 23.2584, lng: 69.6716 },
  'Hospital Road, Bhuj, Gujarat': { lat: 23.2462, lng: 69.6694 },
  'Main Bazaar, Mandvi, Kutch, Gujarat': { lat: 22.8328, lng: 69.3526 },
  'Green Rock Restaurant, Hospital Road, Bhuj, Gujarat': { lat: 23.2468, lng: 69.6701 },
  'Umiyaji Dining Hall, Bhuj, Gujarat': { lat: 23.2494, lng: 69.6688 },
  'Gateway to Rann Resort, Dhordo, Kutch, Gujarat': { lat: 23.8169, lng: 69.5194 },
  'Kathiyawadi Bhojanalay, Mirzapar Road, Bhuj, Gujarat': { lat: 23.2412, lng: 69.6442 },
  'Hotel Honest, Samakhiali, NH-27, Gujarat': { lat: 23.2981, lng: 70.5114 },
  'Bhirandiyara Mawa, Bhirandiyara, Kutch, Gujarat': { lat: 23.6425, lng: 69.7205 },
  'Shroff Bazaar, Bhuj, Gujarat': { lat: 23.2537, lng: 69.6665 },
  'Mandvi Beach Road, Mandvi, Kutch, Gujarat': { lat: 22.8251, lng: 69.3452 },
  'Mehsana Bypass Highway Restaurant, Gujarat': { lat: 23.5879, lng: 72.3693 },

  // Medical Emergency Hubs & Highway CHCs
  'GK General Hospital Bhuj, Kutch, Gujarat': { lat: 23.2498, lng: 69.6716 },
  'Khavda CHC Hospital, Kutch, Gujarat': { lat: 23.8414, lng: 69.7267 },
  'Dholavira PHC, Kutch, Gujarat': { lat: 23.8861, lng: 70.2192 },
  'Nakhatrana CHC Hospital, Kutch, Gujarat': { lat: 23.3518, lng: 69.2608 },
  'Dayapar CHC Hospital, Kutch, Gujarat': { lat: 23.6215, lng: 68.8675 },
  'Mandvi Government Hospital, Kutch, Gujarat': { lat: 22.8339, lng: 69.3518 },
  'Samakhiali CHC, Kutch, Gujarat': { lat: 23.3016, lng: 70.5111 },
  'Rapar Government Hospital, Kutch, Gujarat': { lat: 23.5718, lng: 70.6462 },
  'Halvad Government Hospital, Morbi, Gujarat': { lat: 23.0185, lng: 71.1812 },
  'Radhanpur Government Hospital, Patan, Gujarat': { lat: 23.8318, lng: 71.6022 },
  'Mehsana Civil Hospital, Gujarat': { lat: 23.5912, lng: 72.3785 },
  'Sola Civil Hospital SG Highway, Ahmedabad, Gujarat': { lat: 23.0764, lng: 72.5174 },
};

export function lookupLocalCoord(query?: string): LatLngPoint | null {
  if (!query) return null;
  const trimmed = query.trim();
  if (!trimmed) return null;
  if (KUTCH_PLACE_COORDS[trimmed]) {
    return KUTCH_PLACE_COORDS[trimmed];
  }
  const lower = trimmed.toLowerCase();
  for (const [key, val] of Object.entries(KUTCH_PLACE_COORDS)) {
    if (key.toLowerCase() === lower) return val;
  }
  // Fuzzy prefix/substring match for custom queries mentioning core Kutch landmarks
  for (const [key, val] of Object.entries(KUTCH_PLACE_COORDS)) {
    const firstPart = key.split(',')[0].trim().toLowerCase();
    if (firstPart.length >= 4 && lower.includes(firstPart)) {
      return val;
    }
  }
  return null;
}
