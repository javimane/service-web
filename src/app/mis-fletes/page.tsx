"use client";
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
export default function MyFreight() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<History>();
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let alive = true;
    setData(undefined);
    setError(false);
    apiClient<History>(
      API_BASE_URL + "/api/private-shipments/history?page=" + page,
    )
      .then((result) => {
        if (alive) setData(result);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [page, reload]);
  return (
    <main className="freight-history">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Mis fletes</h1>
        <Link
          href="/envios-particulares"
          className="rounded-xl bg-orange-600 px-4 py-2 font-semibold text-white"
        >
          Pedir flete
        </Link>
      </div>
      <div className="flex justify-between">
        <p>Historial de pagos</p>
        <button onClick={() => setReload((x) => x + 1)}>Actualizar</button>
      </div>
      {error ? (
        <p role="alert">No pudimos cargar tus fletes. Volvé a intentar.</p>
      ) : !data ? (
        <p>Cargando…</p>
      ) : !data.trips.length ? (
        <p>Todavía no hay fletes en esta página.</p>
      ) : (
        data.trips.map((t) => (
          <article
            key={t.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="text-teal-800">
                {states[t.status] || t.status}
              </strong>
              <time>{new Date(t.paid_at).toLocaleString("es-AR")}</time>
            </div>
            <h2 className="my-3 text-lg font-semibold">
              {t.origin} → {t.destination}
            </h2>
            <p>
              {vehicles[t.vehicle] || t.vehicle} · {t.km} km
            </p>
            <div className="my-3 flex justify-between border-t pt-3">
              Pagaste con {t.method}
              <strong>{pesos(t.amount)}</strong>
            </div>
            {t.refund > 0 && (
              <p>
                {t.refunded ? "Reintegro realizado" : "Reintegro pendiente"} ·{" "}
                {pesos(t.refund)}
              </p>
            )}
            {t.extra_due > 0 && (
              <p>Adicional por regreso · {pesos(t.extra_due)}</p>
            )}
            <details>
              <summary className="cursor-pointer">Detalle del envío</summary>
              <small>Flete {t.id}</small>
              {t.items?.map((item, i) => (
                <p key={i}>
                  {item.count} × {item.name}
                </p>
              ))}
            </details>
            <Courier
              key={t.courier?.id}
              id={t.id}
              status={t.status}
              driver={t.courier}
            />
            {[
              "accepted",
              "arrived",
              "transit",
              "destination",
              "returning",
              "searching",
            ].includes(t.status) && (
              <Link
                href={"/envios-particulares#" + t.id}
                className="font-semibold text-orange-700"
              >
                Seguir envío →
              </Link>
            )}
          </article>
        ))
      )}
      <nav className="flex justify-between">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Anterior
        </button>
        <span>Página {page}</span>
        <button disabled={!data?.has_more} onClick={() => setPage(page + 1)}>
          Siguiente
        </button>
      </nav>
    </main>
  );
}
