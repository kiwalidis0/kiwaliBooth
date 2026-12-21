import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BoothProvider } from './context/BoothContext';
import { useBooth } from './context/useBooth';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingScreen } from './components/LandingScreen';
import { LayoutSelectScreen } from './components/LayoutSelectScreen';
import { SessionRestoreBanner } from './components/SessionRestoreBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HolidaySnowfall } from './components/HolidaySnowfall';
import { parseReceiveTokenFromHash } from './utils/p2pTransfer';

// Route-level code-splitting: keep Konva, GSAP camera HUD, GIF encoder & WebRTC out of initial landing bundle
const CaptureScreen = lazy(() =>
  import('./components/CaptureScreen').then(m => ({ default: m.CaptureScreen }))
);
const ReviewScreen = lazy(() =>
  import('./components/ReviewScreen').then(m => ({ default: m.ReviewScreen }))
);
const EditorScreen = lazy(() =>
  import('./components/EditorScreen').then(m => ({ default: m.EditorScreen }))
);
const DownloadScreen = lazy(() =>
  import('./components/DownloadScreen').then(m => ({ default: m.DownloadScreen }))
);
const PrivacyModal = lazy(() =>
  import('./components/PrivacyModal').then(m => ({ default: m.PrivacyModal }))
);
const ReceiveShareOverlay = lazy(() =>
  import('./components/ReceiveShareOverlay').then(m => ({ default: m.ReceiveShareOverlay }))
);

const StepLoadingFallback: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 gap-3">
    <div className="w-8 h-8 rounded-full border-2 border-theme-primary/30 border-t-theme-primary animate-spin" />
    <span className="text-xs font-fredoka font-medium text-stone-500 dark:text-stone-400">
      Loading studio...
    </span>
  </div>
);

interface MainContentProps {
  onOpenPrivacy: () => void;
}

const MainContent: React.FC<MainContentProps> = ({ onOpenPrivacy }) => {
  const { step } = useBooth();

  return (
    <main className="flex-1 flex flex-col justify-start">
      <SessionRestoreBanner />
      <Suspense fallback={<StepLoadingFallback />}>
        {step === 'landing' && <LandingScreen onOpenPrivacy={onOpenPrivacy} />}
        {step === 'layout' && <LayoutSelectScreen />}
        {step === 'capture' && <CaptureScreen />}
        {step === 'review' && <ReviewScreen />}
        {step === 'editor' && <EditorScreen />}
        {step === 'download' && <DownloadScreen />}
      </Suspense>
    </main>
  );
};

const AppLayout: React.FC = () => {
  const { step, isHolidayMode } = useBooth();
  const [isPrivacyOpen, setIsPrivacyOpen] = useState<boolean>(false);
  const [receiveToken, setReceiveToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? parseReceiveTokenFromHash(window.location.hash) : null
  );

  useEffect(() => {
    const onHashChange = () => {
      setReceiveToken(parseReceiveTokenFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleCloseReceive = () => {
    setReceiveToken(null);
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#receive=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  // Auto-hide the global navbar only during full-screen Capture (all orientations)
  const hideNavbar = step === 'capture';

  return (
    <div
      className={`min-h-screen flex flex-col font-sans antialiased selection:bg-theme-soft selection:text-theme-primary transition-colors duration-200 ${
        isHolidayMode
          ? 'bg-[#FCFBF7] dark:bg-[#0B1210] text-[#141714] dark:text-slate-50'
          : 'bg-white dark:bg-[#0F0F12] text-black dark:text-white'
      }`}
    >
      <HolidaySnowfall />
      {!hideNavbar && <Navbar />}
      <MainContent onOpenPrivacy={() => setIsPrivacyOpen(true)} />

      {/* Hide footer completely when not on the landing page */}
      {step === 'landing' && (
        <Footer onOpenPrivacy={() => setIsPrivacyOpen(true)} />
      )}

      {/* Privacy Policy Modal */}
      {isPrivacyOpen && (
        <Suspense fallback={null}>
          <PrivacyModal
            isOpen={isPrivacyOpen}
            onClose={() => setIsPrivacyOpen(false)}
          />
        </Suspense>
      )}

      {/* Ephemeral P2P QR Transfer Receiver Overlay */}
      {receiveToken && (
        <Suspense fallback={null}>
          <ReceiveShareOverlay roomToken={receiveToken} onClose={handleCloseReceive} />
        </Suspense>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BoothProvider>
        <AppLayout />
      </BoothProvider>
    </ErrorBoundary>
  );
};

export default App;
