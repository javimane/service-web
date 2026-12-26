"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROUTES } from "../../routes/paths";
import { authService } from "../../services/authService";
import { useAuth, normalizeSessionPayload } from "../../context/AuthContext";
import BrandLogo from "../../components/BrandLogo/BrandLogo";
import { supabase } from "../../services/supabaseClient";
import "./LoginPage.css";
import Footer from "@/components/Footer/Footer";
import Modal from "../../components/Modal/Modal";
import { API_BASE_URL } from "../../services/api.config";
import RegisterPlanSelection from "../Register/RegisterPlanSelection";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { checkoutReturnPath } from "@/utils/checkoutAuth";
import { buyerNeedsOnboarding } from "@/utils/buyerOnboarding";

type LoginPageProps = {
  isModal?: boolean;
  onClose?: () => void;
  onSwitchMode?: (mode: string) => void;
};

export default function LoginPage({
  isModal,
  onClose,
  onSwitchMode,
}: LoginPageProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  // Guard ref: cuando handleSubmit maneja la navegación, el useEffect de OAuth no interfiere
  const isHandlingSubmitRef = useRef(false);
  const {
    refreshSession,
    setSessionStatus,
    setUser,
    sessionStatus,
    user,
  } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errorParam = params.get("error");
      if (errorParam === "rider_not_allowed") {
        setAuthError(
          "Los repartidores no tienen acceso a la plataforma web. Por favor, utilizá la aplicación móvil.",
        );
      }
    }
  }, []);

  // Este useEffect solo maneja el caso OAuth (Google login).
  // Para form login (handleSubmit), la lógica es directa y marca isHandlingSubmitRef.
  useEffect(() => {
    // Solo correr si NO estamos en medio de un handleSubmit (evita race conditions)
    if (isHandlingSubmitRef.current) return;
    if (user && sessionStatus) {
      const isRider =
        user?.user_metadata?.role === "delivery" ||
        user?.user_metadata?.role === "rider" ||
        sessionStatus?.logistics_role === "delivery";

      if (isRider) {
        authService.logout().catch(() => {});
        setUser(null);
        setSessionStatus(null);
        setAuthError(
          "Los repartidores no tienen acceso a la plataforma web. Por favor, utilizá la aplicación móvil.",
        );
        return;
      }
      const checkoutReturnTo = checkoutReturnPath(window.location.search);
      if (checkoutReturnTo) {
        if (isModal) onClose?.();
        router.replace(checkoutReturnTo);
        return;
      }
      const isGoogleSignup = new URLSearchParams(window.location.search).get("google_signup") === "1";
      if (isGoogleSignup) {
        localStorage.setItem("show_setup_on_login", "true");
      }
      if (sessionStatus?.jobs_only) {
        if (isModal) onClose?.();
        router.replace(sessionStatus.subscription?.status === "active" && !sessionStatus.requires_personal_name
          ? ROUTES.dashboard + "?view=jobs" : ROUTES.accountSetup);
        return;
      }
      if (!isGoogleSignup && sessionStatus.requires_personal_name) {
        if (isModal) onClose?.();
        router.push(ROUTES.accountSetup);
        return;
      }
      let isNewUser = false;
      const createdAt = sessionStatus.user_created_at
        ? new Date(sessionStatus.user_created_at).getTime()
        : 0;
      const lastSignIn = sessionStatus.user_last_sign_in_at
        ? new Date(sessionStatus.user_last_sign_in_at).getTime()
        : createdAt;

      if (createdAt > 0 && Math.abs(lastSignIn - createdAt) < 5 * 60 * 1000) {
        isNewUser = true;
      }

      const isProf = !!sessionStatus.is_professional;
      const sub = sessionStatus.subscription;
      // Verificar suscripción real: debe existir el objeto subscription con un plan asignado y status activo
      const hasSubscription = Boolean(
        sub &&
        sub.plan &&
        sub.status &&
        sub.status !== "inactive" &&
        sub.status !== "expired" &&
        sub.status !== "canceled" &&
        sub.status !== "cancelled",
      );
      const compName = (sessionStatus as any)?.company_name;
      const hasCompany = Boolean(
        compName && typeof compName === "string" && compName.trim() !== "",
      );
      const needsSetup =
        localStorage.getItem("show_setup_on_login") === "true" ||
        Boolean(user?.id && localStorage.getItem(`account_setup_step_${user.id}`));

      if (isProf) {
        if (!hasSubscription) {
          if (isModal) onClose?.();
          setShowPlanModal(true);
          return;
        }

        if (!hasCompany) {
          if (isModal) onClose?.();
          router.push(ROUTES.accountSetup);
          return;
        }

        if (needsSetup) {
          if (isModal) onClose?.();
          router.push(ROUTES.accountSetup);
          return;
        }

        if (isModal) {
          onClose?.();
        } else if (isNewUser) {
          router.push(ROUTES.dashboard);
        } else {
          router.push(ROUTES.home);
        }
      } else {
        if (needsSetup) {
          onClose?.();
          router.replace(ROUTES.accountSetup);
          return;
        }
        let active = true;
        void buyerNeedsOnboarding(user.id).then((missingData) => {
          if (!active) return;
          if (missingData) {
            onClose?.();
            router.replace(ROUTES.accountSetup);
          } else if (isModal) {
            onClose?.();
          } else {
            router.replace(ROUTES.home);
          }
        });
        return () => { active = false; };
      }
    }
  }, [user, sessionStatus, isModal, onClose, router, setUser, setSessionStatus]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email.trim()) {
      newErrors.email = "Ingresá tu email";
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(formData.email.trim())
    ) {
      newErrors.email = "Ingresá un email válido";
    }

    if (!formData.password) {
      newErrors.password = "La contraseña es requerida";
    } else if (formData.password.length < 6) {
      newErrors.password = "La contraseña debe tener al menos 6 caracteres";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Limpiar error al escribir
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setAuthError("");
    setResetMessage("");
    setResetError("");
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!formData.email.trim()) {
      setErrors((prev) => ({
        ...prev,
        email: "Ingrese su correo electrónico para recuperar la contraseña",
      }));
      return;
    }

    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(formData.email)) {
      setErrors((prev) => ({
        ...prev,
        email: "El formato del correo es inválido",
      }));
      return;
    }

    setIsResetting(true);
    setResetMessage("");
    setResetError("");
    setAuthError("");
    try {
      await authService.resetPassword({ email: formData.email });
      setResetMessage(
        "Si tu cuenta tiene contraseña, te enviaremos un correo con las instrucciones. Si usás Google, elegí Continuar con Google.",
      );
    } catch (err: any) {
      setResetError(
        err.message || "Error al solicitar el restablecimiento de contraseña.",
      );
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setAuthError("");

    try {
      const email = formData.email.trim();
      const response = await authService.login({
        email,
        password: formData.password,
      });

      // Validar si el usuario es un repartidor/rider
      const { nextUser, nextSessionStatus } = normalizeSessionPayload(response);
      const isRider =
        nextUser?.user_metadata?.role === "delivery" ||
        nextUser?.user_metadata?.role === "rider" ||
        nextSessionStatus?.logistics_role === "delivery";

      if (isRider) {
        await authService.logout().catch(() => {});
        if (typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("access_token");
          localStorage.removeItem("was_logged_in");
        }
        setUser(null);
        setSessionStatus(null);
        setAuthError(
          "Los repartidores no tienen acceso a la plataforma web. Por favor, utilizá la aplicación móvil.",
        );
        return;
      }

      try {
        const { error: chatLoginError } = await supabase.auth.signInWithPassword({
          email,
          password: formData.password,
        });

        if (chatLoginError) {
          console.error(
            "Error al iniciar sesión en el chat:",
            chatLoginError.message,
          );
        }
      } catch (chatErr: any) {
        console.error("Error al conectar con Supabase Chat:", chatErr);
      }

      // Marcar que estamos procesando el submit para que useEffect no interfiera
      isHandlingSubmitRef.current = true;

      // Actualizar estado del contexto de auth inmediatamente desde la respuesta de login
      if (nextUser) {
        setUser(nextUser);
      }
      if (nextSessionStatus) {
        setSessionStatus(nextSessionStatus);
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("was_logged_in", "true");
      }

      let isProf = false;
      let hasSubscription = false;
      let hasCompany = false;

      const st = response?.sessionStatus || nextSessionStatus;
      if (st) {
        isProf = !!st.is_professional;
        const sub = st.subscription;
        // Verificar suscripción real: el objeto subscription debe tener plan y status activo
        hasSubscription = Boolean(
          sub &&
          sub.plan &&
          sub.status &&
          sub.status !== "inactive" &&
          sub.status !== "expired" &&
          sub.status !== "canceled" &&
          sub.status !== "cancelled",
        );
        const compName = (st as any)?.company_name;
        hasCompany = Boolean(
          compName && typeof compName === "string" && compName.trim() !== "",
        );
      }

      const needsPlan =
        typeof window !== "undefined" &&
        localStorage.getItem("show_plans_on_login") === "true";
      let needsSetup =
        typeof window !== "undefined" &&
        (localStorage.getItem("show_setup_on_login") === "true" ||
          Boolean(nextUser?.id && localStorage.getItem(`account_setup_step_${nextUser.id}`)));
      if (!isProf && !needsSetup && nextUser?.id) {
        needsSetup = await buyerNeedsOnboarding(nextUser.id);
      }
      if (typeof window !== "undefined") {
        localStorage.removeItem("show_plans_on_login");
      }

      // Intentar sincronizar sesión con la API de NestJS en segundo plano
      try {
        await refreshSession();
      } catch (refreshErr) {
        console.warn("refreshSession background warning:", refreshErr);
      }

      const checkoutReturnTo = checkoutReturnPath(window.location.search);
      if (checkoutReturnTo) {
        if (isModal) onClose?.();
        router.replace(checkoutReturnTo);
        return;
      }
      if (st?.jobs_only) {
        if (isModal) onClose?.();
        router.replace(st.subscription?.status === "active" && !st.requires_personal_name
          ? ROUTES.dashboard + "?view=jobs" : ROUTES.accountSetup);
        return;
      }
      if (st?.requires_personal_name) {
        if (isModal) onClose?.();
        router.push(ROUTES.accountSetup);
        return;
      }

      if (isProf) {
        // 1. Es profesional sin suscripción → mostrar planes
        if (!hasSubscription || needsPlan) {
          setShowPlanModal(true);
          return;
        }

        // 2. Tiene suscripción pero no completó los datos de empresa → settings
        if (!hasCompany) {
          if (isModal) onClose?.();
          router.push(ROUTES.accountSetup);
          return;
        }

        if (needsSetup) {
          if (isModal) onClose?.();
          router.push(ROUTES.accountSetup);
          return;
        }

        // 3. Tiene suscripción y empresa completa → dashboard
        if (isModal) {
          onClose?.();
        } else {
          router.push(ROUTES.dashboard);
        }
        return;
      }

      // Usuario normal: navegar a home
      if (needsSetup) {
        if (isModal) onClose?.();
        router.push(ROUTES.accountSetup);
        return;
      }
      if (isModal) {
        onClose?.();
      } else {
        router.push(ROUTES.home);
      }
    } catch (err: any) {
      setAuthError(
        err.message || "Error inesperado al intentar iniciar sesión",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const formCard = (
    <div className="login-card">
      <Link href={ROUTES.home} className="login-card__home-button" onClick={() => onClose?.()}>
        <ArrowLeft size={18} aria-hidden="true" />
        Volver al inicio
      </Link>
      <h2 className="login-title">Bienvenido</h2>
      <p className="login-subtitle">
        Ingrese sus credenciales para acceder al panel.
      </p>

      <form className="login-form" onSubmit={handleSubmit} noValidate>
        <div className="input-group">
          <label htmlFor="email">EMAIL</label>
          <div className={`input-wrapper ${errors.email ? "has-error" : ""}`}>
            <input
              id="email"
              name="email"
              type="email"
              autoCapitalize="none"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="tu@email.com"
            />
            <span className="input-icon">@</span>
          </div>
          {errors.email && <span className="error-text">{errors.email}</span>}
        </div>

        <div className="input-group">
          <div className="label-row">
            <label htmlFor="password">CONTRASEÑA</label>
            <button
              type="button"
              className="forgot-password"
              onClick={handleForgotPassword}
              disabled={isResetting}
            >
              {isResetting ? "ENVIANDO..." : "¿OLVIDÓ SU CONTRASEÑA?"}
            </button>
          </div>
          <div
            className={`input-wrapper ${errors.password ? "has-error" : ""}`}
          >
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
            />
            <button
              type="button"
              className="input-icon-btn"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && (
            <span className="error-text">{errors.password}</span>
          )}
        </div>

        {authError && <div className="auth-error-alert">{authError}</div>}
        {resetError && <div className="auth-error-alert">{resetError}</div>}
        {resetMessage && (
          <div
            className="auth-error-alert"
            style={{
              background: "rgba(64, 192, 87, 0.1)",
              borderColor: "var(--success-color)",
              color: "var(--success-color)",
            }}
          >
            {resetMessage}
          </div>
        )}

        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading || isResetting}
        >
          {isLoading ? "Ingresando..." : "Ingresar"}
        </button>

        <div className="divider">
          <span>O CONTINUAR CON</span>
        </div>

        <div
          className="social-buttons"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <button
            type="button"
            className="btn-google"
            onClick={() => {
              const apiBase =
                process.env.NEXT_PUBLIC_API_BASE_URL ||
                API_BASE_URL ||
                "http://localhost:3000";
              const checkoutReturnTo = checkoutReturnPath(window.location.search);
              const callback = checkoutReturnTo
                ? `/login?auth=success&redirect=${encodeURIComponent(checkoutReturnTo)}`
                : "/dashboard?auth=success";
              const redirectTo = encodeURIComponent(window.location.origin + callback);
              window.location.href = `${apiBase}/api/auth/login/google?redirectTo=${redirectTo}`;
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Continuar con Google
          </button>
        </div>

        <p className="register-prompt">
          ¿No tienes una cuenta?{" "}
          {isModal ? (
            <button
              type="button"
              className="link-btn"
              onClick={() => onSwitchMode?.("register")}
            >
              Crear cuenta
            </button>
          ) : (
            <Link href={ROUTES.register}>Crear cuenta</Link>
          )}
        </p>
      </form>
    </div>
  );
  // If showPlanModal is active, always render the plan selection (regardless of isModal mode)
  if (showPlanModal) return <RegisterPlanSelection />;

  if (isModal) return formCard;

  return (
    <div
      style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
    >
      <div className="login-container" style={{ flex: 1, minHeight: "auto" }}>
        <div className="login-left">
          <div className="brand-content">
            <div className="brand-title">
              <BrandLogo className="brand-title__logo" />
            </div>
            <p className="brand-subtitle">
              Encontrá servicios, promociones y productos cerca tuyo desde una
              sola plataforma.
            </p>
          </div>
        </div>

        <div className="login-right">{formCard}</div>
      </div>

      <Footer />
    </div>
  );
}
