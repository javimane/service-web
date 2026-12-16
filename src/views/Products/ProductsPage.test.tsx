import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ProductsPage from "./ProductsPage";

const mocks = vi.hoisted(() => ({
  getProducts: vi.fn(),
  params: new URLSearchParams(),
  router: { push: vi.fn(), replace: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mocks.params,
  usePathname: () => "/productos",
  useRouter: () => mocks.router,
}));
vi.mock("@/app/actions/products", () => ({ getProductsAction: mocks.getProducts }));
vi.mock("@/app/actions/categories", () => ({
  getProductCategoriesAction: async () => ({ data: [] }),
  getProductSubcategoriesAction: async () => ({ data: [] }),
}));
vi.mock("@/app/actions/provinces", () => ({
  getProvincesAction: async () => ({ data: [] }),
}));
vi.mock("@/components/Navbar/Navbar", () => ({ default: () => null }));
vi.mock("@/components/Footer/Footer", () => ({ default: () => null }));
vi.mock("@/components/SEO/SEO", () => ({ default: () => null }));

afterEach(() => {
  vi.unstubAllGlobals();
  mocks.getProducts.mockReset();
});

it("abre los filtros, aplica ofertas y conserva la selección al cerrar", async () => {
  mocks.getProducts.mockResolvedValue({ data: { data: [], totalPages: 1 } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ProductsPage /></QueryClientProvider>);

  const toggle = screen.getByRole("button", { name: "Filtros" });
  const panel = screen.getByRole("complementary");
  expect(toggle).toHaveAttribute("aria-controls", panel.id);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  expect(panel).toHaveClass("active");
  fireEvent.click(screen.getByLabelText("Solo ofertas"));
  await waitFor(() => expect(mocks.getProducts).toHaveBeenCalledWith(
    expect.objectContaining({ is_offer: true }),
  ));
  fireEvent.click(screen.getByRole("button", { name: "Cerrar filtros" }));
  expect(panel).not.toHaveClass("active");
  fireEvent.click(toggle);
  expect(screen.getByLabelText("Solo ofertas")).toBeChecked();
});

it("carga páginas al bajar y comienza desde la primera al cambiar el orden", async () => {
  const observers: { intersect: () => void; disconnect: ReturnType<typeof vi.fn> }[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    disconnect = vi.fn();

    constructor(callback: IntersectionObserverCallback) {
      observers.push({
        intersect: () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver),
        disconnect: this.disconnect,
      });
    }

    observe() {}
  });
  mocks.getProducts.mockImplementation(async ({ page, sortBy }) => ({
    data: {
      data: [{ id: `${sortBy}-${page}`, name: `Producto ${sortBy} ${page}` }],
      totalPages: sortBy === "price-asc" ? 2 : 1,
    },
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ProductsPage /></QueryClientProvider>);

  expect(await screen.findByText("Producto price-asc 1")).toBeInTheDocument();
  await waitFor(() => expect(observers).toHaveLength(1));
  act(() => observers[0].intersect());

  expect(await screen.findByText("Producto price-asc 2")).toBeInTheDocument();
  expect(screen.getByText("Producto price-asc 1")).toBeInTheDocument();
  expect(observers[0].disconnect).toHaveBeenCalled();
  expect(observers).toHaveLength(1);
  expect(mocks.getProducts.mock.calls.map(([request]) => request.page)).toEqual([1, 2]);

  fireEvent.change(screen.getByRole("combobox", { name: "Ordenar productos" }), { target: { value: "price-desc" } });
  expect(await screen.findByText("Producto price-desc 1")).toBeInTheDocument();
  expect(screen.queryByText("Producto price-asc 2")).not.toBeInTheDocument();
  expect(mocks.getProducts).toHaveBeenLastCalledWith(
    expect.objectContaining({ page: 1, sortBy: "price-desc", limit: 22, include_pagination: true }),
  );
});
