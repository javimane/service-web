import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Footer from "./Footer";

vi.mock("../../services/userService", () => ({ userService: {} }));
vi.mock("../Modal/Modal", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("mantiene los mismos enlaces al llegar al footer y al volver a subir", () => {
  let notify: (bottom: number) => void;
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) {
      notify = (bottom) => callback([{
        rootBounds: { bottom: 700 },
        boundingClientRect: { bottom },
      } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    observe() {}
    disconnect = disconnect;
  });
  const { unmount } = render(<Footer floatDownloads />);
  const play = screen.getByRole("link", { name: /Google Play/ });
  const apple = screen.getByRole("link", { name: /App Store/ });
  const area = play.closest(".footer__apps");

  for (const bottom of [1200, 700, 350, 980]) {
    act(() => notify(bottom));
    expect(area?.classList.contains("footer__apps--floating")).toBe(bottom > 700);
    expect(screen.getByRole("link", { name: /Google Play/ })).toBe(play);
    expect(screen.getByRole("link", { name: /App Store/ })).toBe(apple);
  }
  unmount();
  expect(disconnect).toHaveBeenCalled();
});

it("deja las descargas en su ubicación habitual fuera de la home", () => {
  const observer = vi.fn();
  vi.stubGlobal("IntersectionObserver", observer);
  render(<Footer />);
  expect(observer).not.toHaveBeenCalled();
  expect(screen.getByRole("link", { name: /Google Play/ })).toBeInTheDocument();
});
