"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { userService } from "../services/userService";
import {
  getFirebaseMessagingToken,
  deleteFirebaseMessagingToken,
  subscribeToForegroundMessages,
} from "../services/firebaseMessaging";
import { supabase, clearSupabaseSession } from "../services/supabaseClient";
import {
  notificationStorage,
  mapFirebasePayloadToNotification,
} from "../services/notificationStorage";
import Modal from "../components/Modal/Modal";
import { sileo } from "sileo";
import { browserApiUrl } from "../utils/apiAuth";
import "./AuthContext.css";
import { AccountAccessNotice } from "./AccountAccessNotice";
import { showDesktopNotification } from "../services/desktopNotifications";

type SessionStatus = {
  is_blocked?: boolean;
  is_paused?: boolean;
  blocked_reason?: string | null;
  paused_reason?: string | null;
  can_sell?: boolean;
  sell_verification_required?: boolean;
  identity_verified?: boolean;
  arca_verified?: boolean;
  cbu_verified?: boolean;
  can_accept_orders?: boolean;
  status?: boolean | string;
  is_professional?: boolean;
  professional_active?: boolean;
  has_professional_address?: boolean;
  profile_province_id?: number | null;
  full_name?: string;
  has_days_left?: boolean;
  user_created_at?: string;
  user_last_sign_in_at?: string;
  user_id?: string | null;
  email?: string | null;
  display_name?: string | null;
  company_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  requires_personal_name?: boolean;
  jobs_only?: boolean;
  role_id?: number;
  is_age_verified?: boolean;
  subscription?: {
    status?: string;
    professional_id?: number | string;
    plan?: string;
    started_at?: string;
    expires_at?: string;
    amount_paid?: number;
  } | null;
  [key: string]: any;
};

type AuthContextValue = {
  user: any;
  sessionStatus: SessionStatus | null;
  roleId: number | null;
  isAgeVerified: boolean;
  isCompany: boolean;
  hasProfessionalSubscription: boolean;
  professionalPlanActive: boolean;
  subscriptionPlan: string | null;
  hasAddress: boolean;
  loading: boolean;
  refreshSession: () => Promise<SessionStatus | null>;
  logout: () => Promise<void>;
  setUser: (value: any) => void;
  setSessionStatus: (value: SessionStatus | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const normalizeSessionPayload = (payload: any) => {
  const data = payload?.data ?? payload ?? null;

  const nextUser =
    data?.user ??
    data?.session?.user ??
    payload?.user ??
    payload?.session?.user ??
    null;

  const nextSessionStatus =
    payload?.sessionStatus ?? data?.sessionStatus ?? null;

  return {
    nextUser,
    nextSessionStatus,
  };
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<any>(null);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const clearClientSession = async () => {
    if (typeof window !== "undefined") {
      const tokenKeys = [
        "registered_device_token",
        "firebase_token",
        "fcm_token",
        "firebaseMessagingToken",
      ];
      const deviceToken = tokenKeys
        .map((key) => localStorage.getItem(key))
        .find((value): value is string => Boolean(value));

      if (deviceToken) {
        try {
          await userService.removeDeviceToken(deviceToken);
        } catch (error) {}
      }

      await deleteFirebaseMessagingToken();
    }

    try {
      await authService.logout();
    } catch (error) {}

    if (typeof window !== "undefined") {
      try {
        document.cookie =
          "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        document.cookie =
          "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      } catch (e) {}
      localStorage.removeItem("token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("registered_device_token");
      localStorage.removeItem("firebase_token");
      localStorage.removeItem("firebaseMessagingToken");
      localStorage.removeItem("was_logged_in");
      sessionStorage.clear();
    }

    await clearSupabaseSession();
    queryClient.clear();
    setUser(null);
    setSessionStatus(null);
  };

  const isRiderSession = (u: any, s: any) =>
    u?.user_metadata?.role === "delivery" ||
    u?.user_metadata?.role === "rider" ||
    s?.logistics_role === "delivery";

  const hasActiveStatusFlag =
    sessionStatus?.status === true || sessionStatus?.status === "active";

  const subscriptionStatus = sessionStatus?.subscription?.status;
  const isSubscriptionCancelled =
    subscriptionStatus === "cancelled" || subscriptionStatus === "canceled";

  let isSubscriptionExpired = false;
  if (isSubscriptionCancelled) {
    const expiresAt = sessionStatus?.subscription?.expires_at;
    if (expiresAt) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const expDate = new Date(expiresAt);
      expDate.setHours(0, 0, 0, 0);
      isSubscriptionExpired = today.getTime() >= expDate.getTime();
    } else {
      isSubscriptionExpired = true;
    }
  }

  const hasProfessionalSubscription = Boolean(
    sessionStatus?.is_professional &&
    ((sessionStatus?.professional_active && !isSubscriptionExpired) ||
      sessionStatus?.subscription?.status === "active" ||
      hasActiveStatusFlag),
  );

  const professionalPlanActive =
    sessionStatus?.subscription?.plan === "professional" &&
    (sessionStatus?.subscription?.status === "active" || hasActiveStatusFlag);

  const hasAddress = Boolean(sessionStatus?.has_professional_address);

  const roleId = sessionStatus?.role_id ?? null;
  const isAgeVerified = Boolean(sessionStatus?.is_age_verified);
  const isCompany = roleId === 3;

  const subscriptionPlan = sessionStatus?.subscription?.plan ?? null;

  const refreshSession = async (): Promise<SessionStatus | null> => {
    try {
      // 1. Si venimos de un redirect de Google OAuth (y solo en ese caso), sincronizar con NestJS
      const isOAuthRedirect =
        typeof window !== "undefined" &&
        (window.location.search.includes("auth=success") ||
          window.location.hash.includes("access_token"));

      if (isOAuthRedirect) {
        try {
          const {
            data: { session: supabaseSession },
          } = await supabase.auth.getSession();
          if (supabaseSession?.access_token) {
            console.log(
              "Syncing Supabase Google OAuth session with NestJS API...",
            );
            const syncResponse = await authService.syncOAuth({
              access_token: supabaseSession.access_token,
              refresh_token: supabaseSession.refresh_token || "",
            });
            const { nextUser, nextSessionStatus } =
              normalizeSessionPayload(syncResponse);

            if (isRiderSession(nextUser, nextSessionStatus)) {
              await clearClientSession();
              if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
                window.location.href = "/login?error=rider_not_allowed";
              }
              setLoading(false);
              return null;
            }

            if (nextUser) setUser(nextUser);
            if (nextSessionStatus !== null) {
              setSessionStatus(nextSessionStatus);
            }
            setLoading(false);
            return nextSessionStatus;
          }
        } catch (syncErr) {
          console.error("Failed to sync Supabase OAuth session:", syncErr);
        }
      }

      // 2. Flujo principal: obtener la sesión desde la API de NestJS usando su cookie
      const session = await authService.getSession();
      const { nextUser, nextSessionStatus } = normalizeSessionPayload(session);

      if (isRiderSession(nextUser, nextSessionStatus)) {
        await clearClientSession();
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          window.location.href = "/login?error=rider_not_allowed";
        }
        setLoading(false);
        return null;
      }

      if (nextUser) {
        setUser(nextUser);
      }
      if (nextSessionStatus !== null) {
        setSessionStatus(nextSessionStatus);
      }
      return nextSessionStatus;
    } catch (err) {
      // Solo resetear a null si no hay ninguna cookie ni token activo
      const hasCookie = typeof document !== "undefined" && (document.cookie.includes("token=") || document.cookie.includes("access_token="));
      const hasLocalToken = typeof localStorage !== "undefined" && Boolean(localStorage.getItem("token") || localStorage.getItem("access_token"));
      if (!hasCookie && !hasLocalToken) {
        setUser(null);
        setSessionStatus(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let pending = false;
    const reload = async () => {
      if (pending || document.visibilityState !== "visible") return;
      pending = true;
      try { await refreshSession(); } finally { pending = false; }
    };
    const timer = window.setInterval(reload, 30000);
    window.addEventListener("focus", reload);
    document.addEventListener("visibilitychange", reload);
    window.addEventListener("account-restricted", reload);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", reload);
      document.removeEventListener("visibilitychange", reload);
      window.removeEventListener("account-restricted", reload);
    };
  }, [user?.id]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("was_logged_in", "true");
    }
  }, [user]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;

    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    const connectSSE = () => {
      try {
        const sseUrl = browserApiUrl("/api/notifications/stream");

        if (eventSource) {
          eventSource.close();
        }

        eventSource = new EventSource(sseUrl, { withCredentials: true });


        eventSource.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);

            // Ignorar los eventos de tipo ping que mantienen viva la conexión
            if (
              payload.type === "ping" ||
              payload.message === "keep-alive" ||
              payload.data?.message === "keep-alive" ||
              payload.data?.type === "ping"
            ) {
              return;
            }

            console.log("¡Nueva notificación recibida en vivo!", payload);

            // Inyectar en React Query caché (para la NavBar y NotificationsPage)
            queryClient.setQueryData(
              ["notifications", userId],
              (old: any[]) => {
                if (!old) return [payload];
                return [payload, ...old];
              },
            );

            // Si es notificación de reporte de error o actualización, invalidar la query de reportes
            queryClient.invalidateQueries({
              queryKey: ["error-reports", userId],
            });

            if (payload.type === "PRODUCT_IMPORT_FINISHED") {
              void queryClient.invalidateQueries({ queryKey: ["product-import-jobs", userId] });
              void queryClient.invalidateQueries({ queryKey: ["professional-products"] });
              void queryClient.invalidateQueries({ queryKey: ["professional-product-categories"] });
            }

            // Mostrar la notificación flotante con sileo
            sileo.info({
              title: payload.title || "Nueva Notificación",
              description:
                payload.content ||
                payload.message ||
                "Tienes una nueva notificación",
            });
            showDesktopNotification(payload);
          } catch (e) {
            console.error("Error al procesar la notificación en vivo:", e);
          }
        };

        eventSource.onerror = () => {
          console.warn(
            "Stream de notificaciones desconectado temporalmente. Reintentando en breve...",
          );
          // Si hay error, cerrarlo para evitar ciclos infinitos si el auth falló
          eventSource?.close();

          // Volver a intentar conectarse cada 6 segundos
          reconnectTimeout = setTimeout(() => {
            connectSSE();
          }, 6000);
        };
      } catch (e) {
        console.error("Error inicializando SSE:", e);
        reconnectTimeout = setTimeout(() => {
          connectSSE();
        }, 6000);
      }
    };

    connectSSE();

    return () => {
      if (eventSource) {
        eventSource.close();
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
    };
  }, [userId, queryClient]);

  // Keep Supabase session alive and listen to auth changes
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`Supabase auth event: ${event}`);
      if (event === "SIGNED_OUT") {
        console.log("Supabase session cleared");
      }
    });

    // Periodically call getSession to trigger auto-refresh of Supabase tokens
    const interval = setInterval(
      async () => {
        try {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            console.log("Supabase session verified / auto-refreshed");
          }
        } catch (err) {
          console.error("Error refreshing Supabase session:", err);
        }
      },
      400 * 60 * 10,
    ); // Every 4 minutes

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const [showChatSyncModal, setShowChatSyncModal] = useState(false);

  // Handle Chat DB login after returning from backend Google OAuth globally
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("auth") === "success") {
        supabase.auth.getSession().then(({ data }) => {
          if (!data.session) {
            console.log("Mostrando modal de sincronización de Chat DB...");
            setShowChatSyncModal(true);
          } else {
            // Remove auth=success from URL to clean it up
            urlParams.delete("auth");
            const newSearch = urlParams.toString();
            const newUrl =
              window.location.pathname + (newSearch ? `?${newSearch}` : "");
            window.history.replaceState({}, document.title, newUrl);
          }
        });
      }
    }
  }, []);

  const handleChatSyncConfirm = () => {
    supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo:
          window.location.origin +
          window.location.pathname +
          window.location.search,
      },
    });
  };

  useEffect(() => {
    const registerDeviceTokenIfPresent = async () => {
      if (!user || typeof window === "undefined") return;

      // Obtener silenciosamente el token FCM actual de Firebase con la VAPID key
      let currentToken: string | null = null;
      try {
        currentToken = await getFirebaseMessagingToken(false);
      } catch {
        return;
      }
      const savedToken = localStorage.getItem("registered_device_token");

      if (!currentToken) return;

      // Si el token cambió (debido a rotación de Google, refresco o primera sesión), o si aún no se registró en la BD
      if (currentToken !== savedToken) {
        try {
          await userService.registerDeviceToken(currentToken, "web");
          localStorage.setItem("registered_device_token", currentToken);
          localStorage.setItem("firebase_token", currentToken);
          localStorage.setItem("firebaseMessagingToken", currentToken);
        } catch (error) {
          // Silent fail: app auth flow should not break if notifications fail.
        }
      }
    };

    registerDeviceTokenIfPresent();
  }, [user]);

  useEffect(() => {
    let unsubscribe: undefined | (() => void);

    const setupForegroundNotifications = async () => {
      unsubscribe = await subscribeToForegroundMessages((payload: any) => {
        const title = payload?.notification?.title || "Nueva notificacion";
        const body = payload?.notification?.body || "Tenes un nuevo mensaje.";

        // Map and save to local storage notifications list
        const mapped = mapFirebasePayloadToNotification(payload);
        notificationStorage.addNotification(mapped);

        sileo.info({ title, description: body });

        showDesktopNotification({
          id: payload?.data?.notificationId ?? payload?.data?.notification_id,
          type: payload?.data?.type,
          title,
          body,
          data: payload?.data,
        });
      });
    };

    setupForegroundNotifications().catch(() => {
      // Los avisos en vivo siguen disponibles por SSE si Firebase no responde.
    });

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === "sercio-push") {
        showDesktopNotification(event.data.payload);
      }
    };
    navigator.serviceWorker?.addEventListener("message", handleServiceWorkerMessage);

    const handleSessionExpired = () => {
      setUser(null);
      setSessionStatus(null);
    };
    window.addEventListener("session-expired", handleSessionExpired);

    return () => {
      if (unsubscribe) unsubscribe();
      navigator.serviceWorker?.removeEventListener("message", handleServiceWorkerMessage);
      window.removeEventListener("session-expired", handleSessionExpired);
    };
  }, []);

  const logout = async () => {
    await clearClientSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionStatus,
        roleId,
        isAgeVerified,
        isCompany,
        hasProfessionalSubscription,
        professionalPlanActive,
        hasAddress,
        subscriptionPlan,
        loading,
        refreshSession,
        logout,
        setUser,
        setSessionStatus,
      }}
    >
      {user && (sessionStatus?.is_blocked || sessionStatus?.is_paused || sessionStatus?.sell_verification_required) &&
        <AccountAccessNotice blocked={sessionStatus?.is_blocked === true}
          jobsOnly={sessionStatus?.jobs_only}
          verificationRequired={!sessionStatus?.is_blocked && !sessionStatus?.is_paused && sessionStatus?.sell_verification_required === true}
          identityVerified={sessionStatus?.identity_verified === true}

          cbuVerified={sessionStatus?.cbu_verified === true}
          reason={sessionStatus?.is_blocked ? sessionStatus?.blocked_reason : sessionStatus?.paused_reason}
          refresh={refreshSession} logout={logout} />}
      {children}
      <Modal
        isOpen={showChatSyncModal}
        title="Sincronización de Chat"
        onClose={() => setShowChatSyncModal(false)}
      >
        <p style={{ marginBottom: "1.5rem", color: "var(--text-secondary)" }}>
          Acepta iniciar sesión para sincronizar tu cuenta con el chat en vivo y
          notificaciones.
        </p>
        <div
          style={{
            display: "flex",
            gap: "1rem",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
          <button data-action-tone="cancel"
            className="btn-secondary"
            style={{
              margin: 0,
              color: "var(--error-color)",
              borderColor: "var(--error-color)",
            }}
            onClick={() => setShowChatSyncModal(false)}
          >
            Cancelar
          </button>
          <button
            className="btn-primary"
            style={{ margin: 0 }}
            onClick={handleChatSyncConfirm}
          >
            Aceptar
          </button>
        </div>
      </Modal>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
