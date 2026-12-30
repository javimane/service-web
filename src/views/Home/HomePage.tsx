"use client";
import FoodStoresSection from "./sections/FoodStoresSection";
import FoodCategoryCarousel from "@/components/FoodCategoryCarousel";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ArrowRight, MapPin } from "lucide-react";
import Modal from "../../components/Modal/Modal";
import { getProvincesAction } from "@/app/actions/provinces";
import useCarouselDrag from "../../hooks/useCarouselDrag";
import Navbar from "../../components/Navbar/Navbar";
import CategoriesSection from "./sections/CategoriesSection";
import BannerCarousel from "./sections/BannerCarousel";
import Footer from "../../components/Footer/Footer";
import MobileWelcome from "./MobileWelcome";
import { ROUTES } from "../../routes/paths";
import { useAuth } from "../../context/AuthContext";
import "./HomePage.css";

// Dynamic imports para diferir componentes pesados que no están en el primer pliegue visual (Below-the-fold)
const PublicationSlider = dynamic(
  () => import("@/components/PublicationSlider/PublicationSlider"),
  { ssr: false },
);
const PromotionsSection = dynamic(
  () => import("./sections/PromotionsSection"),
  { ssr: false },
);
const NearbyServicesSection = dynamic(
  () => import("./sections/NearbyServicesSection"),
  { ssr: false },
);
const FeaturedSpecialists = dynamic(
  () => import("./sections/FeaturedSpecialists"),
  { ssr: false },
);
const StoresSection = dynamic(() => import("./sections/StoresSection"), {
  ssr: false,
});
const NearbyProductsSection = dynamic(
  () => import("./sections/NearbyProductsSection"),
  { ssr: false },
);
const ProduceProductsSection = dynamic(
  () => import("./sections/ProduceProductsSection"),
  { ssr: false },
);
const OfferProductsSection = dynamic(
  () => import("./sections/OfferProductsSection"),
  { ssr: false },
);
const ProfessionalReelsSection = dynamic(
  () => import("./sections/ProfessionalReelsSection"),
  { ssr: false },
);
const JobSlider = dynamic(() => import("@/components/JobSlider/JobSlider"), {
  ssr: false,
});
const OpportunitiesModalSection = dynamic(
  () => import("./sections/OpportunitiesModalSection"),
  { ssr: false },
);

const quickLinks = [
  {
    label: "Referidos",
    path: `${ROUTES.dashboard}?view=referrals`,
    icon: "/referrals.png",
    badge: "GANÁ $",
    badgeColor: "green",
  },
  {
    label: "Fletes",
    path: "/envios-particulares",
    icon: "/Van con el logo.jpeg",
    badge: "Pedí",
    badgeColor: "blue",
  },
  {
    label: "Promociones",
    path: ROUTES.promotions,
    icon: "/promotions.png",
    badge: "PROMOS",
    badgeColor: "red",
  },
  {
    label: "Productos",
    path: ROUTES.products,
    icon: "/products.png",
    badge: "NUEVO",
    badgeColor: "blue",
  },
  {
    label: "Servicios",
    path: ROUTES.services,
    icon: "/services.png",
    badge: "PARA TI",
    badgeColor: "green",
  },
  {
    label: "Mapa",
    path: ROUTES.map,
    icon: "/map.png",
    badge: "CERCA",
    badgeColor: "purple",
  },
  {
    label: "Empleos",
    path: ROUTES.jobs,
    icon: "/jobs.png", // Assuming a jobs icon exists, if not, it will be a broken image or a default. The user asked for "un icono que diga empleos"
    badge: "ENCONTRÁ",
    badgeColor: "blue",
  },
  {
    label: "Inmuebles",
    path: `${ROUTES.products}?category=46`,
    icon: "/Icono casa 3d.png",
    badge: "BUSCÁ",
    badgeColor: "blue",
  },
  {
    label: "Vehículos",
    path: `${ROUTES.products}?category=45`,
    icon: "/Icono Auto 3d.png",
    badge: "DESCUBRÍ",
    badgeColor: "blue",
  },
];

const welcomeKey = "sercio-mobile-welcome-seen";

function rememberWelcome() {
  try {
    sessionStorage.setItem(welcomeKey, "1");
  } catch {
    // Se puede continuar aunque el navegador bloquee el almacenamiento.
  }
}

export default function HomePage() {
  const [entry, setEntry] = useState<"pending" | "welcome" | "home">("pending");

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 768px)");
    let seen = false;
    try {
      seen = sessionStorage.getItem(welcomeKey) === "1";
    } catch {
      // La bienvenida sigue disponible en navegación privada.
    }
    if (!mobile.matches || seen || window.location.hash) {
      setEntry("home");
      return;
    }
    setEntry("welcome");
    const onResize = () => {
      if (!mobile.matches) setEntry("home");
    };
    mobile.addEventListener("change", onResize);
    return () => mobile.removeEventListener("change", onResize);
  }, []);

  if (entry === "welcome") {
    return (
      <MobileWelcome
        onExplore={rememberWelcome}
        onContinue={() => {
          rememberWelcome();
          setEntry("home");
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  return <HomeContent pending={entry === "pending"} />;
}

function HomeContent({ pending }: { pending: boolean }) {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState("");
  const [userProvince, setUserProvince] = useState("Mendoza");
  const [isProvinceModalOpen, setIsProvinceModalOpen] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const { sessionStatus } = useAuth();

  const quickLinksRef = useRef<HTMLDivElement>(null);
  const {
    handlePointerDown: handleQuickLinksPointerDown,
    handlePointerMove: handleQuickLinksPointerMove,
    handlePointerUp: handleQuickLinksPointerUp,
  } = useCarouselDrag(quickLinksRef, ".quick-link-card");

  const { data: provinces = [] } = useQuery({
    queryKey: ["provinces"],
    queryFn: async () => {
      const result = await getProvincesAction();
      return result?.data ?? [];
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 horas
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("userProvince");
      if (stored) {
        setUserProvince(stored);
        return;
      }
    }

    // Si no hay provincia guardada en local y el usuario tiene una configurada en su perfil
    if (sessionStatus?.profile_province_id && provinces.length > 0) {
      const found = provinces.find(
        (p: any) => p.id === sessionStatus.profile_province_id,
      );
      if (found) {
        setUserProvince(found.name);
      }
    }
  }, [sessionStatus, provinces]);

  useEffect(() => {
    if (pending || !sessionStatus) return;

    if (sessionStatus.is_professional) return; // Professionals are welcomed in Dashboard

    const createdAt = sessionStatus.user_created_at
      ? new Date(sessionStatus.user_created_at).getTime()
      : 0;
    const lastSignIn = sessionStatus.user_last_sign_in_at
      ? new Date(sessionStatus.user_last_sign_in_at).getTime()
      : createdAt;

    if (createdAt === 0) return;

    const isFirstTime = Math.abs(createdAt - lastSignIn) < 5 * 60 * 1000;
    const hasSeenWelcome = localStorage.getItem(
      `welcome_shown_${sessionStatus.email}`,
    );

    if (isFirstTime && !hasSeenWelcome) {
      setShowWelcomeModal(true);
      localStorage.setItem(`welcome_shown_${sessionStatus.email}`, "true");
    }
  }, [pending, sessionStatus]);

  const handleProvinceSelect = (provinceName) => {
    setUserProvince(provinceName);
    if (typeof window !== "undefined") {
      localStorage.setItem("userProvince", provinceName);
    }
    setIsProvinceModalOpen(false);
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      router.push(
        `${ROUTES.services}?q=${encodeURIComponent(heroQuery.trim())}`,
      );
    }
  };

  const currentProvinceObj = provinces.find(
    (p: any) => p.name === userProvince,
  );
  const userProvinceId = currentProvinceObj?.id;

  return (
    <div className="home-page" data-entry-pending={pending || undefined}>
      <Navbar />

      <main className="home-page__main">
        <OpportunitiesModalSection />
        {/* ── Hero ──────────────────────────────────── */}
        <section className="home-hero">
          <div className="home-hero__glow" aria-hidden="true" />
          <div className="home-hero__content">
            <p className="home-hero__eyebrow">
              Tu red de Servicios y Comercios
            </p>
            <h1 className="home-hero__title">
              ¿Qué necesitas <span className="home-hero__accent">hoy</span>?
            </h1>
            <p className="home-hero__subtitle">
              Encontrá un comercio o profesional cerca tuyo. Electricistas,
              plomeros, diseñadores, mayoristas y más — todo en un solo lugar.
            </p>

            <form className="home-hero__search" onSubmit={handleHeroSearch}>
              <Search size={20} className="home-hero__search-icon" />
              <input
                type="text"
                className="home-hero__search-input"
                placeholder="Busca servicios, profesionales, productos..."
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
              />
              <button
                type="button"
                className="home-hero__location-btn"
                onClick={() => setIsProvinceModalOpen(true)}
              >
                <MapPin size={16} />
                <span className="home-hero__location-text">{userProvince}</span>
              </button>
              <button type="submit" className="home-hero__search-btn">
                Buscar
                <ArrowRight size={16} />
              </button>
            </form>

            <div
              className="home-hero__quick-links"
              ref={quickLinksRef}
              onPointerDown={(event) => {
                if (
                  event.currentTarget.scrollWidth >
                  event.currentTarget.clientWidth
                ) {
                  handleQuickLinksPointerDown(event);
                }
              }}
              onPointerMove={handleQuickLinksPointerMove}
              onPointerUp={handleQuickLinksPointerUp}
              onPointerCancel={handleQuickLinksPointerUp}
            >
              {quickLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.path}
                  className="quick-link-card"
                  draggable={false}
                >
                  <div className="quick-link-card__icon-wrapper">
                    <img
                      src={item.icon}
                      alt={item.label}
                      className="quick-link-card__icon"
                      width={48}
                      height={48}
                      decoding="async"
                      draggable={false}
                    />
                    {item.badge && (
                      <span
                        className={`quick-link-card__badge quick-link-card__badge--${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="quick-link-card__label">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <BannerCarousel />
        <FoodCategoryCarousel />
        <FoodStoresSection provinceId={userProvinceId} />
        <ProduceProductsSection collection="fruit" provinceId={userProvinceId} />
        <ProduceProductsSection collection="vegetables" provinceId={userProvinceId} />
        <CategoriesSection />

        <OfferProductsSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />
        <NearbyProductsSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <StoresSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <FeaturedSpecialists
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <NearbyServicesSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <PromotionsSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <PublicationSlider provinceId={userProvinceId} />

        <ProfessionalReelsSection
          userProvince={userProvince}
          userProvinceId={userProvinceId}
        />

        <JobSlider provinceId={userProvinceId} />
      </main>

      <Footer floatDownloads />

      <Modal
        isOpen={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
        title="¡Bienvenido a Sercio!"
        maxWidth="600px"
      >
        <div style={{ padding: "var(--space-4)", textAlign: "center" }}>
          <p
            style={{
              marginBottom: "var(--space-6)",
              color: "var(--text-secondary)",
              fontSize: "var(--text-md)",
            }}
          >
            Nos alegra tenerte acá. Ahora que sos parte de nuestra comunidad,
            mirá todo lo que podés hacer:
          </p>
          <ul
            style={{
              textAlign: "left",
              marginBottom: "var(--space-8)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-4)",
              padding: "0 var(--space-4)",
            }}
          >
            <li
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--space-3)",
              }}
            >
              <span style={{ color: "var(--accent-color)", marginTop: "2px" }}>
                🔍
              </span>
              <span>
                <strong>Buscar Profesionales:</strong> Encontrá los mejores
                oficios y servicios cerca de tu zona.
              </span>
            </li>
            <li
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--space-3)",
              }}
            >
              <span style={{ color: "var(--accent-color)", marginTop: "2px" }}>
                💬
              </span>
              <span>
                <strong>Chat y Presupuestos:</strong> Contactate directo para
                pedir cotizaciones y agendar citas fácilmente.
              </span>
            </li>
            <li
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--space-3)",
              }}
            >
              <span style={{ color: "var(--accent-color)", marginTop: "2px" }}>
                🛍️
              </span>
              <span>
                <strong>Promociones y Productos:</strong> Accedé a ofertas
                exclusivas de los negocios de tu ciudad.
              </span>
            </li>
            <li
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--space-3)",
              }}
            >
              <span style={{ color: "var(--accent-color)", marginTop: "2px" }}>
                ⭐
              </span>
              <span>
                <strong>Reseñas:</strong> Leé y dejá opiniones reales sobre los
                trabajos que contrataste.
              </span>
            </li>
          </ul>
          <button
            className="btn-primary"
            style={{ width: "100%", padding: "var(--space-4)" }}
            onClick={() => setShowWelcomeModal(false)}
          >
            Comenzar a explorar
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isProvinceModalOpen}
        onClose={() => setIsProvinceModalOpen(false)}
        title="Seleccionar Ubicación"
      >
        <div className="province-selector">
          <p className="province-selector__hint">
            Mostraremos contenido destacado disponible en la provincia que
            elijas.
          </p>
          <div className="province-selector__grid">
            {provinces.map((prov: any) => (
              <button
                key={prov.id}
                className={`province-chip ${userProvince === prov.name ? "active" : ""}`}
                onClick={() => handleProvinceSelect(prov.name)}
              >
                {prov.name}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
