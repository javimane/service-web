import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Download,
  MapPinned, PackageCheck, Store, Truck, UserRoundCheck,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo/BrandLogo";
import "./sercio-envios.css";

const googlePlay = "https://play.google.com/store/apps/details?id=app.sercio.shipments.sercio_app_shipments&hl=es_AR";
const appStore = process.env.SERCIO_ENVIOS_APP_STORE_URL?.trim();
const title = "Sercio Envíos para repartidores y fleteros";
const description = "Conocé cómo repartir compras y hacer fletes con Sercio Envíos. Descargá la app, registrá tu vehículo y consultá los requisitos para empezar.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/sercio-envios" },
  openGraph: { title, description, url: "/sercio-envios", images: ["/sercio-envios.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/sercio-envios.png"] },
};

const modes = [
  {
    icon: Store, name: "Reparto de compras",
    text: "Retirá pedidos de comercios cercanos y llevalos al domicilio del comprador. Antes de aceptar, podés ver el recorrido, la distancia y el importe del viaje.",
    href: "/manual-del-rider#disponibilidad", link: "Ver cómo repartir",
  },
  {
    icon: Truck, name: "Fletes particulares",
    text: "Trasladá paquetes entre dos direcciones. Revisá las medidas, el peso y la cantidad de bultos para saber si entran en tu vehículo.",
    href: "/manual-del-rider#fletes", link: "Ver cómo hacer fletes",
  },
  {
    icon: UserRoundCheck, name: "Flota de una empresa",
    text: "Si trabajás para un comercio o una empresa de transporte, pediles tu usuario y contraseña. Ingresá en la misma app para ver los viajes que te asignen.",
    href: "/manual-del-rider#retiro", link: "Ver cómo retirar un pedido",
  },
];

const steps = [
  ["Elegí qué viajes querés hacer", "Descargá Sercio Envíos y creá tu cuenta. Elegí «Repartidor de compras», «Fletero independiente» o «Ambos»."],
  ["Registrá tu vehículo", "Completá tus datos, sacate una selfie y subí la documentación que te pide la app. Esperá a que Sercio apruebe tu cuenta."],
  ["Conectate en tu zona", "Activá el GPS y marcá tu disponibilidad. Para repartir compras, revisá primero que haya comercios cercanos con productos publicados."],
  ["Hacé tu primer viaje", "Revisá la oferta y, si te conviene, aceptala. Seguí la ruta en el mapa y confirmá el retiro y la entrega con los códigos de la app."],
];

const questions = [
  ["¿Con qué vehículo puedo trabajar?", "Podés registrar una bicicleta, moto, auto, camioneta o camión. Las ofertas dependen de la capacidad del vehículo y del tamaño y peso del envío. Los retiros en Mercados Cooperativos requieren auto, camioneta o camión."],
  ["¿Qué documentación necesito como independiente?", "Prepará tu DNI y el certificado de antecedentes penales. Para vehículos motorizados también necesitás licencia de conducir, cédula del vehículo y seguro. En bicicleta no se pide documentación del vehículo. Para fletes, revisá las coberturas adicionales en el manual."],
  ["¿Cómo encuentro viajes cerca de mí?", "Para compras, Sercio busca repartidores disponibles hasta 5 km del comercio. Para fletes, busca retiros hasta 6 km de tu ubicación. Mantené abierta la pantalla de Fletes mientras esperás ofertas. La cantidad de viajes depende de la demanda en tu zona."],
  ["¿Cómo sé cuánto voy a cobrar?", "Cada oferta muestra el importe antes de que aceptes. En los fletes particulares, el monto del botón «Aceptar por ARS» es lo que te corresponde por ese viaje. Podés consultar las entregas confirmadas en tu resumen de viajes."],
  ["¿Puedo hablar con quien recibe el pedido?", "Sí. Desde la pantalla del viaje podés llamar o mandar un mensaje por el chat para coordinar la entrega."],
];

function Downloads() {
  return (
    <div className="courier-page__actions">
      <a className="courier-page__button" href={googlePlay} target="_blank" rel="noopener noreferrer">
        <Download size={18} aria-hidden="true" /> Descargar en Google Play
      </a>
      {appStore && (
        <a className="courier-page__button" href={appStore} target="_blank" rel="noopener noreferrer">
          <Download size={18} aria-hidden="true" /> Descargar en App Store
        </a>
      )}
    </div>
  );
}

export default async function CourierPage() {
  const qr = await QRCode.toDataURL(googlePlay, { width: 256, margin: 4 });
  return (
    <div className="courier-page">
      <header className="courier-page__bar">
        <Link href="/" aria-label="Inicio de Sercio"><BrandLogo /></Link>
        <nav aria-label="Sercio Envíos">
          <a href="#empezar">Cómo empezar</a>
          <Link href="/manual-del-rider"><BookOpen size={18} aria-hidden="true" /> Manual del rider</Link>
        </nav>
      </header>
      <main>
        <section className="courier-page__hero">
          <div className="courier-page__intro">
            <p className="courier-page__eyebrow"><MapPinned aria-hidden="true" /> Sercio Envíos</p>
            <h1>Repartí compras y hacé fletes <span>en tu zona.</span></h1>
            <p>Sercio Envíos es la app que conecta a repartidores y fleteros con comercios y personas que necesitan enviar paquetes. Podés trabajar por tu cuenta o con la flota de una empresa.</p>
            <Downloads />
            <a className="courier-page__more" href="#empezar">Cómo registrarme <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
          <div className="courier-page__photo">
            <Image src="/sercio-envios.png" alt="Repartidor con casco y vista de la app Sercio Envíos" fill priority sizes="(max-width: 768px) 200vw, 1100px" />
          </div>
        </section>
        <section className="courier-page__section">
          <h2>Elegí cómo querés trabajar</h2>
          <div className="courier-page__modes">
            {modes.map(({ icon: Icon, name, text, href, link }) => (
              <article key={name}>
                <Icon size={32} aria-hidden="true" />
                <h3>{name}</h3>
                <p>{text}</p>
                <Link href={href}>{link} <ArrowUpRight size={16} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </section>
        <section className="courier-page__steps" id="empezar">
          <div>
            <p className="courier-page__eyebrow"><PackageCheck aria-hidden="true" /> Independientes</p>
            <h2>De la descarga a tu primera entrega</h2>
          </div>
          <ol>
            {steps.map(([name, text]) => (
              <li key={name}><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>
        <section className="courier-page__section courier-page__faq">
          <h2>Preguntas frecuentes</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
        <section className="courier-page__download">
          <div>
            <h2>Descargá Sercio Envíos</h2>
            <p>Usá la app para recibir ofertas, seguir la ruta y registrar tus entregas.</p>
            <Downloads />
          </div>
          <figure>
            <img src={qr} width={128} height={128} alt="Código QR de Sercio Envíos en Google Play" />
            <figcaption>Escaneá con Android</figcaption>
          </figure>
        </section>
      </main>
      <footer className="courier-page__bar">
        <Link href="/manual-del-rider">Manual del rider</Link>
        <Link href="/terminos-y-condiciones">Términos y condiciones</Link>
        <Link href="/privacidad">Privacidad</Link>
      </footer>
    </div>
  );
}
