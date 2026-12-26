"use client";
import { useEffect, useRef, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES } from "@/routes/paths";
import {
  Crown,
  Zap,
  CalendarClock,
  CreditCard,
  Check,
  AlertTriangle,
  ArrowRightLeft,
  XCircle,
  Star,
  ChevronUp,
  Loader2,
  X,
} from "lucide-react";
import {
  plans as staticPlans,
  mergePlansWithSubscriptionPrices,
} from "../../../data/plans";
import { type Subscription } from "../../../data/subscription";
import { useAuth } from "../../../context/AuthContext";
import "./SubscriptionSection.css";
import { getSubscriptionPricesAction } from "@/app/actions/plans";
import {
  getProfessionalSubscriptionAction,
  createProfessionalMeAction,
  cancelFreeSubscriptionAction,
} from "@/app/actions/professionals";
import {
  getMercadoPagoPlansAction,
  createMercadoPagoSubscriptionAction,
  cancelMercadoPagoSubscriptionAction,
} from "@/app/actions/mercadopago";
import { getAccessToken } from "@/utils/auth";
import ProfessionalRequirementsDialog from "@/components/ProfessionalRequirementsDialog/ProfessionalRequirementsDialog";

// Mapeo de los nombres de plan del API a los IDs internos
const planNameToId: Record<string, string> = {
  free: "gratuito",
  standard: "profesional-basico",
  premium: "profesional-premium",
};

function formatPrice(n: number | undefined | null) {
  if (n === undefined || n === null) return "0";
  return n.toLocaleString("es-AR");
}

function parseSubscriptionDate(dateStr: string): Date | null {
  const normalizedDate = dateStr.trim();
  if (!normalizedDate) return null;

  // Handle local timestamps without timezone (e.g. 2026-07-12T23:53:27.74)
  const localDateTimeMatch = normalizedDate.match(
    /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/,
  );

  if (localDateTimeMatch) {
    const [, year, month, day, hour, minute, second = "0", fraction = "0"] =
      localDateTimeMatch;

    const milliseconds = Number(fraction.slice(0, 3).padEnd(3, "0"));
    const localDate = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      milliseconds,
    );

    if (!Number.isNaN(localDate.getTime())) return localDate;
  }

  const parsedDate = new Date(normalizedDate);
  if (Number.isNaN(parsedDate.getTime())) return null;
  return parsedDate;
}

function formatDate(dateStr: string | undefined | null) {
  if (!dateStr) return "—";
  const date = parseSubscriptionDate(dateStr);
  if (!date) return "—";
  return date.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type DisplaySubscriptionStatus = "active" | "cancelled" | "past_due" | "none";

function normalizeSubscriptionStatus(
  status?: string | null,
): DisplaySubscriptionStatus {
  if (!status || status === "expired" || status === "pending" || status === "pending_payment") return "none";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  if (status === "past_due") return "past_due";
  return "active";
}

const statusLabels: Record<DisplaySubscriptionStatus, string> = {
  active: "Activa",
  cancelled: "Cancelada",
  past_due: "Pago pendiente",
  none: "Sin suscripción",
};

const statusIcons: Record<DisplaySubscriptionStatus, typeof Check> = {
  active: Check,
  cancelled: XCircle,
  past_due: AlertTriangle,
  none: AlertTriangle,
};

export default function SubscriptionSection() {
  const router = useRouter();
  const { sessionStatus, refreshSession } = useAuth();
  const comparePlans = useSearchParams().get("plans") === "1";
  const [showPlans, setShowPlans] = useState(comparePlans);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [localSubscription, setLocalSubscription] = useState<any>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submittingPlanId, setSubmittingPlanId] = useState<string | null>(null);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const isSubmittingAny = submittingPlanId !== null;
  const plansRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!comparePlans) return;
    setShowPlans(true);
    const frame = requestAnimationFrame(() => plansRef.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [comparePlans]);

  const showFeedback = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((current) => (current?.text === text ? null : current));
    }, 6000);
  };

  const { data: apiSubscription, isLoading: loadingSub } = useQuery({
    queryKey: ["professional-subscription"],
    queryFn: async () => {
      const token = await getAccessToken();
      const result = await getProfessionalSubscriptionAction({ token });
      return result?.data || result || null;
    },
  });

  const subscription = apiSubscription;

  const { data: availablePlans = staticPlans } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: async () => {
      const result = await getSubscriptionPricesAction();
      const apiPrices = Array.isArray(result?.data) ? result.data : [];
      if (apiPrices.length > 0) {
        return mergePlansWithSubscriptionPrices(staticPlans, apiPrices);
      }
      return staticPlans;
    },
  });

  const { data: mpPlans } = useQuery({
    queryKey: ["mercadopago-plans"],
    queryFn: async () => {
      const res = await getMercadoPagoPlansAction();
      return res?.data || {};
    },
  });

  const currentStatus = useMemo(
    () => normalizeSubscriptionStatus(subscription?.status),
    [subscription?.status],
  );

  const hasSubscription = useMemo(() => Boolean(subscription), [subscription]);

  const isActiveProPlan = useMemo(
    () => Boolean(sessionStatus) && currentStatus === "active",
    [sessionStatus, currentStatus],
  );

  // Plan activo según el API (null si no hay suscripción)
  const activePlanId = useMemo(
    () =>
      subscription?.plan ? (planNameToId[subscription.plan] ?? null) : null,
    [subscription?.plan],
  );

  // Fechas desde el API cuando estén disponibles
  const displayStartDate = useMemo(
    () => subscription?.started_at || subscription?.startDate || "",
    [subscription],
  );

  const displayNextPaymentDate = useMemo(
    () => subscription?.expires_at || subscription?.nextPaymentDate || "",
    [subscription],
  );

  const isExpired = useMemo(() => {
    if (subscription?.plan === "free") return true;
    const dateStr = subscription?.expires_at || subscription?.nextPaymentDate;
    if (!dateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiresAt = new Date(dateStr);
    expiresAt.setHours(0, 0, 0, 0);
    return today.getTime() >= expiresAt.getTime();
  }, [subscription]);

  const currentPlan = useMemo(() => {
    if (!hasSubscription) return null;

    const planId =
      activePlanId ||
      (subscription?.plan ? planNameToId[subscription.plan] : null);
    if (!planId) return null;

    return availablePlans.find((p) => p.id === planId) || null;
  }, [hasSubscription, activePlanId, subscription?.plan, availablePlans]);

  const displayAmount = useMemo(
    () =>
      subscription?.amount_paid ||
      subscription?.amount ||
      currentPlan?.price ||
      0,
    [subscription, currentPlan],
  );

  const handleCancelSubscription = async () => {
    setSubmittingPlanId("cancel");
    try {
      const isFreePlan =
        subscription?.plan === "free" || subscription?.plan === "gratuito";

      if (isFreePlan) {
        const token = await getAccessToken();
        const profId = subscription?.professional_id;
        if (!profId) throw new Error("No se pudo identificar al profesional");
        await cancelFreeSubscriptionAction({ id: profId, token });
      } else {
        await cancelMercadoPagoSubscriptionAction();
      }

      await refreshSession();
      setLocalSubscription((prev: any) => {
        const current = prev || apiSubscription;
        return current ? { ...current, status: "cancelled" } : current;
      });
      setShowCancelConfirm(false);

      // 👇 Refresca la pantalla independientemente del plan
      window.location.reload();
    } catch (error) {
      console.error("Error al cancelar suscripción:", error);
    } finally {
      setSubmittingPlanId(null);
    }
  };

  const activatePlan = async (planId: string) => {
    setSubmittingPlanId(planId);
    const continueOnboarding = Boolean(sessionStatus && !sessionStatus.company_name?.trim() && !sessionStatus.subscription);
    try {
      if (planId === "free" || planId === "gratuito") {
        const token = await getAccessToken();
        const result = await createProfessionalMeAction({ token });
        if (result?.serverError || !result?.data) {
          throw new Error(result?.serverError || "No se pudo activar el plan gratuito.");
        }
        if (continueOnboarding) localStorage.setItem("show_setup_on_login", "true");
        await refreshSession();
        if (continueOnboarding) {
          router.push(ROUTES.accountSetup);
          return;
        }
        showFeedback(
          "success",
          "Plan gratuito activado correctamente. ¡Bienvenido!",
        );
        window.location.reload();
      } else {
        const isPremium = planId === "profesional-premium";
        const mpPlanId =
          mpPlans?.[isPremium ? "PROFESIONAL-PREMIUM" : "PROFESIONAL-BASICO"];

        if (!mpPlanId) {
          console.error(
            `ID de Mercado Pago no encontrado para el plan: ${planId}`,
          );
          return;
        }

        const response = await createMercadoPagoSubscriptionAction({
          email: sessionStatus?.email || "",
          planId: mpPlanId,
          ...(continueOnboarding && { continueOnboarding: true }),
        });

        if (response?.data?.initPoint) {
          if (continueOnboarding) {
            localStorage.setItem("show_setup_on_login", "true");
            window.location.assign(response.data.initPoint);
          } else {
            window.open(response.data.initPoint, "_blank");
          }
        } else {
          console.error("No se recibió link de pago", response);
        }
      }
    } catch (error) {
      console.error("Error al procesar suscripción:", error);
      showFeedback("error", error instanceof Error ? error.message : "No se pudo activar el plan.");
    } finally {
      setSubmittingPlanId(null);
    }
  };

  const handleSelectPlan = (planId: string) => setPendingPlanId(planId);

  const StatusIcon = statusIcons[currentStatus];

  return (
    <div className="subscription-section">
      <div className="subscription-section__header">
        <div>
          <h1 className="subscription-section__title">Mi Suscripción</h1>
          <p className="subscription-section__subtitle">
            Gestioná tu plan y método de pago.
          </p>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`subscription-feedback subscription-feedback--${feedback.type}`}
        >
          <div className="subscription-feedback__icon">
            {feedback.type === "success" ? (
              <Check size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}
          </div>
          <span>{feedback.text}</span>
          <button
            type="button"
            className="subscription-feedback__close"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar mensaje"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Current plan card */}
      <div className="subscription-card">
        {hasSubscription && currentPlan ? (
          <>
            <div className="subscription-card__top">
              <div className="subscription-card__plan-info">
                <div
                  className={`subscription-card__icon ${currentPlan.recommended ? "subscription-card__icon--premium" : ""}`}
                >
                  {currentPlan.recommended ? (
                    <Zap size={24} />
                  ) : (
                    <Crown size={24} />
                  )}
                </div>
                <div>
                  <h2 className="subscription-card__plan-name">
                    {currentPlan.name}
                  </h2>
                  <p className="subscription-card__plan-desc">
                    {currentPlan.description}
                  </p>
                </div>
              </div>

              <div
                className={`subscription-card__status subscription-card__status--${currentStatus}`}
              >
                <StatusIcon size={14} />
                <span>{statusLabels[currentStatus]}</span>
              </div>
            </div>

            {/* Details grid */}
            <div className="subscription-card__details">
              <div className="subscription-detail">
                <div className="subscription-detail__icon">
                  <CreditCard size={18} />
                </div>
                <div className="subscription-detail__info">
                  <span className="subscription-detail__label">
                    Precio mensual
                  </span>
                  <span className="subscription-detail__value">
                    ${formatPrice(displayAmount)}/{currentPlan.period}
                  </span>
                </div>
              </div>

              <div className="subscription-detail">
                <div className="subscription-detail__icon">
                  <CalendarClock size={18} />
                </div>
                <div className="subscription-detail__info">
                  <span className="subscription-detail__label">
                    {activePlanId === "gratuito" ? "Vigencia" : "Próximo pago"}
                  </span>
                  <span className="subscription-detail__value">
                    {currentStatus === "cancelled" || !subscription
                      ? "—"
                      : activePlanId === "gratuito" && currentStatus === "active" ? "Sin vencimiento" : formatDate(displayNextPaymentDate)}
                  </span>
                </div>
              </div>

              <div className="subscription-detail">
                <div className="subscription-detail__icon">
                  <CalendarClock size={18} />
                </div>
                <div className="subscription-detail__info">
                  <span className="subscription-detail__label">
                    Suscripto desde
                  </span>
                  <span className="subscription-detail__value">
                    {subscription ? formatDate(displayStartDate) : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Features */}
            <div className="subscription-card__features">
              <h3 className="subscription-card__features-title">
                Tu plan incluye
              </h3>
              <ul className="subscription-card__features-list">
                {currentPlan.features.map((feat, i) => (
                  <li
                    key={i}
                    className={
                      feat.highlighted ? "subscription-feature--highlight" : ""
                    }
                  >
                    <Check size={16} />
                    <span>{feat.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="subscription-card__top">
            <div className="subscription-card__plan-info">
              <div className="subscription-card__icon">
                <Crown size={24} />
              </div>
              <div>
                <h2 className="subscription-card__plan-name">
                  Sin suscripción activa
                </h2>
                <p className="subscription-card__plan-desc">
                  Suscribite para activar tu perfil profesional y acceder a
                  todos los beneficios.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="subscription-card__actions">
          <button
            type="button"
            className="subscription-btn subscription-btn--change"
            onClick={() => {
              setShowPlans((v) => !v);
              if (!showPlans) {
                setTimeout(() => {
                  plansRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }, 50);
              }
            }}
          >
            <ArrowRightLeft size={18} />
            <span>
              {showPlans
                ? "Ocultar planes"
                : isActiveProPlan
                  ? "Cambiar de plan"
                  : "Suscribirse"}
            </span>
            {showPlans && <ChevronUp size={16} />}
          </button>

          {hasSubscription && isActiveProPlan && (
            <button data-action-tone="cancel"
              type="button"
              className="subscription-btn subscription-btn--cancel"
              onClick={() => setShowCancelConfirm(true)}
            >
              <XCircle size={18} />
              <span>Cancelar suscripción</span>
            </button>
          )}
        </div>
      </div>

      {/* Cancel confirmation */}
      {showCancelConfirm && (
        <div
          className="subscription-confirm-overlay"
          onClick={() => setShowCancelConfirm(false)}
        >
          <div
            className="subscription-confirm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="subscription-confirm__icon">
              <AlertTriangle size={28} />
            </div>
            <h3 className="subscription-confirm__title">
              ¿Cancelar suscripción?
            </h3>
            <p className="subscription-confirm__desc">
              {activePlanId === "gratuito"
                ? "Tu perfil profesional se desactivará al cancelar el plan. Podés volver a elegirlo más adelante."
                : "Perderás el acceso a las funcionalidades de tu plan al finalizar el período de facturación actual."}
            </p>
            <div className="subscription-confirm__actions">
              <button data-action-tone="cancel"
                type="button"
                className="subscription-btn subscription-btn--cancel-confirm"
                onClick={handleCancelSubscription}
                disabled={isSubmittingAny}
              >
                {submittingPlanId === "cancel" ? (
                  <>
                    <Loader2
                      className="animate-spin"
                      size={18}
                      style={{ marginRight: 8 }}
                    />
                    Cancelando...
                  </>
                ) : (
                  "Sí, cancelar"
                )}
              </button>
              <button
                type="button"
                className="subscription-btn subscription-btn--keep"
                onClick={() => setShowCancelConfirm(false)}
              >
                Mantener plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline plan cards */}
      {showPlans && (
        <div className="subscription-plans" ref={plansRef}>
          <h2 className="subscription-plans__title">Elegí tu nuevo plan</h2>
          <div className="subscription-plans__grid">
            {availablePlans.map((plan) => (
              <div
                key={plan.id}
                className={`subscription-plans__card subscription-plans__card--${plan.id} ${activePlanId !== null && plan.id === activePlanId ? "subscription-plans__card--current" : ""} ${plan.recommended ? "subscription-plans__card--recommended" : ""}`}
              >
                {plan.recommended && (
                  <div className="subscription-plans__badge">
                    <Star size={12} fill="currentColor" />
                    Recomendado
                  </div>
                )}
                {activePlanId !== null && plan.id === activePlanId ? (
                  <div className="subscription-plans__current-badge">
                    Plan actual
                  </div>
                ) : null}

                <div className="subscription-plans__card-header">
                  <div
                    className={`subscription-plans__icon ${plan.recommended ? "subscription-plans__icon--premium" : ""}`}
                  >
                    {plan.recommended ? <Zap size={22} /> : <Crown size={22} />}
                  </div>
                  <h3 className="subscription-plans__name">{plan.name}</h3>
                  <p className="subscription-plans__desc">{plan.description}</p>
                  {plan.notice && (
                    <div className="subscription-plans__free-alert">
                      <AlertTriangle size={18} />
                      <span>{plan.notice}</span>
                    </div>
                  )}
                </div>

                <div className="subscription-plans__pricing">
                  <span className="subscription-plans__currency">$</span>
                  <span className="subscription-plans__amount">
                    {formatPrice(plan.price)}
                  </span>
                  <span className="subscription-plans__period">
                    /{plan.period}
                  </span>
                </div>
                {plan.legend && (
                  <div className="subscription-plans__legend">
                    {plan.legend}
                  </div>
                )}

                <ul className="subscription-plans__features">
                  {plan.features.map((feat, i) => (
                    <li
                      key={i}
                      className={
                        feat.highlighted
                          ? "subscription-plans__feature--highlight"
                          : ""
                      }
                    >
                      <Check size={16} />
                      <span>{feat.text}</span>
                    </li>
                  ))}
                </ul>

                {(() => {
                  const isFreePlan =
                    plan.id === "gratuito" || plan.id === "free";
                  const isThisSubmitting = submittingPlanId === plan.id;
                  const isDisabled =
                    isSubmittingAny ||
                    (isFreePlan && hasSubscription && activePlanId !== "gratuito") ||
                    (currentStatus === "active" && plan.id === activePlanId) ||
                    (currentStatus === "cancelled" && !isExpired);

                  let btnText = "Elegir plan";
                  if (isThisSubmitting) btnText = "Procesando...";
                  else if (isFreePlan && hasSubscription && activePlanId !== "gratuito")
                    btnText = "No disponible";
                  else if (
                    currentStatus === "active" &&
                    plan.id === activePlanId
                  )
                    btnText = "Plan actual";
                  else if (currentStatus === "cancelled" && !isExpired) {
                    btnText =
                      plan.id === activePlanId
                        ? "Vigente hasta venc."
                        : "Esperar vencimiento";
                  }

                  return (
                    <button
                      type="button"
                      className={`subscription-plans__select-btn ${
                        isDisabled
                          ? "subscription-plans__select-btn--disabled"
                          : plan.recommended
                            ? "subscription-plans__select-btn--primary"
                            : ""
                      } ${isThisSubmitting ? "subscription-plans__select-btn--loading" : ""}`}
                      disabled={isDisabled}
                      onClick={() => handleSelectPlan(plan.id)}
                    >
                      {isThisSubmitting && (
                        <Loader2
                          className="animate-spin"
                          size={18}
                          style={{ marginRight: 8 }}
                        />
                      )}
                      {btnText}
                    </button>
                  );
                })()}
              </div>
            ))}
          </div>

          <div className="subscription-terms-note">
            <p>
              <strong>Las suscripciones son autorrenovables.</strong> El pago se
              cargará al método de pago asociado a Mercado Pago al confirmar la
              suscripción.
            </p>
            <ul>
              <li>
                La suscripción se renueva automáticamente cada mes, salvo que la
                canceles antes del próximo ciclo de facturación.
              </li>
              <li>
                El cobro de renovación se realiza dentro de las 24 horas previas
                al inicio del nuevo período.
              </li>
              <li>
                Puedes gestionar o cancelar tu suscripción desde la sección de
                suscripciones de la app o desde tu cuenta de Mercado Pago.
              </li>
            </ul>
            <p className="subscription-plans__footer-links">
              Para más información, consulta nuestros{" "}
              <Link href={ROUTES.terms} target="_blank" rel="noopener noreferrer">
                Términos y Condiciones
              </Link>{" "}
              y{" "}
              <Link href={ROUTES.privacy} target="_blank" rel="noopener noreferrer">
                Políticas de Privacidad
              </Link>.
            </p>
          </div>
        </div>
      )}
      <ProfessionalRequirementsDialog
        open={pendingPlanId !== null}
        onBack={() => setPendingPlanId(null)}
        onContinue={() => {
          const planId = pendingPlanId;
          setPendingPlanId(null);
          if (planId) void activatePlan(planId);
        }}
      />
    </div>
  );
}
