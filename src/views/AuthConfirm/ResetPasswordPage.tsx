"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { authService } from "../../services/authService";
import BrandLogo from "../../components/BrandLogo/BrandLogo";
import { ROUTES } from "../../routes/paths";
import Link from "next/link";
import "../../views/Login/LoginPage.css"; // Reutilizamos los estilos del Login

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const tokens = searchParams.getAll("token_hash");
  const types = searchParams.getAll("type");
  const tokenHash = tokens.length === 1 && types.length === 1 &&
    types[0] === "recovery" && /^[A-Za-z0-9_-]{1,256}$/.test(tokens[0])
    ? tokens[0]
    : null;

  const [formData, setFormData] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.password) {
      newErrors.password = "La contraseña es requerida";
    } else if (formData.password.length < 6) {
      newErrors.password = "La contraseña debe tener al menos 6 caracteres";
    } else if (formData.password.length > 72) {
      newErrors.password = "La contraseña puede tener hasta 72 caracteres";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Las contraseñas no coinciden";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setSubmitError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenHash || isSubmitting || submitSuccess || !validate()) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      await authService.completePasswordRecovery(tokenHash, formData.password);
      setFormData({ password: "", confirmPassword: "" });
      setSubmitSuccess(true);
      window.history.replaceState(null, "", window.location.pathname);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "No se pudo actualizar la contraseña.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="brand-content">
          <div className="brand-title">
            <BrandLogo />
          </div>
          <p className="brand-subtitle">
            Plataforma integral para profesionales de la construcción y diseño.
          </p>
          <div className="hero-graphic">
            <div className="hero-mesh"></div>
            <div className="status-pill">
              <div className="status-dot"></div>
              Sistemas Operativos
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        {submitSuccess ? (
          <div className="login-card">
            <h2 className="login-title">Contraseña actualizada</h2>
            <p className="login-subtitle" role="status">Ya podés iniciar sesión con tu contraseña nueva.</p>
            <Link href={ROUTES.login}>Ir al inicio de sesión</Link>
          </div>
        ) : !tokenHash ? (
          <div className="login-card">
            <h2 className="login-title">Enlace inválido</h2>
            <p className="auth-error-alert" role="alert">Solicitá un nuevo enlace de recuperación.</p>
            <Link href={ROUTES.login}>Volver al inicio de sesión</Link>
          </div>
        ) : (
          <div className="login-card">
            <h2 className="login-title">Nueva Contraseña</h2>
            <p className="login-subtitle">
              Ingrese su nueva contraseña de acceso seguro.
            </p>

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="input-group">
                <label htmlFor="password">NUEVA CONTRASEÑA</label>
                <div className={`input-wrapper ${errors.password ? "has-error" : ""}`}>
                  <input
                    id="password"
                    name="password"
                    autoComplete="new-password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="input-icon-btn"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "🔓" : "🔒"}
                  </button>
                </div>
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="input-group">
                <label htmlFor="confirmPassword">CONFIRMAR CONTRASEÑA</label>
                <div className={`input-wrapper ${errors.confirmPassword ? "has-error" : ""}`}>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    autoComplete="new-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="input-icon-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? "🔓" : "🔒"}
                  </button>
                </div>
                {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
              </div>

              {submitError && (
                <div className="auth-error-alert" role="alert">
                  <p>{submitError}</p>
                  <Link href={ROUTES.login}>Volver al inicio de sesión</Link>
                </div>
              )}

              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isSubmitting ? "Actualizando..." : "Actualizar Contraseña"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
