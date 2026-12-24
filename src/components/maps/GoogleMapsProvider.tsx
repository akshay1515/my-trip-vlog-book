import { APIProvider } from '@vis.gl/react-google-maps';
import { createContext, useContext, type ReactNode } from 'react';

interface GoogleMapsConfigContextValue {
  hasApiKey: boolean;
}

const GoogleMapsConfigContext = createContext<GoogleMapsConfigContextValue>({
  hasApiKey: false,
});

export function useGoogleMapsConfig(): GoogleMapsConfigContextValue {
  return useContext(GoogleMapsConfigContext);
}

const GOOGLE_MAPS_API_KEY = (
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? ''
).trim();

export function GoogleMapsProvider({ children }: { children: ReactNode }) {
  const hasApiKey = Boolean(GOOGLE_MAPS_API_KEY);

  if (!hasApiKey) {
    return (
      <GoogleMapsConfigContext.Provider value={{ hasApiKey: false }}>
        {children}
      </GoogleMapsConfigContext.Provider>
    );
  }

  return (
    <GoogleMapsConfigContext.Provider value={{ hasApiKey: true }}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en">
        {children}
      </APIProvider>
    </GoogleMapsConfigContext.Provider>
  );
}
