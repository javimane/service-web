import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ProfessionalStorePage from "./ProfessionalStorePage";

const mocks = vi.hoisted(() => ({
  getProducts: vi.fn(),
  router: { push: vi.fn(), back: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ seoPath: ["comercio", "82", "tienda"] }),
  useRouter: () => mocks.router,
}));
vi.mock("@/app/actions/professionals", () => ({
  getProfessionalDetailAction: async () => ({ data: { id: 82, Profile: { display_name: "Comercio" } } }),
}));
vi.mock("@/app/actions/products", () => ({
  getProductsAction: mocks.getProducts,
  getProfessionalProductCategoriesAction: async () => ({ data: { subcategories: [] } }),
}));
vi.mock("@/app/actions/categories", () => ({
  getProductCategoriesAction: async () => ({ data: [] }),
  getProductSubcategoriesAction: async () => ({ data: [] }),
}));
vi.mock("@/components/Navbar/Navbar", () => ({ default: () => null }));
vi.mock("@/components/Footer/Footer", () => ({ default: () => null }));
vi.mock("@/components/SEO/SEO", () => ({ default: () => null }));
vi.mock("@/hooks/useCarouselDrag", () => ({ default: () => ({}) }));

afterEach(() => vi.unstubAllGlobals());

it("usa el paginado de la tienda y agrega la segunda página al hacer scroll", async () => {
  let reachEnd: (() => void) | undefined;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) {
      reachEnd = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }

    observe() {}
    disconnect() {}
  });
  mocks.getProducts.mockImplementation(async ({ include_pagination, page }) =>
    include_pagination
      ? { data: { data: [{ id: page, name: `Producto ${page}` }], totalPages: 2, count: 21 } }
      : { data: [] },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ProfessionalStorePage /></QueryClientProvider>);

  expect(await screen.findByText("Producto 1")).toBeInTheDocument();
  await waitFor(() => expect(reachEnd).toBeDefined());
  act(() => reachEnd?.());

  expect(await screen.findByText("Producto 2")).toBeInTheDocument();
  expect(screen.getByText("Producto 1")).toBeInTheDocument();
  expect(mocks.getProducts).toHaveBeenCalledWith(expect.objectContaining({
    professionalId: 82, page: 2, limit: 20, include_pagination: true,
  }));
});
