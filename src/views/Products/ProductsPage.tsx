"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  Globe,
  Filter,
  Loader2,
  Flame,
} from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getProductsAction } from "../../app/actions/products";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import SEO from "../../components/SEO/SEO";
import ProductFilters from "./ProductFilters";
import "./ProductsPage.css";
import {
  getProductCategoriesAction,
  getProductSubcategoriesAction,
} from "@/app/actions/categories";
import { getProvincesAction } from "@/app/actions/provinces";
import AsyncWrapper from "../../components/AsyncWrapper/AsyncWrapper";
import Skeleton from "../../components/Skeleton/Skeleton";

function formatPrice(n) {
  return Number(n || 0).toLocaleString("es-AR");
}

const sortOptions = [
  { key: "price-asc", label: "Menor precio" },
  { key: "price-desc", label: "Mayor precio" },
];

const defaultFilters = {
  search: "",
  categoryId: "all",
  subcategoryId: "all",
  provinceId: "all",
  is_foreign: "all", // "all", "national", "foreign"
  price: "",
  priceMin: "",
  priceMax: "",
  brand: "",
  ean: "",
  wholesale: "all",
  is_offer: "all",
  interest_free_installments: "all",
  free_shipping: "all",
  limit: "22",
  sortBy: "price-asc",
};

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const professionalIdParam = searchParams?.get("professionalId") ?? null;

  const urlCategory =
    searchParams?.get("category") || searchParams?.get("categoryId");
  const urlSubcategory =
    searchParams?.get("subcategory") || searchParams?.get("subcategoryId");
  const urlProvince =
    searchParams?.get("provinceId") || searchParams?.get("province");
  const urlSearch = searchParams?.get("search") || searchParams?.get("q") || "";
  const urlWholesale = searchParams?.get("wholesale");
  const urlBrand = searchParams?.get("brand");
  const urlIsOffer =
    searchParams?.get("is_offer") || searchParams?.get("has_offer");
  const urlInterestFree = searchParams?.get("interest_free_installments");
  const urlFreeShipping = searchParams?.get("free_shipping");

  const [filters, setFilters] = useState(() => ({
    ...defaultFilters,
    categoryId:
      urlCategory && !isNaN(Number(urlCategory))
        ? String(urlCategory)
        : defaultFilters.categoryId,
    subcategoryId: urlSubcategory || defaultFilters.subcategoryId,
    provinceId: urlProvince || defaultFilters.provinceId,
    search: urlSearch || defaultFilters.search,
    wholesale: urlWholesale || defaultFilters.wholesale,
    is_offer: urlIsOffer || defaultFilters.is_offer,
    interest_free_installments: urlInterestFree === "true" ? "true" : "all",
    free_shipping: urlFreeShipping === "true" ? "true" : "all",
    brand: urlBrand || defaultFilters.brand,
  }));

  const [debouncedTextFilters, setDebouncedTextFilters] = useState(() => ({
    search: urlSearch || defaultFilters.search,
    brand: urlBrand || defaultFilters.brand,
    ean: defaultFilters.ean,
  }));
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState(urlSearch || "");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounce only for brand and ean (not search)
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedTextFilters((prev) => ({
        ...prev,
        brand: filters.brand,
        ean: filters.ean,
      }));
    }, 400);
    return () => window.clearTimeout(timeoutId);
  }, [filters.brand, filters.ean]);

  const effectiveFilters = useMemo(
    () => ({
      ...filters,
      ...debouncedTextFilters,
    }),
    [filters, debouncedTextFilters],
  );

  // Data fetching
  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const result = await getProductCategoriesAction();
      return result?.data ?? [];
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 horas
    gcTime: 1000 * 60 * 60 * 24,
  });

  const searchParamsStr = searchParams?.toString() ?? "";

  // Sync searchParams when URL changes or categories load
  useEffect(() => {
    if (!searchParams) return;
    const cat = searchParams.get("category") || searchParams.get("categoryId");
    const subcat =
      searchParams.get("subcategory") || searchParams.get("subcategoryId");
    const prov = searchParams.get("provinceId") || searchParams.get("province");
    const q = searchParams.get("search") || searchParams.get("q");
    const ws = searchParams.get("wholesale");
    const ofr = searchParams.get("is_offer") || searchParams.get("has_offer");
    const br = searchParams.get("brand");
    const interestFree =
      searchParams.get("interest_free_installments") === "true"
        ? "true"
        : "all";
    const freeShipping =
      searchParams.get("free_shipping") === "true" ? "true" : "all";

    setFilters((prev) => {
      let nextCat = prev.categoryId;
      if (cat) {
        if (!isNaN(Number(cat))) {
          nextCat = String(cat);
        } else if (categories.length > 0) {
          const found = categories.find(
            (c: any) =>
              c.name?.toLowerCase() === cat.toLowerCase() ||
              String(c.id) === cat,
          );
          if (found) nextCat = String(found.id);
        }
      }

      const nextSubcat = subcat ?? prev.subcategoryId;
      const nextProv = prov ?? prev.provinceId;
      const nextSearch = q !== null ? q : prev.search;
      const nextWs = ws ?? prev.wholesale;
      const nextOfr = ofr ?? prev.is_offer;
      const nextBr = br !== null ? br : prev.brand;

      // Do not trigger state update if identical
      if (
        prev.categoryId === nextCat &&
        prev.subcategoryId === nextSubcat &&
        prev.provinceId === nextProv &&
        prev.search === nextSearch &&
        prev.wholesale === nextWs &&
        prev.is_offer === nextOfr &&
        prev.interest_free_installments === interestFree &&
        prev.free_shipping === freeShipping &&
        prev.brand === nextBr
      ) {
        return prev;
      }

      return {
        ...prev,
        categoryId: nextCat,
        subcategoryId: nextSubcat,
        provinceId: nextProv,
        search: nextSearch,
        wholesale: nextWs,
        is_offer: nextOfr,
        interest_free_installments: interestFree,
        free_shipping: freeShipping,
        brand: nextBr,
      };
    });

    if (q !== null && q !== undefined) {
      setSearchInput((prev) => (prev !== q ? q : prev));
      setDebouncedTextFilters((prev) =>
        prev.search !== q ? { ...prev, search: q } : prev,
      );
    }
  }, [searchParamsStr, categories]);

  const { data: provinces = [] } = useQuery({
    queryKey: ["provinces"],
    queryFn: async () => {
      const result = await getProvincesAction();
      return result?.data ?? [];
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 horas
    gcTime: 1000 * 60 * 60 * 24,
  });

  const { data: subcategories = [] } = useQuery({
    queryKey: ["product-subcategories", filters.categoryId],
    queryFn: async () => {
      const categoryId = filters.categoryId;
      if (!categoryId) return [];
      const result = await getProductSubcategoriesAction({
        categoryId,
      });
      return result?.data ?? [];
    },
    enabled: !!filters.categoryId,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 24,
  });

  const {
    data: productsData,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isLoadingError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["products", "infinite", effectiveFilters, professionalIdParam],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const professionalId = Number(professionalIdParam);
      const params = {
        page: pageParam,
        limit: Number(effectiveFilters.limit),
        include_pagination: true,
        professionalId:
          Number.isSafeInteger(professionalId) && professionalId > 0
            ? professionalId
            : undefined,
        name: effectiveFilters.search || undefined,
        sortBy: effectiveFilters.sortBy || undefined,
        categoryId:
          effectiveFilters.categoryId === "all"
            ? undefined
            : Number(effectiveFilters.categoryId),
        subcategoryId:
          effectiveFilters.subcategoryId === "all"
            ? undefined
            : effectiveFilters.subcategoryId,
        provinceId:
          effectiveFilters.provinceId === "all"
            ? undefined
            : Number(effectiveFilters.provinceId),
        price:
          effectiveFilters.price === ""
            ? undefined
            : Number(effectiveFilters.price),
        priceMin: effectiveFilters.price
          ? undefined
          : effectiveFilters.priceMin === ""
            ? undefined
            : Number(effectiveFilters.priceMin),
        priceMax: effectiveFilters.price
          ? undefined
          : effectiveFilters.priceMax === ""
            ? undefined
            : Number(effectiveFilters.priceMax),
        brand: effectiveFilters.brand || undefined,
        ean: effectiveFilters.ean || undefined,
        is_foreign:
          effectiveFilters.is_foreign === "all"
            ? undefined
            : effectiveFilters.is_foreign === "external",
        wholesale: effectiveFilters.wholesale === "true" ? true : undefined,
        is_offer: effectiveFilters.is_offer === "true" ? true : undefined,
        interest_free_installments:
          effectiveFilters.interest_free_installments === "true"
            ? true
            : undefined,
        free_shipping:
          effectiveFilters.free_shipping === "true" ? true : undefined,
      };
      const result = await getProductsAction(params);
      const response = result?.data;
      if (Array.isArray(response)) return { items: response, count: response.length, totalPages: 1 };
      if (!Array.isArray(response?.data)) {
        throw new Error(result?.serverError || "No pudimos cargar los productos.");
      }
      return {
        items: response.data,
        count: Number(response.count ?? response.data.length),
        totalPages: Number(response.totalPages ?? pageParam),
      };
    },
    getNextPageParam: (lastPage, _pages, page) =>
      page < lastPage.totalPages ? page + 1 : undefined,
    staleTime: 1000 * 60 * 5, // 5 minutos
    gcTime: 1000 * 60 * 15,
  });

  const isDebouncingTextFilters =
    filters.brand !== debouncedTextFilters.brand ||
    filters.ean !== debouncedTextFilters.ean;
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const supportsObserver = typeof IntersectionObserver !== "undefined";

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !supportsObserver || !hasNextPage || isFetching ||
      isFetchNextPageError || isDebouncingTextFilters) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void fetchNextPage({ cancelRefetch: false });
      }
    }, { rootMargin: "0px 0px 240px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isDebouncingTextFilters, isFetchNextPageError, isFetching, productsData, supportsObserver]);

  const productsList = useMemo(() => {
    if (!productsData) return [];
    const professionalId = professionalIdParam
      ? Number(professionalIdParam)
      : null;
    const seen = new Set<string>();
    const professionalFilteredProducts = productsData.pages.flatMap(({ items }) => items).filter(
      (item: any) => {
        if (seen.has(item.id)) return false;
        if (professionalId &&
          (!Array.isArray(item.ProfessionalProducts) ||
            !item.ProfessionalProducts.some((seller: any) => Number(seller?.professional_id) === professionalId))) {
          return false;
        }
        seen.add(item.id);
        return true;
      },
    );

    return professionalFilteredProducts.map((item: any) => {
      const product = item;
      const images = product?.Images || [];
      const sortedImages = [...images].sort(
        (a, b) => (a.display_order || 0) - (b.display_order || 0),
      );
      const primaryImage =
        sortedImages[0]?.image_url ||
        product?.image_url ||
        "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80";

      const sellers = Array.isArray(product.ProfessionalProducts)
        ? product.ProfessionalProducts
        : [];
      const visibleSellers = professionalId
        ? sellers.filter(
            (seller: any) => Number(seller?.professional_id) === professionalId,
          )
        : sellers;
      const firstSeller = visibleSellers[0] || {};

      let displayPrice = product.price || firstSeller.price || 0;
      let displayDiscount =
        product.percent_discount ||
        firstSeller.percent_discount ||
        firstSeller.discount_percentage ||
        0;
      let displayOriginalPrice = firstSeller.original_price;

      if (visibleSellers.length === 1 && firstSeller.offer_price) {
        const originalP = firstSeller.price || product.price;
        const offerP = firstSeller.offer_price;

        if (originalP && offerP < originalP) {
          displayPrice = offerP;
          displayOriginalPrice = originalP;
          if (!displayDiscount) {
            displayDiscount = Math.round((1 - offerP / originalP) * 100);
          }
        }
      }

      const currencyCode =
        product.currency_code || firstSeller.currency_code || "ARG";

      // Extract company name handling array structure
      const companyData = firstSeller.Professional?.Company;
      const sellerName = Array.isArray(companyData)
        ? companyData[0]?.name
        : companyData?.name || "Varios vendedores";

      return {
        id: product.id,
        productId: product.id,
        ean: product.ean,
        images: sortedImages
          .map((img) => img.image_url)
          .concat(product?.image_url ? [product.image_url] : []),
        title: product.name || "Producto sin nombre",
        price: displayPrice,
        originalPrice: displayOriginalPrice,
        discount: displayDiscount,
        currencyCode: currencyCode,
        seller:
          visibleSellers.length > 1
            ? `Varios vendedores (${visibleSellers.length})`
            : sellerName,
        image: primaryImage,
        rating: firstSeller.Professional?.rating_avg || 5,
        reviews: 0,
        freeShipping: visibleSellers.some((seller: any) =>
          Boolean(seller?.free_shipping),
        ),
        description: product.description || "",
        is_foreign: product.is_foreign,
        wholesale: firstSeller.wholesale,
        wholesale_price: firstSeller.wholesale_price,
        wholesale_unit: firstSeller.wholesale_unit,
        offer_2x1: firstSeller.offer_2x1,
        offer_3x2: firstSeller.offer_3x2,
        sellers: sellers,
        hasLastUnit:
          (visibleSellers.length > 0 ? visibleSellers : sellers).some(
            (seller: any) =>
              seller &&
              seller.is_active !== false &&
              seller.stock !== null &&
              seller.stock !== undefined &&
              Number(seller.stock) === 1,
          ) ||
          (sellers.length === 0 &&
            product?.stock !== null &&
            product?.stock !== undefined &&
            Number(product.stock) === 1),
        _original: item,
      };
    });
  }, [productsData, professionalIdParam]);

  const handleFilterChange = (key: string, value: any) => {
    setFilters((prev) => {
      if (key === "categoryId") {
        return {
          ...prev,
          categoryId: value,
          subcategoryId: "all",
        };
      }

      return { ...prev, [key]: value };
    });
    if (key === "interest_free_installments" || key === "free_shipping") {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (value === "true") params.set(key, "true");
      else params.delete(key);
      const query = params.toString();
      router.replace(`${pathname}${query ? `?${query}` : ""}`, {
        scroll: false,
      });
    }
  };

  const activeFiltersCount = useMemo(
    () =>
      Object.entries(filters).filter(
        ([key, value]) =>
          value !== defaultFilters[key as keyof typeof defaultFilters],
      ).length,
    [filters],
  );

  // Suggestions: match product names from already-loaded data
  const suggestions = useMemo(() => {
    if (!searchInput.trim() || searchInput.length < 2) return [];
    const term = searchInput.toLowerCase();
    const names: string[] = [];
    const seen = new Set<string>();
    (productsList || []).forEach((p: any) => {
      const name: string = p.title || "";
      if (name.toLowerCase().includes(term) && !seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    });
    return names.slice(0, 6);
  }, [searchInput, productsList]);

  const commitSearch = (value: string) => {
    const trimmed = value.trim();
    setFilters((prev) => ({ ...prev, search: trimmed }));
    setDebouncedTextFilters((prev) => ({ ...prev, search: trimmed }));
    setShowSuggestions(false);
  };

  const clearFilters = () => {
    setFilters({ ...defaultFilters });
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.delete("interest_free_installments");
    params.delete("free_shipping");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
    setSearchInput("");
    setDebouncedTextFilters({
      search: "",
      brand: "",
      ean: "",
    });
  };

  const currentCategoryName = useMemo(() => {
    if (filters.categoryId === "all") return null;
    const cat = categories.find(
      (c: any) => String(c.id) === String(filters.categoryId),
    );
    return cat ? cat.name : null;
  }, [categories, filters.categoryId]);

  return (
    <div className="products-page">
      <SEO
        title={
          currentCategoryName
            ? `${currentCategoryName} - Catálogo de Productos`
            : "Catálogo de Productos - Encontrá lo mejor"
        }
        description={
          currentCategoryName
            ? `Explorá nuestra selección de ${currentCategoryName}. Los mejores precios y calidad en un solo lugar.`
            : "Explorá nuestro catálogo completo de productos profesionales. Filtros por categoría, precio y ubicación."
        }
      />
      <Navbar />

      <main className="products-page__main">
        {/* Header */}
        <div className="products-page__header">
          <div className="products-page__header-top">
            <div>
              <h1 className="products-page__title">Catálogo de Productos</h1>
              <p className="products-page__subtitle">
                {isDebouncingTextFilters
                  ? "Buscando..."
                  : isLoading
                    ? "Cargando..."
                    : isLoadingError
                      ? "Catálogo de Sercio"
                      : `${productsData?.pages.at(-1)?.count ?? 0} productos encontrados`}
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="products-page__search-wrapper" ref={searchRef}>
            <div className="products-page__search">
              <Search size={18} />
              <input
                type="text"
                placeholder="¿Qué estás buscando hoy?"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitSearch(searchInput);
                  if (e.key === "Escape") setShowSuggestions(false);
                }}
                onFocus={() =>
                  searchInput.length >= 2 && setShowSuggestions(true)
                }
              />
              {filters.search && (
                <button
                  className="products-page__search-clear"
                  onClick={() => {
                    setSearchInput("");
                    commitSearch("");
                  }}
                  aria-label="Limpiar búsqueda"
                >
                  ×
                </button>
              )}
              {isDebouncingTextFilters && (
                <span
                  className="products-page__search-status"
                  aria-live="polite"
                >
                  <Loader2 size={14} className="animate-spin" />
                  Buscando...
                </span>
              )}
            </div>
            {/* Suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <ul className="products-page__suggestions">
                {suggestions.map((s) => (
                  <li
                    key={s}
                    className="products-page__suggestion-item"
                    onMouseDown={() => {
                      setSearchInput(s);
                      commitSearch(s);
                    }}
                  >
                    <Search size={13} />
                    {s}
                  </li>
                ))}
              </ul>
            )}
            <button
              className={`products-page__filter-toggle ${showFilters ? "active" : ""}`}
              type="button"
              aria-expanded={showFilters}
              aria-controls="product-filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={18} />
              Filtros
              {activeFiltersCount > 0 && <span className="filter-badge" />}
            </button>
          </div>
        </div>

        <section className="products-page__content">
          <ProductFilters
            filters={filters}
            categories={categories}
            subcategories={subcategories}
            provinces={provinces}
            onFilterChange={handleFilterChange}
            onClear={clearFilters}
            showFilters={showFilters}
            onToggle={setShowFilters}
            professionalIdParam={professionalIdParam}
            searchParams={searchParams}
            pathname={pathname}
            router={router}
          />

          <div className="products-results">
            {/* Header controls inside results for better flow */}
            <div className="results-header">
              <div className="results-header__info"></div>
              <div className="results-header__controls">
                <div className="products-page__sort">
                  <SlidersHorizontal size={16} />
                  <select
                    value={filters.sortBy}
                    aria-label="Ordenar productos"
                    onChange={(e) =>
                      handleFilterChange("sortBy", e.target.value)
                    }
                  >
                    {sortOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="products-page__grid">
              <AsyncWrapper
                isLoading={isLoading}
                skeleton={
                  <>
                    {[...Array(8)].map((_, i) => (
                      <Skeleton key={i} variant="card" height={300} />
                    ))}
                  </>
                }
              >
                {productsList.map((product) => (
                  <div
                    key={product.id}
                    role="button"
                    tabIndex={0}
                    className="product-card"
                    onClick={() => {
                      router.push(`/productos${product._original.seo_path}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        router.push(`/productos${product._original.seo_path}`);
                      }
                    }}
                  >
                    <div className="product-card__image">
                      <img src={product.image} alt={product.title} />
                      {product.hasLastUnit && (
                        <span className="product-card__badge-last-unit">
                          <Flame size={13} />
                          Última unidad
                        </span>
                      )}
                      {product.discount > 0 && (
                        <span className="product-card__badge-discount">
                          OFERTA
                        </span>
                      )}
                    </div>

                    <div className="product-card__body">
                      <span className="product-card__seller">
                        {product.seller}
                      </span>
                      <h3 className="product-card__title">{product.title}</h3>
                      {(product.offer_2x1 || product.offer_3x2) && (
                        <span className="product-card__quantity-offer">
                          {product.offer_2x1 ? "Oferta 2x1" : "Oferta 3x2"}
                        </span>
                      )}

                      <div className="product-card__pricing">
                        {product.originalPrice > 1 && (
                          <span className="product-card__original">
                            {product.currencyCode === "USD" ? "USD $" : "$"}
                            {formatPrice(product.originalPrice)}
                          </span>
                        )}
                        <div className="product-card__price-row">
                          <span className="product-card__price">
                            {!product.price || Number(product.price) <= 1
                              ? "Consultar"
                              : `${product.currencyCode === "USD" ? "USD $" : "$"}${formatPrice(product.price)}`}
                          </span>
                          {product.discount > 0 &&
                            Number(product.price) > 1 && (
                              <span className="product-card__discount">
                                {product.discount}% OFF
                              </span>
                            )}
                        </div>
                        {product.freeShipping && (
                          <span className="product-card__shipping">
                            Envío Gratis
                          </span>
                        )}
                        {product.wholesale && (
                          <div className="product-card__wholesale">
                            <span className="product-card__wholesale-badge">
                              Por mayor
                            </span>
                            <span className="product-card__wholesale-info">
                              {product.currencyCode === "USD" ? "USD $" : "$"}
                              {formatPrice(product.wholesale_price)} c/u Minimo{" "}
                              {product.wholesale_unit} un.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </AsyncWrapper>
            </div>

            {!isLoading && !isLoadingError && !isFetchNextPageError && !hasNextPage && productsList.length === 0 && (
              <div className="products-page__empty">
                <Search size={48} />
                <h3>No encontramos resultados</h3>
                <p>Prueba ajustando los filtros o realizando otra búsqueda.</p>
                <button className="clear-filters-btn" onClick={clearFilters}>
                  Ver todos los productos
                </button>
              </div>
            )}

            {(hasNextPage || isLoadingError) && (
              <div className="products-page__load-more" ref={loadMoreRef}>
                {isFetchingNextPage ? (
                  <span role="status"><Loader2 size={16} className="btn-spinner" aria-hidden="true" /> Cargando más productos…</span>
                ) : (isLoadingError || isFetchNextPageError || !supportsObserver) && (
                  <>
                    {(isLoadingError || isFetchNextPageError) && (
                      <span role="status">No pudimos cargar {isFetchNextPageError ? "más productos" : "los productos"}.</span>
                    )}
                    <button
                      type="button"
                      className="btn-secondary products-page__load-more-button"
                      disabled={isFetching}
                      onClick={() => {
                        if (isLoadingError) void refetch();
                        else void fetchNextPage({ cancelRefetch: false });
                      }}
                    >
                      {isLoadingError || isFetchNextPageError ? "Reintentar" : "Cargar más productos"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
