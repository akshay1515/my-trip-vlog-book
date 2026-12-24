import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { GoogleMapsProvider } from './components/maps/GoogleMapsProvider.tsx';
import { FirebaseProvider } from './context/FirebaseContext.tsx';
import './index.css';
import { notifyGmpQuotaExceeded } from './utils/gmpQuota.ts';

(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  notifyGmpQuotaExceeded();
};
const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    notifyGmpQuotaExceeded();
  }
};

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#12100E] text-[#1D1A17] dark:text-[#F4EFE6] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E4DBCB] dark:border-[#302A24] bg-white dark:bg-[#1B1815] p-6 text-center shadow-sm space-y-4">
            <h1 className="font-display text-xl font-semibold text-[#1D3557] dark:text-[#88B4EB]">
              Kutch Yatra
            </h1>
            <p className="text-sm text-[#5E564C] dark:text-[#B5AA9B]">
              Something interrupted the page display. Reload to restore your itinerary.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#1D3557] dark:bg-[#2A4D7D] text-[#FAF8F4] text-sm font-medium hover:bg-[#162944] dark:hover:bg-[#345C92] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <GoogleMapsProvider>
      <FirebaseProvider>
        <App />
      </FirebaseProvider>
    </GoogleMapsProvider>
  </AppErrorBoundary>,
);
