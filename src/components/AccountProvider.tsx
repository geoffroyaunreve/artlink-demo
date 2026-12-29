"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { accountConfigured, getBrowserSupabase } from "@/lib/supabase/browser";
import { readFavorites, type SavedEntry } from "@/lib/favorites";

type Account = {
  user: User | null | undefined;
  recovering: boolean;
  endRecovery: () => void;
  savedDetails: SavedEntry[] | null;
  favoritesError: boolean;
  refreshFavorites: () => void;
};

const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("AccountProvider is missing");
  return account;
}

export function AccountProvider({ children, loadFavorites = true }: { children: ReactNode; loadFavorites?: boolean }) {
  const [user, setUser] = useState<User | null>();
  const [recoveryUser, setRecoveryUser] = useState<string>();
  const [saved, setSaved] = useState<{ owner: string; entries: SavedEntry[] | null }>();
  const [revision, setRevision] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!accountConfigured) return;
    const { data } = getBrowserSupabase().auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") setRecoveryUser(session?.user.id);
      else if (event === "USER_UPDATED" || !session) setRecoveryUser(undefined);
      else setRecoveryUser(id => id === session.user.id ? id : undefined);
      if (!session) setSaved(undefined);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function refreshFavorites() {
    setRevision(value => value + 1);
  }

  useEffect(() => {
    if (!userId || !loadFavorites) return;
    const controller = new AbortController();
    const { signal } = controller;
    readFavorites(userId, signal).then(
      entries => { if (!signal.aborted) setSaved({ owner: userId, entries }); },
      () => { if (!signal.aborted) setSaved({ owner: userId, entries: null }); },
    );
    window.addEventListener("focus", refreshFavorites);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refreshFavorites);
    };
  }, [userId, revision, loadFavorites]);

  const current = saved?.owner === userId ? saved : undefined;
  return (
    <AccountContext.Provider value={{
      user, recovering: !!userId && recoveryUser === userId, endRecovery: () => setRecoveryUser(undefined),
      savedDetails: current?.entries ?? null, favoritesError: current?.entries === null, refreshFavorites,
    }}>
      {children}
    </AccountContext.Provider>
  );
}
