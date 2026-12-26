import "./StoreStatus.css";

export default function StoreStatus({ open }: { open?: boolean | null }) {
  return (
    <span className="store-status" data-open={open ?? "unknown"}>
      {open == null ? "Estado sin informar" : open ? "Abierto" : "Cerrado"}
    </span>
  );
}
