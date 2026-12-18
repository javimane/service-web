import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import BranchInventory from "./BranchInventory";
import { branchInventory } from "@/services/branchInventory";

vi.mock("@/context/AlertContext", () => ({
  useAlert: () => ({ showSuccess: vi.fn(), showAlert: vi.fn() }),
}));
vi.mock("@/services/commerceService", () => ({
  commerceService: {
    professionalLocations: async () => [
      { id: "main:7", name: "Sucursal Principal" },
      { id: "local", name: "Centro" },
    ],
  },
}));
vi.mock("@/services/branchInventory", () => ({
  branchInventory: {
    read: vi.fn(async () => ({
      version: "v1",
      items: [
        { id: "a", name: "Pera", stock: 2, assigned: true },
        { id: "b", name: "Manzana", stock: 0, assigned: false, ean: "111" },
      ],
    })),
    save: vi.fn(async () => ({ updated: 2 })),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function openBranch(location: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BranchInventory professionalId={10} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText("Modificar stock"));
  await screen.findByText("Sucursal Principal");
  expect(branchInventory.read).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: location },
  });
  await screen.findByText("Pera");
}

it("ajusta todos los productos aunque haya una búsqueda y guarda las ediciones individuales", async () => {
  await openBranch("main:7");
  expect(branchInventory.read).toHaveBeenCalledWith(
    "main:7",
    expect.any(AbortSignal),
  );
  fireEvent.change(screen.getByLabelText("Buscar producto"), {
    target: { value: "111" },
  });
  expect(screen.queryByText("Pera")).toBeNull();
  fireEvent.change(screen.getByLabelText("Unidades"), {
    target: { value: "3" },
  });
  fireEvent.click(screen.getByText("Sumar a todos"));
  expect(screen.getByLabelText("Stock de Pera")).toHaveValue(5);
  fireEvent.click(screen.getByLabelText("Restar a Pera"));
  fireEvent.click(screen.getByLabelText("Sumar a Manzana · 111"));
  expect(branchInventory.save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Guardar stock"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(branchInventory.save).toHaveBeenCalledWith("main:7", "v1", [4, 4]);
});

it("limita la resta a cero y conserva el borrador si hay un conflicto", async () => {
  await openBranch("local");
  fireEvent.change(screen.getByLabelText("Unidades"), {
    target: { value: "10" },
  });
  fireEvent.click(screen.getByText("Restar a todos"));
  expect(screen.getByLabelText("Restar a Pera")).toBeDisabled();
  expect(screen.getByLabelText("Stock de Manzana · 111")).toHaveValue(0);
  fireEvent.change(screen.getByLabelText("Stock de Pera"), {
    target: { value: "-1" },
  });
  expect(screen.getByText("Guardar stock")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Stock de Pera"), {
    target: { value: "5" },
  });
  vi.mocked(branchInventory.save).mockRejectedValueOnce(
    new Error("Cambió el stock"),
  );
  fireEvent.click(screen.getByText("Guardar stock"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Cambió el stock");
  expect(screen.getByLabelText("Stock de Pera")).toHaveValue(5);
  expect(branchInventory.save).toHaveBeenCalledWith("local", "v1", [5, 0]);
});
