"use client";
import Navbar from "@/components/Navbar/Navbar";
import {
  CircleCheck, CircleDot, CircleX, Clock, Loader2, MapPin, Navigation,
  PackageOpen, PackagePlus, RefreshCw, Truck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/services/apiClient";
import { API_BASE_URL } from "@/services/api.config";
import { Courier, type Driver } from "./Courier";

type Freight = {
  id: string;
  status: string;
  paid_at: string;
  origin: string;
  destination: string;
  vehicle: string;
  km: number;
  amount: number;
  method: string;
  refund: number;
  refunded: boolean;
  extra_due: number;
  courier?: Driver;
  items: { name: string; count: number }[];
};
type History = { trips: Freight[]; has_more: boolean };
const states: Record<string, string> = {
  searching: "Buscando fletero",
  accepted: "En camino al retiro",
  arrived: "En el retiro",
  transit: "En viaje",
  destination: "En destino",
  returning: "En devolución",
  returned: "Devuelto al origen",
  delivered: "Entregado",
  cancelled: "Cancelado",
  expired: "Vencido",
};
const vehicles: Record<string, string> = {
  bicycle: "Bicicleta",
  motorcycle: "Moto",
  car: "Auto",
  van: "Utilitario",
  truck: "Camión",
};
const pesos = (n: number) =>
  n.toLocaleString("es-AR", { style: "currency", currency: "ARS" });
function FreightCard({ trip }: { trip: Freight }) {
  const { status } = trip;
  const active = ["searching", "accepted", "arrived", "transit", "destination", "returning"].includes(status);
  const tone = status === "delivered" ? "done"
    : ["cancelled", "expired"].includes(status) ? "cancelled"
    : active ? "active" : "neutral";
  const StatusIcon = tone === "done" ? CircleCheck
    : tone === "cancelled" ? CircleX : status === "searching" ? Clock : Truck;

  return (
    <article className="freight-card">
      <header className="freight-card__header">
        <h2 className={`freight-card__status freight-card__status--${tone}`}>
          <StatusIcon size={16} aria-hidden="true" />
          {states[status] || status}
        </h2>
        <time dateTime={trip.paid_at}>
          {new Date(trip.paid_at).toLocaleString("es-AR", {
            dateStyle: "medium", timeStyle: "short",
          })}
        </time>
      </header>
      <div className="freight-card__body">
        <dl className="freight-card__route">
          <div>
            <dt><CircleDot size={18} aria-hidden="true" />Retiro</dt>
            <dd>{trip.origin}</dd>
          </div>
          <div>
            <dt><MapPin size={18} aria-hidden="true" />Destino</dt>
            <dd>{trip.destination}</dd>
          </div>
        </dl>
        <div className="freight-card__payment">
          <span>Pagaste con {trip.method}</span>
          <strong>{pesos(trip.amount)}</strong>
          {trip.refund > 0 && (
            <p>{trip.refunded ? "Reintegro realizado" : "Reintegro pendiente"} · {pesos(trip.refund)}</p>
          )}
          {trip.extra_due > 0 && <p>Adicional por regreso · {pesos(trip.extra_due)}</p>}
        </div>
      </div>
      <div className="freight-card__footer">
        <span><Truck size={18} aria-hidden="true" />{vehicles[trip.vehicle] || trip.vehicle} · {trip.km} km</span>
        {active && (
          <Link className="freight-history__button" href={"/envios-particulares#" + trip.id}>
            <Navigation size={16} aria-hidden="true" /> Seguir envío
          </Link>
        )}
      </div>
      <details className="freight-card__details">
        <summary>Detalle del envío</summary>
        <small>Flete {trip.id}</small>
        {trip.items?.map((item, i) => <p key={i}>{item.count} × {item.name}</p>)}
      </details>
      <Courier key={trip.courier?.id} id={trip.id} status={status} driver={trip.courier} />
    </article>
  );
}

export default function MyFreight() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<History>();
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    apiClient<History>(API_BASE_URL + "/api/private-shipments/history?page=" + page)
      .then((result) => {
        if (alive) setData(result);
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [page, reload]);

  function changePage(next: number) {
    setData(undefined);
    setPage(next);
  }

  return (
    <>
      <Navbar />
      <main className="freight-history">
        <header className="freight-history__header">
          <div>
            <h1>Mis fletes</h1>
            <p>Seguí tus envíos y consultá el historial de pagos.</p>
          </div>
          <div className="freight-history__actions">
            <button
              className="freight-history__button freight-history__button--outline"
              disabled={loading}
              onClick={() => setReload((x) => x + 1)}
            >
              {loading ? <Loader2 size={16} className="btn-spinner" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}
              {loading ? "Actualizando…" : error ? "Reintentar" : "Actualizar"}
            </button>
            <Link className="freight-history__button freight-history__button--primary" href="/envios-particulares">
              <PackagePlus size={18} aria-hidden="true" /> Pedir flete
            </Link>
          </div>
        </header>
        {error && <p className="freight-history__error" role="alert">No pudimos actualizar tus fletes. Volvé a intentar.</p>}
        {!data && loading && <p role="status">Cargando tus fletes…</p>}
        {data && !data.trips.length && (
          <section className="freight-history__empty">
            <PackageOpen size={48} aria-hidden="true" />
            <h2>{page === 1 ? "Todavía no pediste un flete" : "No hay más fletes"}</h2>
            {page === 1 && <p>Cuando pidas tu primer flete, vas a poder seguirlo desde acá.</p>}
          </section>
        )}
        {data?.trips.map((trip) => <FreightCard key={trip.id} trip={trip} />)}
        {(page > 1 || data?.has_more) && (
          <nav className="freight-history__pagination" aria-label="Páginas de fletes">
            <button className="freight-history__button" disabled={loading || page === 1} onClick={() => changePage(page - 1)}>
              Anterior
            </button>
            <span>Página {page}</span>
            <button className="freight-history__button" disabled={loading || !data?.has_more} onClick={() => changePage(page + 1)}>
              Siguiente
            </button>
          </nav>
        )}
      </main>
    </>
  );
}
