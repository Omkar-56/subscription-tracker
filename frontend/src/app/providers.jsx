'use client';

import { AuthProvider, useAuth } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';
import SettingsModal from '../components/SettingsModal';

function AppShell({ children }) {
  const { loading, authModal, closeAuthModal, settingsOpen, closeSettings } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink/50">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      {children}
      <AuthModal
        isOpen={Boolean(authModal)}
        initialMode={authModal || 'login'}
        onClose={closeAuthModal}
      />
      <SettingsModal
        isOpen={Boolean(settingsOpen)}
        onClose={closeSettings}
      />
    </div>
  );
}

export default function Providers({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppShell>{children}</AppShell>
      </AuthProvider>
    </ToastProvider>
  );
}
