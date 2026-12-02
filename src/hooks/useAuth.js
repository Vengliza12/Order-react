import { useEffect, useState } from "react";
import { SESSION_KEY, readStored, storeSession } from "../utils/auth";
import { authApi } from "../utils/authApi";

export default function useAuth() {
  const [savedToken] = useState(() => readStored(SESSION_KEY, null));
  const [restoring, setRestoring] = useState(Boolean(savedToken));
  const [session, setSession] = useState(null);

  useEffect(() => {
    if (!savedToken) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    authApi.session(savedToken, signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setSession({ ...profile, accessToken: savedToken });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error.status === 401) {
          storeSession(SESSION_KEY, null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setRestoring(false);
      });
    return () => controller.abort();
  }, [savedToken]);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      storeSession(SESSION_KEY, null);
      setSession(null);
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session]);

  async function login(email, password) {
    try {
      const nextSession = await authApi.login(email, password);
      storeSession(SESSION_KEY, nextSession.accessToken);
      setSession(nextSession);
      return true;
    } catch (error) {
      if (error.status === 401) return false;
      throw error;
    }
  }

  function logout() {
    storeSession(SESSION_KEY, null);
    setSession(null);
    if (session) void authApi.logout(session.accessToken).catch(() => {});
  }

  const currentUser = session?.user ?? null;
  const role = session?.role ?? null;
  const can = (permission) => Boolean(role?.permissionIds.includes(permission));
  return { currentUser, role, restoring, login, logout, can };
}
