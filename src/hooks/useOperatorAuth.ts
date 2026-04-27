import { useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInAnonymously,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { sha256Hex } from "../lib/hash";

const SESSION_KEY = "ayombe_operator_auth";

export interface UseOperatorAuthResult {
  user: User | null;
  authorized: boolean;
  loading: boolean;
  error: string | null;
  login: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

function readSessionFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Hook de autenticación para el panel de operadores.
 *
 * - `login(password)` hashea con SHA-256 y compara contra
 *   `settings.operatorPasswordHash`. Si coincide:
 *   - Si no hay usuario en Firebase, hace `signInAnonymously` (necesario para
 *     que las reglas permitan escribir en `orders`).
 *   - Si ya hay un usuario (por ej. admin con Google), conserva esa sesión.
 *   - Marca la sesión en `sessionStorage` para evitar pedir contraseña otra vez
 *     mientras la pestaña esté abierta.
 * - `logout()` limpia el flag y cierra la sesión sólo si era anónima.
 */
export function useOperatorAuth(
  operatorPasswordHash: string | undefined
): UseOperatorAuthResult {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authorized, setAuthorized] = useState<boolean>(readSessionFlag);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(
      auth,
      (next) => {
        setUser(next);
        setLoading(false);
        // Si Firebase pierde el usuario (logout en otra pestaña, etc.)
        // perdemos la autorización local.
        if (!next) {
          try {
            window.sessionStorage.removeItem(SESSION_KEY);
          } catch {
            // ignore
          }
          setAuthorized(false);
        }
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const login = useCallback(
    async (password: string) => {
      setError(null);
      const trimmed = password.trim();
      if (!trimmed) {
        setError("Ingresa la contraseña.");
        throw new Error("Empty password");
      }
      if (!operatorPasswordHash) {
        setError(
          "El administrador aún no ha configurado la contraseña de operadores."
        );
        throw new Error("Missing operator hash");
      }
      const hash = await sha256Hex(trimmed);
      if (hash !== operatorPasswordHash) {
        setError("Contraseña incorrecta.");
        throw new Error("Wrong password");
      }
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
        try {
          window.sessionStorage.setItem(SESSION_KEY, "1");
        } catch {
          // ignore storage failures
        }
        setAuthorized(true);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Error al iniciar sesión.";
        setError(message);
        throw err;
      }
    },
    [operatorPasswordHash]
  );

  const logout = useCallback(async () => {
    setError(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setAuthorized(false);
    // Sólo cerramos sesión si era anónima; respetamos sesiones de admin Google.
    if (auth.currentUser?.isAnonymous) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // ignore
      }
    }
  }, []);

  return { user, authorized, loading, error, login, logout };
}
