import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import QRCode from "qrcode";
import CourierPage from "./page";

it("ofrece la app de envíos en ambos botones y en el QR", async () => {
  render(await CourierPage());
  const links = screen.getAllByRole("link", { name: "Descargar en Google Play" });
  expect(links).toHaveLength(2);
  const url = new URL(links[0].getAttribute("href")!);
  expect(url.hostname).toBe("play.google.com");
  expect(url.searchParams.get("id")).toBe("app.sercio.shipments.sercio_app_shipments");
  expect(links[1]).toHaveAttribute("href", url.href);
  expect(screen.getByAltText(/Código QR/)).toHaveAttribute(
    "src", await QRCode.toDataURL(url.href, { width: 256, margin: 4 }),
  );
  expect(screen.getByText("Ver cómo hacer fletes")).toHaveAttribute("href", "/manual-del-rider#fletes");
});
