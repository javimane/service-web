"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Search,
  Filter,
  X,
  Loader2,
  Package,
  Grid3X3,
  List,
  SlidersHorizontal,
  Globe,
  ArrowLeft,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Flame,
} from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getProfessionalDetailAction } from "../../app/actions/professionals";
import { getProductsAction, getProfessionalProductCategoriesAction } from "../../app/actions/products";
import {
  getProductCategoriesAction,
  getProductSubcategoriesAction,
} from "../../app/actions/categories";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import SEO from "../../components/SEO/SEO";
import { extractIdFromSlug, getProfilePath } from "../../utils/utils";
import useCarouselDrag from "../../hooks/useCarouselDrag";
import "./ProfessionalStorePage.css";

function formatPrice(n: any) {
  return Number(n || 0).toLocaleString("es-AR");
}

const sortOptions = [
  { key: "price-asc", label: "Menor precio" },
  { key: "price-desc", label: "Mayor precio" },
  { key: "relevant", label: "Más relevantes" },
];

const defaultFilters = {
  search: "",
  categoryId: "all",
  subcategoryId: "all",
  priceMin: "",
  priceMax: "",
  ean: "",
  wholesale: false,
  is_offer: false,
  sortBy: "price-asc",
};

export default function ProfessionalStorePage() {
  const params = useParams<{ seoPath: string | string[] }>();
  const seoPathParam = params?.seoPath;
  // [...seoPath] can be ["bodega-sa", "9", "tienda"] in the catch-all route.
  // If the last segment is "tienda", the professional ID is the previous segment.
  const id = Array.isArray(seoPathParam)
    ? seoPathParam[seoPathParam.length - 1] === "tienda"
      ? seoPathParam[seoPathParam.length - 2]
      : seoPathParam[seoPathParam.length - 1]
    : extractIdFromSlug(seoPathParam as string);
  const router = useRouter();

  const [foodStore] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("comidas") === "1");
  const [filters, setFilters] = useState(defaultFilters);
  const [searchInput, setSearchInput] = useState(filters.search);
  const [debouncedSearchInput, setDebouncedSearchInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debouncedEan, setDebouncedEan] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">(foodStore ? "list" : "grid");
  const [showFilters, setShowFilters] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const offerSliderRef = useRef<HTMLDivElement>(null);

  const {
    showLeftArrow: showOfferLeftArrow,
    showRightArrow: showOfferRightArrow,
    scrollCarousel: scrollOfferCarousel,
    handlePointerDown: handleOfferPointerDown,
    handlePointerMove: handleOfferPointerMove,
    handlePointerUp: handleOfferPointerUp,
    updateArrowVisibility: updateOfferArrowVisibility,
  } = useCarouselDrag(offerSliderRef, ".store-offer-card");

  // Debounce search input for suggestions (300ms)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearchInput(searchInput);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  // Debounce EAN code (400ms)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedEan(filters.ean);
    }, 400);
    return () => window.clearTimeout(t);
  }, [filters.ean]);

  // Click outside to close suggestions dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const { data: professional, isLoading: loadingPro } = useQuery({
    queryKey: ["professional-detail", id],
    queryFn: async () => {
      const result = await getProfessionalDetailAction({ id: id! });
      return result?.data ?? null;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 10, // 10 minutos
    gcTime: 1000 * 60 * 30,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const result = await getProductCategoriesAction();
      return result?.data ?? [];
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 horas
    gcTime: 1000 * 60 * 60 * 24,
  });

  const foodCategoryId = categories.find((category: { name: string }) => category.name === "Comidas elaboradas")?.id;
  const storeCategoryId = foodStore ? (foodCategoryId ? String(foodCategoryId) : "") : filters.categoryId;

  const { data: subcategories = [] } = useQuery({
    queryKey: ["store-product-subcategories", storeCategoryId],
    queryFn: async () => {
      const categoryId = storeCategoryId;
      if (!categoryId) return [];
      const result = await getProductSubcategoriesAction({
        categoryId,
      });
      return result?.data ?? [];
    },
    enabled: !!storeCategoryId && storeCategoryId !== "all",
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 2,
  });

  const { data: availableSubcategories = [] } = useQuery({
    queryKey: ["store-menu-categories", id],
    enabled: foodStore && Boolean(id),
    queryFn: async () => {
      const result = await getProfessionalProductCategoriesAction({ professionalId: Number(id) });
      return result?.data?.subcategories ?? [];
    },
  });
  const menuSubcategories = subcategories.filter((item: { id: string }) =>
    availableSubcategories.some((available: { id: string }) => String(available.id) === String(item.id)),
  );

  // Fetch product name suggestions when debouncedSearchInput changes
  const { data: suggestions = [], isLoading: loadingSuggestions } = useQuery({
    queryKey: ["product-suggestions", id, debouncedSearchInput, foodStore, storeCategoryId],
    queryFn: async () => {
      if (!debouncedSearchInput || debouncedSearchInput.trim().length < 2)
        return [];
      const result = await getProductsAction({
        page: 1,
        limit: 6,
        professionalId: id ? Number(id) : undefined,
        name: debouncedSearchInput.trim(),
        categoryId: foodStore ? Number(storeCategoryId) : undefined,
      });
      const p = result?.data;
      if (!p) return [];
      if (Array.isArray(p)) return p;
      if (Array.isArray(p.data)) return p.data;
      return [];
    },
    enabled: !!id && (!foodStore || !!storeCategoryId) && debouncedSearchInput.trim().length >= 2,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
  });

  const { data: offerProductsData } = useQuery({
    queryKey: ["store-offer-products", id, foodStore, storeCategoryId],
    queryFn: async () => {
      const result = await getProductsAction({
        professionalId: id ? Number(id) : undefined,
        has_offer: true,
        categoryId: foodStore ? Number(storeCategoryId) : undefined,
        limit: 20,
      });
      return result?.data;
    },
    enabled: !!id && (!foodStore || !!storeCategoryId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });

  const offerProductsList = useMemo(() => {
    if (!offerProductsData) return [];
    const p = offerProductsData as any;
    const rawList = Array.isArray(offerProductsData)
      ? offerProductsData
      : Array.isArray(p?.data)
        ? p.data
        : [];

    return rawList.map((item: any) => {
      const images = item.Images || [];
      const sorted = [...images].sort(
        (a: any, b: any) => (a.display_order || 0) - (b.display_order || 0),
      );
      const primaryImage =
        sorted[0]?.image_url ||
        item.image_url ||
        "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80";

      const sellers: any[] = item.ProfessionalProducts || [];
      const myEntry =
        sellers.find(
          (s: any) =>
            String(s.professional_id) === String(id) ||
            String(s.Professional?.id) === String(id),
        ) || sellers[0];

      const displayPrice = myEntry?.price ?? item.price ?? 0;
      const offerPrice = myEntry?.offer_price;
      const percentDiscount =
        item.percent_discount ||
        myEntry?.percent_discount ||
        myEntry?.discount_percentage ||
        0;
      const currencyCode =
        item.currency_code || myEntry?.currency_code || "ARG";
      const displayDiscount =
        percentDiscount > 0
          ? percentDiscount
          : offerPrice && displayPrice
            ? Math.round((1 - offerPrice / displayPrice) * 100)
            : 0;

      return {
        id: item.id,
        productId: item.id,
        title: item.name || "Producto en oferta",
        price: displayPrice,
        offerPrice: offerPrice,
        discount: displayDiscount,
        currencyCode,
        image: primaryImage,
        seo_path: item.seo_path,
        wholesale: myEntry?.wholesale,
        wholesale_price: myEntry?.wholesale_price,
        wholesale_unit: myEntry?.wholesale_unit,
        hasLastUnit: myEntry?.stock != null && Number(myEntry.stock) === 1,
        _original: item,
      };
    });
  }, [offerProductsData, id]);

  const {
    data: productsData, isLoading: loadingProducts, isLoadingError,
    isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch,
  } = useInfiniteQuery({
    queryKey: [
      "store-products",
      id,
      filters.search,
      debouncedEan,
      foodStore,
      storeCategoryId,
      filters.subcategoryId,
      filters.priceMin,
      filters.priceMax,
      filters.wholesale,
      filters.is_offer,
      filters.sortBy,
      "infinite",
    ],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const result = await getProductsAction({
        page: pageParam,
        limit: 20,
        include_pagination: true,
        professionalId: id ? Number(id) : undefined,
        name: filters.search || undefined,
        categoryId:
          storeCategoryId !== "all" ? Number(storeCategoryId) : undefined,
        subcategoryId:
          filters.subcategoryId !== "all" ? filters.subcategoryId : undefined,
        priceMin: filters.priceMin ? Number(filters.priceMin) : undefined,
        priceMax: filters.priceMax ? Number(filters.priceMax) : undefined,
        ean: debouncedEan || undefined,
        wholesale: filters.wholesale || undefined,
        is_offer: filters.is_offer || undefined,
        sortBy: filters.sortBy,
      });
      const response = result?.data;
      if (!Array.isArray(response?.data)) {
        throw new Error(result?.serverError || "No pudimos cargar los productos de la tienda.");
      }
      return {
        items: response.data,
        count: Number(response.count ?? response.data.length),
        totalPages: Number(response.totalPages ?? pageParam),
      };
    },
    getNextPageParam: (last, _pages, page) => page < last.totalPages ? page + 1 : undefined,
    enabled: !!id && (!foodStore || !!storeCategoryId),
    staleTime: 1000 * 60 * 5, // 5 minutos
    gcTime: 1000 * 60 * 15,
  });

  const totalProducts = productsData?.pages.at(-1)?.count ?? 0;
  const supportsObserver = typeof IntersectionObserver !== "undefined";

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!supportsObserver || !target || !hasNextPage || isFetching || isFetchNextPageError) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void fetchNextPage({ cancelRefetch: false });
      }
    }, { rootMargin: "0px 0px 240px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetching, isFetchNextPageError, loadingPro, productsData, supportsObserver]);

  const productsList = useMemo(() => {
    const uniqueProducts = new Map<string, any>();
    for (const page of productsData?.pages ?? []) {
      for (const item of page.items) {
        if (!uniqueProducts.has(item.id)) uniqueProducts.set(item.id, item);
      }
    }
    return Array.from(uniqueProducts.values()).map((item) => {
      const images = item.Images || [];
      const sorted = [...images].sort(
        (a: any, b: any) => (a.display_order || 0) - (b.display_order || 0),
      );
      const primaryImage =
        sorted[0]?.image_url ||
        item.image_url ||
        "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80";

      const sellers: any[] = item.ProfessionalProducts || [];
      const myEntry = sellers.find(
        (s: any) =>
          String(s.professional_id) === String(id) ||
          String(s.Professional?.id) === String(id),
      );
      const displayPrice = myEntry?.price ?? item.price ?? 0;
      const offerPrice = myEntry?.offer_price;
      const percentDiscount =
        item.percent_discount ||
        myEntry?.percent_discount ||
        myEntry?.discount_percentage ||
        0;
      const currencyCode =
        item.currency_code || myEntry?.currency_code || "ARG";
      const displayDiscount =
        percentDiscount > 0
          ? percentDiscount
          : offerPrice && displayPrice
            ? Math.round((1 - offerPrice / displayPrice) * 100)
            : 0;
      const sortedSellers = myEntry
        ? [myEntry, ...sellers.filter((s: any) => s !== myEntry)]
        : sellers;

      return {
        id: item.id,
        ean: item.ean,
        title: item.name || "Producto sin nombre",
        description: item.description || "",
        image: primaryImage,
        images: sorted
          .map((i: any) => i.image_url)
          .concat(item.image_url ? [item.image_url] : []),
        price: displayPrice,
        offerPrice,
        discount: displayDiscount,
        currencyCode: currencyCode,
        rating: myEntry?.Professional?.rating_avg || 5,
        sellers: sortedSellers,
        is_foreign: item.is_foreign,
        wholesale: myEntry?.wholesale,
        wholesale_price: myEntry?.wholesale_price,
        wholesale_unit: myEntry?.wholesale_unit,
        hasLastUnit: myEntry?.stock != null && Number(myEntry.stock) === 1,
      };
    });
  }, [productsData, id]);

  const profile = professional?.Profile;
  const company = professional?.Companies?.[0] || professional?.Company;
  const storeName =
    company?.name || profile?.display_name || "Tienda Profesional";
  const avatar =
    profile?.avatar_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(storeName)}&background=e94823&color=fff&size=128`;
  const bannerImage =
    profile?.portfolio_image_url || profile?.banner_url || null;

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
  };

  const handleSearchSubmit = () => {
    handleFilterChange("search", searchInput);
    setShowSuggestions(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearchSubmit();
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    handleFilterChange("search", "");
    setShowSuggestions(false);
  };

  const handleSelectSuggestion = (name: string) => {
    setSearchInput(name);
    handleFilterChange("search", name);
    setShowSuggestions(false);
  };

  const clearFilters = () => {
    setFilters(defaultFilters);
    setSearchInput("");
  };

  const activeFiltersCount = Object.entries(filters).filter(
    ([k, v]) => v !== defaultFilters[k as keyof typeof defaultFilters],
  ).length;

  if (loadingPro) {
    return (
      <div className="store-loading-screen">
        <Navbar />
        <div className="store-loading-content">
          <Loader2 size={40} className="animate-spin" />
          <p>Cargando tienda...</p>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="store-loading-screen">
        <Navbar />
        <div className="store-loading-content">
          <Package size={48} />
          <p>No se encontró el profesional.</p>
          <button onClick={() => router.back()} className="store-back-btn">
            <ArrowLeft size={16} /> Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={foodStore ? "professional-store professional-store--food" : "professional-store"}>
      <SEO
        title={`Tienda de ${storeName} - Productos y Ofertas`}
        description={`Explorá el catálogo de productos de ${storeName}. Encontrá los mejores precios y ofertas disponibles.`}
        image={avatar}
      />
      <Navbar />

      {/* BANNER */}
      <header
        className="store-banner"
        style={
          bannerImage ? { backgroundImage: `url(${bannerImage})` } : undefined
        }
      >
        <div className="store-banner__overlay" />
        <div className="store-banner__content">
          <button
            className="store-banner__back"
            onClick={() =>
              router.push(getProfilePath(id!, professional?.seo_path))
            }
          >
            <ArrowLeft size={16} /> Volver al perfil
          </button>
          <div className="store-banner__identity">
            <div className="store-banner__avatar-wrap">
              <img
                src={avatar}
                alt={storeName}
                className="store-banner__avatar"
              />
            </div>
            <div className="store-banner__text">
              <div className="store-banner__badge">
                <ShoppingBag size={13} /> {foodStore ? "Tienda de comidas" : "Tienda oficial"}
              </div>
              <h1 className="store-banner__name">{storeName}</h1>
              <p className="store-banner__meta">
                {totalProducts} producto{totalProducts !== 1 ? "s" : ""}{" "}
                disponibles
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="store-main">
        {foodStore && (
          <nav aria-label="Filtrar comidas" className="store-food-categories">
            {[{ id: "all", name: "Todas" }, ...menuSubcategories].map((item: { id: string; name: string }) => (
              <button key={item.id} type="button" aria-pressed={filters.subcategoryId === item.id}
                onClick={() => setFilters((current) => ({ ...current, subcategoryId: item.id }))}>
                {item.name}
              </button>
            ))}
          </nav>
        )}
        {/* OFFERS CAROUSEL */}
        {offerProductsList.length > 0 && (
          <section className="store-offers-section">
            <div className="store-offers-section__header">
              <div className="store-offers-section__title-group">
                <span className="store-offers-section__badge">
                  <Flame size={13} /> Ofertas Destacadas
                </span>
                <h2 className="store-offers-section__title">
                  Ofertas especiales de la tienda
                </h2>
              </div>
              <button
                type="button"
                className="store-offers-section__see-all"
                onClick={() => handleFilterChange("is_offer", true)}
              >
                Ver todas ({offerProductsList.length}) <span>&gt;</span>
              </button>
            </div>

            <div className="store-offers-section__carousel-wrap">
              <button
                className={`carousel-control carousel-control--left ${
                  showOfferLeftArrow ? "" : "carousel-control--hidden"
                }`}
                type="button"
                onClick={() => scrollOfferCarousel(-1)}
                aria-label="Anterior"
              >
                <ChevronLeft size={18} />
              </button>

              <div
                ref={offerSliderRef}
                className="store-offers-section__scroll"
                onScroll={updateOfferArrowVisibility}
                onPointerDown={handleOfferPointerDown}
                onPointerMove={handleOfferPointerMove}
                onPointerUp={handleOfferPointerUp}
                onPointerCancel={handleOfferPointerUp}
                onPointerLeave={handleOfferPointerUp}
              >
                {offerProductsList.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="store-offer-card"
                    onClick={() => {
                      const slug = product.title
                        ? product.title
                            .trim()
                            .toLowerCase()
                            .replace(/\s+/g, "-")
                        : `product-${product.id}`;
                      router.push(`/productos/${slug}?id=${product.id}`);
                    }}
                  >
                    <div className="store-offer-card__image">
                      <img
                        src={product.image}
                        alt={product.title}
                        draggable="false"
                      />
                      {product.hasLastUnit && (
                        <span className="store-offer-card__last-unit">
                          <Flame size={13} />
                          Última unidad
                        </span>
                      )}
                      <div className="store-offer-card__badges">
                        <span className="store-offer-card__badge-offer">
                          <Flame size={10} /> OFERTA
                        </span>
                        {product.discount > 0 && (
                          <span className="store-offer-card__badge-discount">
                            -{product.discount}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="store-offer-card__body">
                      <h3 className="store-offer-card__title">
                        {product.title}
                      </h3>

                      <div className="store-offer-card__pricing">
                        {product.price > 1 && product.offerPrice > 0 && (
                          <span className="store-offer-card__original">
                            {product.currencyCode === "USD" ? "USD $" : "$"}
                            {formatPrice(product.price)}
                          </span>
                        )}
                        <div className="store-offer-card__price-row">
                          <span className="store-offer-card__price">
                            {(() => {
                              const finalPrice =
                                product.offerPrice > 0
                                  ? product.offerPrice
                                  : product.price;
                              if (!finalPrice || finalPrice <= 1) {
                                return "Consultar";
                              }
                              return `${
                                product.currencyCode === "USD" ? "USD $" : "$"
                              }${formatPrice(finalPrice)}`;
                            })()}
                          </span>
                          {product.discount > 0 && product.price > 1 && (
                            <span className="store-offer-card__discount-tag">
                              {product.discount}% OFF
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                className={`carousel-control carousel-control--right ${
                  showOfferRightArrow ? "" : "carousel-control--hidden"
                }`}
                type="button"
                onClick={() => scrollOfferCarousel(1)}
                aria-label="Siguiente"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </section>
        )}

        {/* Toolbar */}
        <div className="store-toolbar">
          <div className="store-search" ref={searchRef}>
            <button
              type="button"
              className="store-search__btn"
              onClick={handleSearchSubmit}
              aria-label="Buscar"
            >
              <Search size={17} />
            </button>
            <input
              type="text"
              placeholder="Buscar productos..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowSuggestions(true);
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => setShowSuggestions(true)}
            />
            {searchInput && (
              <button
                type="button"
                className="store-search__clear"
                onClick={handleClearSearch}
                aria-label="Limpiar búsqueda"
              >
                <X size={16} />
              </button>
            )}

            {showSuggestions && searchInput.trim().length >= 2 && (
              <div className="store-search__suggestions">
                {loadingSuggestions ? (
                  <div className="store-search__suggestions-loading">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Cargando sugerencias...</span>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="store-search__suggestions-empty">
                    <span>No se encontraron sugerencias</span>
                  </div>
                ) : (
                  suggestions.map((sug: any) => (
                    <button
                      key={sug.id}
                      type="button"
                      className="store-search__suggestion-item"
                      onClick={() => handleSelectSuggestion(sug.name)}
                    >
                      <Search size={14} />
                      <span>{sug.name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="store-toolbar__right">
            <button
              type="button"
              className={`store-offer-chip ${filters.is_offer ? "store-offer-chip--active" : ""}`}
              onClick={() => handleFilterChange("is_offer", !filters.is_offer)}
            >
              <Flame size={15} />
              <span>Solo Ofertas</span>
            </button>
            <div className="store-sort">
              <SlidersHorizontal size={15} />
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange("sortBy", e.target.value)}
              >
                {sortOptions.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="store-view-toggle">
              <button
                className={viewMode === "grid" ? "active" : ""}
                onClick={() => setViewMode("grid")}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                className={viewMode === "list" ? "active" : ""}
                onClick={() => setViewMode("list")}
              >
                <List size={16} />
              </button>
            </div>
            <button
              className={`store-filter-btn ${showFilters ? "active" : ""}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={16} /> Filtros
              {activeFiltersCount > 0 && (
                <span className="store-filter-badge">{activeFiltersCount}</span>
              )}
            </button>
          </div>
        </div>

        <div className="store-layout">
          {/* Sidebar */}
          <aside className={`store-sidebar ${showFilters ? "open" : ""}`}>
            <div className="store-sidebar__header">
              <h3>Filtros</h3>
              <button onClick={() => setShowFilters(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="store-filter-section">
              <label>
                <Package size={14} /> Categoría
              </label>
              <select
                value={filters.categoryId}
                onChange={(e) =>
                  handleFilterChange("categoryId", e.target.value)
                }
              >
                <option value="all">Todas las categorías</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="store-filter-section">
              <label>
                <Package size={14} /> Subcategoría
              </label>
              <select
                value={filters.subcategoryId}
                onChange={(e) =>
                  handleFilterChange("subcategoryId", e.target.value)
                }
              >
                <option value="all">
                  {filters.categoryId === "all"
                    ? "Seleccioná primero una categoría"
                    : "Todas las subcategorías"}
                </option>
                {subcategories.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="store-filter-section">
              <label>Ofertas</label>
              <label className="store-filter-checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.is_offer}
                  onChange={(e) =>
                    handleFilterChange("is_offer", e.target.checked)
                  }
                />
                Solo ofertas 🔥
              </label>
            </div>

            <div className="store-filter-section">
              <label>Venta Mayorista</label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "0.875rem",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={filters.wholesale}
                  onChange={(e) =>
                    handleFilterChange("wholesale", e.target.checked)
                  }
                />
                Solo por mayor
              </label>
            </div>

            <div className="store-filter-section">
              <label>
                <SlidersHorizontal size={14} /> Precio
              </label>
              <div className="store-filter-range">
                <input
                  type="number"
                  min="0"
                  placeholder="Mín"
                  value={filters.priceMin}
                  onChange={(e) =>
                    handleFilterChange("priceMin", e.target.value)
                  }
                  className="store-filter-input"
                />
                <span>—</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Máx"
                  value={filters.priceMax}
                  onChange={(e) =>
                    handleFilterChange("priceMax", e.target.value)
                  }
                  className="store-filter-input"
                />
              </div>
            </div>

            <div className="store-filter-section">
              <label>EAN / Código</label>
              <input
                type="text"
                placeholder="Ej: 7791234567890"
                value={filters.ean}
                onChange={(e) =>
                  handleFilterChange("ean", e.target.value.replace(/\D/g, ""))
                }
                inputMode="numeric"
                className="store-filter-input"
              />
            </div>

            <button className="store-clear-btn" onClick={clearFilters}>
              Limpiar filtros
            </button>
          </aside>

          {/* Products */}
          <section className="store-results">
            <p className="store-count">
              {loadingProducts
                ? "Buscando..."
                : `${totalProducts} producto${totalProducts !== 1 ? "s" : ""}`}
            </p>

            {loadingProducts ? (
              <div className="store-spinner">
                <Loader2 size={36} className="animate-spin" />
                <p>Cargando productos...</p>
              </div>
            ) : !isLoadingError && !hasNextPage && productsList.length === 0 ? (
              <div className="store-empty">
                <Package size={52} />
                <h3>Sin productos disponibles</h3>
                <p>Intentá ajustar los filtros o buscá otro término.</p>
                <button className="store-clear-btn" onClick={clearFilters}>
                  Ver todos
                </button>
              </div>
            ) : (
              <div
                className={`store-grid ${viewMode === "list" ? "store-grid--list" : ""}`}
              >
                {productsList.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className={`store-product-card ${viewMode === "list" ? "store-product-card--list" : ""}`}
                    onClick={() => {
                      const slug = product.title
                        ? product.title
                            .trim()
                            .toLowerCase()
                            .replace(/\s+/g, "-")
                        : `product-${product.id}`;
                      router.push(`/productos/${slug}?id=${product.id}`);
                    }}
                  >
                    <div className="store-product-card__image">
                      <img src={product.image} alt={product.title} />
                      {product.hasLastUnit && (
                        <span className="store-product-card__last-unit">
                          <Flame size={13} />
                          Última unidad
                        </span>
                      )}
                      {product.is_foreign && (
                        <span className="store-badge store-badge--foreign">
                          <Globe size={10} /> EXTERNO
                        </span>
                      )}
                      {product.discount > 0 && (
                        <span className="store-badge store-badge--discount">
                          Oferta
                        </span>
                      )}
                    </div>
                    <div className="store-product-card__body">
                      <h3 className="store-product-card__title">
                        {product.title}
                      </h3>
                      <div className="store-product-card__pricing">
                        {product.offerPrice ? (
                          <>
                            <span className="store-price--original">
                              {product.currencyCode === "USD" ? "USD $" : "$"}
                              {formatPrice(product.price)}
                            </span>
                            <div className="store-price--row">
                              <span className="store-price--main">
                                {product.currencyCode === "USD" ? "USD $" : "$"}
                                {formatPrice(product.offerPrice)}
                              </span>
                              {product.discount > 0 && (
                                <span className="store-price--off">
                                  {product.discount}% OFF
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="store-price--row">
                            <span className="store-price--main">
                              {product.currencyCode === "USD" ? "USD $" : "$"}
                              {formatPrice(product.price)}
                            </span>
                          </div>
                        )}
                        {product.wholesale && (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              marginTop: "4px",
                              gap: "2px",
                            }}
                          >
                            <span
                              style={{
                                backgroundColor: "var(--accent-color)",
                                color: "white",
                                alignSelf: "flex-start",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontSize: "0.65rem",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                              }}
                            >
                              Por mayor
                            </span>
                            <span
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--text-secondary)",
                                fontWeight: 600,
                              }}
                            >
                              {product.currencyCode === "USD" ? "USD $" : "$"}
                              {formatPrice(product.wholesale_price)} x{" "}
                              {product.wholesale_unit} un.
                            </span>
                          </div>
                        )}
                      </div>
                      {viewMode === "list" && product.description && (
                        <p className="store-product-card__desc">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {(hasNextPage || isLoadingError) && (
              <div className="store-pagination" ref={loadMoreRef}>
                {isFetchingNextPage ? (
                  <span className="store-pagination__info" role="status">
                    <Loader2 size={16} className="btn-spinner" aria-hidden="true" /> Cargando más productos…
                  </span>
                ) : (isLoadingError || isFetchNextPageError || !supportsObserver) && (
                  <button
                    type="button"
                    className="store-pagination__btn"
                    disabled={isFetching}
                    onClick={() => {
                      if (isLoadingError) void refetch();
                      else void fetchNextPage({ cancelRefetch: false });
                    }}
                  >
                    {isLoadingError || isFetchNextPageError ? "Reintentar carga de productos" : "Cargar más productos"}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
