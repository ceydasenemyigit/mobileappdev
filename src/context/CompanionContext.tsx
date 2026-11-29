import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { getCompanionAvatar, setCompanionAvatar } from '@/db/database';
import type { CompanionAvatar } from '@/types';

interface CompanionContextValue {
  avatar: CompanionAvatar;
  selectAvatar: (next: CompanionAvatar) => Promise<void>;
}

const CompanionContext = createContext<CompanionContextValue>({
  avatar: 'cat',
  selectAvatar: async () => {},
});

export function useCompanion(): CompanionContextValue {
  return useContext(CompanionContext);
}

export function CompanionProvider({ children }: { children: React.ReactNode }) {
  const [avatar, setAvatar] = useState<CompanionAvatar>('cat');

  useEffect(() => {
    let mounted = true;
    getCompanionAvatar()
      .then((saved) => {
        if (mounted) {
          setAvatar(saved);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const selectAvatar = useCallback(async (next: CompanionAvatar) => {
    setAvatar(next);
    await setCompanionAvatar(next);
  }, []);

  return (
    <CompanionContext.Provider value={{ avatar, selectAvatar }}>
      {children}
    </CompanionContext.Provider>
  );
}
