"use client";
import { getProfessionalDisplayName } from "@/utils/professionalDisplayName";
import { useAlert } from "@/context/AlertContext";
import { type ChangeEvent, useRef, useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Clock,
  ImagePlus,
  Save,
  Trash2,
  UserRound,
  Video,
  Loader2,
  X,
  Upload,
  AlertTriangle,
  Pencil,
  Play,
  Share2,
  QrCode,
  Download,
  Check,
} from "lucide-react";
import { toJpeg } from "html-to-image";
import QRCode from "qrcode";
import logoWordmark from "../../../images/Logo solo nombre sin fondo.png";
import Modal from "../../../components/Modal/Modal";
import { useRouter } from "next/navigation";
import { ROUTES } from "../../../routes/paths";
import {
  uploadProfileImage,
  uploadProfileWorkImage,
} from "../../../services/storageUploads";
import { multimediaService } from "../../../services/multimediaService";
import {
  getProfileAction,
  updateProfileAction,
} from "../../../app/actions/profile";
import {
  getProfessionalDetailAction,
  updateProfessionalAction,
} from "../../../app/actions/professionals";
import {
  createProfessionalImageAction,
  createVideoAction,
  deleteProfessionalImageAction,
  deleteVideoAction,
  updateVideoAction,
  getMultimediaUploadUrlAction,
  getImagesByProfessionalAction,
  getVideoDetailAction,
  getVideosByProfessionalAction,
} from "../../../app/actions/multimedia";
import {
  deleteAvailabilityAction,
  getAvailabilityByProfessionalAction,
  upsertAvailabilityBulkAction,
} from "../../../app/actions/availability";
import { useAuth } from "../../../context/AuthContext";
import { getAccessToken } from "../../../utils/auth";
import { getProfilePath } from "../../../utils/utils";
import "./ProfessionalProfileSection.css";

type AvailabilityUpsertItem = {
  id?: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

type GalleryImage = {
  id: string;
  url: string;
};

enum DayOfWeek {
  DOMINGO = 0,
  LUNES = 1,
  MARTES = 2,
  MIERCOLES = 3,
  JUEVES = 4,
  VIERNES = 5,
  SABADO = 6,
}

const DAY_LABELS: Record<DayOfWeek, string> = {
  [DayOfWeek.DOMINGO]: "DOMINGO",
  [DayOfWeek.LUNES]: "LUNES",
  [DayOfWeek.MARTES]: "MARTES",
  [DayOfWeek.MIERCOLES]: "MIÉRCOLES",
  [DayOfWeek.JUEVES]: "JUEVES",
  [DayOfWeek.VIERNES]: "VIERNES",
  [DayOfWeek.SABADO]: "SÁBADO",
};

type AvailabilitySlot = AvailabilityUpsertItem & { tempId: string };

type VideoItem = {
  id: string;
  title: string;
  url: string;
  description: string;
};

const EMPTY_AVAILABILITY: any[] = [];

const areSameSlots = (a: AvailabilitySlot[], b: AvailabilitySlot[]) => {
  if (a.length !== b.length) return false;

  return a.every((slot, index) => {
    const other = b[index];
    if (!other) return false;

    return (
      slot.id === other.id &&
      slot.day_of_week === other.day_of_week &&
      slot.start_time === other.start_time &&
      slot.end_time === other.end_time
    );
  });
};

const mapAvailabilityToSlots = (items: any[] = []): AvailabilitySlot[] =>
  items.map((s) => ({
    tempId: `srv-${s.id}`,
    id: s.id,
    day_of_week: s.day_of_week ?? DayOfWeek.LUNES,
    start_time: s.start_time,
    end_time: s.end_time,
  }));

const createId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const DEFAULT_AVATAR = "/foto-perfil.png";

export default function ProfessionalProfileSection() {
  const { showSuccess, showError } = useAlert();
  const { sessionStatus, subscriptionPlan, user } = useAuth();
  const router = useRouter();
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const openPromoModal = () => setIsPromoModalOpen(true);
  const closePromoModal = () => setIsPromoModalOpen(false);
  const handleUpgradeRedirect = () => {
    setIsPromoModalOpen(false);
    router.push(`${ROUTES.dashboard}?view=subscription`);
  };

  type TabId = "datos" | "horarios" | "imagenes" | "videos";
  const [activeTab, setActiveTab] = useState<TabId>("datos");

  const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "datos", label: "Datos Principales", icon: <UserRound size={16} /> },
    {
      id: "horarios",
      label: "Horarios de atención",
      icon: <Clock size={16} />,
    },
    { id: "imagenes", label: "Imágenes", icon: <ImagePlus size={16} /> },
    { id: "videos", label: "Videos", icon: <Video size={16} /> },
  ];

  const userId = user?.id;
  const professionalId = Number(
    sessionStatus?.subscription?.professional_id ??
      sessionStatus?.professional_id,
  );
  const queryClient = useQueryClient();

  // Profile Query
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const token = await getAccessToken();
      const result = await getProfileAction({ id: userId!, token });
      return result?.data ?? null;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  // Professional Query
  const { data: professional, isLoading: isProfessionalLoading } = useQuery({
    queryKey: ["professional-detail", professionalId],
    queryFn: async () => {
      const result = await getProfessionalDetailAction({ id: professionalId });
      return result?.data ?? null;
    },
    enabled: !isNaN(professionalId),
    staleTime: 5 * 60 * 1000,
  });

  // Videos Query
  const { data: videos = [], isLoading: isVideosLoading } = useQuery({
    queryKey: ["videos", professionalId],
    queryFn: async () => {
      if (!professionalId) return [];
      const result = await getVideosByProfessionalAction({ professionalId });
      const raw = (result?.data as any) ?? result;
      const data =
        raw && Array.isArray(raw.items)
          ? raw.items
          : Array.isArray(raw)
            ? raw
            : [];
      const filtered = data.filter((v) => v.activate === true);
      return filtered.map((v) => ({
        id: v.id.toString(),
        title: v.title || "",
        url: v.video_url,
        description: v.description || "",
      }));
    },
    enabled: !!professionalId,
    staleTime: 5 * 60 * 1000,
  });

  // Availability Query
  const { data: availabilityData, refetch: refetchAvailability } = useQuery({
    queryKey: ["availability", professionalId],
    queryFn: async () => {
      const result = await getAvailabilityByProfessionalAction({
        professionalId,
      });
      return result?.data ?? [];
    },
    enabled: !isNaN(professionalId),
    staleTime: 5 * 60 * 1000,
  });

  // Images Query
  const { data: images = [], isLoading: isImagesLoading } = useQuery({
    queryKey: ["professionalImages", professionalId],
    queryFn: async () => {
      if (!professionalId) return [];
      const result = await getImagesByProfessionalAction({ professionalId });
      const raw = (result?.data as any) ?? result;
      const data =
        raw && Array.isArray(raw.items)
          ? raw.items
          : Array.isArray(raw)
            ? raw
            : [];
      return data.map((img) => ({
        id: img.id.toString(),
        url: img.image_url,
      }));
    },
    enabled: !!professionalId,
    staleTime: 5 * 60 * 1000,
  });

  const [savingPhotos, setSavingPhotos] = useState({ profile: false, cover: false });
  const photoUploadInProgress = useRef({ profile: false, cover: false });
  const [profilePhoto, setProfilePhoto] = useState("");
  const [profilePhotoFileName, setProfilePhotoFileName] = useState("");
  const [portfolioPhoto, setPortfolioPhoto] = useState("");
  const [portfolioPhotoFileName, setPortfolioPhotoFileName] = useState("");
  const [commercialName, setCommercialName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [isMatriculate, setIsMatriculate] = useState(false);
  const [attendsEmergency, setAttendsEmergency] = useState(false);
  const [webUrl, setWebUrl] = useState("");
  const [yearsExperience, setYearsExperience] = useState<number | "">("");
  const [savedMessage, setSavedMessage] = useState("");
  const [isPublishingVideo, setIsPublishingVideo] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [imageModalError, setImageModalError] = useState("");
  const [videoModalError, setVideoModalError] = useState("");
  const [videoModalInfo, setVideoModalInfo] = useState("");

  const [localSlots, setLocalSlots] = useState<AvailabilitySlot[]>([]);

  // QR Modal state & Ref
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const qrCardRef = useRef<HTMLDivElement>(null);

  const fullProfileUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const profilePath = getProfilePath(professionalId, professional?.seo_path);
    return `${window.location.origin}${profilePath}`;
  }, [professionalId, professional?.seo_path]);

  const qrDisplayName = useMemo(() => getProfessionalDisplayName({
    ...professional,
    company_name: professional?.company_name || sessionStatus?.company_name ||
      (sessionStatus as any)?.companyName,
    Profile: { display_name: displayName },
  }), [displayName, professional, sessionStatus]);

  const handleOpenQrModal = async () => {
    try {
      if (!fullProfileUrl) return;
      const url = await QRCode.toDataURL(fullProfileUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: "#1e1b4b",
          light: "#ffffff",
        },
      });
      setQrDataUrl(url);
      setIsQrModalOpen(true);
    } catch (err) {
      console.error("Error al generar QR:", err);
    }
  };

  const handleDownloadQrCard = async () => {
    if (!qrCardRef.current) return;
    try {
      const dataUrl = await toJpeg(qrCardRef.current, {
        quality: 0.95,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      link.download = `QR-Perfil-${qrDisplayName}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error al descargar tarjeta QR:", err);
    }
  };
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.display_name || "");
  }, [profile?.display_name]);

  useEffect(() => {
    setProfilePhoto(profile?.avatar_url || "");
  }, [profile?.avatar_url]);

  useEffect(() => {
    setPortfolioPhoto(profile?.portfolio_image_url || "");
  }, [profile?.portfolio_image_url]);

  useEffect(() => {
    if (professional) {
      setDescription(professional.bio || "");
      setSpecialty(professional.specialty || "");
      setIsMatriculate(Boolean(professional.is_matriculate));
      setAttendsEmergency(Boolean(professional.emergency));
      setWebUrl(professional.web_url || "");
      setYearsExperience(professional.years_experience ?? "");
    }
  }, [professional]);

  useEffect(() => {
    const source = availabilityData ?? EMPTY_AVAILABILITY;
    const nextSlots = mapAvailabilityToSlots(source);

    setLocalSlots((prev) => {
      if (areSameSlots(prev, nextSlots)) return prev;
      return nextSlots;
    });
  }, [availabilityData]);

  useEffect(() => {
    if (savedMessage) {
      const timer = setTimeout(() => {
        setSavedMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [savedMessage]);

  // Modales para imagen y video
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isEditVideoModalOpen, setIsEditVideoModalOpen] = useState(false);
  const [editVideoId, setEditVideoId] = useState<string | null>(null);
  const [editVideoTitle, setEditVideoTitle] = useState("");
  const [editVideoDescription, setEditVideoDescription] = useState("");
  const [editVideoUrl, setEditVideoUrl] = useState("");
  const [isUpdatingVideo, setIsUpdatingVideo] = useState(false);
  const [editVideoError, setEditVideoError] = useState("");

  // Estado para imagen temporal
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const profilePhotoObjectUrlRef = useRef<string | null>(null);
  const portfolioPhotoObjectUrlRef = useRef<string | null>(null);
  const newImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (newImageFiles.length === 0) {
      setImagePreviewUrls([]);
      return;
    }
    const urls = newImageFiles.map((f) => URL.createObjectURL(f));
    setImagePreviewUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [newImageFiles]);

  useEffect(() => {
    return () => {
      if (profilePhotoObjectUrlRef.current) {
        URL.revokeObjectURL(profilePhotoObjectUrlRef.current);
      }
      if (portfolioPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(portfolioPhotoObjectUrlRef.current);
      }
    };
  }, []);

  // Estado para video temporal
  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [newVideoDescription, setNewVideoDescription] = useState("");
  const newVideoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!newVideoFile) {
      setVideoPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(newVideoFile);
    setVideoPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [newVideoFile]);

  const handlePhotoChange = async (
    event: ChangeEvent<HTMLInputElement>,
    kind: "profile" | "cover" = "profile",
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || photoUploadInProgress.current[kind]) return;
    if (!userId) {
      showError("Iniciá sesión para guardar la imagen.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showError("Seleccioná un archivo de imagen.");
      return;
    }

    const isProfile = kind === "profile";
    const setPhoto = isProfile ? setProfilePhoto : setPortfolioPhoto;
    const setFileName = isProfile ? setProfilePhotoFileName : setPortfolioPhotoFileName;
    const objectUrlRef = isProfile ? profilePhotoObjectUrlRef : portfolioPhotoObjectUrlRef;
    const previousPhoto = isProfile ? profilePhoto : portfolioPhoto;
    const previousFileName = isProfile ? profilePhotoFileName : portfolioPhotoFileName;
    const upload = isProfile ? uploadProfileImage : uploadProfileWorkImage;
    const field = isProfile ? "avatar_url" : "portfolio_image_url";
    photoUploadInProgress.current[kind] = true;
    setSavingPhotos((current) => ({ ...current, [kind]: true }));
    setSavedMessage("");
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPhoto(objectUrl);
    setFileName(file.name);

    try {
      const uploaded = await upload({
        file,
        entityId: displayName || (isProfile ? "profile" : "portfolio"),
        fileName: file.name,
      });
      const result = await updateProfileAction({
        id: userId,
        data: { [field]: uploaded.publicUrl },
        token: getAccessToken(),
      });
      if (result?.serverError) throw new Error(result.serverError);
      if (result?.validationErrors) throw new Error("No se pudo guardar la imagen.");
      setPhoto(uploaded.publicUrl);
      queryClient.setQueryData(["profile", userId], (current: typeof profile) =>
        current ? { ...current, [field]: uploaded.publicUrl } : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      setSavedMessage(isProfile ? "Foto de perfil guardada automáticamente." : "Portada guardada automáticamente.");
    } catch {
      setPhoto(previousPhoto);
      setFileName(previousFileName);
      showError(isProfile ? "No se pudo guardar la foto de perfil. Volvé a seleccionarla para reintentar." : "No se pudo guardar la portada. Volvé a seleccionarla para reintentar.");
    } finally {
      URL.revokeObjectURL(objectUrl);
      objectUrlRef.current = null;
      photoUploadInProgress.current[kind] = false;
      setSavingPhotos((current) => ({ ...current, [kind]: false }));
    }
  };

  const handleAddImage = async () => {
    if (newImageFiles.length === 0) return;
    setImageModalError("");

    if (!professionalId) {
      setImageModalError(
        "No se pudo identificar al profesional para subir imágenes.",
      );
      return;
    }

    try {
      setIsUploadingImages(true);
      const uploadedImages = await Promise.all(
        newImageFiles.map(async (file, i) => {
          const currentOrder = images.length + i + 1;
          const uploaded = await uploadProfileWorkImage({
            file,
          });
          const imageResult = await createProfessionalImageAction({
            professional_id: professionalId,
            image_url: uploaded.publicUrl,
            display_order: currentOrder,
            token: getAccessToken(),
          });
          if (imageResult?.serverError)
            throw new Error(imageResult.serverError);
          const newImage = imageResult?.data;
          return { id: newImage.id.toString(), url: newImage.image_url };
        }),
      );

      queryClient.invalidateQueries({ queryKey: ["profile", userId] });

      queryClient.setQueryData(
        ["professionalImages", professionalId],
        (current: GalleryImage[] = []) => [...current, ...uploadedImages],
      );

      setIsImageModalOpen(false);
      setNewImageFiles([]);
      setSavedMessage(
        `${uploadedImages.length} imagen${uploadedImages.length > 1 ? "es" : ""} subida${uploadedImages.length > 1 ? "s" : ""} correctamente.`,
      );
    } catch {
      setImageModalError(
        "No se pudo subir alguna de las imágenes. Por favor, reintentá.",
      );
    } finally {
      setIsUploadingImages(false);
    }
  };

  // No se edita más la imagen, solo se elimina
  const removeImage = async (id: string) => {
    try {
      const result = await deleteProfessionalImageAction({
        id,
        token: getAccessToken(),
      });
      if (result?.serverError) throw new Error(result.serverError);
      queryClient.setQueryData(
        ["professionalImages", professionalId],
        (current: GalleryImage[] = []) =>
          current.filter((image) => image.id !== id),
      );
    } catch {
      setSavedMessage("No se pudo eliminar la imagen.");
    }
  };

  const openImageModal = () => {
    setNewImageFiles([]);
    setImageModalError("");
    setIsImageModalOpen(true);
    if (newImageInputRef.current) newImageInputRef.current.value = "";
  };

  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewImageFiles((prev) => [...prev, ...files]);
  };

  const removeImageFromPreview = (index: number) => {
    setNewImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const [deleteResultModal, setDeleteResultModal] = useState<{
    show: boolean;
    type: "success" | "error";
    message: string;
  }>({ show: false, type: "success", message: "" });

  const removeVideo = async (id: string) => {
    try {
      const result = await deleteVideoAction({
        id,
        token: getAccessToken(),
      });
      if (result?.serverError) throw new Error(result.serverError);
      queryClient.setQueryData(
        ["videos", professionalId],
        (current: VideoItem[] = []) =>
          current.filter((video) => video.id !== id),
      );
      setDeleteResultModal({
        show: true,
        type: "success",
        message: "El video se eliminó correctamente.",
      });
    } catch {
      setDeleteResultModal({
        show: true,
        type: "error",
        message: "No se pudo eliminar el video. Por favor, intentalo de nuevo.",
      });
    }
  };

  const openEditVideoModal = (video: VideoItem) => {
    setEditVideoId(video.id);
    setEditVideoTitle(video.title);
    setEditVideoDescription(video.description);
    setEditVideoUrl(video.url);
    setEditVideoError("");
    setIsEditVideoModalOpen(true);
  };

  const handleUpdateVideo = async () => {
    if (!editVideoId || !editVideoTitle.trim() || !editVideoUrl) return;
    setIsUpdatingVideo(true);
    setEditVideoError("");
    try {
      const result = await updateVideoAction({
        id: editVideoId,
        title: editVideoTitle.trim(),
        description: editVideoDescription.trim(),
        video_url: editVideoUrl,
        token: getAccessToken(),
      });
      if (result?.serverError) throw new Error(result.serverError);
      // Update cache immediately
      queryClient.setQueryData(
        ["videos", professionalId],
        (current: VideoItem[] = []) =>
          current.map((v) =>
            v.id === editVideoId
              ? {
                  ...v,
                  title: editVideoTitle.trim(),
                  description: editVideoDescription.trim(),
                }
              : v,
          ),
      );
      setSavedMessage("Video actualizado correctamente.");
      setIsEditVideoModalOpen(false);
    } catch (err: any) {
      setEditVideoError(err.message || "Error al actualizar el video.");
    } finally {
      setIsUpdatingVideo(false);
    }
  };

  const openVideoModal = () => {
    if (subscriptionPlan === "free") {
      openPromoModal();
      return;
    }

    setNewVideoFile(null);
    setNewVideoTitle("");
    setNewVideoDescription("");
    setVideoModalError("");
    setIsVideoModalOpen(true);
    if (newVideoInputRef.current) newVideoInputRef.current.value = "";
  };

  const handleVideoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setNewVideoFile(file);
  };

  const handleAddVideo = async () => {
    if (!newVideoFile || !newVideoTitle.trim()) return;
    setVideoModalError("");
    setVideoModalInfo("");

    if (isNaN(professionalId)) {
      setVideoModalError(
        "No se pudo identificar al profesional para subir el video.",
      );
      return;
    }

    try {
      setIsPublishingVideo(true);
      setVideoModalInfo("Subiendo video... esto puede tardar unos minutos.");

      const fileType = newVideoFile.type || "video/mp4";
      const uploadUrlResult = await getMultimediaUploadUrlAction({
        professionalId,
        fileName: newVideoFile.name,
        fileType,
        type: "PROFILE",
        token: getAccessToken(),
      });
      if (uploadUrlResult?.serverError)
        throw new Error(uploadUrlResult.serverError);
      const uploadData = uploadUrlResult?.data;
      if (!uploadData?.uploadUrl || !uploadData?.key) {
        throw new Error("No se pudo obtener la URL de subida del video.");
      }
      const { uploadUrl, key } = uploadData;

      await multimediaService.uploadToPresignedUrl(
        uploadUrl,
        newVideoFile,
        fileType,
      );

      setVideoModalInfo("Video subido. Procesando en servidores...");

      const createVideoResult = await createVideoAction({
        professional_id: professionalId,
        title: newVideoTitle.trim(),
        description: newVideoDescription.trim(),
        video_url: key,
        token: getAccessToken(),
      });
      if (createVideoResult?.serverError) {
        throw new Error(createVideoResult.serverError);
      }
      const newVideo = createVideoResult?.data;

      // Close modal and show success toast immediately
      setSavedMessage(
        "Se creó y se guardó el video, se está procesando vuelva en unos minutos",
      );
      setIsVideoModalOpen(false);
      setNewVideoFile(null);
      setNewVideoTitle("");
      setNewVideoDescription("");
      setVideoModalInfo("");

      if (newVideoInputRef.current) {
        newVideoInputRef.current.value = "";
      }

      // Poll in background until activated to update query state
      void (async () => {
        try {
          let activatedVideo = newVideo;
          const MAX_ATTEMPTS = 10;
          const POLL_INTERVAL_MS = 6000;

          for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            if (activatedVideo.activate === true) break;
            await new Promise((resolve) =>
              setTimeout(resolve, POLL_INTERVAL_MS),
            );
            const detailResult = await getVideoDetailAction({
              id: activatedVideo.id.toString(),
            });
            if (detailResult?.serverError) return;
            activatedVideo = detailResult?.data;
          }

          if (activatedVideo.activate === true) {
            queryClient.setQueryData(
              ["videos", professionalId],
              (current: VideoItem[] = []) => [
                {
                  id: activatedVideo.id.toString(),
                  title: activatedVideo.title || "",
                  url: activatedVideo.video_url,
                  description: activatedVideo.description || "",
                },
                ...current,
              ],
            );
          }
        } catch (err) {
          console.error("Error background polling video:", err);
        }
      })();
    } catch (error) {
      console.error("Error publishing video:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error al procesar el video.";
      setVideoModalError(errorMessage);
    } finally {
      setIsPublishingVideo(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!userId || !professionalId) {
        throw new Error("No pudimos identificar tu perfil profesional.");
      }
      if (yearsExperience !== "" && (!Number.isInteger(yearsExperience) || yearsExperience < 0)) {
        throw new Error("Ingresá los años de experiencia como un número entero desde cero.");
      }

      const profileResult = await updateProfileAction({
        id: userId,
        data: {
          display_name: displayName || null,
        },
        token: getAccessToken(),
      });
      if (profileResult?.serverError)
        throw new Error(profileResult.serverError);

      const professionalResult = await updateProfessionalAction({
        id: professionalId,
        data: {
          bio: description || null,
          specialty: specialty.trim() || null,
          is_matriculate: isMatriculate,
          emergency: attendsEmergency,
          web_url: webUrl || null,
          years_experience: yearsExperience === "" ? null : yearsExperience,
        },
        token: getAccessToken(),
      });
      if (professionalResult?.serverError || !professionalResult?.data) {
        throw new Error(professionalResult?.serverError || "No se pudieron guardar los cambios del perfil.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      queryClient.invalidateQueries({
        queryKey: ["professional-detail", professionalId],
      });
      setSavedMessage("Los cambios del perfil se guardaron correctamente.");
    },
    onError: (error) => {
      setSavedMessage(error.message);
    },
  });

  const handleSave = () => {
    saveMutation.mutate();
  };

  // Availability handlers
  const addSlot = () => {
    setLocalSlots((prev) => [
      ...prev,
      {
        tempId: `new-${Math.random().toString(36).slice(2, 9)}`,
        day_of_week: DayOfWeek.LUNES,
        start_time: "09:00",
        end_time: "18:00",
      },
    ]);
  };

  const removeSlot = async (index: number) => {
    const slot = localSlots[index];
    if (!slot) return;

    const availabilityId = slot.id;

    if (availabilityId !== undefined && availabilityId !== null) {
      try {
        const result = await deleteAvailabilityAction({
          id: String(availabilityId),
          token: getAccessToken(),
        });
        if (result?.serverError) throw new Error(result.serverError);
        queryClient.invalidateQueries({
          queryKey: ["availability", professionalId],
        });
        setSavedMessage("Horario eliminado correctamente.");
      } catch {
        setSavedMessage("No se pudo eliminar el horario.");
        return;
      }
    }

    setLocalSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const updateSlot = (
    index: number,
    field: keyof AvailabilityUpsertItem,
    value: string | number,
  ) => {
    setLocalSlots((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, [field]: value } : slot)),
    );
  };

  const saveSchedule = async () => {
    if (!professionalId) return;
    try {
      setIsSavingSchedule(true);
      // Upsert remaining slots
      const items: AvailabilityUpsertItem[] = localSlots.map((s) => ({
        ...(s.id !== undefined ? { id: s.id } : {}),
        day_of_week: s.day_of_week,
        start_time: s.start_time,
        end_time: s.end_time,
      }));
      const result = await upsertAvailabilityBulkAction({
        availability: items,
      });
      if (result?.serverError) throw new Error(result.serverError);
      queryClient.invalidateQueries({
        queryKey: ["availability", professionalId],
      });
      const refreshed = await refetchAvailability();
      const refreshedSlots = mapAvailabilityToSlots(refreshed.data ?? []);
      setLocalSlots(refreshedSlots);
      setSavedMessage("Horarios guardados correctamente.");
    } catch {
      setSavedMessage("No se pudieron guardar los horarios.");
    } finally {
      setIsSavingSchedule(false);
    }
  };

  return (
    <section className="professional-profile">
      {savedMessage ? (
        <div className="professional-profile__notice">{savedMessage}</div>
      ) : null}

      {/* ── Profile Header Card ─────────────────────────── */}
      <div className="professional-profile__header-card">
        <div className="professional-profile__avatar-wrap">
          <img
            src={profilePhoto || DEFAULT_AVATAR}
            alt={displayName || "Tu nombre"}
          />
          <label
            className="professional-profile__avatar-edit"
            title={savingPhotos.profile ? "Guardando foto…" : "Cambiar foto"}
            aria-busy={savingPhotos.profile}
          >
            {savingPhotos.profile ? <Loader2 size={14} className="btn-spinner" aria-hidden="true" /> : <Camera size={14} />}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={savingPhotos.profile}
              hidden
            />
          </label>
        </div>
        <p className="professional-profile__avatar-tip">
          Suba un logo con formato 1:1 (cuadrado) para mejor visualización.
        </p>

        <h2 className="professional-profile__header-name">
          {qrDisplayName || "Tu nombre profesional"}
        </h2>
        <p className="professional-profile__header-bio">
          {description ||
            "Agregá una descripción para mostrar tu propuesta de valor."}
        </p>

        <div className="professional-profile__header-stats">
          <div className="professional-profile__stat">
            <strong>{images.length}</strong>
            <span>Imágenes</span>
          </div>
          <div className="professional-profile__stat-divider" />
          <div className="professional-profile__stat">
            <strong>{videos.length}</strong>
            <span>Videos</span>
          </div>
        </div>

        <div className="professional-profile__header-actions-row">
          <button
            type="button"
            className="professional-profile__btn-action"
            onClick={() => {
              const profilePath = getProfilePath(
                professionalId,
                professional?.seo_path,
              );
              const shareUrl = `${window.location.origin}${profilePath}`;
              const shareData = {
                title: qrDisplayName,
                text: description || "Perfil profesional en Sercio",
                url: shareUrl,
              };
              if (navigator.share) {
                navigator.share(shareData).catch(() => {});
              } else {
                navigator.clipboard.writeText(shareUrl);
                showSuccess("Enlace del perfil copiado al portapapeles");
              }
            }}
          >
            <Share2 size={16} />
            <span>Compartir Perfil</span>
          </button>

          <button
            type="button"
            className="professional-profile__btn-action professional-profile__btn-action--qr"
            onClick={handleOpenQrModal}
          >
            <QrCode size={16} />
            <span>Generar Tarjeta QR</span>
          </button>
        </div>
      </div>

      {/* ── Tab Selector ─────────────────────────────────── */}
      <div className="professional-profile__tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`professional-profile__tab ${activeTab === tab.id ? "professional-profile__tab--active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
            type="button"
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── Tab Panels ───────────────────────────────────── */}
      <div className="professional-profile__panel">
        {/* ── DATOS PRINCIPALES ── */}
        {activeTab === "datos" && (
          <div className="professional-profile__card">
            <div className="professional-profile__card-header professional-profile__card-header--between">
              <div className="professional-profile__card-title">
                <UserRound size={18} />
                <h3>Datos principales</h3>
              </div>
              <button
                type="button"
                className="professional-profile__save-btn"
                onClick={handleSave}
                disabled={
                  saveMutation.isPending ||
                  isProfileLoading ||
                  isProfessionalLoading
                }
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 size={18} className="professional-profile__spin" />{" "}
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save size={18} /> Guardar cambios
                  </>
                )}
              </button>
            </div>

            <div className="professional-profile__field-grid">
              <label className="professional-profile__field professional-profile__field--full">
                <span>Foto de perfil</span>
                <div className="professional-profile__photo-upload">
                  <label
                    data-action-tone="upload"
                    className="professional-profile__upload-btn"
                  >
                    {savingPhotos.profile ? <Loader2 size={16} className="btn-spinner" aria-hidden="true" /> : <Camera size={16} />}
                    {savingPhotos.profile ? "Guardando foto…" : "Subir nueva foto"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      disabled={savingPhotos.profile}
                    />
                  </label>
                  <span className="professional-profile__file-name">
                    {profilePhotoFileName || "Se guarda automáticamente al seleccionar una foto."}
                  </span>
                </div>
                {profilePhoto ? (
                  <div className="professional-profile__photo-preview">
                    <img src={profilePhoto} alt="Vista previa foto de perfil" />
                  </div>
                ) : null}
              </label>

              <label className="professional-profile__field professional-profile__field--full">
                <span>Imagen de Portfolio / Portada</span>
                <div className="professional-profile__photo-upload">
                  <label
                    data-action-tone="upload"
                    className="professional-profile__upload-btn"
                  >
                    {savingPhotos.cover ? <Loader2 size={16} className="btn-spinner" aria-hidden="true" /> : <Camera size={16} />}
                    {savingPhotos.cover ? "Guardando portada…" : "Subir nueva imagen"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => void handlePhotoChange(event, "cover")}
                      disabled={savingPhotos.cover}
                    />
                  </label>
                  <span className="professional-profile__file-name">
                    {portfolioPhotoFileName || "Se guarda automáticamente al seleccionar una imagen."}
                  </span>
                </div>
                {portfolioPhoto ? (
                  <div className="professional-profile__photo-preview">
                    <img
                      src={portfolioPhoto}
                      alt="Vista previa imagen de portfolio"
                    />
                  </div>
                ) : null}
              </label>

              <label className="professional-profile__field professional-profile__field--full">
                <span>Descripción</span>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Contá qué hacés, tu experiencia y qué te diferencia."
                />
              </label>

              <label className="professional-profile__field professional-profile__field--full">
                <span>Especialidad principal</span>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Ej: Plomero, Electricista, Carpintero"
                />
              </label>

              <label className="professional-profile__field">
                <span>Años de experiencia</span>
                <input
                  type="number"
                  min="0"
                  value={yearsExperience}
                  onChange={(e) =>
                    setYearsExperience(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                  placeholder="Ej: 5"
                />
              </label>

              <label className="professional-profile__field">
                <span>¿Sos matriculado?</span>
                <select
                  value={isMatriculate ? "si" : "no"}
                  onChange={(event) =>
                    setIsMatriculate(event.target.value === "si")
                  }
                >
                  <option value="si">Sí</option>
                  <option value="no">No</option>
                </select>
              </label>

              <label className="professional-profile__field">
                <span>¿Atendés urgencias?</span>
                <select
                  value={attendsEmergency ? "si" : "no"}
                  onChange={(event) =>
                    setAttendsEmergency(event.target.value === "si")
                  }
                >
                  <option value="si">Sí</option>
                  <option value="no">No</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* ── HORARIOS ── */}
        {activeTab === "horarios" && (
          <div className="professional-profile__card">
            <div className="professional-profile__card-header professional-profile__card-header--between">
              <div className="professional-profile__card-title">
                <Clock size={18} />
                <h3>Horarios de atención</h3>
              </div>
              <button
                type="button"
                className="professional-profile__save-btn"
                onClick={saveSchedule}
                disabled={isSavingSchedule}
              >
                {isSavingSchedule ? (
                  <>
                    <Loader2 size={16} className="professional-profile__spin" />{" "}
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save size={16} /> Guardar horarios
                  </>
                )}
              </button>
            </div>

            <div className="professional-profile__schedule-list">
              {localSlots.map((slot, index) => (
                <div
                  key={slot.tempId}
                  className="professional-profile__schedule-row"
                >
                  <select
                    className="professional-profile__schedule-day"
                    value={slot.day_of_week}
                    onChange={(e) =>
                      updateSlot(index, "day_of_week", Number(e.target.value))
                    }
                  >
                    {(Object.keys(DAY_LABELS) as unknown as DayOfWeek[]).map(
                      (day) => (
                        <option key={day} value={day}>
                          {DAY_LABELS[day]}
                        </option>
                      ),
                    )}
                  </select>

                  <div className="professional-profile__schedule-times">
                    <label className="professional-profile__schedule-time-label">
                      <span>Desde</span>
                      <input
                        type="time"
                        value={slot.start_time}
                        onChange={(e) =>
                          updateSlot(index, "start_time", e.target.value)
                        }
                      />
                    </label>
                    <label className="professional-profile__schedule-time-label">
                      <span>Hasta</span>
                      <input
                        type="time"
                        value={slot.end_time}
                        onChange={(e) =>
                          updateSlot(index, "end_time", e.target.value)
                        }
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    className="professional-profile__remove-btn professional-profile__schedule-remove"
                    onClick={() => removeSlot(index)}
                    title="Eliminar horario"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              {localSlots.length === 0 && (
                <p className="professional-profile__empty-text">
                  No tenés horarios configurados. Agregá uno para que tus
                  clientes sepan cuándo podés atenderlos.
                </p>
              )}
            </div>

            <button
              data-action-tone="add"
              type="button"
              className="professional-profile__add-btn"
              onClick={addSlot}
            >
              + Agregar horario
            </button>
          </div>
        )}

        {/* ── IMÁGENES ── */}
        {activeTab === "imagenes" && (
          <div className="professional-profile__card">
            <div className="professional-profile__card-header professional-profile__card-header--between">
              <div className="professional-profile__card-title">
                <ImagePlus size={18} />
                <h3>Imágenes de presentación</h3>
              </div>
              <button
                data-action-tone="add"
                type="button"
                className="professional-profile__add-btn"
                onClick={openImageModal}
              >
                Agregar imagen
              </button>
            </div>

            {images.length === 0 ? (
              <p className="professional-profile__empty-text">
                No tenés imágenes de presentación todavía. ¡Subí fotos de tus
                trabajos!
              </p>
            ) : (
              <div className="professional-profile__media-grid">
                {images.map((image) => (
                  <article
                    key={image.id}
                    className="professional-profile__media-card"
                  >
                    <div className="professional-profile__image-preview">
                      {image.url ? (
                        <img src={image.url} alt="Imagen de presentación" />
                      ) : (
                        <div className="professional-profile__placeholder">
                          Sin vista previa
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="professional-profile__remove-btn"
                      onClick={() => removeImage(image.id)}
                    >
                      <Trash2 size={16} /> Eliminar
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── VIDEOS ── */}
        {activeTab === "videos" && (
          <div className="professional-profile__card">
            <div className="professional-profile__card-header professional-profile__card-header--between">
              <div className="professional-profile__card-title">
                <Video size={18} />
                <h3>Videos de presentación</h3>
              </div>
              <button
                data-action-tone="add"
                type="button"
                className={`professional-profile__add-btn ${subscriptionPlan === "free" ? "professional-profile__add-btn--disabled" : ""}`}
                onClick={openVideoModal}
                disabled={subscriptionPlan === "free"}
                title={
                  subscriptionPlan === "free"
                    ? "Subir videos solo está disponible en los planes Básico y Premium"
                    : undefined
                }
              >
                Agregar video
              </button>
            </div>

            {subscriptionPlan === "free" && (
              <p className="professional-profile__video-note">
                * La subida de videos de presentación solo está disponible para
                los planes Básico y Premium.
              </p>
            )}

            {subscriptionPlan === "free" && (
              <p className="professional-profile__video-note">
                * La subida de videos de presentación solo está disponible para
                los planes Básico y Premium.
              </p>
            )}

            {videos.length === 0 ? (
              <p className="professional-profile__empty-text">
                No tenés videos todavía. Subí un video para mostrar tu trabajo.
              </p>
            ) : (
              <div className="professional-profile__yt-grid">
                {videos.map((video) => (
                  <article
                    key={video.id}
                    className="professional-profile__yt-card"
                  >
                    <div
                      className="professional-profile__yt-thumb"
                      onClick={(e) => {
                        const videoEl = e.currentTarget.querySelector("video");
                        const overlayEl = e.currentTarget.querySelector(
                          ".professional-profile__yt-overlay",
                        ) as HTMLElement | null;
                        if (videoEl) {
                          if (videoEl.paused) {
                            videoEl.play();
                            videoEl.controls = true;
                            videoEl.style.pointerEvents = "auto";
                            if (overlayEl) overlayEl.style.display = "none";
                          } else {
                            videoEl.pause();
                          }
                        }
                      }}
                    >
                      <video
                        src={video.url}
                        className="professional-profile__yt-video"
                        preload="metadata"
                      />
                      <div className="professional-profile__yt-overlay">
                        <Play size={28} fill="white" />
                      </div>
                    </div>
                    <div className="professional-profile__yt-info">
                      <p className="professional-profile__yt-title">
                        {video.title}
                      </p>
                      {video.description && (
                        <p className="professional-profile__yt-desc">
                          {video.description}
                        </p>
                      )}
                      <div className="professional-profile__yt-actions">
                        <button
                          type="button"
                          className="professional-profile__yt-edit-btn"
                          title="Modificar video"
                          onClick={() => openEditVideoModal(video)}
                        >
                          <Pencil size={14} /> Modificar
                        </button>
                        <button
                          type="button"
                          className="professional-profile__yt-delete-btn"
                          title="Eliminar video"
                          onClick={() => removeVideo(video.id)}
                        >
                          <Trash2 size={14} /> Eliminar
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Modals ───────────────────────────────────────── */}
      <Modal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        title="Subir imágenes de presentación"
      >
        <form
          className="professional-profile__modal-content"
          onSubmit={(e) => {
            e.preventDefault();
            handleAddImage();
          }}
        >
          <label
            data-action-tone="upload"
            className="professional-profile__dropzone"
          >
            <input
              type="file"
              accept="image/*"
              multiple
              ref={newImageInputRef}
              onChange={handleImageFileChange}
              className="professional-profile__dropzone-input"
            />
            <div className="professional-profile__dropzone-inner">
              <div className="professional-profile__dropzone-icon">
                <Upload size={32} />
              </div>
              <div className="professional-profile__dropzone-text">
                <p>Haz clic para seleccionar imágenes</p>
                <span>Podés subir varias fotos al mismo tiempo</span>
              </div>
            </div>
          </label>

          {imageModalError && (
            <div className="professional-profile__modal-error">
              <AlertTriangle size={16} />
              <span>{imageModalError}</span>
            </div>
          )}

          {imagePreviewUrls.length > 0 && (
            <div className="professional-profile__modal-preview-container">
              <p className="professional-profile__preview-count">
                {imagePreviewUrls.length}{" "}
                {imagePreviewUrls.length === 1
                  ? "imagen seleccionada"
                  : "imágenes seleccionadas"}
              </p>
              <div className="professional-profile__modal-preview-grid">
                {imagePreviewUrls.map((url, i) => (
                  <div
                    key={`${url}-${i}`}
                    className="professional-profile__modal-preview-item"
                  >
                    <img
                      src={url}
                      alt={`Vista previa ${i + 1}`}
                      className="professional-profile__modal-preview-img"
                    />
                    <button
                      type="button"
                      className="professional-profile__modal-preview-remove"
                      onClick={() => removeImageFromPreview(i)}
                      title="Quitar imagen"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="professional-profile__modal-actions">
            <button
              data-action-tone="cancel"
              type="button"
              className="professional-profile__cancel-btn"
              onClick={() => setIsImageModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              data-action-tone="upload"
              type="submit"
              className="professional-profile__save-btn"
              disabled={newImageFiles.length === 0 || isUploadingImages}
            >
              {isUploadingImages ? (
                <>
                  <Loader2 size={18} className="professional-profile__spin" />{" "}
                  Subiendo...
                </>
              ) : newImageFiles.length > 1 ? (
                `Subir ${newImageFiles.length} imágenes`
              ) : (
                "Subir imagen"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal para editar video */}
      <Modal
        isOpen={isEditVideoModalOpen}
        onClose={() => setIsEditVideoModalOpen(false)}
        title="Modificar video"
      >
        <div className="professional-profile__modal-content">
          {editVideoError && (
            <div className="professional-profile__modal-error">
              <AlertTriangle size={16} />
              <span>{editVideoError}</span>
            </div>
          )}
          <div className="professional-profile__field-grid professional-profile__field-grid--stacked">
            <label className="professional-profile__field">
              <span>Título del video</span>
              <input
                type="text"
                placeholder="Ej. Recorrido del local"
                value={editVideoTitle}
                onChange={(e) => setEditVideoTitle(e.target.value)}
              />
            </label>
            <label className="professional-profile__field">
              <span>Descripción</span>
              <textarea
                placeholder="Contá de qué se trata este video."
                value={editVideoDescription}
                onChange={(e) => setEditVideoDescription(e.target.value)}
                rows={4}
              />
            </label>
          </div>
          <div className="professional-profile__modal-actions">
            <button
              data-action-tone="cancel"
              type="button"
              className="professional-profile__cancel-btn"
              onClick={() => setIsEditVideoModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="professional-profile__save-btn"
              onClick={handleUpdateVideo}
              disabled={!editVideoTitle.trim() || isUpdatingVideo}
            >
              {isUpdatingVideo ? (
                <>
                  <Loader2 size={18} className="professional-profile__spin" />{" "}
                  Guardando...
                </>
              ) : (
                <>
                  <Save size={18} /> Guardar cambios
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isPromoModalOpen}
        onClose={closePromoModal}
        title="Mejorá tu cuenta"
      >
        <p>
          Tu plan actual no permite esta acción. Actualizá a profesional para
          habilitarla.
        </p>
        <div className="professional-profile__promo-actions">
          <button
            type="button"
            className="professional-profile__cancel-btn"
            onClick={closePromoModal}
          >
            Cerrar
          </button>
          <button
            type="button"
            className="professional-profile__save-btn"
            onClick={handleUpgradeRedirect}
          >
            Ver planes
          </button>
        </div>
      </Modal>

      {/* Modal para subir video */}
      <Modal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        title="Subir video de presentación"
      >
        <form
          className="professional-profile__modal-content"
          onSubmit={(e) => {
            e.preventDefault();
            handleAddVideo();
          }}
        >
          {!newVideoFile ? (
            <label className="professional-profile__dropzone">
              <input
                type="file"
                accept="video/*"
                ref={newVideoInputRef}
                onChange={handleVideoFileChange}
                className="professional-profile__dropzone-input"
              />
              <div className="professional-profile__dropzone-inner">
                <div className="professional-profile__dropzone-icon">
                  <Upload size={32} />
                </div>
                <div className="professional-profile__dropzone-text">
                  <p>Haz clic para seleccionar un video</p>
                  <span>Formatos recomendados: MP4, MOV</span>
                </div>
              </div>
            </label>
          ) : (
            <div className="professional-profile__video-preview-container">
              {videoModalError && (
                <div className="professional-profile__modal-error">
                  <AlertTriangle size={16} />
                  <span>{videoModalError}</span>
                </div>
              )}
              {videoModalInfo && (
                <div className="professional-profile__modal-info">
                  <Loader2 size={16} className="professional-profile__spin" />
                  <span>{videoModalInfo}</span>
                </div>
              )}
              <div className="professional-profile__video-preview-wrapper">
                {videoPreviewUrl ? (
                  <video
                    src={videoPreviewUrl}
                    controls
                    className="professional-profile__video-preview-element"
                  />
                ) : null}
                <button
                  type="button"
                  className="professional-profile__video-remove"
                  onClick={() => setNewVideoFile(null)}
                  title="Quitar video"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="professional-profile__field-grid professional-profile__field-grid--stacked">
                <label className="professional-profile__field">
                  <span>Título del video</span>
                  <input
                    type="text"
                    placeholder="Ej. Recorrido del local"
                    value={newVideoTitle}
                    onChange={(e) => setNewVideoTitle(e.target.value)}
                    required
                  />
                </label>
                <label className="professional-profile__field">
                  <span>Descripción</span>
                  <textarea
                    placeholder="Contá de qué se trata este video de presentación."
                    value={newVideoDescription}
                    onChange={(e) => setNewVideoDescription(e.target.value)}
                    rows={3}
                  />
                </label>
              </div>
            </div>
          )}

          <div className="professional-profile__modal-actions">
            <button
              data-action-tone="cancel"
              type="button"
              className="professional-profile__cancel-btn"
              onClick={() => setIsVideoModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              data-action-tone="upload"
              type="submit"
              className="professional-profile__save-btn"
              disabled={
                !newVideoFile || !newVideoTitle.trim() || isPublishingVideo
              }
            >
              {isPublishingVideo ? (
                <>
                  <Loader2 size={18} className="professional-profile__spin" />{" "}
                  Procesando...
                </>
              ) : (
                "Subir video"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Modal de Tarjeta QR Descargable ──────────────── */}
      <Modal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title="Código QR del Perfil 📱"
        maxWidth="480px"
      >
        <div className="professional-qr-modal">
          <p className="professional-qr-modal__subtitle">
            Descargá o compartí la tarjeta con tu código QR para promocionar tu
            perfil profesional.
          </p>

          {/* Tarjeta imprimible/exportable */}
          <div className="professional-qr-card" ref={qrCardRef}>
            <div className="professional-qr-card__top">
              <span className="professional-qr-card__header-label">
                ENCONTRÁME EN:
              </span>
              <img
                src={
                  typeof logoWordmark === "string"
                    ? logoWordmark
                    : logoWordmark.src
                }
                alt="Sercio Logo"
                className="professional-qr-card__brand-logo"
              />
            </div>

            <div className="professional-qr-card__profile-info">
              <img
                src={profilePhoto || DEFAULT_AVATAR}
                alt={displayName}
                className="professional-qr-card__avatar"
              />
              <h3 className="professional-qr-card__name">{qrDisplayName}</h3>
              {specialty && (
                <span className="professional-qr-card__specialty">
                  {specialty}
                </span>
              )}
            </div>

            <div className="professional-qr-card__qr-box">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Código QR del perfil"
                  className="professional-qr-card__qr-img"
                />
              ) : (
                <Loader2 size={32} className="animate-spin" />
              )}
            </div>

            <div className="professional-qr-card__footer">
              <span className="professional-qr-card__link">
                {fullProfileUrl}
              </span>
            </div>
          </div>

          <div className="professional-qr-modal__actions">
            <button
              type="button"
              className="professional-qr-modal__btn-download"
              onClick={handleDownloadQrCard}
            >
              <Download size={18} />
              <span>Descargar Imagen QR</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal resultado de eliminación de video */}
      {deleteResultModal.show && (
        <div className="delete-modal-overlay">
          <div className="delete-modal-card">
            <div
              className={`delete-modal-card__icon-bg ${
                deleteResultModal.type === "error"
                  ? "delete-modal-card__icon-bg--error"
                  : "delete-modal-card__icon-bg--success"
              }`}
            >
              {deleteResultModal.type === "success" ? (
                <Check size={36} strokeWidth={2.5} />
              ) : (
                <X size={36} strokeWidth={2.5} />
              )}
            </div>
            <h3 className="delete-modal-card__title">
              {deleteResultModal.type === "success"
                ? "¡Video eliminado!"
                : "No se pudo eliminar"}
            </h3>
            <p className="delete-modal-card__message">
              {deleteResultModal.message}
            </p>
            <button
              type="button"
              className="delete-modal-card__btn"
              onClick={() =>
                setDeleteResultModal({
                  show: false,
                  type: "success",
                  message: "",
                })
              }
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
