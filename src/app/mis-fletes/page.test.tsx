import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { apiClient } from "@/services/apiClient";
import MyFreight from "./page";

vi.mock("@/components/Navbar/Navbar", () => ({
  default: () => <nav aria-label="Principal" />,
}));
vi.mock("@/services/api.config", () => ({ API_BASE_URL: "" }));
vi.mock("@/services/apiClient", () => ({ apiClient: vi.fn() }));

const trip = {
  id: "viaje-1",
  status: "transit",
  paid_at: "2026-09-12T13:00:00Z",
  origin: "Centro",
  destination: "Terminal",
  vehicle: "car",
  km: 3,
  amount: 4000,
  method: "QR",
  items: [{ name: "Caja", count: 2 }],
};

beforeEach(() => {
  vi.mocked(apiClient).mockReset();
});

it("mantiene la navegación y actualiza el seguimiento al entregarse el flete", async () => {
  vi.mocked(apiClient)
    .mockResolvedValueOnce({ trips: [trip], has_more: false })
    .mockResolvedValueOnce({ trips: [{ ...trip, status: "delivered" }], has_more: false });
  render(<MyFreight />);
  expect(screen.getByRole("navigation", { name: "Principal" })).toBeInTheDocument();
  expect(await screen.findByText("Seguir envío")).toHaveAttribute("href", "/envios-particulares#viaje-1");
  expect(screen.getByText("Centro")).toBeInTheDocument();
  expect(screen.getByText("Terminal")).toBeInTheDocument();
  expect(screen.getByText("Pagaste con QR")).toBeInTheDocument();
  fireEvent.click(screen.getByText("Actualizar"));
  expect(await screen.findByText("Entregado")).toBeInTheDocument();
  expect(screen.queryByText("Seguir envío")).toBeNull();
});

it("permite reintentar la carga y pedir el primer flete", async () => {
  vi.mocked(apiClient)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ trips: [], has_more: false });
  render(<MyFreight />);
  fireEvent.click(await screen.findByText("Reintentar"));
  expect(await screen.findByText("Todavía no pediste un flete")).toBeInTheDocument();
  expect(screen.getByText("Pedir flete")).toHaveAttribute("href", "/envios-particulares");
});
