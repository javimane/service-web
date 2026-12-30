"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import QRCode from "qrcode";

const VEHICLE_NAMES: Record<string, string> = {
  bicycle: "Bicicleta",
  motorcycle: "Moto",
  car: "Auto",
  van: "Utilitario",
  truck: "Camión",
};

const STATE_NAMES: Record<string, string> = {
  accepted: "Fletero en camino al retiro",
  arrived: "Fletero en el punto de retiro",
  transit: "En viaje al destino",
  destination: "Fletero en el punto de entrega",
  returning: "En devolución al origen",
  returned: "Devolución completada",
  delivered: "Entrega realizada",
  cancelled: "Viaje cancelado",
  expired: "Viaje vencido",
};

type GuestData = {
  valid: boolean;
  reason?: string | null;
  stage: "pickup" | "delivery" | "return";
  opened?: boolean;
  shipment_status: string;
  trip_active?: boolean;
  request_new_link?: boolean;
  message?: string;
  expires_at?: string;
  rider?: {
    name: string;
    vehicle_code?: string;
    color?: string | null;
    plate?: string | null;
    has_selfie?: boolean;
  } | null;
  address?: string | null;
  items?: Array<{ name: string; count: number }>;
  total_packages?: number;
  eta_minutes?: number | null;
  position?: number[] | null;
  can_upload_loading_photo?: boolean;
  loading_uploaded?: boolean;
  loading_by?: string | null;
  loading_pending_approval?: boolean;
  incident_open?: boolean;
  refused?: boolean;
  refusal_reason?: string | null;
  code?: string | null;
  qr_payload?: string | null;
  code_warning?: string;
};

async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const factor = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * factor));
  canvas.height = Math.max(1, Math.round(bitmap.height * factor));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
  if (dataUrl.length > 90000) {
    throw new Error("La imagen es demasiado pesada. Intentá con otra foto.");
  }
  return dataUrl;
}

export default function GuestFreightAccessPage() {
  const params = useParams<{ token: string }>();
  // El fragmento no se envía al servidor, CDN ni a la vista previa.
  const [token,setToken]=useState("");
  useEffect(()=>{
    const read=()=>{
      const pathToken=typeof params?.token==='string'?params.token:'';
      const value=pathToken==='v'?location.hash.slice(1):pathToken;
      setToken(value);
    };
    read();
    window.addEventListener('hashchange',read);
    return ()=>window.removeEventListener('hashchange',read);
  },[params?.token]);
  return <GuestStagePage key={token} token={token}/>;
}
function GuestStagePage({token}:{token:string}){

  const [data, setData] = useState<GuestData | null>(null);
  const [sessionToken, setSessionToken] = useState<string>("");
  const [selfie, setSelfie] = useState<string>("");
  const [qrImage, setQrImage] = useState<string>("");
  const [previewPhoto, setPreviewPhoto] = useState<string>("");
  const [incidentPhoto, setIncidentPhoto] = useState<string>("");
  const [incidentType, setIncidentType] = useState<"missing" | "damaged" | "not_delivered" | "other">("damaged");
  const [incidentReason, setIncidentReason] = useState<string>("");
  const [showIncidentForm, setShowIncidentForm] = useState<boolean>(false);
  const [mismatchReason, setMismatchReason] = useState<string>("");
  const [showMismatchForm, setShowMismatchForm] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const mountedRef = useRef(true);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { "x-guest-token": token };
    if (sessionToken) h["x-guest-session"] = sessionToken;
    return h;
  }, [token, sessionToken]);

  const version = useRef(0);
  const conceal = useCallback(() => {
    version.current++;
    setData(null);
    setSelfie("");
    setQrImage("");
    setLoading(true);
  }, []);
  const fetchAccess = useCallback(async () => {
    if (document.hidden) return;
    if(!token){setLoading(false);return}
    const sequence = ++version.current;
    try {
      const res = await fetch("/api/private-shipments/guest/access", {
        method: "GET",
        headers: authHeaders(),
        cache: "no-store",
      });
      if (res.status === 401) {
        if (mountedRef.current && sequence === version.current) {
          setData({
            valid: false,
            reason: "revoked",
            stage: "pickup",
            shipment_status: "unknown",
            message: "Este enlace no es válido, venció o fue desactivado.",
            request_new_link: true,
          });
          setSelfie("");
          setQrImage("");
        }
        return;
      }
      const json = (await res.json()) as GuestData;
      if (!res.ok) {
        throw new Error((json as any)?.message || "No pudimos consultar el envío.");
      }
      if (mountedRef.current && sequence === version.current) {
        setError("");
        setData(json);
        if(!json.valid || json.incident_open || !json.code) setQrImage("");
        if (!json.valid) {
          setSelfie("");
          setQrImage("");
        }
      }
    } catch (e) {
      if (mountedRef.current && sequence === version.current) {
        setData(null);
        setSelfie("");
        setQrImage("");
        setError("No pudimos validar tu acceso. Reconectate para continuar.");
      }
    } finally {
      if (mountedRef.current && sequence === version.current) setLoading(false);
    }
  }, [token, authHeaders]);

  useEffect(() => {
    mountedRef.current = true;
    void fetchAccess();
    const timer = setInterval(() => void fetchAccess(), 15000);
    const onFocusOrOnline = () => {
      conceal();
      if (document.visibilityState === "visible") {
        void fetchAccess();
      }
    };
    window.addEventListener("offline", conceal);
    window.addEventListener("pageshow", onFocusOrOnline);
    window.addEventListener("online", onFocusOrOnline);
    window.addEventListener("pagehide", conceal);
    document.addEventListener("visibilitychange", onFocusOrOnline);
    return () => {
      version.current++;
      window.removeEventListener("offline", conceal);
      window.removeEventListener("pageshow", onFocusOrOnline);
      mountedRef.current = false;
      clearInterval(timer);
      window.removeEventListener("online", onFocusOrOnline);
      window.removeEventListener("pagehide", conceal);
      document.removeEventListener("visibilitychange", onFocusOrOnline);
    };
  }, [fetchAccess, conceal]);

  // Fetch approved rider selfie only while access is valid & session is active/opened
  useEffect(() => {
    if (!data?.valid || !data.opened || !data.rider?.has_selfie || selfie) return;
    let active = true;
    fetch("/api/private-shipments/guest/rider-selfie", {
      method: "GET",
      headers: authHeaders(),
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.portrait) setSelfie(json.portrait);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [data?.valid, data?.opened, data?.rider?.has_selfie, selfie, authHeaders]);

  // Generate QR image from server-provided payload when code is visible
  useEffect(() => {
    if (!data?.valid || !data.qr_payload || data.incident_open || !data.code) {
      setQrImage("");
      return;
    }
    let active = true;
    QRCode.toDataURL(data.qr_payload, { width: 260, margin: 1 })
      .then((url) => {
        if (active) setQrImage(url);
      })
      .catch(() => {
        if (active) setQrImage("");
      });
    return () => {
      active = false;
    };
  }, [data?.valid, data?.qr_payload,data?.code,data?.incident_open]);

  async function handleOpen() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/private-shipments/guest/open", {
        method: "POST",
        headers: { "x-guest-token": token, "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "No pudimos abrir el acceso.");
      version.current++;
      if (json.session_token) setSessionToken(json.session_token);
      if(!document.hidden && navigator.onLine) setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos abrir el acceso.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadLoadingPhoto() {
    if (!previewPhoto) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/private-shipments/guest/loaded", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ photo: previewPhoto }),
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "No pudimos subir la foto.");
      setPreviewPhoto("");
      setNotice("Foto guardada correctamente. Ya podés revisar el código de retiro.");
      await fetchAccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos subir la foto.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMismatchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/private-shipments/guest/incident", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ type: "mismatch", reason: mismatchReason.trim() }),
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "No pudimos registrar el aviso.");
      setShowMismatchForm(false);
      setNotice("Registramos el incidente y ocultamos el código. Avisamos al contratante y a soporte.");
      await fetchAccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos registrar el aviso.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeliveryIncidentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/private-shipments/guest/incident", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          type: incidentType,
          reason: incidentReason.trim(),
          photo: incidentPhoto || undefined,
        }),
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "No pudimos registrar el problema.");
      setShowIncidentForm(false);
      setIncidentReason("");
      setIncidentPhoto("");
      setNotice("Incidencia registrada. El cierre automático quedó bloqueado hasta que se resuelva.");
      await fetchAccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos registrar el problema.");
    } finally {
      setBusy(false);
    }
  }

  const cardStyle: React.CSSProperties = {
    background: "#fff",
    borderRadius: 16,
    padding: 18,
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    marginBottom: 14,
  };

  useEffect(()=>{
    if(!data?.expires_at)return;
    const delay=Date.parse(data.expires_at)-Date.now();
    if(!Number.isFinite(delay)||delay<=0||!data.valid)return;
    const timeout=setTimeout(()=>{conceal();void fetchAccess()}, Math.min(delay,2147483647));
    return ()=>clearTimeout(timeout);
  },[data?.expires_at,data?.valid,conceal,fetchAccess]);

  if (loading) {
    return (
      <main style={{ maxWidth: 480, margin: "0 auto", padding: 20, fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Sercio · Envío particular</h1>
        <p>Verificando enlace...</p>
      </main>
    );
  }

  if (!data || !data.valid) {
    return (
      <main style={{ maxWidth: 480, margin: "0 auto", padding: 20, fontFamily: "system-ui, sans-serif" }}>
        <section style={cardStyle}>
          <h1 style={{ fontSize: 22, marginTop: 0 }}>Enlace no disponible</h1>
          <p>{data?.message || error || "Este enlace venció, fue desactivado o la etapa ya terminó."}</p>
          {data?.refused && data.refusal_reason && (
            <p style={{ color: "#b91c1c" }}>{data.refusal_reason}</p>
          )}
          {data?.request_new_link && (
            <p style={{ color: "#374151", fontWeight: 500 }}>
              El viaje sigue en curso. Pedile un enlace nuevo al contratante desde Mis envíos.
            </p>
          )}
        </section>
      </main>
    );
  }

  const stageTitle =
    data.stage === "pickup"
      ? "Retiro de la carga"
      : data.stage === "delivery"
        ? "Seguimiento y entrega"
        : "Devolución al origen";

  // Explicit interaction gate so messaging app previews never count as "Abierto"
  if (!sessionToken || !data.opened) {
    return (
      <main style={{ maxWidth: 480, margin: "0 auto", padding: 20, fontFamily: "system-ui, sans-serif" }}>
        <section style={cardStyle}>
          <p style={{ fontSize: 13, color: "#6b7280", margin: 0 }}>Sercio · Envío particular</p>
          <h1 style={{ fontSize: 22, margin: "8px 0" }}>{stageTitle}</h1>
          <p style={{ color: "#374151", lineHeight: 1.5 }}>
            No necesitás instalar la app ni crear una cuenta. Tocá el botón para ver los datos actualizados del viaje.
          </p>
          {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleOpen()}
            style={{
              width: "100%",
              padding: "14px 18px",
              borderRadius: 12,
              border: "none",
              background: "#111827",
              color: "#fff",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {busy ? "Abriendo..." : "Ver datos del envío"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16, fontFamily: "system-ui, sans-serif", color: "#111827" }}>
      <header style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>Sercio · Acceso temporal de invitado</p>
        <h1 style={{ fontSize: 22, margin: "4px 0" }}>{stageTitle}</h1>
        <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 999, background: "#e5e7eb", fontSize: 13, fontWeight: 600 }}>
          {STATE_NAMES[data.shipment_status] || data.shipment_status}
        </span>
      </header>

      {error && <div role="alert" style={{ ...cardStyle, background: "#fef2f2", color: "#991b1b" }}>{error}</div>}
      {notice && <div style={{ ...cardStyle, background: "#ecfdf5", color: "#065f46" }}>{notice}</div>}

      {data.refused && (
        <section style={{ ...cardStyle, background: "#fef2f2", color: "#991b1b" }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Retiro rechazado en origen</h2>
          <p>{data.refusal_reason || "El fletero rechazó la carga en el origen."}</p>
        </section>
      )}

      {data.incident_open && (
        <section style={{ ...cardStyle, background: "#fff7ed", color: "#9a3412" }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Incidencia abierta</h2>
          <p>
            {data.stage === "pickup"
              ? "El código de retiro quedó oculto y bloqueado hasta que soporte y el contratante revisen la identidad del fletero."
              : "La confirmación de entrega por código quedó bloqueada hasta resolver el problema informado."}
          </p>
        </section>
      )}

      {data.rider && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Fletero asignado</h2>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {selfie ? (
              <img
                src={selfie}
                alt="Selfie aprobada del fletero asignado"
                style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 12, border: "1px solid #e5e7eb" }}
              />
            ) : (
              <div style={{ width: 84, height: 84, borderRadius: 12, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#6b7280", textAlign: "center", padding: 6 }}>
                Sin foto disponible
              </div>
            )}
            <div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>{data.rider.name}</p>
              <p style={{ margin: "4px 0", fontSize: 14, color: "#374151" }}>
                Vehículo: {VEHICLE_NAMES[data.rider.vehicle_code || ""] || data.rider.vehicle_code || "No informado"}
              </p>
              {data.rider.color && <p style={{ margin: "2px 0", fontSize: 14, color: "#374151" }}>Color: {data.rider.color}</p>}
              {data.rider.plate && <p style={{ margin: "2px 0", fontSize: 14, color: "#374151" }}>Patente: <strong>{data.rider.plate}</strong></p>}
            </div>
          </div>
        </section>
      )}

      <section style={cardStyle}>
        <h2 style={{ fontSize: 17, marginTop: 0 }}>Detalles del viaje</h2>
        {data.address && <p style={{ margin: "4px 0" }}><strong>Dirección:</strong> {data.address}</p>}
        {data.eta_minutes != null && <p style={{ margin: "4px 0" }}><strong>Llegada estimada:</strong> ~{data.eta_minutes} min</p>}
        <p style={{ margin: "4px 0" }}><strong>Cantidad de bultos:</strong> {data.total_packages ?? 0}</p>
        {data.stage === "pickup" && data.items && data.items.length > 0 && (
          <ul style={{ paddingLeft: 18, margin: "8px 0 0" }}>
            {data.items.map((item, i) => (
              <li key={i}>{item.count}× {item.name}</li>
            ))}
          </ul>
        )}
        {data.position?.[0] != null && (
          <a
            href={`https://maps.google.com/?q=${data.position.join(",")}`}
            target="_blank"
            rel="noreferrer"
            style={{ display: "inline-block", marginTop: 10, color: "#2563eb", fontWeight: 600 }}
          >
            Ver ubicación del fletero en el mapa
          </a>
        )}
      </section>

      {data.stage==="return" && !data.code && !data.incident_open && <p>Esperá que el fletero registre la llegada al origen. Revisá los bultos antes de confirmar el regreso.</p>}
      {data.stage === "pickup" && data.can_upload_loading_photo && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Foto de la carga en el vehículo</h2>
          <p style={{ fontSize: 14, color: "#374151" }}>
            El fletero ya llegó al origen. Sacá o subí una foto clara de cómo quedó ubicada la carga en el vehículo para habilitar el código de retiro.
          </p>
          {!previewPhoto ? (
            <label style={{ display: "block", width: "100%", textAlign: "center", padding: 12, borderRadius: 12, border: "2px dashed #9ca3af", cursor: "pointer", fontWeight: 600 }}>
              Sacar o elegir foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    setError("");
                    setPreviewPhoto(await compressPhoto(file));
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "No pudimos leer la foto.");
                  }
                }}
              />
            </label>
          ) : (
            <div>
              <img src={previewPhoto} alt="Vista previa de la carga" style={{ width: "100%", borderRadius: 12, marginBottom: 10 }} />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPreviewPhoto("")}
                  style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #d1d5db", background: "#fff" }}
                >
                  Volver a tomar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleUploadLoadingPhoto()}
                  style={{ flex: 1, padding: 12, borderRadius: 10, border: "none", background: "#111827", color: "#fff", fontWeight: 600 }}
                >
                  {busy ? "Enviando..." : "Enviar foto"}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {data.stage === "pickup" && data.loading_pending_approval && (
        <section style={{ ...cardStyle, background: "#eff6ff", color: "#1e40af" }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Esperando aprobación del contratante</h2>
          <p style={{ margin: 0 }}>
            El fletero subió la foto de la carga. El código de retiro se habilitará cuando el contratante la revise y apruebe.
          </p>
        </section>
      )}

      {data.code && !data.incident_open && (
        <section style={{ ...cardStyle, textAlign: "center", border: "2px solid #111827" }}>
          <h2 style={{ fontSize: 17, marginTop: 0 }}>
            {data.stage === "pickup"
              ? "Código de retiro"
              : data.stage === "delivery"
                ? "Código de entrega"
                : "Código de devolución"}
          </h2>
          {qrImage && (
            <img src={qrImage} alt="QR del código" width={220} height={220} style={{ margin: "0 auto 10px", display: "block" }} />
          )}
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 6, margin: "8px 0" }}>
            {data.code}
          </div>
          <p style={{ fontSize: 14, color: "#374151", background: "#f9fafb", padding: 10, borderRadius: 10 }}>
            {data.code_warning}
          </p>
        </section>
      )}

      {data.stage === "pickup" && !data.incident_open && (
        <section style={cardStyle}>
          {!showMismatchForm ? (
            <button
              type="button"
              onClick={() => setShowMismatchForm(true)}
              style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #dc2626", background: "#fff", color: "#dc2626", fontWeight: 600 }}
            >
              El fletero o el vehículo no coincide
            </button>
          ) : (
            <form onSubmit={(e) => void handleMismatchSubmit(e)}>
              <p style={{ fontWeight: 600, marginTop: 0 }}>Informar diferencia</p>
              <textarea
                value={mismatchReason}
                onChange={(e) => setMismatchReason(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Explicá brevemente qué no coincide (opcional)"
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #d1d5db", marginBottom: 8 }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setShowMismatchForm(false)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #d1d5db", background: "#fff" }}>
                  Cancelar
                </button>
                <button type="submit" disabled={busy} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#dc2626", color: "#fff", fontWeight: 600 }}>
                  Bloquear y avisar
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {data.stage !== "pickup" && !data.incident_open && (
        <section style={cardStyle}>
          {!showIncidentForm ? (
            <button
              type="button"
              onClick={() => setShowIncidentForm(true)}
              style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #d97706", background: "#fff", color: "#b45309", fontWeight: 600 }}
            >
              Informar un problema en la entrega
            </button>
          ) : (
            <form onSubmit={(e) => void handleDeliveryIncidentSubmit(e)}>
              <h3 style={{ fontSize: 16, marginTop: 0 }}>Informar problema</h3>
              <label style={{ display: "block", marginBottom: 8 }}>
                Tipo de problema
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value as any)}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #d1d5db", marginTop: 4 }}
                >
                  <option value="damaged">Daños en la carga</option>
                  <option value="missing">Faltantes</option>
                  <option value="not_delivered">Entrega no realizada</option>
                  <option value="other">Otro problema</option>
                </select>
              </label>
              <label style={{ display: "block", marginBottom: 8 }}>
                Descripción
                <textarea
                  required
                  value={incidentReason}
                  onChange={(e) => setIncidentReason(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="Contanos qué ocurrió"
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #d1d5db", marginTop: 4 }}
                />
              </label>
              <label style={{ display: "block", marginBottom: 10, fontSize: 14 }}>
                Foto opcional
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) {
                      setIncidentPhoto("");
                      return;
                    }
                    try {
                      setIncidentPhoto(await compressPhoto(file));
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Foto inválida.");
                    }
                  }}
                />
              </label>
              {incidentPhoto && <img src={incidentPhoto} alt="Evidencia" style={{ width: 140, borderRadius: 8, marginBottom: 8 }} />}
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setShowIncidentForm(false)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #d1d5db", background: "#fff" }}>
                  Cancelar
                </button>
                <button type="submit" disabled={busy} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#b45309", color: "#fff", fontWeight: 600 }}>
                  Enviar informe
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
