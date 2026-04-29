import { useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";

interface UseAdminAuthResult {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useAdminAuth(adminEmails: string[]): UseAdminAuthResult {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(
      auth,
      (next) => {
        setUser(next);
        setLoading(false);
      },
      (err) => {
        console.error("[auth] state error", err);
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al iniciar sesión";
      setError(message);
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al cerrar sesión";
      setError(message);
      throw err;
    }
  }, []);

  const normalizedEmail = (user?.email ?? "").trim().toLowerCase();
  const adminSet = new Set(
    adminEmails.map((email) => email.trim().toLowerCase()).filter(Boolean)
  );
  const isAdmin = Boolean(normalizedEmail && adminSet.has(normalizedEmail));

  return { user, isAdmin, loading, error, signInWithGoogle, signOut };
}
