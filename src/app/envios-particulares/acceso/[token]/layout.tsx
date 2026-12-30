import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sercio · Envío particular",
  description: "Accedé al seguimiento y a las instrucciones de tu envío en Sercio.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  referrer: "no-referrer",
  openGraph: {
    title: "Sercio · Envío particular",
    description: "Abrí este enlace desde tu teléfono para ver las indicaciones de tu envío.",
    type: "website",
    siteName: "Sercio",
  },
};

export default function GuestFreightLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
