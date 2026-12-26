"use client";
import { ServicePhoto, PreviousPrice } from "@/components/Cards/ServiceMedia";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import Modal from "../../../components/Modal/Modal";
import WhatsAppContactButton from "@/components/WhatsAppContactButton/WhatsAppContactButton";
import "../../../views/Services/ServiceDetailModal.css";

interface ProfileServiceDetailModalProps {
  service: any;
  isOpen: boolean;
  onClose: () => void;
  professionalId?: string | number;
}

export default function ProfileServiceDetailModal({
  service,
  isOpen,
  onClose,
  professionalId,
}: ProfileServiceDetailModalProps) {
  const router = useRouter();

  if (!service) return null;

  const isConsult = !(service.offer_price ?? service.base_price) || Number((service.offer_price ?? service.base_price)) <= 1;
  const price = isConsult
    ? "Consultar"
    : `$${Number((service.offer_price ?? service.base_price)).toLocaleString("es-AR")}`;

  const handleContact = () => {
    onClose();
    const serviceUrl = `${window.location.origin}/servicios/${service.seo_path || 'detalle'}?id=${service.id}`;
    const msg = `Hola, qué tal, pregunto por el servicio: ${service.name} - ${serviceUrl}`;
    const encodedMsg = encodeURIComponent(msg);
    router.push(`/mensajes?professionalId=${professionalId}&initialMessage=${encodedMsg}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalle del Servicio"
      maxWidth="450px"
    >
      <div className="service-detail-modal">
        <div className="service-detail-modal__body">
          <ServicePhoto service={service} large />
          <h2 className="service-detail-modal__title-large">{service.name}</h2>

          <div className="service-detail-modal__section">
            <p className="service-detail-modal__desc">
              {service.description || "Sin descripción disponible."}
            </p>
          </div>

          <div className="service-detail-modal__section">
            <p className="service-detail-modal__price-large">
              <span>Precio:</span> <PreviousPrice service={service} />{price}
            </p>
          </div>
        </div>

        {professionalId && (
          <>
            <WhatsAppContactButton
              professionalId={professionalId}
              message={`Hola, qué tal, te contacto por el servicio: ${service.name}`}
              className="contact-professional-btn"
            />
            <button className="contact-professional-btn" onClick={handleContact}>
              <MessageCircle size={18} /> CONTACTAR PROFESIONAL
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
