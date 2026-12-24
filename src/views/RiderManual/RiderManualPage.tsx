import Link from "next/link";
import BrandLogo from "@/components/BrandLogo/BrandLogo";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Box,
  CircleCheck,
  Navigation,
  Power,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Store,
} from "lucide-react";
import "./RiderManualPage.css";

const steps = [
  {
    number: "01",
    id: "disponibilidad",
    title: "Disponibilidad y Conexión",
    subtitle: "Qué debés revisar antes de conectarte y mientras esperás viajes",
    Icon: Power,
    points: [
      "Asegurate de tener activado el GPS del teléfono con permisos en segundo plano.",
      "Abrí el mapa, buscá los comercios cercanos a tu ubicación y revisá si tienen productos publicados.",
      "Si no hay comercios cerca o ninguno tiene productos publicados, no te conectes.",
      "Si al menos uno tiene productos publicados, activá el estado “Disponible” en la pantalla de inicio.",
      "Mientras esperás viajes, abrí la app cada pocos minutos para comprobar que seguís disponible y revisar si hay nuevas ofertas. Hacelo solo cuando estés detenido en un lugar seguro.",
      "Para cada pedido, Sercio busca repartidores conectados y disponibles a un máximo de 5 km del comercio donde se retira la compra.",
      "El sistema evalúa el peso total y las dimensiones del pedido para determinar qué vehículos pueden transportarlo. Solo te ofrece el viaje si el vehículo con el que estás conectado es apto para esa carga.",
      "Cuando recibas una oferta de viaje, la app te avisará con sonido y vibración.",
    ],
  },
  {
    number: "02",
    id: "oferta",
    title: "Aceptación de la Oferta",
    subtitle: "Revisión rápida de datos y flete",
    Icon: Bell,
    points: [
      "Cada oferta muestra: origen (local comercial), destino (domicilio del cliente), distancia estimada y flete base.",
      "Verificá el peso del envío (ej: si vas en moto, el límite estándar es de 30 kg).",
      "Tenés 30 segundos para aceptar la orden antes de que se ofrezca a otro repartidor.",
      "Los pedidos que se retiran en Mercados Cooperativos se asignan exclusivamente a repartidores con auto, camioneta o camión. Por políticas de los mercados, las motos no tienen permitido el ingreso.",
    ],
  },
  {
    number: "03",
    id: "retiro",
    title: "Retiro en el Local Comercial",
    subtitle: "Verificación y escaneo de retiro",
    Icon: Store,
    points: [
      "Usá el GPS de la app para dirigirte a la sucursal de retiro. En la pantalla también podés consultar la dirección de entrega.",
      "Presentate amablemente con el número de pedido `#ID` que figura en tu app.",
      'Solicitá al encargado del local el código QR de retiro y escanealo con el botón central "Escanear" para confirmar que el paquete está en tu poder.',
    ],
  },
  {
    number: "04",
    id: "en-ruta",
    title: "En Ruta hacia el Destino",
    subtitle: "Conducción segura y comunicación",
    Icon: Navigation,
    points: [
      "Transportá la mercadería en tu mochila térmica o baúl de forma estable.",
      "Desde la pantalla de ruta, podés llamar al cliente con el botón de teléfono o mandarle un mensaje por el chat del pedido.",
      "Si hay demoras por tráfico o lluvia, avisale al cliente. Si necesitás ayuda, usá el chat de soporte.",
      "Respetá siempre las normas viales y usá casco.",
    ],
  },
  {
    number: "05",
    id: "entrega",
    title: "Entrega Exitosa al Destinatario",
    subtitle: "Finalización de la orden",
    Icon: CircleCheck,
    points: [
      "Tocá el timbre en el domicilio indicado y confirmá el nombre del cliente.",
      "Solicitá al cliente el código QR de entrega y validalo en la app al entregarle el paquete.",
      "La entrega confirmada quedará registrada en tu resumen de viajes.",
      "Si el cliente quiere dejarte una propina, podés recibirla en efectivo o acordar con él otra forma de pago por el chat del pedido. La propina es voluntaria.",
    ],
  },
  {
    number: "06",
    id: "devolucion",
    title: "Cliente ausente: devolución al comercio",
    subtitle: "Qué hacer si nadie recibe el pedido",
    Icon: RotateCcw,
    points: [
      "Esperá al menos 10 minutos en el domicilio e intentá contactar al comprador por llamada o mensaje desde la app.",
      'Si nadie recibe el pedido, tocá "Cliente ausente · solicitar devolución". Indicá cómo intentaste contactarlo y confirmá la espera de 10 minutos; podés agregar un detalle si hace falta.',
      "Cuando la app confirme la solicitud, seguí el GPS hasta la sucursal de retiro con el paquete. La app te mostrará el código y el QR de devolución.",
      "Entregá el paquete en la sucursal y mostrale el QR o el código al comercio para que registre la recepción. La devolución termina cuando el comercio la confirma.",
    ],
  },
  {
    number: "07",
    id: "cobro",
    title: "Facturación y Cobro Semanal",
    subtitle: "Riders independientes y Gestorando",
    Icon: Receipt,
    points: [
      "Los días viernes de cada semana se emite la factura electrónica por el total de fletes base en la app de Gestorando.",
      'Presentá tu comprobante desde el menú en "Facturas a Sercio" para programar la acreditación en tu cuenta bancaria.',
    ],
  },
] as const;

const capacities = [
  {
    vehicle: "Bicicleta",
    weight: "Hasta 15 kg",
    description: "Mochila térmica",
  },
  {
    vehicle: "Moto",
    weight: "Hasta 30 kg",
    description: "Baúl o mochila técnica",
  },
  { vehicle: "Auto", weight: "Hasta 200 kg", description: "Baúl completo" },
  {
    vehicle: "Camioneta / Utilitario",
    weight: "Hasta 800 kg",
    description: "Caja de carga",
  },
  {
    vehicle: "Camión de Logística",
    weight: "Hasta 15.000 kg",
    description: "Flete pesado",
  },
] as const;

const roadSafetyVideoBase =
  "https://ykhyofibslcmsjtxbmrt.supabase.co/storage/v1/object/public/sercio-public-videos";

const roadSafetyTopics = [
  {
    title: "Introducción",
    videos: [
      { title: "Seguridad vial · Parte 1", file: "Video seguridad vial 1.mp4" },
      { title: "Seguridad vial · Parte 2", file: "Seguridad vial video 2.mp4" },
    ],
  },
  {
    title: "Cruces y puntos ciegos",
    videos: [
      { title: "Cruce por la derecha", file: "Cruze de la derecha.mp4" },
      { title: "Velocidad en cruces peatonales", file: "Reducir velocidad en cruzes peatonales.mp4" },
      { title: "Punto ciego en autos", file: "Punto ciego auto.mp4" },
      { title: "Punto ciego en motos", file: "Punto ciego moto.mp4" },
      { title: "Giro de un camión cerca de un ciclista", file: "Truck_turning_near_cyclist_d2872507.mp4" },
    ],
  },
  {
    title: "Hábitos durante el reparto",
    videos: [
      { title: "Mantener la calma", file: "Mantener la calma.mp4" },
      { title: "Mirar el teléfono con el vehículo detenido", file: "Mirar telefono en estado detenido.mp4" },
      { title: "Llevar los pedidos bien sujetos", file: "Pedidos bien sujetos.mp4" },
      { title: "Cierre de la capacitación", file: "Video final.mp4" },
    ],
  },
] as const;

export default function RiderManualPage() {
  return (
    <div className="rider-manual">
      <header className="rider-manual__topbar">
        <Link
          href="/"
          className="rider-manual__brand"
          aria-label="Ir al inicio de Sercio"
        >
          <BrandLogo />
        </Link>
        <span className="rider-manual__topbar-label">
          Guía para repartidores
        </span>
      </header>

      <main className="rider-manual__main">
        <section
          className="rider-manual__hero"
          aria-labelledby="rider-manual-title"
        >
          <span className="rider-manual__eyebrow">
            <BookOpen aria-hidden="true" /> Manual de operaciones
          </span>
          <h1 id="rider-manual-title">Manual del Rider</h1>
          <h2>Guía de Operaciones Sercio</h2>
          <p>
            Todo lo que necesitás saber para repartir con éxito, cuidar tu
            reputación y maximizar tus ingresos.
          </p>
          <a href="#disponibilidad" className="rider-manual__start-link">
            Empezar la guía <ArrowUpRight aria-hidden="true" />
          </a>
        </section>

        <div className="rider-manual__layout">
          <nav className="rider-manual__toc" aria-label="Secciones del manual">
            <span className="rider-manual__toc-label">EN ESTA GUÍA</span>
            {steps.map((step) => (
              <a key={step.id} href={`#${step.id}`}>
                <span>{step.number}</span>
                {step.title}
              </a>
            ))}
            <a href="#seguridad-vial">
              <span>↳</span>Seguridad vial
            </a>
            <a href="#capacidades">
              <span>↳</span>Límites de carga
            </a>
          </nav>

          <div className="rider-manual__content">
            <div className="rider-manual__section-heading">
              <span>PASO A PASO</span>
              <h2>De la conexión a la entrega</h2>
            </div>
            {steps.map(({ number, id, title, subtitle, Icon, points }) => (
              <section
                className="rider-manual__step"
                id={id}
                key={id}
                aria-labelledby={`${id}-title`}
              >
                <div className="rider-manual__step-number">{number}</div>
                <div className="rider-manual__step-body">
                  <div className="rider-manual__step-heading">
                    <div>
                      <span className="rider-manual__step-subtitle">
                        {subtitle}
                      </span>
                      <h3 id={`${id}-title`}>{title}</h3>
                    </div>
                    <Icon aria-hidden="true" />
                  </div>
                  <ul>
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  {id === "en-ruta" && (
                    <a className="rider-manual__safety-link" href="#seguridad-vial">
                      Ver videos de seguridad vial
                    </a>
                  )}
                </div>
              </section>
            ))}

            <section
              id="seguridad-vial"
              className="rider-manual__safety"
              aria-labelledby="seguridad-vial-title"
            >
              <div className="rider-manual__safety-heading">
                <ShieldCheck aria-hidden="true" />
                <div>
                  <h2 id="seguridad-vial-title">Seguridad vial</h2>
                  <p>Videos de capacitación para repartidores.</p>
                </div>
              </div>
              {roadSafetyTopics.map(({ title, videos }) => (
                <div className="rider-manual__safety-topic" key={title}>
                  <h3>{title}</h3>
                  <div className="rider-manual__video-grid">
                    {videos.map(({ title: videoTitle, file }) => {
                      const url = `${roadSafetyVideoBase}/${encodeURIComponent(file)}`;
                      return (
                        <figure className="rider-manual__video-card" key={file}>
                          <video
                            className="rider-manual__video"
                            src={url}
                            controls
                            playsInline
                            preload="none"
                            aria-label={videoTitle}
                          />
                          <figcaption>
                            <strong>{videoTitle}</strong>
                            <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir video: ${videoTitle}`}>
                              Abrir video <ArrowUpRight aria-hidden="true" />
                            </a>
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            <section
              id="capacidades"
              className="rider-manual__capacities"
              aria-labelledby="capacidades-title"
            >
              <div className="rider-manual__capacities-heading">
                <Box aria-hidden="true" />
                <div>
                  <span>REFERENCIA RÁPIDA</span>
                  <h2 id="capacidades-title">Límites de Carga por Vehículo</h2>
                </div>
              </div>
              <div className="rider-manual__capacity-list">
                {capacities.map(({ vehicle, weight, description }) => (
                  <div className="rider-manual__capacity-row" key={vehicle}>
                    <strong>{vehicle}</strong>
                    <span>{weight}</span>
                    <small>{description}</small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
