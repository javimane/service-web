"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Bike, MessagesSquare, ShoppingBag, Store, UserRound, Wrench } from "lucide-react";
import BrandLogo from "@/components/BrandLogo/BrandLogo";
import { ROUTES } from "@/routes/paths";
import "./MobileWelcome.css";

const stores = [
  {
    name: "Google Play",
    href: "https://play.google.com/store/apps/details?id=com.sercio.sercio",
    icon: "M3.609 1.814L13.792 12 3.61 22.186a1.98 1.98 0 0 1-.61-1.428V3.242c0-.555.228-1.057.609-1.428zm11.597 8.772l2.946-2.946-13.064-7.53 10.118 10.476zm0 2.828L5.088 23.89l13.064-7.53-2.946-2.946zm1.414-1.414l3.582 2.067a1.98 1.98 0 0 0 0-3.434l-3.582-2.067-2.732 2.732 2.732 2.702z",
  },
  {
    name: "App Store",
    href: "https://apps.apple.com/ar/app/sercio/id6787519258",
    icon: "M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.32c.67-.82 1.13-1.97.99-3.12-1 .04-2.2.67-2.91 1.49-.63.73-1.18 1.91-1.03 3.03 1.12.09 2.28-.57 2.95-1.4",
  },
];

const destinations = [
  { title: "Productos", href: ROUTES.products, Icon: ShoppingBag, tone: "orange" },
  { title: "Servicios", href: ROUTES.services, Icon: Wrench, tone: "blue" },
  { title: "Comercios", href: ROUTES.categories + "?tipo=comercio", Icon: Store, tone: "green" },
  { title: "Profesionales", href: ROUTES.categories + "?tipo=profesional", Icon: UserRound, tone: "violet" },
];

const benefits = [
  { Icon: MessagesSquare, title: "Hablá con quien elegís", text: "Pedí presupuestos, consultá precios y coordiná turnos por chat." },
  { Icon: Bike, title: "Elegí cómo recibir tu compra", text: "Retirá en el local o pedí delivery si hay cobertura en tu zona." },
  { Icon: BadgeCheck, title: "Dale visibilidad a tu negocio", text: "Creá tu perfil, publicá productos o servicios y recibí pedidos." },
];

export default function MobileWelcome({ onContinue, onExplore }: {
  onContinue: () => void;
  onExplore: () => void;
}) {
  return (
    <main className="mobile-welcome">
      <div className="mobile-welcome__inner">
        <header className="mobile-welcome__header">
          <BrandLogo />
          <div className="mobile-welcome__stores">
            {stores.map(({ name, href, icon }) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer"
                aria-label={`Descargar Sercio en ${name}`}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                  <path d={icon} />
                </svg>
                <span><small>Descargá en</small>{name}</span>
              </a>
            ))}
          </div>
        </header>

        <section className="mobile-welcome__hero">
          <h1>Tu barrio, <br /><em>más cerca.</em></h1>
          <svg className="mobile-welcome__scene" viewBox="0 0 160 125" aria-hidden="true">
            <circle cx="89" cy="66" r="56" fill="var(--amber-color)" />
            <path d="M8 106Q33 120 74 110T154 111" stroke="var(--brand-blue)" strokeWidth="2" strokeDasharray="4 5" fill="none" />
            <g stroke="var(--slate-900)" strokeWidth="3" strokeLinejoin="round">
              <rect x="42" y="46" width="83" height="58" rx="4" fill="var(--white)" />
              <path d="M53 104V72H73V104M83 72H114V93H83Z" fill="var(--brand-blue)" />
              <path d="M91 86L98 79M99 87L106 80" stroke="var(--white)" strokeLinecap="round" />
              <path d="M44 32H123L134 53Q124 68 114 53Q104 68 94 53Q84 68 74 53Q64 68 54 53Q44 68 34 53Z" fill="var(--coral)" />
              <path d="M54 53L60 32H76L74 53Q64 68 54 53ZM94 53L92 32H108L114 53Q104 68 94 53Z" fill="var(--white)" />
              <path d="M25 53C20 46 8 36 8 24A17 17 0 0 1 42 24C42 36 30 46 25 53Z" fill="var(--brand-blue)" />
              <circle cx="25" cy="24" r="6" fill="var(--white)" />
              <path d="M112 82H144L148 112H108Z" fill="var(--coral)" />
              <path d="M121 88V79A7 7 0 0 1 135 79V88" fill="none" strokeLinecap="round" />
            </g>
          </svg>
          <p>Sercio es un marketplace donde podés comprar productos y contratar servicios de comercios y profesionales de tu zona.</p>
        </section>

        <nav className="mobile-welcome__links" aria-label="Explorá Sercio">
          {destinations.map(({ title, href, Icon, tone }) => (
            <Link key={title} href={href} onNavigate={onExplore}
              className={`mobile-welcome__link mobile-welcome__link--${tone}`}>
              <Icon size={24} aria-hidden="true" />
              <ArrowUpRight size={18} aria-hidden="true" />
              <span>{title}</span>
            </Link>
          ))}
        </nav>

        <ul className="mobile-welcome__benefits">
          {benefits.map(({ title, text, Icon }) => (
            <li key={title}>
              <Icon size={22} aria-hidden="true" />
              <div><h2>{title}</h2><p>{text}</p></div>
            </li>
          ))}
        </ul>
        <button className="btn-secondary mobile-welcome__continue" type="button" onClick={onContinue}>
          Ir a la página de inicio <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
