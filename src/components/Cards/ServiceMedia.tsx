import "./ServiceMedia.css";

export function ServicePhoto({ service, large = false }: {
  service: { image_url?: string | null; name?: string | null };
  large?: boolean;
}) {
  if (!service.image_url) return null;
  return <img key={service.image_url} className={large ? "service-media__photo service-media__photo--large" : "service-media__photo"}
    loading="lazy" src={service.image_url} alt={service.name || "Imagen del servicio"}
    onError={(event) => { event.currentTarget.hidden = true; }} />;
}

export function PreviousPrice({ service }: {
  service: { base_price?: number | string | null; offer_price?: number | string | null };
}) {
  if (!service.offer_price || !service.base_price) return null;
  return <del className="service-media__previous">Antes { "$" + Number(service.base_price).toLocaleString("es-AR") } </del>;
}
