"use client";

import { useQuery } from "@tanstack/react-query";
import { Apple, ArrowRight, Carrot } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProductsAction } from "@/app/actions/products";
import ProductCard from "@/components/Cards/ProductCard";
import CatalogCarousel from "@/components/CatalogCarousel";
import { ROUTES } from "@/routes/paths";
import "./ProduceProductsSection.css";

const PRODUCE_CATEGORY_ID = 43;
const collections = {
  fruit: {
    title: "Frutas",
    subcategoryId: "253e6bbc-727e-4a93-b2f1-76dc910e6176",
    Icon: Apple,
  },
  vegetables: {
    title: "Verduras",
    subcategoryId: "d193da86-5373-4974-bfac-98b8cad200da",
    Icon: Carrot,
  },
};

type Props = {
  collection: keyof typeof collections;
  provinceId?: number;
};

type StoreProduct = { id: string; seo_path?: string | null };

export default function ProduceProductsSection({ collection, provinceId }: Props) {
  const router = useRouter();
  const { title, subcategoryId, Icon } = collections[collection];
  const { data: products = [] } = useQuery<StoreProduct[]>({
    queryKey: ["home-produce-products", subcategoryId, provinceId],
    queryFn: async () => {
      const result = await getProductsAction({
        categoryId: PRODUCE_CATEGORY_ID,
        subcategoryId,
        provinceId,
        limit: 30,
      });
      if (result?.serverError) throw new Error(result.serverError);
      const data = result?.data;
      return Array.isArray(data) ? data : data?.data ?? [];
    },
    staleTime: 5 * 60_000,
  });

  if (!products.length) return null;

  const titleId = `home-produce-${collection}`;
  const catalogFilters = new URLSearchParams({
    category: String(PRODUCE_CATEGORY_ID),
    subcategory: subcategoryId,
  });
  if (provinceId != null) catalogFilters.set("provinceId", String(provinceId));

  return (
    <section
      className={`produce-products produce-products--${collection} home-section-container`}
      aria-labelledby={titleId}
    >
      <div className="produce-products__header">
        <h2 id={titleId}>{title}</h2>
        <Link
          className="produce-products__link"
          href={`${ROUTES.products}?${catalogFilters}`}
          aria-label={`Ver todas las ${title.toLowerCase()}`}
        >
          Ver todas <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <Icon className="produce-products__decoration" aria-hidden="true" />
      <CatalogCarousel label={title} trackClassName="produce-products__rail">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onOpenDetail={() => {
              const path = product.seo_path?.replace(/^\/+/, "") || encodeURIComponent(product.id);
              router.push(`${ROUTES.products}/${path}`);
            }}
          />
        ))}
      </CatalogCarousel>
    </section>
  );
}
