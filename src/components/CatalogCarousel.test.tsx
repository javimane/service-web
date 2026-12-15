import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import CatalogCarousel from "./CatalogCarousel";

it("activa las flechas según el espacio disponible y avanza una tarjeta", () => {
  const carousel = (count: number) => (
    <CatalogCarousel label="Frutas" trackClassName="produce-products__rail">
      {Array.from({ length: count }, (_, i) => <div key={i}>{i}</div>)}
    </CatalogCarousel>
  );
  const { rerender } = render(carousel(1));
  const track = screen.getByRole("group", { name: "Frutas" });
  const prev = screen.getByRole("button", { name: "Anterior en Frutas" });
  const next = screen.getByRole("button", { name: "Siguiente en Frutas" });
  const scrollBy = vi.fn();
  Object.defineProperties(track, {
    clientWidth: { value: 192 },
    scrollWidth: { get: () => track.childElementCount * 208 - 16 },
    scrollBy: { value: scrollBy },
  });
  Object.defineProperty(track.children[0], "offsetWidth", { value: 192 });
  fireEvent.resize(window);
  expect(prev).toBeDisabled();
  expect(next).toBeDisabled();

  rerender(carousel(2));
  expect(next).toBeEnabled();
  fireEvent.click(next);
  expect(scrollBy).toHaveBeenCalledWith({ left: 208, behavior: "smooth" });
  fireEvent.scroll(track, { target: { scrollLeft: 208 } });
  expect(next).toBeDisabled();
  expect(prev).toBeEnabled();
  fireEvent.click(prev);
  expect(scrollBy).toHaveBeenCalledWith({ left: -208, behavior: "smooth" });
});
