import { Info } from "lucide-react";
import "./DeliveryTipNotice.css";

export default function DeliveryTipNotice() {
  return (
    <div className="delivery-tip-notice" role="note">
      <Info size={18} aria-hidden="true" />
      <p>
        <strong className="delivery-tip-notice__title">Propina opcional</strong>
        Si querés dejar una propina, podés dársela directamente al repartidor en efectivo o acordar una transferencia con él.
      </p>
    </div>
  );
}
