import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HomePage from "./HomePage";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: [] }) }));
vi.mock("@/app/actions/provinces", () => ({ getProvincesAction: vi.fn() }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({}) }));
vi.mock("@/components/Navbar/Navbar", () => ({ default: () => <nav>Menú principal</nav> }));
vi.mock("@/components/Footer/Footer", () => ({ default: () => null }));
vi.mock("@/components/Modal/Modal", () => ({ default: () => null }));
vi.mock("@/components/FoodCategoryCarousel", () => ({ default: () => null }));
vi.mock("./sections/FoodStoresSection", () => ({ default: () => null }));
vi.mock("./sections/BannerCarousel", () => ({ default: () => null }));
vi.mock("./sections/CategoriesSection", () => ({ default: () => null }));

function openHome(mobile: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches: mobile,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal("scrollTo", vi.fn());
  return render(<HomePage />);
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

it("muestra los enlaces de descarga y los cuatro destinos en el celular", () => {
  openHome(true);
  expect(screen.queryByText("Menú principal")).toBeNull();
  for (const [name, href] of [
    ["Descargar Sercio en Google Play", "https://play.google.com/store/apps/details?id=com.sercio.sercio"],
    ["Descargar Sercio en App Store", "https://apps.apple.com/ar/app/sercio/id6787519258"],
    ["Productos", "/productos"],
    ["Servicios", "/servicios"],
    ["Comercios", "/categorias?tipo=comercio"],
    ["Profesionales", "/categorias?tipo=profesional"],
  ]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

it("permite continuar y recuerda la elección en la pestaña", () => {
  const page = openHome(true);
  fireEvent.click(screen.getByRole("button", { name: "Ir a la página de inicio" }));
  expect(screen.getByText("Menú principal")).toBeInTheDocument();
  page.unmount();
  openHome(true);
  expect(screen.getByText("Menú principal")).toBeInTheDocument();
});

it("abre la home directamente en escritorio", () => {
  openHome(false);
  expect(screen.getByText("Menú principal")).toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Explorá Sercio" })).toBeNull();
});
