import { beforeEach, describe, expect, it } from "vitest";
import { addGuestCartItem, clearGuestCart, getGuestCart, removeGuestCartItem } from "./guestCart";

describe("Carrito de invitados", () => {
  beforeEach(() => { clearGuestCart(); });

  it("conserva ambas publicaciones y recalcula el comercio al quitar una", () => {
    const product = { product_id: "p", quantity: 1, subtotal: 10 };
    addGuestCartItem(3, { ...product, id: "a", professional_product_id: "a" });
    addGuestCartItem(4, { ...product, id: "b", professional_product_id: "b" });
    expect(getGuestCart()).toMatchObject({ professional_id: null, has_multiple_merchants: true, total: 20 });
    expect(removeGuestCartItem("a")).toMatchObject({ professional_id: 4, has_multiple_merchants: false, total: 10 });
  });

  it("admite servicios y productos del mismo comercio", () => {
    addGuestCartItem(3, { id: "a", product_id: "p", quantity: 1, subtotal: 10 });
    const cart = addGuestCartItem(3, { id: "b", service_id: "s", quantity: 1, subtotal: 15 });
    expect(cart).toMatchObject({ professional_id: 3, has_multiple_merchants: false, total: 25 });
  });
});
