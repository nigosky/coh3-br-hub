import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface DrawerContextValue {
  activePlayerId: number | null;
  openPlayerDrawer: (id: number) => void;
  closePlayerDrawer: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  isInstallOpen: boolean;
  openInstallDialog: () => void;
  closeInstallDialog: () => void;
  canPromptInstall: boolean;
  triggerPwaInstall: () => Promise<boolean>;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [activePlayerId, setActivePlayerId] = useState<number | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const captureFocus = () => {
    if (document.activeElement instanceof HTMLElement) {
      lastFocusedRef.current = document.activeElement;
    }
  };

  const restoreFocus = () => {
    const el = lastFocusedRef.current;
    lastFocusedRef.current = null;
    if (el && el.isConnected) {
      requestAnimationFrame(() => el.focus());
    }
  };

  const openPlayerDrawer = useCallback((id: number) => {
    captureFocus();
    setIsSearchOpen(false);
    setActivePlayerId(id);
  }, []);

  const closePlayerDrawer = useCallback(() => {
    setActivePlayerId(null);
    restoreFocus();
  }, []);

  const openSearch = useCallback(() => {
    captureFocus();
    setIsSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    restoreFocus();
  }, []);

  const openInstallDialog = useCallback(() => {
    captureFocus();
    setIsInstallOpen(true);
  }, []);

  const closeInstallDialog = useCallback(() => {
    setIsInstallOpen(false);
    restoreFocus();
  }, []);

  // Atalho global Ctrl+K / Cmd+K e tecla Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isSearchOpen) {
          closeSearch();
        } else if (isInstallOpen) {
          closeInstallDialog();
        } else if (activePlayerId !== null) {
          closePlayerDrawer();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, isInstallOpen, activePlayerId, closeSearch, closeInstallDialog, closePlayerDrawer]);

  // Captura evento de instalação PWA
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const triggerPwaInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstallOpen(false);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const value = useMemo<DrawerContextValue>(
    () => ({
      activePlayerId,
      openPlayerDrawer,
      closePlayerDrawer,
      isSearchOpen,
      openSearch,
      closeSearch,
      isInstallOpen,
      openInstallDialog,
      closeInstallDialog,
      canPromptInstall: deferredPrompt !== null,
      triggerPwaInstall,
    }),
    [
      activePlayerId,
      openPlayerDrawer,
      closePlayerDrawer,
      isSearchOpen,
      openSearch,
      closeSearch,
      isInstallOpen,
      openInstallDialog,
      closeInstallDialog,
      deferredPrompt,
      triggerPwaInstall,
    ],
  );

  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>;
}

export function useDrawer(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error('useDrawer deve ser usado dentro de DrawerProvider');
  }
  return ctx;
}
