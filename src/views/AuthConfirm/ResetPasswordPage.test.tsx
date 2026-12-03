import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ResetPasswordPage from "./ResetPasswordPage";

const mocks = vi.hoisted(() => ({
  params: new URLSearchParams(),
  complete: vi.fn(),
  verifyOtp: vi.fn(),
  updatePassword: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useSearchParams: () => mocks.params }));
vi.mock("@/components/BrandLogo/BrandLogo", () => ({ default: () => <span>Sercio</span> }));
vi.mock("@/services/authService", () => ({
  authService: {
    completePasswordRecovery: mocks.complete,
    verifyOtp: mocks.verifyOtp,
    updatePassword: mocks.updatePassword,
  },
}));

function submit(password: string, confirmation = password) {
  fireEvent.change(screen.getByLabelText("NUEVA CONTRASEÑA"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("CONFIRMAR CONTRASEÑA"), { target: { value: confirmation } });
  fireEvent.click(screen.getByRole("button", { name: /actualizar contraseña/i }));
}

describe("Password recovery", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.params = new URLSearchParams("token_hash=login-link&type=recovery");
    window.history.replaceState(null, "", "/auth/confirm?" + mocks.params.toString());
    mocks.complete.mockResolvedValue({ ok: true });
  });

  it("verifies and saves with the recovery link only when the form is submitted", async () => {
    render(<ResetPasswordPage />);
    expect(mocks.complete).not.toHaveBeenCalled();
    expect(mocks.verifyOtp).not.toHaveBeenCalled();

    submit("MyNewPassword23!");
    expect(await screen.findByRole("status")).toHaveTextContent("contraseña nueva");
    expect(mocks.complete).toHaveBeenCalledExactlyOnceWith("login-link", "MyNewPassword23!");
    expect(mocks.updatePassword).not.toHaveBeenCalled();
    expect(window.location.search).toBe("");
  });

  it("keeps the link unused if the passwords do not match", () => {
    render(<ResetPasswordPage />);
    submit("MyNewPassword23!", "DifferentPassword23!");
    expect(screen.getByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it.each([
    "token_hash=signup-link&type=email",
    "token_hash=one&token_hash=two&type=recovery",
  ])("rejects a link with invalid recovery parameters", (query) => {
    mocks.params = new URLSearchParams(query);
    render(<ResetPasswordPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Solicitá un nuevo enlace");
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("shows expired-link errors without using the normal password-change endpoint", async () => {
    mocks.complete.mockRejectedValue(new Error("El enlace no es válido o venció. Solicitá uno nuevo."));
    render(<ResetPasswordPage />);
    submit("MyNewPassword23!");
    expect(await screen.findByRole("alert")).toHaveTextContent("El enlace no es válido o venció.");
    expect(mocks.updatePassword).not.toHaveBeenCalled();
  });
});
