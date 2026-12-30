import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  fireEvent,
  screen,
  cleanup,
  waitFor,
} from "@testing-library/react";
import History from "../src/app/mis-fletes/page";
import { apiClient } from "@/services/apiClient";
vi.mock("@/services/apiClient", () => ({ apiClient: vi.fn() }));
vi.mock("@/services/api.config", () => ({
  API_BASE_URL: "https://example.test",
}));
const driver = {
  id: "driver",
  name: "Clara",
  average: 4.5,
  votes: 4,
  whatsapp: "5492615551234",
};
const trip = {
  id: "paid",
  paid_at: "2026-01-02T15:00:00Z",
  origin: "Centro",
  destination: "Dorrego",
  vehicle: "car",
  km: 4,
  amount: 8200,
  method: "Tarjeta",
  courier: driver,
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("muestra el pago, la reputación y el contacto durante el viaje", async () => {
  vi.mocked(apiClient)
    .mockResolvedValueOnce({ trips: [{ ...trip, status: "accepted" }] })
    .mockResolvedValueOnce([
      {
        id: 1,
        sender: "rider",
        body: "Estoy llegando",
        created_at: trip.paid_at,
      },
    ]);
  render(<History />);
  expect(await screen.findByText(/Pagaste con Tarjeta/)).toBeTruthy();
  expect(screen.getByText(/de 5 \(4\)/)).toBeTruthy();
  expect(screen.getByText(/WhatsApp/).getAttribute("href")).toBe(
    "https://wa.me/" + driver.whatsapp,
  );
  expect(screen.queryByText("Enviar calificación")).toBeNull();
  fireEvent.click(screen.getByText("Chat con el fletero"));
  expect(await screen.findByText("Estoy llegando")).toBeTruthy();
  expect(apiClient).toHaveBeenCalledWith(
    expect.stringContaining("/paid/chat/driver"),
  );
});
it("al finalizar solo permite calificar una vez", async () => {
  vi.mocked(apiClient)
    .mockResolvedValueOnce({ trips: [{ ...trip, status: "delivered" }] })
    .mockResolvedValueOnce({ rating: 5, comment: "Genial" });
  render(<History />);
  fireEvent.click(await screen.findByLabelText("5 de 5"));
  expect(screen.queryByText(/WhatsApp/)).toBeNull();
  fireEvent.click(screen.getByText("Enviar calificación"));
  await waitFor(() => expect(screen.getByText(/Genial/)).toBeTruthy());
  expect(screen.queryByText("Enviar calificación")).toBeNull();
});
