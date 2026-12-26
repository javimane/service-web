"use client";

import IdentityVerificationQr from "@/components/IdentityVerificationQr/IdentityVerificationQr";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { sileo } from "sileo";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";
import { createProfessionalMeAction } from "@/app/actions/professionals";
import { useAuth } from "@/context/AuthContext";
import { getProfileAction, updateProfileAction } from "@/app/actions/profile";
import {
  getProfessionalDetailAction,
  getProfessionalMeAction,
} from "@/app/actions/professionals";
import { commerceService } from "@/services/commerceService";
import { getAccessToken } from "@/utils/auth";
import { ROUTES } from "@/routes/paths";
import DeliveryAddressSection from "@/views/Settings/sections/DeliveryAddressSection";
import BillingDataSection from "@/views/Settings/sections/BillingDataSection";
import CommercialDataSection from "@/views/Dashboard/sections/CommercialDataSection";
import ProfessionalProfileSection from "@/views/Dashboard/sections/ProfessionalProfileSection";
import "./AccountSetupPage.css";

type SetupStep = "personal" | "address" | "billing" | "commercial" | "profile" | "identity" | "done";

const employerSteps: SetupStep[] = ["personal"];
const buyerSteps: SetupStep[] = ["personal", "address", "billing", "done"];
const professionalSteps: SetupStep[] = [
  "personal",
  "address",
  "commercial",
  "profile",
  "identity",
];

const stepLabels: Record<SetupStep, string> = {
  personal: "Tus datos",
  address: "Dirección",
  billing: "Facturación",
  commercial: "Datos comerciales",
  profile: "Perfil público",
  identity: "Identidad",
  done: "Listo",
};

export default function AccountSetupPage({ subscriptionReturn = false }: { subscriptionReturn?: boolean }) {
  const router = useRouter();
  const { user, sessionStatus, loading, isAgeVerified, refreshSession } = useAuth();
  const isFullSetup = subscriptionReturn || (typeof window !== "undefined" &&
    localStorage.getItem("show_setup_on_login") === "true");
  const employer = sessionStatus?.jobs_only === true && !subscriptionReturn;
  const personalNameOnly = employer || (sessionStatus?.requires_personal_name === true && !isFullSetup);
  const isProfessional = Boolean(
    sessionStatus?.is_professional ||
      sessionStatus?.professional_id ||
      sessionStatus?.subscription?.professional_id,
  );
  const steps = employer ? employerSteps : isProfessional ? professionalSteps : buyerSteps;
  const awaitingSubscription = subscriptionReturn && (
    !isProfessional || sessionStatus?.subscription?.status !== "active" ||
    !sessionStatus?.subscription?.plan || ["free", "gratuito"].includes(sessionStatus.subscription.plan)
  );
  const [step, setStep] = useState<SetupStep>("personal");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [dni, setDni] = useState("");
  const [hasRegisteredName, setHasRegisteredName] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkingSubscription, setCheckingSubscription] = useState(false);

  useEffect(() => {
    if (!loading && !user?.id) router.replace(ROUTES.login);
  }, [loading, router, user?.id]);

  useEffect(() => {
    if (!user?.id || awaitingSubscription) return;
    let active = true;
    setProfileLoaded(false);
    const savedStep = localStorage.getItem(`account_setup_step_${user.id}`) as SetupStep | null;
    if (personalNameOnly) setStep("personal");
    else if (savedStep && steps.includes(savedStep)) setStep(savedStep);
    void getProfileAction({ id: user.id, token: getAccessToken() }).then((result) => {
      if (!active) return;
      const profile = result?.data;
      if (!profile) return;
      const nameParts = String(profile.display_name || "").trim().split(/\s+/);
      const companyName = String(sessionStatus?.company_name || "").trim().toLocaleLowerCase();
      const personalName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim().toLocaleLowerCase();
      const businessNameEntered = Boolean(companyName && personalName === companyName);
      setHasRegisteredName(Boolean(!personalNameOnly && !businessNameEntered &&
        profile.first_name?.trim() && profile.last_name?.trim()));
      setFirstName((personalNameOnly && !employer) || businessNameEntered ? "" : profile.first_name || nameParts[0] || "");
      setLastName((personalNameOnly && !employer) || businessNameEntered ? "" : profile.last_name || nameParts.slice(1).join(" ") || "");
      setPhone(profile.phone || profile.phone_number || "");
      setDni(String(profile.dni ?? "").replace(/\D/g, ""));
    }).catch(() => {
      if (active) setError("No pudimos cargar tus datos. Volvé a intentar antes de continuar.");
    }).finally(() => {
      if (active) setProfileLoaded(true);
    });
    return () => { active = false; };
  }, [user?.id, steps, personalNameOnly, employer, sessionStatus?.company_name, awaitingSubscription]);

  const currentIndex = Math.max(0, steps.indexOf(step));

  const moveTo = (next: SetupStep) => {
    setError("");
    setStep(next);
    if (user?.id) localStorage.setItem(`account_setup_step_${user.id}`, next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setupFinished = useRef(false);
  const finishSetup = useCallback(() => {
    if (!user?.id || setupFinished.current) return false;
    setupFinished.current = true;
    localStorage.removeItem("show_setup_on_login");
    localStorage.removeItem(`account_setup_step_${user.id}`);
    router.push(ROUTES.dashboard);
    return true;
  }, [router, user?.id]);

  useEffect(() => {
    if (
      !loading && !awaitingSubscription && profileLoaded && !personalNameOnly && isAgeVerified &&
      (step === "identity" || step === "done") && finishSetup()
    ) {
      sileo.success({ title: "Identidad verificada correctamente" });
    }
  }, [awaitingSubscription, finishSetup, isAgeVerified, loading, personalNameOnly, profileLoaded, step]);

  const handleIdentityVerified = async () => {
    const session = await refreshSession();
    if (session?.is_age_verified !== true) throw new Error("La sesión todavía no refleja la verificación");
    finishSetup();
  };

  const continueSetup = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!user?.id || busy) return;
    setBusy(true);
    setError("");
    try {
      if (step === "personal") {
        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        const cleanPhone = phone.trim();
        const cleanDni = dni.replace(/\D/g, "");
        if (!cleanFirst || !cleanLast || (!personalNameOnly && cleanPhone.replace(/\D/g, "").length < 8)) {
          throw new Error(personalNameOnly
            ? "Ingresá tu nombre y apellido personales tal como figuran en el DNI."
            : "Ingresá nombre, apellido y un teléfono válido de al menos 8 dígitos.");
        }
        if (!personalNameOnly && !/^\d{7,8}$/.test(cleanDni)) {
          throw new Error("Ingresá un DNI válido de 7 u 8 dígitos, sin puntos.");
        }
        if (`${cleanFirst} ${cleanLast}`.replace(/\s+/g, " ").toLocaleLowerCase() ===
            String(sessionStatus?.company_name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase()) {
          throw new Error("Ingresá tu nombre personal; el nombre de la empresa se guarda en los datos comerciales.");
        }
        const result = await updateProfileAction({
          id: user.id,
          token: getAccessToken(),
          data: {
            first_name: cleanFirst,
            last_name: cleanLast,
            display_name: `${cleanFirst} ${cleanLast}`,
            ...(!personalNameOnly ? { dni: cleanDni } : {}),
            ...(!employer && cleanPhone ? { phone: cleanPhone, phone_number: cleanPhone } : {}),
          },
        });
        if (result?.serverError) throw new Error(result.serverError);
        if (personalNameOnly) {
          if (employer && !sessionStatus.subscription) {
            const activation = await createProfessionalMeAction({ token: getAccessToken() });
            if (!activation?.data || activation.serverError) {
              throw new Error(activation?.serverError || "No se pudo activar el plan gratuito. Intentá de nuevo.");
            }
          }
          const updatedSession = await refreshSession();
          if (!updatedSession || updatedSession.requires_personal_name) {
            throw new Error("El nombre personal debe ser diferente del nombre de tu empresa y coincidir con tu DNI.");
          }
          if (employer) {
            if (updatedSession.subscription?.status !== "active") {
              throw new Error("No se pudo confirmar tu plan. Revisá tu suscripción en el panel.");
            }
            localStorage.removeItem("show_setup_on_login");
            localStorage.removeItem("show_plans_on_login");
            localStorage.removeItem("account_setup_step_" + user.id);
            router.replace(ROUTES.dashboard + "?view=jobs");
            return;
          }
          if (localStorage.getItem("show_setup_on_login") !== "true" &&
              !localStorage.getItem(`account_setup_step_${user.id}`)) {
            router.replace(isProfessional ? ROUTES.dashboard : ROUTES.home);
            return;
          }
        }
      }
      if (step === "address") {
        const addresses = await commerceService.getUserAddresses();
        if (!Array.isArray(addresses) || addresses.length === 0) {
          throw new Error("Guardá una dirección de entrega para continuar.");
        }
      }
      if (step === "commercial") {
        const result = await getProfessionalMeAction({ token: getAccessToken() });
        const company = result?.data?.companies;
        const currentCompany = Array.isArray(company) ? company[0] : company;
        if (!currentCompany?.name?.trim() || !/^\d{11}$/.test(String(currentCompany.tax_code ?? ""))) {
          throw new Error("Guardá el nombre comercial y un CUIT/CUIL de 11 dígitos para continuar.");
        }
        const verifiedSession = await refreshSession();
        if (verifiedSession?.cbu_verified !== true) {
          throw new Error("Para continuar, verificá el CBU de cobro después de guardar los datos comerciales.");
        }
      }
      if (step === "profile") {
        const professionalId = Number(
          sessionStatus?.subscription?.professional_id ?? sessionStatus?.professional_id,
        );
        if (!professionalId) throw new Error("No encontramos tu perfil profesional. Volvé a iniciar sesión.");
        const result = await getProfessionalDetailAction({ id: professionalId });
        if (!result?.data?.bio?.trim()) {
          throw new Error("Guardá una descripción en tu perfil público para continuar.");
        }
      }
      if (step === "identity" || step === "done") {
        finishSetup();
        return;
      }
      moveTo(steps[currentIndex + 1]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos continuar. Intentá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !user?.id) return null;

  if (awaitingSubscription) {
    return (
      <main className="account-setup">
        <div className="account-setup__panel">
          <div className="account-setup__step-heading">
            <h2>Estamos verificando tu suscripción</h2>
          </div>
          <p role="status">Cuando se confirme el plan, vas a poder continuar con los pasos para crear tu cuenta profesional.</p>
          <div className="account-setup__actions">
            <button type="button" className="account-setup__button account-setup__button--next"
              disabled={checkingSubscription}
              onClick={async () => {
                setCheckingSubscription(true);
                try { await refreshSession(); } finally { setCheckingSubscription(false); }
              }}
            >
              {checkingSubscription && <Loader2 size={16} className="btn-spinner" aria-hidden="true" />}
              {checkingSubscription ? "Consultando…" : "Actualizar estado"}
            </button>
          </div>
        </div>
      </main>
    );
  }
  if (!profileLoaded) return null;

  return (
    <>
      <Navbar />
      <main className="account-setup">
        <header className="account-setup__header">
          <span className="account-setup__eyebrow">CONFIGURACIÓN DE TU CUENTA</span>
          <h1>{employer ? "Publicá empleos en Sercio" : isProfessional ? "Prepará tu perfil profesional" : "Prepará tu cuenta para comprar"}</h1>
          <p>{employer ? "Confirmá tus datos para publicar gratis y gestionar tus búsquedas laborales." : "Completá un paso a la vez. Podés volver más tarde: tus datos guardados permanecen en tu cuenta."}</p>
          <div className="account-setup__progress" aria-label={`Paso ${currentIndex + 1} de ${steps.length}`}>
            {steps.map((item, index) => (
              <span
                key={item}
                className={`account-setup__progress-step ${index === currentIndex ? "account-setup__progress-step--current" : ""} ${index < currentIndex ? "account-setup__progress-step--complete" : ""}`}
                aria-current={index === currentIndex ? "step" : undefined}
              >
                <span className="account-setup__progress-number">{index < currentIndex ? <Check size={16} /> : index + 1}</span>
                {stepLabels[item]}
              </span>
            ))}
          </div>
        </header>

        <div className="account-setup__panel">
          <div className="account-setup__step-heading">
            <span>Paso {currentIndex + 1} de {steps.length}</span>
            <h2>{stepLabels[step]}</h2>
          </div>

          {step === "personal" && (
            <form id="account-setup-personal" className="account-setup__form" onSubmit={continueSetup}>
              <p>{employer ? "Ingresá tu nombre y apellido." : personalNameOnly
                ? "Ingresá tu nombre y apellido personales tal como figuran en tu DNI. No uses el nombre comercial: Didit compara estos datos con el documento."
                : hasRegisteredName
                  ? "Ya guardamos tu nombre y apellido durante el registro. Completá tu DNI y teléfono para identificar tu cuenta y contactarte sobre tus compras."
                  : "Usá tu nombre y apellido reales. Completá también tu DNI y teléfono para identificar tu cuenta y contactarte sobre tus compras."}</p>
              {hasRegisteredName ? <p><strong>{firstName} {lastName}</strong></p> : <div className="account-setup__field-row">
                <label className="account-setup__field">Nombre
                  <input autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
                </label>
                <label className="account-setup__field">Apellido
                  <input autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} required />
                </label>
              </div>}
              {!personalNameOnly && <label className="account-setup__field">DNI
                <input type="text" inputMode="numeric" pattern="[0-9]{7,8}" minLength={7} maxLength={8} placeholder="Sin puntos ni espacios" value={dni} onChange={(event) => setDni(event.target.value.replace(/\D/g, "").slice(0, 8))} required />
              </label>}
              {!personalNameOnly && <label className="account-setup__field">Teléfono
                <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
              </label>}
            </form>
          )}
          {step === "address" && (
            <div className="account-setup__embedded">
              <p>Agregá la dirección donde querés recibir tus compras. Si preferís retirar en tienda, igual podrás elegirlo al pagar.</p>
              <DeliveryAddressSection userId={user.id} />
            </div>
          )}
          {step === "billing" && (
            <div className="account-setup__embedded">
              <p>Si necesitás factura, completá tus datos ahora. También podés hacerlo más adelante desde Configuración.</p>
              <BillingDataSection userId={user.id} />
            </div>
          )}
          {step === "commercial" && (
            <div className="account-setup__embedded">
              <p>Guardá los datos de tu negocio y verificá el CBU de cobro para continuar al perfil público.</p>
              <CommercialDataSection requireVerification onSaved={() => setError("")} />
            </div>
          )}
          {step === "profile" && (
            <div className="account-setup__embedded">
              <p>Contá qué hacés y guardá tu presentación para que los clientes puedan conocerte.</p>
              <ProfessionalProfileSection />
            </div>
          )}
          {step === "identity" && (
            <div className="account-setup__identity">
              <ShieldCheck size={40} aria-hidden="true" />
              <h3>{isAgeVerified ? "Identidad verificada" : "Verificá tu identidad"}</h3>
              {!isAgeVerified && <IdentityVerificationQr onVerified={handleIdentityVerified} />}
            </div>
          )}
          {step === "done" && (
            <div className={`account-setup__identity ${!isAgeVerified ? "account-setup__identity--verification" : ""}`}>
              {isAgeVerified ? <Check size={40} aria-hidden="true" /> : <ShieldCheck size={40} aria-hidden="true" />}
              <h3>{isAgeVerified ? "Tu cuenta está preparada" : "Antes de comprar, verificá tu cuenta"}</h3>
              {isAgeVerified ? (
                <p>Ya tenés tus datos personales y una dirección de entrega. Podés comprar productos y servicios o completar otros datos cuando quieras.</p>
              ) : (
                <>
                  <IdentityVerificationQr onVerified={handleIdentityVerified} />
                  <p>Los datos de tu cuenta deben coincidir con los del titular de la tarjeta que uses para pagar. Podés explorar la web mientras completás este paso.</p>
                </>
              )}
            </div>
          )}
          {error && <p className="account-setup__error" role="alert">{error}</p>}
          <div className="account-setup__actions">
            {currentIndex > 0 && (
              <button type="button" className="account-setup__button account-setup__button--back" onClick={() => moveTo(steps[currentIndex - 1])} disabled={busy}>
                <ArrowLeft size={17} /> Anterior
              </button>
            )}
            <button
              type={step === "personal" ? "submit" : "button"}
              form={step === "personal" ? "account-setup-personal" : undefined}
              className="account-setup__button account-setup__button--next"
              onClick={step === "personal" ? undefined : () => void continueSetup()}
              disabled={busy}
            >
              {busy ? "Comprobando..." : employer ? "Ir a Mis Empleos" : step === "identity" || step === "done" ? "Ir a mi panel" : "Guardar y continuar"}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
