import Link from "next/link";
import BrandLogo from "@/components/BrandLogo/BrandLogo";
import {
  ArrowUpRight,
  Bell,
  Camera,
  BookOpen,
  Box,
  CircleCheck,
  Navigation,
  Power,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import "./RiderManualPage.css";

const steps = [
  {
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

const freightSteps = [
  {
    id: "fletes-alta",
    title: "Cómo habilitar Fletes",
    subtitle: "Antes del primer viaje",
    Icon: Truck,
    points: [
      "Si estás creando tu cuenta, elegí «Fletero independiente» o «Ambos». Si ya repartís compras, entrá en Fletes y tocá «Leer términos y solicitar alta».",
      "Leé y aceptá los términos generales, la política de privacidad y las condiciones de fletes. Tomate la selfie y presentá la documentación que pide la app para tu vehículo. Esperá la aprobación de Sercio.",
      "Usá tu propia cuenta y el vehículo habilitado. Mantené vigentes las coberturas de accidentes personales, responsabilidad civil para fletes y transporte de mercadería. Si vence una cobertura, dejá de aceptar viajes hasta renovarla.",
    ],
  },
  {
    id: "fletes-ofertas",
    title: "Cómo recibir y elegir un viaje",
    subtitle: "Disponibilidad y ofertas",
    Icon: Bell,
    points: [
      "Activá el GPS y «Disponible para fletes». La app busca retiros a un máximo de 6 km de tu ubicación. Mantené la pantalla de Fletes abierta mientras esperás. Si la posición tiene más de 5 minutos, tocá «Actualizar ubicación para ofertas».",
      "Antes de aceptar, revisá las zonas de retiro y entrega, los kilómetros, el vehículo solicitado, las medidas y el peso de los bultos. El importe de «Aceptar por ARS» es lo que te corresponde por el viaje. No cobres adicionales por fuera de la app.",
      "Si tenés una oferta de compra pendiente, rechazala o esperá a que venza para ver los fletes disponibles. Si aceptás la compra, terminá ese envío antes de tomar un flete.",
    ],
  },
  {
    id: "fletes-retiro",
    title: "Qué revisar antes de cargar",
    subtitle: "En el punto de retiro",
    Icon: Box,
    points: [
      "Al aceptar, el GPS se abre con la dirección exacta de retiro. Si lo cerraste, tocá «Navegar al retiro». Estacioná en un lugar seguro y marcá «Ya llegué».",
      "La persona que entrega los bultos puede operar desde el enlace privado que recibió. Verifiquen que tu identidad y el vehículo coincidan con los datos del viaje. Si hay una discrepancia, suspendé el retiro y contactá a soporte.",
      "Compará los bultos con la foto y la declaración del envío. Revisá cantidad, embalaje, peso, medidas y capacidad del vehículo. Rechazá la carga si es insegura, está prohibida o supera tu cobertura.",
      "Si tenés que rechazarla, tocá «Rechazar carga con foto y motivo» antes del retiro. Sacá una foto del problema sin incluir rostros ni documentos. El viaje se cancela, se registra el reintegro total al cliente y ese traslado no genera un pago.",
    ],
  },
  {
    id: "fletes-foto",
    title: "Cómo confirmar el retiro",
    subtitle: "Foto de carga y código de retiro",
    Icon: Camera,
    points: [
      "Asegurá los bultos en el vehículo. La persona que entrega la carga puede subir una foto desde su enlace. La imagen tiene que mostrar cómo quedaron acomodados y sujetos los bultos.",
      "Si el remitente está sin conexión, tocá «Fotografiar la carga en el vehículo». Si sacás vos la foto, esperá a que quien contrató el flete la apruebe. Si la rechaza, revisá el motivo y sacá otra.",
      "Cuando la app habilite el retiro, escaneá el QR de retiro o ingresá el código de esa parada. Una vez confirmado, el GPS inicia la ruta de entrega. Si necesitás retomarla, tocá «Navegar a la entrega».",
    ],
  },
  {
    id: "fletes-entrega",
    title: "Cómo entregar los bultos",
    subtitle: "En destino",
    Icon: CircleCheck,
    points: [
      "Si querés compartir el recorrido con el contratante, activá «Compartir ubicación durante el viaje». La posición se actualiza cada 15 segundos mientras ves el viaje o usás el GPS de la app.",
      "Al llegar, estacioná y tocá «Ya llegué». Verificá que te reciba la persona autorizada. Dale tiempo para revisar los bultos y su estado antes de pedirle el QR o el código de entrega.",
      "Validá la entrega en la app y comprobá que el viaje figure como entregado. Cada código sirve únicamente para su viaje y su etapa. Si la app informa una incidencia, contactá a soporte antes de confirmar.",
    ],
  },
  {
    id: "fletes-regreso",
    title: "Qué hacer si nadie recibe la carga",
    subtitle: "Incidentes y regreso al origen",
    Icon: RotateCcw,
    points: [
      "Si nadie responde, escribile al contratante desde el chat del viaje. Conservá la carga con vos, tocá «Informar problema» y esperá la autorización de devolución en la app. No dejes los bultos en la puerta ni los entregues a un tercero sin autorización.",
      "Cuando el viaje indique que debés regresar, volvé al punto de retiro. Tocá «Llegué al origen para devolver» y entregá los bultos a la persona autorizada. Elegí «Validar devolución con QR o código» y usá el código de regreso.",
      "Si hay daños, faltantes o pérdida, avisá de inmediato al contratante y a soporte. Conservá el ID del viaje, las fotos, los embalajes y los comprobantes. Hacé las denuncias que correspondan ante la aseguradora y las autoridades.",
    ],
  },
  {
    id: "fletes-pagos",
    title: "Cuándo cobrás cada flete",
    subtitle: "Liquidación y comprobantes",
    Icon: Receipt,
    points: [
      "Revisá tu cuenta bancaria en «Alias para cobrar». Entrá en «Mis Pagos y Ganancias» y buscá «Flete particular» en el detalle de viajes. Verificá el importe, los descuentos por devoluciones y el estado del pago. Los fletes se liquidan junto con los envíos de compras.",
      "El corte es los viernes hábiles a las 15 h de Argentina, una vez cumplidos 10 días hábiles desde el pago del cliente. Para entrar en ese corte, el viaje debe estar cerrado y los fondos acreditados. Si el viernes es feriado bancario, el corte pasa al siguiente viernes hábil.",
      "«Pendiente de acreditación» indica que la fecha es estimada. «Pago programado» muestra el día previsto. «Pago en proceso» indica que la transferencia está en curso. Cuando veas «Pagado», revisá la fecha y el importe neto. Si tenés dudas, enviá a soporte el ID del flete.",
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

function ManualSteps({ items }: { items: typeof steps | typeof freightSteps }) {
  return items.map(({ id, title, subtitle, Icon, points }, index) => (
    <section
      className="rider-manual__step"
      id={id}
      key={id}
      aria-labelledby={`${id}-title`}
    >
      <div className="rider-manual__step-number">{String(index + 1).padStart(2, "0")}</div>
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
        {(id === "en-ruta" || id === "fletes-entrega") && (
          <a className="rider-manual__safety-link" href="#seguridad-vial">
            Ver videos de seguridad vial
          </a>
        )}
      </div>
    </section>
  ));
}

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
          Guía para repartidores y fleteros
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
            Elegí tu modalidad para consultar cómo aceptar viajes, retirar la
            carga, confirmar la entrega y revisar tus pagos.
          </p>
          <div className="rider-manual__guides">
            <a href="#disponibilidad" className="rider-manual__start-link">
              Reparto de compras <ArrowUpRight aria-hidden="true" />
            </a>
            <a href="#fletes" className="rider-manual__start-link">
              Capacitación para fleteros <Truck aria-hidden="true" />
            </a>
          </div>
        </section>

        <div className="rider-manual__layout">
          <nav className="rider-manual__toc" aria-label="Secciones del manual">
            <span className="rider-manual__toc-label">EN ESTA GUÍA</span>
            <a href="#fletes">
              <span><Truck aria-hidden="true" size={16} /></span>Capacitación para fleteros
            </a>
            {steps.map((step, index) => (
              <a key={step.id} href={`#${step.id}`}>
                <span>{String(index + 1).padStart(2, "0")}</span>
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
              <h2>Reparto de compras</h2>
            </div>
            <ManualSteps items={steps} />

            <div className="rider-manual__section-heading" id="fletes">
              <span>FLETES PARTICULARES</span>
              <h2>Capacitación para fleteros</h2>
              <nav className="rider-manual__freight-index" aria-label="Pasos de la capacitación para fleteros">
                {freightSteps.map(({ id, title }) => (
                  <a key={id} href={`#${id}`}>{title}</a>
                ))}
              </nav>
              <Link className="rider-manual__safety-link" href="/terminos#fletes">
                Consultar las condiciones de fletes y envíos particulares
              </Link>
            </div>
            <ManualSteps items={freightSteps} />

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
