"use client";
import Navbar from "@/components/Navbar/Navbar";
import { useEffect, useState, useRef } from "react";
import GoogleMapPickerModal from "@/components/GoogleMapPickerModal/GoogleMapPickerModal";
import { getCardConfig, tokenizePayway } from "@/services/cardPayments";
import QRCode from "qrcode";
import { Courier, type Driver } from "../mis-fletes/Courier";
import { apiClient } from "@/services/apiClient";
import { API_BASE_URL } from "@/services/api.config";
import "./freight.css";
import FareMap, { type FreightMap, type Fare } from "./FareMap";

const api = API_BASE_URL + "/api/private-shipments";
const vehicles: Record<string, string> = {
  bicycle: "Bicicleta",
  motorcycle: "Moto",
  car: "Auto",
  van: "Utilitario",
  truck: "Camión",
};
const states: Record<string, string> = {
  paying: "Esperando el pago",
  searching: "Buscando rider",
  accepted: "En camino al retiro",
  arrived: "En el origen",
  transit: "En viaje",
  destination: "En destino",
  returning: "En devolución",
  returned: "Devuelto",
  cancelled: "Cancelado",
  expired: "Vencido",
  delivered: "Entregado",
};

type Area = { id: number; name: string; province_id: number; province: string };
type Option = {
  pickup_minutes: number;
  travel_minutes: number;
  id: string;
  vehicle: string;
  total: number;
  km: number;
  moving: number;
  waiting: number;
};
type GuestStageSummary = {
  status: string;
  can_share: boolean;
  finished: boolean;
  blocked_reason: string | null;
  active_count: number;
  last_generated_at: string | null;
  opened_at: string | null;
  contact_name: string;
  phone_last4: string;
};
type Trip = Option & {
  courier?: Driver;
  buyer_delivers?: boolean;
  buyer_receives?: boolean;
  loading_confirmed?: boolean;
  loading_uploaded?: boolean;
  loading_by?: string | null;
  loading_approved?: boolean;
  loading_pending_approval?: boolean;
  loading_photo?: string | null;
  loading_at?: string;
  pickup_qr_payload?: string;
  delivery_qr_payload?: string;
  return_qr_payload?: string;
  rider_mismatch_reported_at?: string | null;
  delivery_incident_reported_at?: string | null;
  identity_incident_open?: boolean;
  refused?: boolean;
  card_pending?: boolean;
  status: string;
  amount: number;
  qr: string;
  pickup_code: string | null;
  delivery_code: string | null;
  return_arrived?: boolean;
  return_code?: string | null;
  position: number[] | null;
  cancel_fee: number;
  return_fee: number;
  refund_due: number;
  refund_reference: string;
  incident: string;
  origin: { address: string; name?: string; phone?: string };
  destination: { address: string; name?: string; phone?: string };
  guest_links?: {
    pickup: GuestStageSummary;
    delivery: GuestStageSummary;
    return: GuestStageSummary;
  };
};
function FreightQr({value}:{value:string}){
  const [image,setImage]=useState("");
  useEffect(()=>{
    let alive=true;
    void QRCode.toDataURL(value,{width:216,margin:2}).then(src=>{if(alive)setImage(src)}).catch(()=>{if(alive)setImage("")});
    return ()=>{alive=false}
  },[value]);
  return image?<img alt="QR para validar la etapa en persona" width={216} height={216} src={image}/>:null
}

type GeneratedLink = {
  id: string;
  stage: "pickup" | "delivery" | "return";
  mode?: "share" | "rotate";
  url: string;
  path: string;
  expires_at: string;
  contact_name: string;
  phone_last4: string;
  warning: string;
  message: string;
  whatsapp_url: string;
};

const pesos = (n: number) =>
  Number(n).toLocaleString("es-AR", { style: "currency", currency: "ARS" });

function Endpoint({
  title,
  areas,
  invalidate,
  isSelf,
  onToggleSelf,
  profileName,
  profilePhone,
}: {
  title: string;
  areas: Area[];
  invalidate: () => void;
  isSelf: boolean;
  onToggleSelf: (checked: boolean) => void;
  profileName: string;
  profilePhone: string;
}) {
  const [map, setMap] = useState(false);
  const [coords, setCoords] = useState("");
  const [saved, setSaved] = useState<
    { id: string; address: string; latitude: number; longitude: number; department_id: number }[]
  >([]);
  const [address, setAddress] = useState("");
  const [areaId, setAreaId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    void apiClient<typeof saved>(api + "/addresses").then(setSaved).catch(() => setSaved([]));
  }, []);

  useEffect(() => {
    if (isSelf) {
      if (profileName) setName(profileName);
      if (profilePhone) setPhone(profilePhone);
    }
  }, [isSelf, profileName, profilePhone]);

  const [error, setError] = useState("");
  return (
    <fieldset>
      <legend>{title}</legend>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <input
          type="checkbox"
          style={{ width: "auto" }}
          checked={isSelf}
          onChange={(e) => {
            onToggleSelf(e.target.checked);
            invalidate();
          }}
        />
        {title === "Retiro" ? "Yo entrego la carga" : "Yo recibo la carga"}
      </label>
      {saved.length > 0 && (
        <label>
          Usar una dirección guardada
          <select
            value=""
            onChange={(event) => {
              const place = saved.find((row) => row.id === event.target.value);
              if (place) {
                setAddress(place.address);
                setAreaId(String(place.department_id));
                setCoords(place.latitude + ", " + place.longitude);
              }
            }}
          >
            <option value="">Elegí una dirección</option>
            {saved.map((a) => (
              <option key={a.id} value={a.id}>
                {a.address}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Dirección y referencias
        <input
          required
          name="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          maxLength={300}
          placeholder="Calle, número, piso y localidad"
        />
      </label>
      <label>
        Departamento
        <select required name="area" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
          <option value="">Elegí una zona</option>
          {areas.map((a) => (
            <option value={a.id} key={a.id}>
              {a.province} · {a.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Coordenadas del punto
        <input
          name="coords"
          value={coords}
          onChange={(e) => setCoords(e.target.value)}
          required
          placeholder="-32.89, -68.84"
        />
      </label>
      <button
        type="button"
        onClick={() =>
          navigator.geolocation.getCurrentPosition(
            (p) => {
              setCoords(p.coords.latitude + ", " + p.coords.longitude);
              setAreaId("");
              invalidate();
              setError("");
            },
            () => setError("Pegá las coordenadas desde el mapa."),
          )
        }
      >
        Usar mi ubicación
      </button>
      <button type="button" onClick={() => setMap(true)}>
        Elegir en Google Maps
      </button>
      {map && (
        <GoogleMapPickerModal
          isOpen
          onClose={() => setMap(false)}
          title={title}
          initialLat={Number(coords.split(",")[0]) || null}
          initialLng={Number(coords.split(",")[1]) || null}
          onSelectAddress={(p) => {
            setMap(false);
            setCoords(p.lat + ", " + p.lng);
            setAddress(p.formattedAddress || [p.street, p.number].join(" "));
            const zone = areas.find(
              (a) =>
                a.province.toLowerCase() === p.province.toLowerCase() &&
                a.name.toLowerCase() === p.department.toLowerCase(),
            );
            setAreaId(zone ? String(zone.id) : "");
            setError("");
            invalidate();
          }}
        />
      )}
      {error && <p>{error}</p>}
      <label>
        Nombre de quien {title === "Retiro" ? "entrega" : "recibe"}
        <input
          required
          name="name"
          maxLength={90}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Teléfono con código de área
        <input
          name="phone"
          type="tel"
          required
          placeholder="2611234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
    </fieldset>
  );
}

function TripCard({ busy, pay }: { busy: boolean; pay: (data: unknown) => Promise<void> }) {
  const [error, show] = useState("");
  const [pending, wait] = useState(false);
  const lock = useRef(false);
  return (
    <details>
      <summary>Pagar con débito o crédito</summary>
      <p>Un pago. Usamos la dirección predeterminada del perfil para facturación.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || lock.current) return;
          const form = e.currentTarget;
          const fields = new FormData(form);
          const get = (key: string) => String(fields.get(key) ?? "").trim();
          lock.current = true;
          wait(true);
          show("");
          try {
            const config = await getCardConfig();
            const token = await tokenizePayway(config, {
              number: get("number"),
              holder: get("holder"),
              dni: get("dni"),
              expiry: get("expiry"),
              cvv: get("cvv"),
              type: get("type") === "debit" ? "debit" : "credit",
            });
            form.reset();
            await pay({ ...token, payment_method: "payway_card" });
          } catch (err) {
            show(err instanceof Error ? err.message : "Revisá la tarjeta.");
          } finally {
            lock.current = false;
            wait(false);
          }
        }}
      >
        <label>
          Tarjeta
          <select name="type">
            <option value="debit">Débito</option>
            <option value="credit">Crédito</option>
          </select>
        </label>
        <label>
          Número
          <input name="number" autoComplete="cc-number" inputMode="numeric" required maxLength={23} />
        </label>
        <label>
          Titular
          <input name="holder" autoComplete="cc-name" required maxLength={80} />
        </label>
        <label>
          DNI del titular
          <input name="dni" inputMode="numeric" required pattern="[0-9]{7,8}" />
        </label>
        <label>
          Vencimiento MM/AA
          <input name="expiry" autoComplete="cc-exp" required pattern="[0-9]{2}/[0-9]{2}" />
        </label>
        <label>
          Código de seguridad
          <input type="password" name="cvv" inputMode="numeric" autoComplete="cc-csc" required pattern="[0-9]{3,4}" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || pending}>{pending ? "Procesando…" : "Confirmar pago con tarjeta"}</button>
      </form>
    </details>
  );
}

function AssignedRider({ id }: { id: string }) {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    void apiClient<{ portrait: string }>(api + "/" + id + "/rider/selfie", {
      method: "GET",
      cache: "no-store",
    })
      .then((res) => {
        if (live) setPhoto(res.portrait);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [id, attempt]);
  return (
    <section aria-label="Identificación de tu fletero">
      <h4>Tu fletero asignado</h4>
      {photo ? (
        <img
          src={photo}
          width={160}
          height={180}
          style={{ objectFit: "contain", borderRadius: 12 }}
          alt="Selfie del fletero asignado"
        />
      ) : error ? (
        <button
          type="button"
          onClick={() => {
            setError(false);
            retry((n) => n + 1);
          }}
        >
          Reintentar ver foto
        </button>
      ) : (
        <p>Cargando foto…</p>
      )}
      <p>
        Compará la cara con la foto antes de entregar la carga. Si no coincide, conservá el código e
        informá el problema.
      </p>
    </section>
  );
}

function Payment({ qr }: { qr: string }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    void QRCode.toDataURL(qr, { width: 300 }).then(setImage).catch(() => setImage(""));
  }, [qr]);
  return (
    <div>
      {image && <img src={image} width={250} alt="QR para abonar el envío" />}
      <p>Pagá con tu billetera. La búsqueda empieza al confirmar la acreditación.</p>
      <textarea readOnly value={qr} onFocus={(e) => e.target.select()} aria-label="Código de pago" />
    </div>
  );
}

function ShareLinkModal({
  tripId,
  link,
  onClose,
  onRotate,
  busy,
}: {
  tripId: string;
  link: GeneratedLink;
  onClose: () => void;
  onRotate: () => void;
  busy: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function recordShare(channel: "whatsapp" | "copy" | "native") {
    try {
      await apiClient(`${api}/${tripId}/guest-links/${link.stage}/share-event`, {
        method: "POST",
        body: JSON.stringify({ link_id: link.id, channel }),
      });
    } catch {
      // Non-blocking audit log
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          padding: 20,
          maxWidth: 440,
          width: "100%",
          boxShadow: "0 12px 32px rgba(0,0,0,0.2)",
        }}
      >
        <h3 style={{ marginTop: 0 }}>
          {link.stage === "pickup"
            ? "Compartir enlace de retiro"
            : link.stage === "delivery"
              ? "Compartir enlace de entrega"
              : "Compartir enlace de devolución"}
        </h3>
        <p style={{ margin: "6px 0" }}>
          <strong>Contacto:</strong> {link.contact_name} (teléfono terminado en{" "}
          <strong>{link.phone_last4}</strong>)
        </p>
        <p
          style={{
            background: "#fff7ed",
            color: "#9a3412",
            padding: 10,
            borderRadius: 10,
            fontSize: 13,
          }}
        >
          {link.warning}
        </p>
        <textarea
          readOnly
          value={link.message}
          rows={5}
          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", marginBottom: 10 }}
        />
        <div style={{ display: "grid", gap: 8 }}>
          <a
            href={link.whatsapp_url}
            target="_blank"
            rel="noreferrer"
            onClick={() => void recordShare("whatsapp")}
            style={{
              display: "block",
              textAlign: "center",
              padding: 12,
              borderRadius: 10,
              background: "#16a34a",
              color: "#fff",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Enviar por WhatsApp
          </a>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link.url);
                setCopied(true);
                void recordShare("copy");
                setTimeout(() => setCopied(false), 3000);
              } catch {
                // fallback handled visually
              }
            }}
            style={{ padding: 12, borderRadius: 10, border: "1px solid #111827", background: "#fff", fontWeight: 600 }}
          >
            {copied ? "Enlace copiado" : "Copiar enlace"}
          </button>
          {canNativeShare && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.share({
                    title: "Sercio · Envío particular",
                    text: link.message,
                  });
                  void recordShare("native");
                } catch {
                  // user cancelled
                }
              }}
              style={{ padding: 12, borderRadius: 10, border: "1px solid #6b7280", background: "#fff", fontWeight: 600 }}
            >
              Compartir por otra aplicación
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onRotate}
            style={{ padding: 10, borderRadius: 10, border: "1px solid #dc2626", background: "#fff", color: "#dc2626", fontWeight: 600 }}
          >
            Desactivar enlaces y crear uno nuevo
          </button>
          <button type="button" onClick={onClose} style={{ padding: 10 }}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

function FreightNotice(){
 return <aside style={{padding:"14px 16px",margin:"12px 0",borderLeft:"4px solid #e97521",background:"var(--bg-card)",borderRadius:10}}>
 <strong>Quién transporta y protege tu carga</strong>
 <p>Sercio aporta la aplicación para contratar y seguir el viaje. El fletero independiente se ocupa del traslado, la custodia y los seguros. Sercio no asegura la mercadería. Podés pedirle al fletero la constancia de cobertura antes del retiro.</p>
 <p>Para ofrecer viajes, el fletero debe subir y mantener vigente la documentación exigida, cumplir las normas de tránsito y respetar los límites de carga del vehículo. Ante daños o faltantes, informá el problema antes de confirmar la entrega y conservá las fotos para el reclamo.</p>
 <a href="/terminos#fletes" target="_blank" rel="noopener noreferrer" style={{textDecoration:"underline"}}>Ver condiciones de fletes, seguros y reclamos ↗</a>
 </aside>
}

export default function PrivateShipments() {
  return (
    <>
      <Navbar />
      <ShipmentForm />
    </>
  );
}

function ShipmentForm() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [items, setItems] = useState([0]);
  const [options, setOptions] = useState<Fare[]>([]);
  const [route, setRoute] = useState<FreightMap>();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState("");
  const [buyerDelivers, setBuyerDelivers] = useState(false);
  const [buyerReceives, setBuyerReceives] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [quoteSummary, setQuoteSummary] = useState<{
    originAddress: string;
    originName: string;
    originPhone: string;
    destAddress: string;
    destName: string;
    destPhone: string;
  } | null>(null);
  const [activeShareLink, setActiveShareLink] = useState<{
    tripId: string;
    link: GeneratedLink;
  } | null>(null);
  const [editingContact, setEditingContact] = useState<{
    tripId: string;
    stage: "pickup" | "delivery" | "return";
    name: string;
    phone: string;
  } | null>(null);

  async function prepare(file: File, tripId?: string) {
    if (!tripId) setPhoto("");
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const factor = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * factor));
      canvas.height = Math.max(1, Math.round(bitmap.height * factor));
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const picture = canvas.toDataURL("image/jpeg", 0.65);
      if (picture.length > 90000) throw Error();
      if (tripId) {
        await apiClient(api + "/" + tripId + "/loaded", {
          method: "POST",
          body: JSON.stringify({ photo: picture }),
        });
        await refresh();
        setError("");
      } else setPhoto(picture);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos procesar la foto.");
    } finally {
      setBusy(false);
    }
  }

  const [error, setError] = useState("");
  const order = useRef(0);
  async function refresh() {
    const n = ++order.current;
    const rows = await apiClient<Trip[]>(api);
    if(n!==order.current||document.hidden||!navigator.onLine)return;
    setTrips(rows);
    const target=window.location.hash.slice(1);
    if(target && rows.some(row=>row.id===target)){
      window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
      requestAnimationFrame(()=>document.getElementById(target)?.scrollIntoView?.({block:"center"}));
    }
    setActiveShareLink(current=>{
      if (!current) return null;
      const link=current.link;
      const stage=rows.find(row=>row.id===current.tripId)?.guest_links?.[link.stage];
      return stage?.can_share && stage.active_count>0 && Date.parse(link.expires_at)>Date.now()?current:null;
    });
  }
  useEffect(() => {
    void apiClient<Area[]>(api + "/areas")
      .then(setAreas)
      .catch(() => setError("Ingresá a tu cuenta para cotizar."));
    void apiClient<{ display_name?: string; first_name?: string; last_name?: string; phone?: string; phone_number?: string }>(
      API_BASE_URL + "/api/profiles/me",
    )
      .then((p) => {
        setProfileName(
          p.display_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || "",
        );
        setProfilePhone((p.phone_number || p.phone || "").replace(/[^+0-9]/g,""));
      })
      .catch(() => undefined);
    const clearSensitive = () => {order.current++;setTrips([]);setActiveShareLink(null);setEditingContact(null)};
    const update = () => {
      if(document.hidden || !navigator.onLine){clearSensitive();return}
      void refresh().catch(()=>{clearSensitive();setError("No se pudo comprobar el estado. Volvé a conectarte.")})
    };
    update();
    const timer=setInterval(update,15000);
    window.addEventListener("offline",clearSensitive);
    window.addEventListener("online",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(timer);window.removeEventListener("offline",clearSensitive);window.removeEventListener("online",update);document.removeEventListener("visibilitychange",update);};
  }, []);

  async function requestGuestLink(
    tripId: string,
    stage: "pickup" | "delivery" | "return",
    mode: "share" | "rotate",
  ) {
    if (busy) return;
    if (
      mode === "rotate" &&
      !window.confirm(
        "Se desactivarán de inmediato todos los enlaces, sesiones abiertas y el código anterior si ya estaba visible. ¿Continuar?",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const link = await apiClient<GeneratedLink>(`${api}/${tripId}/guest-links/${stage}`, {
        method: "POST",
        body: JSON.stringify({ mode }),
      });
      if(document.hidden || !navigator.onLine)return;
      setActiveShareLink({ tripId, link });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos generar el enlace.");
    } finally {
      setBusy(false);
    }
  }

  async function send(path: string, body: unknown) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (!photo && path.endsWith("/pay"))
        throw Error("Adjuntá una foto de la carga antes de pagar.");
      if (photo && path.endsWith("/pay")) {
        await apiClient(api + "/" + path.replace("/pay", "/photo/upload"), {
          method: "POST",
          body: JSON.stringify({ photo }),
        });
      }
      const result = await apiClient<{ options?: Fare[]; map?: FreightMap }>(
        api + "/" + path,
        { method: "POST", body: JSON.stringify(body) },
      );
      if (result.options) {
        setRoute(result.map);
        setOptions(result.options);
        if (!result.map && result.options.length)
          setError("Actualizá la API para ver el mapa de fletes.");
        if (!result.options.length)
          setError("No hay vehículos disponibles para esa carga y recorrido.");
      } else {
        setOptions([]);
        setPhoto("");
        await refresh();
      }
    } catch (e) {
      if (path.endsWith("/pay")) {
        setOptions([]);
        await refresh().catch(() => {});
      }
      setError(e instanceof Error ? e.message : "Revisá el envío antes de reintentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="freight">
      <h1>Enviar un paquete</h1>
      <form
        onChange={() => setOptions([])}
        onSubmit={(e) => {
          e.preventDefault();
          const sections = Array.from(e.currentTarget.querySelectorAll("fieldset"));
          function read(block: HTMLElement) {
            return Object.fromEntries(
              Array.from(block.querySelectorAll("input,select")).map((el) => {
                const field = el as HTMLInputElement;
                return [
                  field.name,
                  field.type === "checkbox"
                    ? field.checked
                    : field.type === "number"
                      ? Number(field.value)
                      : field.value,
                ];
              }),
            );
          }
          function location(block: HTMLElement) {
            const row = read(block);
            const [latitude, longitude] = String(row.coords).split(",").map(Number);
            const area = areas.find((a) => a.id === Number(row.area));
            return {
              ...row,
              latitude,
              longitude,
              province_id: area?.province_id,
              department_id: area?.id,
            };
          }
          const origin = location(sections[0]);
          const destination = location(sections[1]);
          setQuoteSummary({
            originAddress: String((origin as any).address ?? ""),
            originName: String((origin as any).name ?? ""),
            originPhone: String((origin as any).phone ?? ""),
            destAddress: String((destination as any).address ?? ""),
            destName: String((destination as any).name ?? ""),
            destPhone: String((destination as any).phone ?? ""),
          });
          void send("quotes", {
            origin,
            destination,
            buyer_delivers: buyerDelivers,
            buyer_receives: buyerReceives,
            cargo_confirmed: true,
            items: sections.slice(2).map(read),
          });
        }}
      >
        <div className="freight-points">
          <Endpoint
            invalidate={() => setOptions([])}
            title="Retiro"
            areas={areas}
            isSelf={buyerDelivers}
            onToggleSelf={setBuyerDelivers}
            profileName={profileName}
            profilePhone={profilePhone}
          />
          <Endpoint
            invalidate={() => setOptions([])}
            title="Entrega"
            areas={areas}
            isSelf={buyerReceives}
            onToggleSelf={setBuyerReceives}
            profileName={profileName}
            profilePhone={profilePhone}
          />
        </div>
        {items.map((id, i) => (
          <fieldset key={id}>
            <legend>Bulto {i + 1}</legend>
            <label>
              ¿Qué enviás?
              <input required name="name" placeholder="Caja de libros" maxLength={120} />
            </label>
            <div className="freight-items">
              {["Unidades", "Peso (kg)", "Largo (cm)", "Ancho (cm)", "Alto (cm)"].map(
                (label, j) => (
                  <label key={label}>
                    {label}
                    <input
                      required
                      type="number"
                      name={["count", "kg", "length", "width", "height"][j]}
                      min={j ? 0.01 : 1}
                      step={j ? 0.01 : 1}
                      defaultValue={j ? undefined : 1}
                    />
                  </label>
                ),
              )}
            </div>
            {i > 0 && (
              <button
                type="button"
                onClick={() => {
                  setItems(items.filter((v) => v !== id));
                  setOptions([]);
                }}
              >
                Quitar bulto
              </button>
            )}
          </fieldset>
        ))}
        <button
          type="button"
          disabled={items.length >= 30}
          onClick={() => {
            setItems([...items, items[items.length - 1] + 1]);
            setOptions([]);
          }}
        >
          Agregar otro bulto
        </button>
        <label>
          Foto obligatoria de los bultos embalados. El fletero asignado podrá verla.
          <input
            type="file"
            disabled={busy}
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void prepare(file);
              else setPhoto("");
            }}
          />
        </label>
        {photo && <img src={photo} alt="Carga a transportar" width={160} />}
        <p>
          No se admiten vidrios, bienes muy frágiles o de alto valor, pianos, animales vivos,
          dinero, joyas, armas, cargas peligrosas ni objetos que requieran cuidados especiales intensivos.
        </p>
        <FreightNotice />
        <label>
          <input type="checkbox" required style={{ width: "auto" }} /> Leí las condiciones de los fletes y confirmo que la carga cumple los requisitos.
        </label>

        <button disabled={busy || !photo}>Comparar vehículos</button>
      </form>
      <p role="alert">{error}</p>
      {options.length > 0 && !photo && (
        <p>Adjuntá una foto de los bultos antes de elegir el vehículo.</p>
      )}
      {options.length > 0 && route && (
        <FareMap
          key={options[0].id}
          map={route}
          options={options}
          names={vehicles}
          busy={busy}
          close={() => setOptions([])}
        >
          {(o) => (
            <>
              <FreightNotice />
              {quoteSummary && (
                <section
                  style={{
                    background: "#f9fafb",
                    padding: 12,
                    borderRadius: 12,
                    marginBottom: 12,
                    fontSize: 13,
                  }}
                >
                  <h4 style={{ margin: "0 0 6px" }}>Resumen antes de pagar</h4>
                  <p style={{ margin: "2px 0" }}>
                    <strong>Retiro:</strong> {quoteSummary.originAddress} · {quoteSummary.originName} ({quoteSummary.originPhone})
                  </p>
                  <p style={{ margin: "2px 0" }}>
                    <strong>Entrega:</strong> {quoteSummary.destAddress} · {quoteSummary.destName} ({quoteSummary.destPhone})
                  </p>
                  <p style={{ margin: "2px 0" }}>
                    <strong>Vehículo:</strong> {vehicles[o.vehicle]} · <strong>Precio final:</strong> {pesos(o.total)}
                  </p>
                  <p style={{ margin: "6px 0 0", color: "#374151" }}>
                    El enlace de retiro se habilita cuando un fletero acepta el viaje y el enlace de entrega cuando se confirma el retiro. Vos compartís cada enlace manualmente desde Mis envíos.
                  </p>
                  {!buyerDelivers && (
                    <p style={{ margin: "6px 0 0", color: "#9a3412", fontWeight: 600 }}>
                      Coordinación a distancia: la persona en el origen deberá sacar una foto de cómo quedó la carga en el vehículo para habilitar el código de retiro.
                    </p>
                  )}
                  <button type="button" onClick={() => setOptions([])} style={{ marginTop: 8 }}>
                    Corregir datos
                  </button>
                </section>
              )}
              {error && <p role="alert">{error}</p>}
              <button
                disabled={busy || !photo}
                onClick={() => void send(o.id + "/pay", { payment_method: "paycloud_qr" })}
              >
                Generar QR por {pesos(o.total)}
              </button>
              <TripCard busy={busy || !photo} pay={(data) => send(o.id + "/pay", data)} />
            </>
          )}
        </FareMap>
      )}

      <h2>Mis envíos</h2>
      <a href="/mis-fletes">Ver Mis fletes y pagos →</a>
      {trips.map((t) => {
        const pickupLink = t.guest_links?.pickup;
        const deliveryLink = t.guest_links?.delivery;
        const returnLink = t.guest_links?.return;
        return (
          <article key={t.id} id={t.id}>
            <h3>
              {t.card_pending ? "Verificando pago con tarjeta" : states[t.status]} ·{" "}
              {vehicles[t.vehicle]} · {pesos(t.amount)}
            </h3>
            <Courier key={t.courier?.id} id={t.id} status={t.status} driver={t.courier}/>
            <p>
              {t.origin.address} → {t.destination.address}
            </p>
            {t.status === "returned" && (
              <p>Saldo adicional por el regreso · {pesos(t.return_fee)}</p>
            )}
            {t.card_pending && (
              <>
                <p>Si ya confirmaste, consultá el estado del cobro antes de volver a pagar.</p>
                <button disabled={busy} onClick={() => void send(t.id + "/check-card", {})}>
                  Consultar pago con tarjeta
                </button>
              </>
            )}
            {t.qr && <Payment qr={t.qr} />}
            {t.refused && (
              <p>
                Se rechazó el retiro. Se solicitó el reintegro completo. Consultá el motivo en el
                incidente.
              </p>
            )}

            {/* Compartir enlaces independientes para invitados */}
            {(t.identity_incident_open||t.delivery_incident_reported_at) && <p role="alert">Confirmación suspendida. Consultá con soporte antes de entregar la carga o iniciar el regreso.</p>}
            {t.guest_links && ['delivered','cancelled','returned'].includes(t.status) && <small>Viaje finalizado. Los enlaces de invitados quedaron deshabilitados.</small>}
            {t.guest_links && ["accepted","arrived","transit","destination","returning"].includes(t.status) && (
              <section
                style={{
                  background: "#f9fafb",
                  padding: 12,
                  borderRadius: 12,
                  margin: "10px 0",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div>
                  {pickupLink?.finished ? (
                    <span style={{ fontWeight: 600, color: "#065f46" }}>✓ Retiro confirmado</span>
                  ) : pickupLink?.can_share ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void requestGuestLink(t.id, "pickup", "share")}
                      >
                        {t.buyer_delivers
                          ? "Compartir enlace de retiro (opcional)"
                          : pickupLink.active_count > 0
                            ? "Volver a compartir enlace de retiro"
                            : "Compartir enlace de retiro"}
                      </button>{" "}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setEditingContact({
                            tripId: t.id,
                            stage: "pickup",
                            name: t.origin.name || pickupLink.contact_name,
                            phone: t.origin.phone || "",
                          })
                        }
                      >
                        Corregir contacto de retiro
                      </button>
                      <small style={{ display: "block", color: "#4b5563" }}>
                        Estado: {pickupLink.status} · Contacto: {pickupLink.contact_name} (***
                        {pickupLink.phone_last4})
                      </small>
                    </>
                  ) : (
                    <span style={{ color: "#6b7280", fontSize: 13 }}>
                      Retiro: {pickupLink?.blocked_reason || "Todavía no disponible"}
                    </span>
                  )}
                </div>

                <div>
                  {deliveryLink?.finished ? (
                    <span style={{ fontWeight: 600, color: "#065f46" }}>
                      {t.status === "returning" ? "Devolución iniciada" : "✓ Entrega realizada"}
                    </span>
                  ) : deliveryLink?.can_share ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void requestGuestLink(t.id, "delivery", "share")}
                      >
                        {t.buyer_receives
                          ? "Compartir enlace de entrega (opcional)"
                          : deliveryLink.active_count > 0
                            ? "Volver a compartir enlace de entrega"
                            : "Compartir enlace de entrega"}
                      </button>{" "}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setEditingContact({
                            tripId: t.id,
                            stage: "delivery",
                            name: t.destination.name || deliveryLink.contact_name,
                            phone: t.destination.phone || "",
                          })
                        }
                      >
                        Corregir contacto de entrega
                      </button>
                      <small style={{ display: "block", color: "#4b5563" }}>
                        Estado: {deliveryLink.status} · Contacto: {deliveryLink.contact_name} (***
                        {deliveryLink.phone_last4})
                      </small>
                    </>
                  ) : (
                    <span style={{ color: "#6b7280", fontSize: 13 }}>
                      Entrega: {deliveryLink?.blocked_reason || "Todavía no disponible"}
                    </span>
                  )}
                </div>

                {t.status === "returning" && returnLink && (
                  <div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void requestGuestLink(t.id, "return", "share")}
                    >
                      Compartir enlace de devolución
                    </button>
                    <small style={{ display: "block", color: "#4b5563" }}>
                      Estado: {returnLink.status}
                    </small>
                    {returnLink.active_count>0 && <button type="button" disabled={busy} onClick={()=>void requestGuestLink(t.id,"return","rotate")}>Desactivar enlaces de devolución y crear uno nuevo</button>}
                    {!t.delivery_incident_reported_at && <button type="button" disabled={busy} onClick={()=>setEditingContact({tripId:t.id,stage:"return",name:t.origin.name||"",phone:t.origin.phone||""})}>Corregir contacto de devolución</button>}
                  </div>
                )}
              </section>
            )}

            {/* Aprobación remota cuando el fletero tomó la foto de carga */}
            {t.status === "arrived" && !t.identity_incident_open && t.loading_pending_approval && t.loading_photo && (
              <section style={{ background: "#eff6ff", padding: 12, borderRadius: 12, margin: "10px 0" }}>
                <h4>Foto de carga pendiente de tu aprobación</h4>
                <img
                  src={t.loading_photo}
                  alt="Foto de la carga tomada por el fletero"
                  width={220}
                  style={{ borderRadius: 10, display: "block", marginBottom: 8 }}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await apiClient(`${api}/${t.id}/loading/approve`, { method: "POST", body:JSON.stringify({loading_at:t.loading_at}) });
                        await refresh();
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "No pudimos aprobar la foto.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Aprobar foto y habilitar código
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await apiClient(`${api}/${t.id}/loading/reject`, { method: "POST", body:JSON.stringify({loading_at:t.loading_at}) });
                        await refresh();
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "No pudimos rechazar la foto.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Pedir nueva foto
                  </button>
                </div>
              </section>
            )}

            {t.status === "arrived" && !t.loading_uploaded && !t.identity_incident_open && (
              <label>
                Antes de compartir el código, subí una foto nueva de cómo quedó la carga en el
                vehículo. Si estás lejos, compartí el enlace con el remitente o pedile al fletero que saque la foto para que vos la apruebes.
                <input
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void prepare(file, t.id);
                  }}
                />
              </label>
            )}
            {["accepted", "arrived", "transit", "destination", "returning"].includes(t.status) && (
              <AssignedRider id={t.id} />
            )}
            {t.status==="returning" && !t.return_arrived && <p>El fletero debe registrar su llegada al origen. Si pasan cinco minutos y el GPS quedó desactualizado, pedile que lo actualice.</p>}
            {t.pickup_code && (
              <p>
                Código de retiro: <strong>{t.pickup_code}</strong>{t.pickup_qr_payload && <FreightQr key={t.pickup_qr_payload} value={t.pickup_qr_payload}/>}{" "}
                <small>(si lo comunicás por llamada, comprobá antes que hablás con la persona presente).</small>
              </p>
            )}
            {t.delivery_code && (
              <p>
                Código de entrega: <strong>{t.delivery_code}</strong>{t.delivery_qr_payload && <FreightQr key={t.delivery_qr_payload} value={t.delivery_qr_payload}/>}{" "}
                <small>(comunicalo solo después de confirmar que se recibieron y revisaron los bultos).</small>
              </p>
            )}
            {t.return_code && (
              <p>
                Código de devolución: <strong>{t.return_code}</strong>{t.return_qr_payload && <FreightQr key={t.return_qr_payload} value={t.return_qr_payload}/>}
              </p>
            )}
            {t.position?.[0] != null && (
              <a
                href={"https://maps.google.com/?q=" + t.position.join(",")}
                target="_blank"
                rel="noreferrer"
              >
                Ver ubicación del rider
              </a>
            )}
            {["accepted", "arrived", "searching"].includes(t.status) && (
              <button
                disabled={busy}
                onClick={() => {
                  if (window.confirm("¿Cancelar con un cargo de " + pesos(t.cancel_fee) + "?"))
                    void send(t.id + "/cancel", { fee: t.cancel_fee });
                }}
              >
                Cancelar · {pesos(t.cancel_fee)}
              </button>
            )}
            {["transit", "destination"].includes(t.status) && !t.delivery_incident_reported_at && (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "¿Autorizar la devolución con cargo adicional de " +
                        pesos(t.return_fee) +
                        "?",
                    )
                  )
                    void send(t.id + "/return", { fee: t.return_fee });
                }}
              >
                Devolver al origen · +{pesos(t.return_fee)}
              </button>
            )}
            {Number(t.refund_due) > 0 && (
              <p>
                Reintegro {pesos(t.refund_due)} · {t.refund_reference || "Pendiente"}
              </p>
            )}
            {t.incident && <p>{t.incident}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(t.id + "/incident", { reason: new FormData(e.currentTarget).get("reason") });
              }}
            >
              <input required name="reason" placeholder="Describí el inconveniente" maxLength={300} />
              <button disabled={busy}>Informar problema</button>
            </form>
          </article>
        );
      })}

      {activeShareLink && (
        <ShareLinkModal
          tripId={activeShareLink.tripId}
          link={activeShareLink.link}
          busy={busy}
          onClose={() => setActiveShareLink(null)}
          onRotate={() =>
            void requestGuestLink(
              activeShareLink.tripId,
              activeShareLink.link.stage,
              "rotate",
            )
          }
        />
      )}

      {editingContact && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <form
            style={{ background: "#fff", borderRadius: 16, padding: 20, maxWidth: 400, width: "100%" }}
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const res = await apiClient<{ ok: boolean; phone_changed: boolean; new_link?: GeneratedLink }>(
                  `${api}/${editingContact.tripId}/contacts/${editingContact.stage}`,
                  {
                    method: "POST",
                    body: JSON.stringify({
                      name: editingContact.name,
                      phone: editingContact.phone,
                    }),
                  },
                );
                const tripId = editingContact.tripId;
                setEditingContact(null);
                if(document.hidden)return;
                await refresh();
                if (res.new_link && !document.hidden) {
                  setActiveShareLink({ tripId, link: res.new_link });
                }
              } catch (err) {
                setError(err instanceof Error ? err.message : "No pudimos actualizar el contacto.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              Corregir contacto de {editingContact.stage === "delivery" ? "entrega" : editingContact.stage==="return"?"devolución":"retiro"}
            </h3>
            <p style={{ fontSize: 13, color: "#9a3412" }}>
              Si cambiás el teléfono, se desactivarán los enlaces y códigos anteriores de esta etapa
              y se generará uno nuevo.
            </p>
            <label>
              Nombre
              <input
                required
                maxLength={90}
                value={editingContact.name}
                onChange={(e) => setEditingContact({ ...editingContact, name: e.target.value })}
              />
            </label>
            <label>
              Teléfono
              <input
                required
                type="tel"
                value={editingContact.phone}
                onChange={(e) => setEditingContact({ ...editingContact, phone: e.target.value })}
              />
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => setEditingContact(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={busy}>
                Guardar contacto
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
