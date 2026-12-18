import { apiClient } from "./apiClient";
import { API_ENDPOINTS } from "./api.config";

export interface InventoryItem {
  id: string;
  name: string;
  detail: string;
  ean: string | null;
  stock: number;
  assigned: boolean;
}

function inventoryUrl(location: string) {
  return `${API_ENDPOINTS.products.list}/inventory/${encodeURIComponent(location)}`;
}

export const branchInventory = {
  read: (location: string, signal: AbortSignal) =>
    apiClient<{ version: string; items: InventoryItem[] }>(
      inventoryUrl(location),
      { signal },
    ),
  save: (location: string, version: string, quantities: number[]) =>
    apiClient<{ updated: number }>(inventoryUrl(location), {
      method: "PUT",
      body: { version, quantities },
    }),
};
