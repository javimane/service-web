import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import FareMap, { type Fare } from "../src/app/envios-particulares/FareMap";

vi.mock("@react-google-maps/api", () => ({
  useJsApiLoader: () => ({ isLoaded: false, loadError: true }),
}));
const fare: Fare = {
  id: "a",
  vehicle: "car",
  km: 3,
  total: 4250,
  available: 1,
  pickup_minutes: 7,
  travel_minutes: 12,
  moving: 20,
  waiting: 30,
  nearby: [{ lat: -32.9, lng: -68.8, count: 1 }],
  expires_at: "",
};
function renderMap(ms: number) {
  const expiry = new Date(Date.now() + ms).toISOString();
  const close = vi.fn();
  render(
    <FareMap
      busy={false}
      close={close}
      map={{ origin: [-32.9, -68.8], destination: [-32.91, -68.82], path: [] }}
      names={{ car: "Auto", van: "Utilitario" }}
      options={[
        { ...fare, expires_at: expiry },
        {
          ...fare,
          expires_at: expiry,
          vehicle: "van",
          id: "b",
          total: 6500,
          pickup_minutes: 4,
        },
      ]}
    >
      {(o) => (
        <button>
          Pagar {o.id} · {o.total}
        </button>
      )}
    </FareMap>,
  );
  return close;
}
describe("Cotización de fletes", () => {
  const original = Object.getOwnPropertyDescriptors(
    HTMLDialogElement.prototype,
  );
  beforeEach(() => {
    // jsdom currently lacks the native dialog methods.
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value: function (this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value: function (this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });
  });
  afterEach(() => {
    cleanup();
    for (const name of ["showModal", "close"] as const) {
      if (original[name])
        Object.defineProperty(
          HTMLDialogElement.prototype,
          name,
          original[name]!,
        );
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  it("elige la cotización del vehículo aunque el mapa esté sin conexión", () => {
    const close = renderMap(60000);
    expect(screen.getByText("Pagar a · 4250")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Utilitario/ }));
    expect(screen.getByText("Pagar b · 6500")).toBeTruthy();
    expect(screen.queryByText("Pagar a · 4250")).toBeNull();
    fireEvent.click(screen.getByText("Editar envío"));
    expect(close).toHaveBeenCalledTimes(1);
  });
  it("deshabilita la selección vencida", async () => {
    renderMap(-100);
    expect(await screen.findByText(/Cotización vencida/)).toBeTruthy();
    expect(screen.queryByText("Pagar a · 4250")).toBeNull();
  });
});
