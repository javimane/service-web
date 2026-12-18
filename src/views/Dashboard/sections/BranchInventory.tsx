"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Minus, PackageOpen, Plus, Save } from "lucide-react";
import Modal from "@/components/Modal/Modal";
import { useAlert } from "@/context/AlertContext";
import { commerceService } from "@/services/commerceService";
import { branchInventory } from "@/services/branchInventory";
import "./BranchInventory.css";

const maxStock = 2147483647;
const valid = (value: string) =>
  /^\d+$/.test(value) && Number(value) <= maxStock;

export default function BranchInventory({
  professionalId,
}: {
  professionalId: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => setOpen(true)}
      >
        <PackageOpen size={18} aria-hidden="true" /> Modificar stock
      </button>
      {open &&
        createPortal(
          <InventoryDialog
            key={professionalId}
            professionalId={professionalId}
            close={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  );
}

function InventoryDialog({
  professionalId,
  close,
}: {
  professionalId: number;
  close: () => void;
}) {
  const client = useQueryClient();
  const { showSuccess, showAlert } = useAlert();
  const [location, setLocation] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [amount, setAmount] = useState("1");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const branches = useQuery({
    queryKey: ["inventory-branches", professionalId],
    queryFn: () => commerceService.professionalLocations(professionalId),
    retry: false,
  });
  const catalog = useQuery({
    queryKey: ["branch-inventory", professionalId, location],
    queryFn: ({ signal }) => branchInventory.read(location, signal),
    enabled: Boolean(location),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
  const items = catalog.data?.items ?? [];
  const values = items.map((row) => draft[row.id] ?? String(row.stock));
  const invalid = values.some((value) => !valid(value));
  const changed = items.filter(
    (row, i) => Number(values[i]) !== row.stock,
  ).length;
  const dirty = invalid || changed > 0;
  const busy = saving || catalog.isFetching;
  const term = search.toLocaleLowerCase().trim();
  const visible = items.filter(
    (row) =>
      !term ||
      [row.name, row.detail, row.ean]
        .join(" ")
        .toLocaleLowerCase()
        .includes(term),
  );
  const bulkDisabled =
    busy || invalid || !valid(amount) || Number(amount) === 0;

  function discard(next: () => void) {
    if (saving) return;
    if (!dirty) return next();
    showAlert({
      title: "¿Descartar los cambios?",
      message: "Se perderán los cambios de stock que todavía no guardaste.",
      showCancel: true,
      confirmText: "Descartar",
      onConfirm: next,
    });
  }

  function changeBranch(id: string) {
    discard(() => {
      setDraft({});
      setError("");
      setSearch("");
      setAmount("1");
      setLocation(id);
    });
  }

  function adjustAll(direction: number) {
    const next: Record<string, string> = {};
    items.forEach((row, i) => {
      next[row.id] = String(
        Math.max(0, Number(values[i]) + direction * Number(amount)),
      );
    });
    setDraft(next);
    setSearch("");
  }

  async function save() {
    if (busy || invalid || !changed || !catalog.data) return;
    setSaving(true);
    setError("");
    try {
      const result = await branchInventory.save(
        location,
        catalog.data.version,
        values.map(Number),
      );
      for (const key of [
        "professional-products",
        "products",
        "product",
        "store-products",
        "store-offer-products",
        "home-produce-products",
      ]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
      close();
      showSuccess(
        `Stock actualizado en ${result.updated} ${result.updated === 1 ? "producto" : "productos"}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el stock.",
      );
      setSaving(false);
    }
  }

  const retry = () =>
    discard(() => {
      setError("");
      setDraft({});
      if (branches.isError) void branches.refetch();
      else void catalog.refetch();
    });

  return (
    <Modal
      isOpen
      onClose={() => discard(close)}
      title="Modificar stock"
      maxWidth="760px"
      noPadding
    >
      <div className="branch-inventory">
        <label className="branch-inventory__field">
          Elegí una sucursal
          <select
            value={location}
            disabled={saving || branches.isPending}
            onChange={(event) => changeBranch(event.target.value)}
          >
            <option value="">Seleccioná la sucursal</option>
            {branches.data?.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {[
                  branch.name,
                  [branch.street_name, branch.street_number]
                    .filter(Boolean)
                    .join(" "),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </option>
            ))}
          </select>
        </label>
        {(branches.isPending || catalog.isFetching) && (
          <p role="status">
            <Loader2 size={16} className="btn-spinner" aria-hidden="true" />{" "}
            Cargando…
          </p>
        )}
        {branches.data?.length === 0 && (
          <p>Agregá una sucursal para administrar el stock.</p>
        )}
        {(error || branches.isError || catalog.isError) && (
          <div className="branch-inventory__error" role="alert">
            {error || "No se pudo cargar la información."}
            <button
              type="button"
              className="btn-secondary"
              disabled={branches.isFetching || busy}
              onClick={retry}
            >
              {branches.isFetching || catalog.isFetching ? (
                <>
                  <Loader2
                    size={16}
                    className="btn-spinner"
                    aria-hidden="true"
                  />{" "}
                  Recargando…
                </>
              ) : (
                "Recargar lista"
              )}
            </button>
          </div>
        )}
        {catalog.data && !items.length && (
          <p>Todavía no hay productos en tu catálogo.</p>
        )}
        {items.length > 0 && (
          <>
            <div className="branch-inventory__bulk">
              <label className="branch-inventory__field">
                Unidades
                <input
                  type="number"
                  min="1"
                  max={maxStock}
                  step="1"
                  value={amount}
                  disabled={busy}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn-secondary"
                disabled={bulkDisabled}
                onClick={() => adjustAll(1)}
              >
                <Plus size={16} aria-hidden="true" /> Sumar a todos
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={bulkDisabled}
                onClick={() => adjustAll(-1)}
              >
                <Minus size={16} aria-hidden="true" /> Restar a todos
              </button>
            </div>
            <p>
              Se aplicará a los {items.length} productos y variantes, incluso si
              buscaste uno. La resta se detiene en cero. Al sumar stock se
              asigna el producto a esta sucursal.
            </p>
            <input
              type="search"
              aria-label="Buscar producto"
              placeholder="Buscar por nombre, característica o EAN"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="branch-inventory__list">
              {!visible.length && <p>No hay coincidencias.</p>}
              {visible.map((row) => {
                const value = draft[row.id] ?? String(row.stock);
                const edit = (next: string) =>
                  setDraft((prev) => ({ ...prev, [row.id]: next }));
                const label = [row.name, row.detail, row.ean]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <div
                    className="branch-inventory__row"
                    key={row.id}
                    data-changed={Number(value) !== row.stock}
                  >
                    <div>
                      <strong>{row.name}</strong>
                      <small>
                        {[row.detail, row.ean && `EAN ${row.ean}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                      <small>
                        {row.assigned
                          ? `Stock actual · ${row.stock}`
                          : "Sin asignar"}
                      </small>
                    </div>
                    <div className="branch-inventory__stepper">
                      <button
                        type="button"
                        aria-label={`Restar a ${label}`}
                        disabled={busy || !valid(value) || Number(value) === 0}
                        onClick={() => edit(String(Number(value) - 1))}
                      >
                        <Minus size={16} />
                      </button>
                      <input
                        aria-label={`Stock de ${label}`}
                        type="number"
                        min="0"
                        step="1"
                        max={maxStock}
                        disabled={busy}
                        value={value}
                        aria-invalid={!valid(value)}
                        onChange={(event) => edit(event.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={`Sumar a ${label}`}
                        disabled={
                          busy || !valid(value) || Number(value) >= maxStock
                        }
                        onClick={() => edit(String(Number(value) + 1))}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {invalid && (
              <p role="alert">Usá números enteros entre 0 y {maxStock}.</p>
            )}
          </>
        )}
        <div className="branch-inventory__actions">
          {items.length > 0 && (
            <span aria-live="polite">
              {changed} de {items.length} con cambios
            </span>
          )}
          <button
            type="button"
            className="btn-cancel"
            data-action-tone="cancel"
            disabled={saving}
            onClick={() => discard(close)}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={busy || invalid || !changed || catalog.isError}
            onClick={save}
          >
            {saving ? (
              <>
                <Loader2 size={16} className="btn-spinner" aria-hidden="true" />{" "}
                Guardando…
              </>
            ) : (
              <>
                <Save size={16} aria-hidden="true" /> Guardar stock
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
