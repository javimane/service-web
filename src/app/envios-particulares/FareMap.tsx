"use client";
import {
  GoogleMap,
  OverlayView,
  OverlayViewF,
  PolylineF,
  useJsApiLoader,
} from "@react-google-maps/api";
import {
  Bike,
  Motorbike,
  Car,
  Van,
  Truck,
  MapPin,
  Check,
  ArrowLeft,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./fare-map.css";

const libraries: ("places" | "geometry")[] = ["places", "geometry"];
const key =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
  process.env.NEXT_PUBLIC_GOOGLE_API_KEY ||
  "";
const icons: Record<string, typeof Car> = {
  bicycle: Bike,
  motorcycle: Motorbike,
  car: Car,
  van: Van,
  truck: Truck,
};
export type FreightMap = {
  origin: number[];
  destination: number[];
  path: number[][];
};
export type Fare = {
  id: string;
  vehicle: string;
  km: number;
  total: number;
  available: number;
  pickup_minutes: number;
  travel_minutes: number;
  expires_at: string;
  moving: number;
  waiting: number;
  nearby: { lat: number; lng: number; count: number }[];
};
const point = ([lat, lng]: number[]) => ({ lat, lng });
const money = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function RouteView({
  map,
  options,
  current,
  choose,
}: {
  map: FreightMap;
  options: Fare[];
  current: Fare;
  choose: (q: Fare) => void;
}) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: key,
    libraries,
  });
  const [view, setView] = useState<google.maps.Map>();
  const path = useMemo(() => map.path.map(point), [map]);
  const start = point(map.origin);
  const end = point(map.destination);
  useEffect(() => {
    if (!view) return;
    const fit = () => {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(point(map.origin));
      bounds.extend(point(map.destination));
      path.forEach((p) => bounds.extend(p));
      options.forEach((q) =>
        q.nearby.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng })),
      );
      view.fitBounds(bounds, { top: 49, left: 44, right: 44, bottom: 43 });
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(view.getDiv());
    return () => resize.disconnect();
  }, [view, path, map, options]);
  if (loadError || !key)
    return (
      <p>No se pudo cargar Google Maps. Podés elegir por precio y tiempo.</p>
    );
  if (!isLoaded) return <p>Buscando el recorrido…</p>;
  return (
    <GoogleMap
      mapContainerStyle={{ width: "100%", height: "100%" }}
      options={{
        fullscreenControl: false,
        streetViewControl: false,
        mapTypeControl: false,
        clickableIcons: false,
        gestureHandling: "cooperative",
      }}
      onLoad={(m) => setView(m)}
    >
      {path.length > 1 && (
        <PolylineF
          path={path}
          options={{
            strokeColor: "#184bb1",
            strokeWeight: 5,
            strokeOpacity: 0.95,
          }}
        />
      )}
      {options.map((q) => {
        const Icon = icons[q.vehicle] || Truck;
        return q.nearby.map((p, index) => (
          <OverlayViewF
            key={q.id + index}
            position={{ lat: p.lat, lng: p.lng }}
            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            zIndex={q === current ? 5 : 1}
          >
            <button
              type="button"
              className="fm-pin"
              aria-pressed={q === current}
              title={`${p.count} · ${q.vehicle} · ${money.format(q.total)}`}
              onClick={() => choose(q)}
            >
              <Icon size={21} />
              {p.count > 1 && <sup>{p.count}</sup>}
            </button>
          </OverlayViewF>
        ));
      })}
      {[start, end].map((p, i) => (
        <OverlayViewF
          key={i}
          position={p}
          mapPaneName={OverlayView.FLOAT_PANE}
          zIndex={7}
        >
          <span className={"fm-stop stop" + i}>
            <MapPin size={14} />
            {i ? "Entrega" : "Retiro"}
          </span>
        </OverlayViewF>
      ))}
    </GoogleMap>
  );
}

export default function FareMap({
  map,
  options,
  names,
  close,
  busy,
  children,
}: {
  map: FreightMap;
  options: Fare[];
  names: Record<string, string>;
  close: () => void;
  busy: boolean;
  children: (q: Fare) => ReactNode;
}) {
  const [id, select] = useState(options[0].id);
  const current = options.find((q) => q.id === id) ?? options[0];
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [expired, expire] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  useEffect(() => {
    const ms = Date.parse(current.expires_at) - Date.now();
    const timer = setTimeout(() => expire(true), Math.max(0, ms));
    return () => clearTimeout(timer);
  }, [current]);
  function choose(q: Fare) {
    if (busy) return;
    select(q.id);
    list.current
      ?.querySelector('[data-vehicle="' + q.vehicle + '"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }
  const cheapest = Math.min(...options.map((o) => o.total));
  return (
    <dialog
      ref={dialog}
      className="fare-map"
      aria-label="Elegir vehículo para el flete"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <button type="button" disabled={busy} onClick={close}>
          <ArrowLeft size={18} /> Editar envío
        </button>
        <strong>
          {current.km} km · {current.travel_minutes} min de viaje
        </strong>
      </header>
      <div className="fm-layout">
        <div className="fm-canvas">
          <RouteView
            map={map}
            options={options}
            current={current}
            choose={choose}
          />
        </div>
        <div className="fm-panel" ref={list}>
          <h2>Elegí tu vehículo</h2>
          <p>
            Ubicaciones aproximadas a 6 km o menos del retiro. Los tiempos de
            retiro se estiman desde la asignación.
          </p>
          <div role="group" aria-label="Tarifas por vehículo">
            {options.map((o) => {
              const Icon = icons[o.vehicle] || Truck;
              return (
                <button
                  key={o.id}
                  data-vehicle={o.vehicle}
                  type="button"
                  aria-pressed={o === current}
                  disabled={busy}
                  onClick={() => choose(o)}
                  className="fm-option"
                >
                  <Icon size={30} />
                  <span>
                    <strong>{names[o.vehicle] || o.vehicle}</strong>
                    <small>
                      Retiro en ~{o.pickup_minutes} min · {o.available}{" "}
                      {o.available === 1 ? "disponible" : "disponibles"}
                    </small>
                    {options.length > 1 &&
                      o.total === cheapest &&
                      o.total !== Math.max(...options.map((z) => z.total)) && (
                        <em>Menor precio</em>
                      )}
                  </span>
                  <b>{money.format(o.total)}</b>
                  {o === current && <Check size={16} />}
                </button>
              );
            })}
          </div>
          <p>
            El fletero paga sus coberturas. Sercio no cobra seguros por el
            flete.
          </p>
          <p>
            Cancelación gratis durante la búsqueda y los primeros 2 min tras la
            aceptación. Luego {current.moving}% y tras 5 min de espera en el
            retiro {current.waiting}%. Si nadie acepta en 10 min se inicia el
            reintegro.
          </p>
          {expired ? (
            <button disabled={busy} onClick={close}>
              Cotización vencida · Volver a cotizar
            </button>
          ) : (
            <section key={current.id}>
              <h3>
                {names[current.vehicle]} · Total {money.format(current.total)}
              </h3>
              {children(current)}
            </section>
          )}
        </div>
      </div>
    </dialog>
  );
}
