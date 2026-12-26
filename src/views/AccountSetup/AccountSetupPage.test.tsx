import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountSetupPage from "./AccountSetupPage";
import { getProfileAction, updateProfileAction } from "@/app/actions/profile";
import { commerceService } from "@/services/commerceService";
import { createProfessionalMeAction, getProfessionalDetailAction, getProfessionalMeAction } from "@/app/actions/professionals";

const { router, auth } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  auth: {
    user: { id: "user-1" },
    sessionStatus: { is_professional: false, professional_id: null } as any,
    loading: false,
    isAgeVerified: false,
    refreshSession: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/components/Navbar/Navbar", () => ({ default: () => <nav /> }));
vi.mock("@/views/Settings/sections/DeliveryAddressSection", () => ({
  default: () => <div>Formulario de direcciones</div>,
}));
vi.mock("@/views/Settings/sections/BillingDataSection", () => ({
  default: () => <div>Formulario de facturación</div>,
}));
vi.mock("@/views/Dashboard/sections/CommercialDataSection", () => ({
  default: ({ onSaved }: { onSaved?: () => void }) => <div>Formulario comercial<button onClick={onSaved}>Simular guardado comercial exitoso</button></div>,
}));
vi.mock("@/views/Dashboard/sections/ProfessionalProfileSection", () => ({
  default: () => <div>Formulario del perfil público</div>,
}));
vi.mock("@/app/actions/profile", () => ({
  getProfileAction: vi.fn(),
  updateProfileAction: vi.fn(),
}));
vi.mock("@/app/actions/professionals", () => ({
  createProfessionalMeAction: vi.fn(),
  getProfessionalMeAction: vi.fn(),
  getProfessionalDetailAction: vi.fn(),
}));
vi.mock("@/services/commerceService", () => ({
  commerceService: {
    getUserAddresses: vi.fn(),
    startIdentityVerification: vi.fn(),
    getIdentityVerificationStatus: vi.fn(),
  },
}));
vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,cXI=") },
}));
vi.mock("@/utils/auth", () => ({ getAccessToken: () => "token" }));

describe("AccountSetupPage", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
    localStorage.clear();
    vi.clearAllMocks();
    auth.isAgeVerified = false;
    auth.sessionStatus = { is_professional: false, professional_id: null };
    auth.refreshSession.mockResolvedValue({ arca_verified: true, cbu_verified: true });
    vi.mocked(getProfileAction).mockResolvedValue({
      data: { first_name: "Ana", last_name: "Pérez", dni: "30123456", phone: "1123456789" },
    } as any);
    vi.mocked(updateProfileAction).mockResolvedValue({ data: {} } as any);
  });

  it.each([null, "premium"])("abre empleos sin configurar ventas con plan %s", async (plan) => {
    auth.sessionStatus = { is_professional: true, jobs_only: true, subscription: plan ? { status: "active", plan } : null };
    auth.refreshSession.mockResolvedValue({ subscription: { status: "active", plan: plan || "free" } });
    vi.mocked(createProfessionalMeAction).mockResolvedValue({ data: {} } as any);
    render(<AccountSetupPage />);
    await screen.findByDisplayValue("Ana");
    expect(screen.queryByLabelText("DNI")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ir a Mis Empleos" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/panel?view=jobs"));
    expect(createProfessionalMeAction).toHaveBeenCalledTimes(plan ? 0 : 1);
  });

  it("espera la confirmación del plan pago y abre el alta profesional en la misma página", async () => {
    auth.sessionStatus = { is_professional: true, subscription: { status: "pending", plan: "standard" } };
    const { rerender } = render(<AccountSetupPage subscriptionReturn />);
    expect(screen.getByRole("heading", { name: "Estamos verificando tu suscripción" })).toBeInTheDocument();
    expect(getProfileAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Actualizar estado" }));
    await waitFor(() => expect(auth.refreshSession).toHaveBeenCalledOnce());
    auth.sessionStatus = { is_professional: true, subscription: { status: "active", plan: "standard" } };
    rerender(<AccountSetupPage subscriptionReturn />);

    expect(await screen.findByRole("heading", { name: "Prepará tu perfil profesional" })).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("exige guardar una dirección antes de avanzar al paso de facturación", async () => {
    vi.mocked(commerceService.getUserAddresses)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "address-1" }] as any);
    render(<AccountSetupPage />);

    await screen.findByText("Ana Pérez");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByText("Formulario de direcciones")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Guardá una dirección");
    expect(screen.queryByText("Formulario de facturación")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByText("Formulario de facturación")).toBeInTheDocument();
    await waitFor(() => expect(updateProfileAction).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ first_name: "Ana", last_name: "Pérez", dni: "30123456", phone: "1123456789", phone_number: "1123456789" }) }),
    ));
  });

  it("informa en el último paso que el comprador debe verificarse antes de pagar", async () => {
    vi.mocked(commerceService.getUserAddresses).mockResolvedValue([{ id: "address-1" }] as any);
    render(<AccountSetupPage />);

    await screen.findByText("Ana Pérez");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    await screen.findByText("Formulario de direcciones");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    await screen.findByText("Formulario de facturación");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));

    expect(await screen.findByRole("heading", { name: "Antes de comprar, verificá tu cuenta" })).toBeInTheDocument();
    expect(screen.getByText(/titular de la tarjeta que uses para pagar/i)).toBeInTheDocument();
  });

  it("permite al profesional iniciar por QR y actualizar la sesión", async () => {
    auth.sessionStatus = { is_professional: true, professional_id: 82 };
    vi.mocked(commerceService.getUserAddresses).mockResolvedValue([{ id: "address-1" }] as any);
    vi.mocked(getProfessionalMeAction).mockResolvedValue({ data: { companies: { name: "Mi negocio", tax_code: "20123456789" } } } as any);
    vi.mocked(getProfessionalDetailAction).mockResolvedValue({ data: { bio: "Reparaciones y mantenimiento" } } as any);
    render(<AccountSetupPage />);

    await screen.findByText("Ana Pérez");
    expect(screen.queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Apellido" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    await screen.findByText("Formulario de direcciones");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    await screen.findByText("Formulario comercial");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    await screen.findByText("Formulario del perfil público");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));

    vi.mocked(commerceService.startIdentityVerification).mockResolvedValue({
      url: "https://verify.didit.me/es/session/test-session",
    });
    vi.mocked(commerceService.getIdentityVerificationStatus).mockResolvedValue({
      is_age_verified: true,
      purchase_eligible: true,
    });

    fireEvent.click(await screen.findByRole("button", { name: /Verificar identidad con QR/i }));
    expect(await screen.findByRole("img", { name: /Código QR para abrir la verificación/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Abrir en este dispositivo/i }))
      .toHaveAttribute("href", "https://verify.didit.me/es/session/test-session");
    auth.refreshSession.mockClear();
    auth.refreshSession.mockResolvedValueOnce({ is_age_verified: true });
    fireEvent.focus(window);
    expect(await screen.findByText("Tu identidad está verificada.")).toBeInTheDocument();
    expect(auth.refreshSession).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith("/panel");
  });

  it("avanza al panel si la sesión se actualiza antes que el QR", async () => {
    auth.sessionStatus = { is_professional: true, professional_id: 82 };
    localStorage.setItem("show_setup_on_login", "true");
    localStorage.setItem("account_setup_step_user-1", "identity");
    const { rerender } = render(<AccountSetupPage />);
    await screen.findByRole("button", { name: /Verificar identidad con QR/i });

    auth.isAgeVerified = true;
    rerender(<AccountSetupPage />);

    await waitFor(() => expect(router.push).toHaveBeenCalledExactlyOnceWith("/panel"));
    expect(localStorage.getItem("show_setup_on_login")).toBeNull();
  });

  it("permite completar el nombre y apellido si no se guardaron en el registro", async () => {
    vi.mocked(getProfileAction).mockResolvedValue({ data: { phone: "1123456789" } } as any);
    render(<AccountSetupPage />);
    expect(await screen.findByRole("textbox", { name: "Nombre" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Apellido" })).toBeInTheDocument();
  });

  it("exige un DNI válido antes de guardar y permite completarlo junto al teléfono", async () => {
    vi.mocked(getProfileAction).mockResolvedValue({ data: { first_name: "Ana", last_name: "Pérez", phone_number: "1123456789" } } as any);
    render(<AccountSetupPage />);
    await screen.findByText("Ana Pérez");
    expect(screen.getByRole("textbox", { name: "Teléfono" })).toHaveValue("1123456789");
    fireEvent.submit(screen.getByRole("textbox", { name: "DNI" }).closest("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("DNI válido de 7 u 8 dígitos");
    expect(updateProfileAction).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("textbox", { name: "DNI" }), { target: { value: "30.123.456" } });
    expect(screen.getByRole("textbox", { name: "DNI" })).toHaveValue("30123456");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByText("Formulario de direcciones")).toBeInTheDocument();
    expect(updateProfileAction).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ dni: "30123456", phone: "1123456789", phone_number: "1123456789" }),
    }));
  });

  it("quita el aviso de datos comerciales faltantes después de guardarlos correctamente", async () => {
    auth.sessionStatus = { is_professional: true, professional_id: 82 };
    localStorage.setItem("account_setup_step_user-1", "commercial");
    vi.mocked(getProfessionalMeAction).mockResolvedValue({ data: { companies: null } } as any);
    render(<AccountSetupPage />);
    await screen.findByText("Formulario comercial");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Guardá el nombre comercial");
    fireEvent.click(screen.getByRole("button", { name: "Simular guardado comercial exitoso" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Formulario comercial")).toBeInTheDocument();
  });

  it("avanza con el CBU verificado aunque ARCA esté pendiente", async () => {
    auth.sessionStatus = { is_professional: true, professional_id: 82 };
    localStorage.setItem("account_setup_step_user-1", "commercial");
    auth.refreshSession.mockResolvedValue({ arca_verified: false, cbu_verified: true });
    vi.mocked(getProfessionalMeAction).mockResolvedValue({ data: { companies: { name: "Mi negocio", tax_code: "20123456789" } } } as any);
    render(<AccountSetupPage />);
    await screen.findByText("Formulario comercial");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByText("Formulario del perfil público")).toBeInTheDocument();
  });

  it.each([
    [{ arca_verified: true, cbu_verified: false }, "el CBU de cobro"],
    [null, "el CBU de cobro"],
  ])("no avanza de datos comerciales si falta verificar la cuenta (%j)", async (session, message) => {
    auth.sessionStatus = { is_professional: true, professional_id: 82 };
    localStorage.setItem("account_setup_step_user-1", "commercial");
    auth.refreshSession.mockResolvedValue(session);
    vi.mocked(getProfessionalMeAction).mockResolvedValue({ data: { companies: { name: "Mi negocio", tax_code: "20123456789" } } } as any);
    render(<AccountSetupPage />);
    await screen.findByText("Formulario comercial");
    fireEvent.click(screen.getByRole("button", { name: /Guardar y continuar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText("Formulario del perfil público")).not.toBeInTheDocument();
  });
});
