"use server";

import { z } from "zod";
import { publicAction } from "@/lib/safe-action";
import { env } from "@/lib/env";
import axios from "@/services/apiClient";
import { buildActionHeaders } from "./_utils/authHeaders";

const productListSchema = z.object({
  page: z.number().optional(),
  limit: z.number().optional(),
  include_pagination: z.boolean().optional(),
  professionalId: z.number().optional(),
  name: z.string().optional(),
  sortBy: z.string().optional(),
  provinceId: z.number().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  radius: z.number().optional(),
  categoryId: z.number().optional(),
  subcategoryId: z.string().optional(),
  is_foreign: z.boolean().optional(),
  price: z.number().optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  brand: z.string().optional(),
  ean: z.string().optional(),
  wholesale: z.boolean().optional(),
  interest_free_installments: z.boolean().optional(),
  pickup_only: z.boolean().optional(),
  free_shipping: z.boolean().optional(),
  is_offer: z.boolean().optional(),
  has_offer: z.boolean().optional(),
  offer_price: z.number().optional(),
  offer_price_min: z.number().optional(),
  offer_price_max: z.number().optional(),
});
const authTokenSchema = z.string().optional();
const tokenizedRecordSchema = z
  .object({ token: authTokenSchema })
  .catchall(z.any());

export const getProductsAction = publicAction
  .schema(productListSchema)
  .action(async ({ parsedInput, ctx }) => {
    const urlParams = new URLSearchParams();
    Object.entries(parsedInput).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        urlParams.append(key, value.toString());
      }
    });

    const queryString = urlParams.toString() ? `?${urlParams.toString()}` : "";
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products${queryString}`;

    try {
      const response = await axios.get(url, {
        headers: {
          ...ctx.headers,
        },
      });

      return response.data;
    } catch (error: any) {
      console.error("Error fetching products:", error.message);
      throw new Error(
        error.response?.data?.message || "Error fetching products",
      );
    }
  });

const productDetailSchema = z.object({
  id: z.string().or(z.number()),
});

export const getProductDetailAction = publicAction
  .schema(productDetailSchema)
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/${parsedInput.id}`;

    try {
      const response = await axios.get(url, {
        headers: {
          ...ctx.headers,
        },
      });

      return response.data;
    } catch (error: any) {
      console.error("Error fetching product detail:", error.message);
      throw new Error(
        error.response?.data?.message || "Error fetching product detail",
      );
    }
  });

export const getProductsByProfessionalAction = publicAction
  .schema(
    z.object({
      professionalId: z.number(),
      manage: z.boolean().optional(),
      wholesale: z.boolean().optional(),
      ean: z.string().optional(),
      name: z.string().optional(),
      categoryId: z.number().optional(),
      subcategoryId: z.string().optional(),
      page: z.number().optional(),
      limit: z.number().optional(),
      is_offer: z.boolean().optional(),
      has_offer: z.boolean().optional(),
      offer_price: z.number().optional(),
      offer_price_min: z.number().optional(),
      offer_price_max: z.number().optional(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const { professionalId, manage, ...queryParams } = parsedInput;
    const query = new URLSearchParams();
    if (queryParams.wholesale !== undefined)
      query.append("wholesale", String(queryParams.wholesale));
    if (queryParams.is_offer !== undefined)
      query.append("is_offer", String(queryParams.is_offer));
    if (queryParams.has_offer !== undefined)
      query.append("has_offer", String(queryParams.has_offer));
    if (queryParams.offer_price !== undefined)
      query.append("offer_price", String(queryParams.offer_price));
    if (queryParams.offer_price_min !== undefined)
      query.append("offer_price_min", String(queryParams.offer_price_min));
    if (queryParams.offer_price_max !== undefined)
      query.append("offer_price_max", String(queryParams.offer_price_max));
    if (queryParams.ean) query.append("ean", queryParams.ean);
    if (queryParams.name) query.append("name", queryParams.name);
    if (queryParams.categoryId !== undefined)
      query.append("categoryId", String(queryParams.categoryId));
    if (queryParams.subcategoryId)
      query.append("subcategoryId", String(queryParams.subcategoryId));
    if (queryParams.page !== undefined)
      query.append("page", String(queryParams.page));
    if (queryParams.limit !== undefined)
      query.append("limit", String(queryParams.limit));

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/professional/${professionalId}${manage ? '/manage' : ''}${queryString}`;

    try {
      const response = await axios.get(url, {
        headers: {
          ...(manage ? await buildActionHeaders(ctx) : ctx.headers),
        },
      });

      return response.data;
    } catch (error: any) {
      console.error("Error fetching products by professional:", error.message);
      throw new Error(
        error.response?.data?.message ||
          "Error fetching products by professional",
      );
    }
  });

export const getProductByEanAction = publicAction
  .schema(
    z.object({
      ean: z.string(),
      professionalId: z.number().optional(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const query = parsedInput.professionalId
      ? `?professionalId=${parsedInput.professionalId}`
      : "";
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/ean/${parsedInput.ean}${query}`;

    try {
      const response = await axios.get(url, {
        headers: {
          ...ctx.headers,
        },
      });

      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error fetching product by EAN",
      );
    }
  });

export const createProductAction = publicAction
  .schema(tokenizedRecordSchema)
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products`;
    const { token, ...data } = parsedInput;

    try {
      const response = await axios.post(url, data, {
        headers: await buildActionHeaders(ctx, token),
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error creating product",
      );
    }
  });

export const updateProductAction = publicAction
  .schema(
    z
      .object({
        id: z.string().or(z.number()),
        token: authTokenSchema,
        ean: z.string().optional(),
        name: z.string().optional(),
        description: z.string().optional(),
        brand: z.string().optional(),
        categories_products_id: z.number().optional(),
        sub_categories_products_id: z.string().nullable().optional(),
        weight: z.number().optional(),
        width: z.number().optional(),
        has_ean: z.boolean().optional(),
        height: z.number().optional(),
        depth: z.number().optional(),
        image_url: z.union([z.string(), z.array(z.string())]).optional(),
        images_url: z.array(z.string()).optional(),
        images_to_save: z.array(z.string()).optional(),
        images_to_delete: z.array(z.string()).optional(),
        display_order: z.array(z.number()).optional(),
      })
      .catchall(z.any()),
  )
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/${parsedInput.id}`;
    const { id, token, ...updateData } = parsedInput;

    try {
      const response = await axios.put(url, updateData, {
        headers: await buildActionHeaders(ctx, token),
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error updating product",
      );
    }
  });

export const assignProductToProfessionalAction = publicAction
  .schema(tokenizedRecordSchema)
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/assign-professional`;
    const { token, ...data } = parsedInput;

    try {
      const response = await axios.post(url, data, {
        headers: await buildActionHeaders(ctx, token),
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error assigning product",
      );
    }
  });

export const updateProfessionalProductAction = publicAction
  .schema(
    z
      .object({
        professionalId: z.number(),
        productId: z.string().or(z.number()),
        updates: z.record(z.string(), z.any()),
        token: authTokenSchema,
        image_url: z.union([z.string(), z.array(z.string())]).optional(),
        images_url: z.array(z.string()).optional(),
        images_to_save: z.array(z.string()).optional(),
        images_to_delete: z.array(z.string()).optional(),
        display_order: z.array(z.number()).optional(),
      })
      .catchall(z.any()),
  )
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/professional/${parsedInput.professionalId}/product/${parsedInput.productId}`;

    const sanitizedUpdates = { ...parsedInput.updates };
    delete sanitizedUpdates.variant_professional_product_id;
    delete sanitizedUpdates.professional_product_id;
    delete sanitizedUpdates.variant_parent_product_id;
    delete sanitizedUpdates.variant_parent_id;

    try {
      const response = await axios.put(url, sanitizedUpdates, {
        headers: await buildActionHeaders(ctx, parsedInput.token),
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error updating professional product",
      );
    }
  });

export const unassignProductFromProfessionalAction = publicAction
  .schema(
    z.object({
      productId: z.string(),
      professionalId: z.number(),
      token: authTokenSchema,
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/${parsedInput.productId}/professional/${parsedInput.professionalId}`;

    try {
      await axios.delete(url, {
        headers: await buildActionHeaders(ctx, parsedInput.token),
      });
      return { success: true };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error unassigning product",
      );
    }
  });

export const massUpdateProductPricesAction = publicAction
  .schema(tokenizedRecordSchema)
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/mass-update-prices`;
    const { token, ...data } = parsedInput;

    try {
      const response = await axios.put(url, data, {
        headers: await buildActionHeaders(ctx, token),
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Error mass updating prices",
      );
    }
  });

export interface ProfessionalProductCategoryItem {
  id: number;
  name: string;
}

export interface ProfessionalProductSubcategoryItem {
  id: string;
  name: string;
}

export interface ProfessionalProductCategoriesResponse {
  categories: ProfessionalProductCategoryItem[];
  subcategories: ProfessionalProductSubcategoryItem[];
}

export const getProfessionalProductCategoriesAction = publicAction
  .schema(
    z.object({
      professionalId: z.number(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const url = `${env.NEXT_PUBLIC_API_BASE_URL}/api/products/categories/professional?professionalId=${parsedInput.professionalId}`;

    try {
      const response = await axios.get(url, {
        headers: {
          ...ctx.headers,
        },
      });

      return response.data as ProfessionalProductCategoriesResponse;
    } catch (error: any) {
      console.error(
        "Error fetching professional product categories:",
        error.message,
      );
      throw new Error(
        error.response?.data?.message ||
          "Error fetching professional product categories",
      );
    }
  });
