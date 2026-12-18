const cargoLabels = {
  capacity_liters: "Capacidad (litros)", cargo_length_cm: "Largo (cm)",
  cargo_width_cm: "Ancho (cm)", cargo_height_cm: "Alto (cm)",
};
export const emptyCargo = {cargo_type:"",capacity_liters:"",cargo_length_cm:"",cargo_width_cm:"",cargo_height_cm:""};

export type CargoForm = typeof emptyCargo;
export function cargoPayload(form: CargoForm) {
  return {
    cargo_type: form.cargo_type, capacity_liters: Number(form.capacity_liters),
    cargo_length_cm: Number(form.cargo_length_cm), cargo_width_cm: Number(form.cargo_width_cm),
    cargo_height_cm: Number(form.cargo_height_cm),
  };
}

export function CargoFields<T extends CargoForm & {vehicle_type: string}>({form,setForm}: {form:T;setForm:(value:T)=>void}) {
  return (
        <fieldset className="col-span-full grid gap-3 sm:grid-cols-2">
          <legend>Espacio de carga · medidas internas</legend>
          <label>Tipo de carga
            <select required value={form.cargo_type} onChange={e=>setForm({...form,cargo_type:e.target.value})}>
              <option value="">Seleccioná el tipo</option>
              {(["bicycle","motorcycle"].includes(form.vehicle_type)
                ? [["backpack","Mochila"],["box","Caja de reparto"]]
                : form.vehicle_type==="car" ? [["trunk","Baúl"]]
                : [["open","Caja abierta"],["closed","Caja cerrada"],["refrigerated","Refrigerado"]]
              ).map(([code,label])=><option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          {Object.entries(cargoLabels).map(([key,label])=>(
            <label key={key}>{label}
              <input required type="number" min="0.01" step="0.01" max={key==="capacity_liters"?undefined:2000}
                value={form[key as keyof typeof cargoLabels]} onChange={e=>setForm({...form,[key]:e.target.value})}/>
            </label>
          ))}
          <small>Reservamos un 15% del volumen para acomodar los paquetes.</small>
        </fieldset>
  );
}
