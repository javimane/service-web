"use client";
import "./history.css";
import { Loader2 } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { apiClient } from "@/services/apiClient";
import { API_BASE_URL } from "@/services/api.config";

export type Driver = {
  id: string;
  name: string;
  average: number | null;
  votes: number;
  whatsapp?: string | null;
  review?: { rating: number; comment: string } | null;
};
type Message = { id: string; sender: string; body: string; created_at: string };
const api = API_BASE_URL + "/api/private-shipments/";
const control = "freight-courier__button";

function Conversation({ url }: { url: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        if (!document.hidden) {
          const data = await apiClient<Message[]>(url);
          if (disposed) return;
          setMessages((prev) =>
            Number(prev.at(-1)?.id ?? 0) > Number(data.at(-1)?.id ?? 0)
              ? prev
              : data,
          );
          setError("");
        }
      } catch {
        if (!disposed)
          setError(
            "No pudimos actualizar el chat. Revisá si el viaje sigue activo.",
          );
      }
      if (!disposed) timer = setTimeout(poll, 6000);
    }
    void poll();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [url]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.at(-1)?.id]);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!draft.trim() || sending) return;
        setSending(true);
        try {
          setMessages(
            await apiClient<Message[]>(url, {
              method: "POST",
              body: { body: draft.trim() },
            }),
          );
          setDraft("");
          setError("");
        } catch {
          setError("No se pudo confirmar el envío. Revisá la conversación.");
        } finally {
          setSending(false);
        }
      }}
    >
      <div ref={log} role="log">
        {!messages.length && (
          <small>
            Coordiná el viaje acá. Guardá los códigos para el retiro y la
            entrega.
          </small>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={
              "freight-courier__message" +
              (m.sender === "buyer" ? " freight-courier__message--buyer" : "")
            }
          >
            <small>
              {m.sender === "buyer" ? "Vos" : "Fletero"} ·{" "}
              {new Date(m.created_at).toLocaleTimeString("es-AR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <div>{m.body}</div>
          </div>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="freight-courier__actions">
        <input
          placeholder="Mensaje al fletero"
          aria-label="Mensaje al fletero"
          value={draft}
          maxLength={800}
          disabled={sending}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className={control} disabled={sending || !draft.trim()}>
          {sending && <Loader2 size={16} className="btn-spinner" aria-hidden="true" />}
          {sending ? "Enviando…" : "Enviar"}
        </button>
      </div>
    </form>
  );
}

export function Courier({
  id,
  status,
  driver,
}: {
  id: string;
  status: string;
  driver?: Driver;
}) {
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Driver["review"]>(null);
  if (!driver) return null;
  const active = [
    "accepted",
    "arrived",
    "transit",
    "destination",
    "returning",
  ].includes(status);
  const done = ["delivered", "returned"].includes(status);
  const review = saved || driver.review;
  return (
    <section className="freight-courier">
      <strong>{driver.name}</strong> ·{" "}
      {driver.votes
        ? "★ " +
          driver.average?.toLocaleString("es-AR") +
          " de 5 (" +
          driver.votes +
          ")"
        : "Sin calificaciones"}
      {active && (
        <>
          <div className="freight-courier__actions">
            <button
              type="button"
              className={control}
              onClick={() => setOpen(!open)}
            >
              {open ? "Cerrar chat" : "Chat con el fletero"}
            </button>
            {driver.whatsapp && (
              <a
                className={control}
                target="_blank"
                rel="noopener noreferrer"
                href={"https://wa.me/" + driver.whatsapp}
              >
                WhatsApp ↗
              </a>
            )}
          </div>
          {open && (
            <Conversation
              key={driver.id}
              url={api + id + "/chat/" + driver.id}
            />
          )}
        </>
      )}
      {done &&
        (review ? (
          <p>
            Tu calificación · {review.rating}/5 {review.comment}
          </p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!stars || busy) return;
              setBusy(true);
              try {
                setSaved(
                  await apiClient<NonNullable<Driver["review"]>>(
                    api + id + "/reviews/rider",
                    {
                      method: "POST",
                      body: { rating: stars, comment, rider_id: driver.id },
                    },
                  ),
                );
              } catch {
                setError(
                  "No pudimos guardar tu opinión. Actualizá el historial para revisar el viaje.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <fieldset disabled={busy}>
              <legend>¿Cómo fue tu experiencia?</legend>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={n + " de 5"}
                  aria-pressed={n === stars}
                  className={n <= stars ? "freight-courier__star--selected" : undefined}
                  onClick={() => setStars(n)}
                >
                  ★
                </button>
              ))}
              <textarea
                aria-label="Tu opinión (opcional)"
                placeholder="Tu opinión (opcional)"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button className={control} disabled={busy || !stars}>
                {busy && <Loader2 size={16} className="btn-spinner" aria-hidden="true" />}
                {busy ? "Enviando…" : "Enviar calificación"}
              </button>
              {error && <p role="alert">{error}</p>}
            </fieldset>
          </form>
        ))}
    </section>
  );
}
