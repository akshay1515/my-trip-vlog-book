import { AlertCircle, LocateFixed, Loader2, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAutocompleteSuggestions } from '../../hooks/useAutocompleteSuggestions';
import { searchPlacesFree, type FreeAutocompleteItem } from '../../services/freeNavigationService';
import { isGmpQuotaError, notifyGmpQuotaExceeded } from '../../utils/gmpQuota';
import { useGoogleMapsConfig } from '../maps/GoogleMapsProvider';

export interface SelectedPlaceValue {
  label: string;
  address?: string;
  lat: number;
  lng: number;
  placeId?: string;
  source: 'google' | 'gps' | 'osm';
}

interface PlaceAutocompleteFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: SelectedPlaceValue) => void;
  enableGps?: boolean;
  required?: boolean;
  lockedCoord?: { lat: number; lng: number } | null;
  lockedSourceLabel?: string | null;
  inputClassName?: string;
}

export function PlaceAutocompleteField({
  label,
  placeholder,
  value,
  onChangeText,
  onSelectPlace,
  enableGps = false,
  required = false,
  lockedCoord = null,
  lockedSourceLabel = null,
  inputClassName,
}: PlaceAutocompleteFieldProps) {
  const { hasApiKey } = useGoogleMapsConfig();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const suppressAutocompleteRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [selectingPlace, setSelectingPlace] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [osmSuggestions, setOsmSuggestions] = useState<FreeAutocompleteItem[]>([]);
  const [osmLoading, setOsmLoading] = useState(false);

  const shouldQueryGoogle = open && !suppressAutocompleteRef.current;
  const {
    suggestions: googleSuggestions,
    isLoading: googleLoading,
    error: googleError,
    isPlacesReady,
    retry,
    resetSession,
  } = useAutocompleteSuggestions(value, {}, shouldQueryGoogle);

  // Fallback suggestions ONLY when no Google Maps API key is configured
  useEffect(() => {
    if (hasApiKey || !open || suppressAutocompleteRef.current) {
      setOsmSuggestions([]);
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setOsmSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setOsmLoading(true);
      try {
        const items = await searchPlacesFree(trimmed, { lat: 23.242, lng: 69.667 }, controller.signal);
        setOsmSuggestions(items);
      } catch {
        setOsmSuggestions([]);
      } finally {
        setOsmLoading(false);
      }
    }, 280);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [hasApiKey, open, value]);

  // Close dropdown on click outside
  useEffect(() => {
    const handlePointerDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const handlePickGoogleSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion,
  ) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;

    setSelectingPlace(true);
    setFieldError(null);
    try {
      const place = pred.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });

      const fallbackLabel = pred.mainText?.text || pred.text.text;
      const resolvedLabel = place.displayName || fallbackLabel;
      const resolvedAddress =
        place.formattedAddress || pred.secondaryText?.text || pred.text.text;

      if (!place.location) {
        throw new Error('Selected place does not include coordinates.');
      }

      const lat = place.location.lat();
      const lng = place.location.lng();

      suppressAutocompleteRef.current = true;
      setOpen(false);
      onChangeText(resolvedLabel);
      resetSession();
      onSelectPlace({
        label: resolvedLabel,
        address: resolvedAddress,
        lat,
        lng,
        placeId: pred.placeId,
        source: 'google',
      });
    } catch (err) {
      if (isGmpQuotaError(err)) {
        notifyGmpQuotaExceeded();
      }
      setFieldError('Could not fetch place coordinates. Please try another suggestion.');
      console.error('Place detail fetch halted:', err);
    } finally {
      setSelectingPlace(false);
    }
  };

  const handlePickOsmSuggestion = (item: FreeAutocompleteItem) => {
    suppressAutocompleteRef.current = true;
    setOpen(false);
    setOsmSuggestions([]);
    onChangeText(item.mainText);
    onSelectPlace({
      label: item.mainText,
      address: item.fullText,
      lat: item.location.lat,
      lng: item.location.lng,
      source: 'osm',
    });
  };

  const handleUseCurrentGps = () => {
    if (!('geolocation' in navigator)) {
      setFieldError('GPS geolocation is not supported in this browser.');
      return;
    }

    setGpsLoading(true);
    setFieldError(null);
    setOpen(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await fetch(
            `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
          );
          const data = (await res.json().catch(() => ({}))) as {
            label?: string;
            formattedAddress?: string;
            placeId?: string;
            quotaExceeded?: boolean;
          };

          if (res.status === 429 || data.quotaExceeded) {
            notifyGmpQuotaExceeded();
          }

          const resolvedLabel =
            data.label?.trim() || `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          const resolvedAddress =
            data.formattedAddress?.trim() || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

          suppressAutocompleteRef.current = true;
          resetSession();
          onChangeText(resolvedLabel);
          onSelectPlace({
            label: resolvedLabel,
            address: resolvedAddress,
            lat,
            lng,
            placeId: data.placeId,
            source: 'gps',
          });
        } catch {
          const fallbackLabel = `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          suppressAutocompleteRef.current = true;
          onChangeText(fallbackLabel);
          onSelectPlace({
            label: fallbackLabel,
            address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            lat,
            lng,
            source: 'gps',
          });
        } finally {
          setGpsLoading(false);
        }
      },
      (geoErr) => {
        setGpsLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setFieldError('GPS permission denied. Allow location access or search by name.');
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setFieldError('GPS signal timed out. Try again or type a place name.');
        } else {
          setFieldError('Unable to read current GPS location right now.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  };

  const loading = googleLoading || osmLoading || selectingPlace || gpsLoading;
  const showGoogleDropdown =
    open && hasApiKey && isPlacesReady && googleSuggestions.length > 0;
  const showOsmDropdown = open && !hasApiKey && osmSuggestions.length > 0;

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#525B6B] dark:text-[#B7BCC6]">
          {label}
        </span>
        {enableGps && (
          <button
            type="button"
            disabled={gpsLoading}
            onClick={handleUseCurrentGps}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline disabled:opacity-60 cursor-pointer"
          >
            {gpsLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <LocateFixed className="w-3 h-3" />
            )}
            Use Current GPS
          </button>
        )}
      </div>

      <div className="relative">
        <input
          type="text"
          required={required}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            if (!suppressAutocompleteRef.current && value.trim().length >= 2) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            suppressAutocompleteRef.current = false;
            setFieldError(null);
            setOpen(true);
            onChangeText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          className={
            inputClassName ||
            'w-full px-3 py-2 pr-8 rounded-lg bg-[#FAF7F2] dark:bg-[#141619] border border-[#E8E2D8] dark:border-[#2E343E] text-sm focus:outline-none focus:border-[#C2593F]'
          }
        />
        {loading && (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2593F] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
      </div>

      {lockedCoord && (
        <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-[#2D6A4F] dark:text-[#52B788]">
          <MapPin className="w-3 h-3 shrink-0" />
          <span>
            {lockedSourceLabel || 'Pinned'}: {lockedCoord.lat.toFixed(4)}, {lockedCoord.lng.toFixed(4)}
          </span>
        </div>
      )}

      {(fieldError || (open && googleError)) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 text-[11px] text-[#B4782B] pt-0.5"
        >
          <span className="inline-flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            {fieldError || 'Place suggestions unavailable right now.'}
          </span>
          {googleError && (
            <button
              type="button"
              onClick={retry}
              className="underline font-semibold cursor-pointer shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {showGoogleDropdown && (
        <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-lg overflow-hidden">
          <ul className="divide-y divide-[#E8E2D8] dark:divide-[#2E343E] max-h-56 overflow-y-auto">
            {googleSuggestions.map((suggestion) => {
              const pred = suggestion.placePrediction;
              if (!pred) return null;
              const mainText = pred.mainText?.text || pred.text.text;
              const secondaryText = pred.secondaryText?.text || '';
              return (
                <li key={pred.placeId || pred.text.text}>
                  <button
                    type="button"
                    onClick={() => {
                      void handlePickGoogleSuggestion(suggestion);
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#C2593F] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                        {mainText}
                      </div>
                      {secondaryText && (
                        <div className="text-[11px] text-[#7B8290] truncate">
                          {secondaryText}
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="px-3 py-1.5 bg-[#FAF7F2] dark:bg-[#141619] border-t border-[#E8E2D8] dark:border-[#2E343E] text-[10px] text-[#7B8290] flex items-center justify-between">
            <span>Google Maps Places Suggestions</span>
            <span>Powered by Google</span>
          </div>
        </div>
      )}

      {showOsmDropdown && (
        <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-xl bg-white dark:bg-[#1C1F24] border border-[#E8E2D8] dark:border-[#2E343E] shadow-lg overflow-hidden">
          <ul className="divide-y divide-[#E8E2D8] dark:divide-[#2E343E] max-h-56 overflow-y-auto">
            {osmSuggestions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handlePickOsmSuggestion(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-[#FAF7F2] dark:hover:bg-[#23272E] flex items-start gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#C2593F] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1E2430] dark:text-[#F2EFE9] truncate">
                      {item.mainText}
                    </div>
                    {item.secondaryText && (
                      <div className="text-[11px] text-[#7B8290] truncate">
                        {item.secondaryText}
                      </div>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
