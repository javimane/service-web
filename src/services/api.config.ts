export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000";

export const API_ENDPOINTS = {
  listingReports: {
    base: `${API_BASE_URL}/api/listing-reports`,
    mine: `${API_BASE_URL}/api/listing-reports/mine`,
  },
  auth: {
    register: `${API_BASE_URL}/api/auth/register`,
    login: `${API_BASE_URL}/api/auth/login`,
    googleLogin: `${API_BASE_URL}/api/auth/login/google`,
    syncOAuth: `${API_BASE_URL}/api/auth/sync-oauth`,
    googleCalendarTokens: `${API_BASE_URL}/api/auth/google-calendar/tokens`,
    googleCalendarLink: `${API_BASE_URL}/api/auth/google-calendar/link`,
    getSession: `${API_BASE_URL}/api/auth/session`,
    updateEmail: `${API_BASE_URL}/api/auth/update-email`,
    updatePassword: `${API_BASE_URL}/api/auth/update-password`,
    resetPassword: `${API_BASE_URL}/api/auth/reset-password`,
    completePasswordRecovery: `${API_BASE_URL}/api/auth/complete-password-recovery`,
    verifyOtp: `${API_BASE_URL}/api/auth/verify-otp`,
  },
  jobRequests: {
    base: `${API_BASE_URL}/api/job-requests`,
    search: `${API_BASE_URL}/api/job-requests/search`,
    detail: (id: string) => `${API_BASE_URL}/api/job-requests/${id}`,
  },
  users: {
    favorites: `${API_BASE_URL}/api/users/me/favorites`,
    favoriteDetail: (professionalId: string) =>
      `${API_BASE_URL}/api/users/me/favorites/${professionalId}`,
    deviceTokens: `${API_BASE_URL}/api/users/me/device-tokens`,
    roles: `${API_BASE_URL}/api/users/roles`,
    benefits: (userId: string) =>
      `${API_BASE_URL}/api/users/${userId}/benefits`,
    mobilePhone: `${API_BASE_URL}/api/users/mobile-phone`,
    profile: `${API_BASE_URL}/api/users/me/profile`,
    cart: `${API_BASE_URL}/api/users/me/cart`,
    cartItem: (id: string) => `${API_BASE_URL}/api/users/me/cart/items/${id}`,
    cartItems: `${API_BASE_URL}/api/users/me/cart/items`,
  },
  orders: {
    merchant: `${API_BASE_URL}/api/orders/merchant`,
    mine: `${API_BASE_URL}/api/orders/me`,
    detail: (id: string) => `${API_BASE_URL}/api/orders/${id}`,
    syncPaycloudPayment: (id: string) => `${API_BASE_URL}/api/orders/${id}/sync-paycloud-payment`,
    serviceAppointment: (id: string) => `${API_BASE_URL}/api/orders/${id}/service-appointment`,
    transportShipment: (id: string) => `${API_BASE_URL}/api/orders/${id}/transport-shipment`,
    dispatchEvidence: (id: string) => `${API_BASE_URL}/api/orders/${id}/dispatch-evidence`,
    dispatchEvidenceUploadUrl: (id: string) => `${API_BASE_URL}/api/orders/${id}/dispatch-evidence/upload-url`,
    dispatchEvidenceComplete: (id: string) => `${API_BASE_URL}/api/orders/${id}/dispatch-evidence/complete`,
    confirm: (id: string) => `${API_BASE_URL}/api/orders/${id}/confirm`,
    coordinatedPreparing: (id: string) => `${API_BASE_URL}/api/orders/${id}/coordinated-preparing`,
    reportCoordinatedDelivery: (id: string) => `${API_BASE_URL}/api/orders/${id}/report-coordinated-delivery`,
    coordinatedDispatched: (id: string) => `${API_BASE_URL}/api/orders/${id}/coordinated-dispatched`,
    pickupReady: (id: string) => `${API_BASE_URL}/api/orders/${id}/pickup-ready`,
    confirmCoordinatedDelivery: (id: string) => `${API_BASE_URL}/api/orders/${id}/confirm-coordinated-delivery`,
    pickupVerify: (id: string) => `${API_BASE_URL}/api/orders/${id}/pickup-verify`,
    invoice: (id: string) => `${API_BASE_URL}/api/orders/${id}/invoice`,
    calculateShipping: `${API_BASE_URL}/api/orders/calculate-shipping`,
    productCheckoutQuote: `${API_BASE_URL}/api/orders/product-checkout-quote`,
    checkout: `${API_BASE_URL}/api/orders/checkout`,
    commissions: `${API_BASE_URL}/api/orders/commissions`,
    publicCommissions: `${API_BASE_URL}/api/orders/commissions/public`,
    shippingRates: `${API_BASE_URL}/api/orders/shipping-rates`,
    attachBillingData: (id: string) => `${API_BASE_URL}/api/orders/${id}/billing-data`,
    cancel: (id: string) => `${API_BASE_URL}/api/orders/${id}/cancel`,
    withdrawal: (id: string) => `${API_BASE_URL}/api/orders/${id}/withdrawal`,
    claim: (id: string) => `${API_BASE_URL}/api/orders/${id}/claim`,
    claims: (id: string) => `${API_BASE_URL}/api/orders/${id}/claims`,
    merchantClaimResponse: (id: string, claimId: string) => `${API_BASE_URL}/api/orders/${id}/claims/${claimId}/merchant-response`,
    answerPartialOffer: (id: string, claimId: string) => `${API_BASE_URL}/api/orders/${id}/claims/${claimId}/partial-offer/answer`,
    confirmClaimResolved: (id: string) => `${API_BASE_URL}/api/orders/${id}/claim/confirm-resolution`,
    returnTicket: (id: string) => `${API_BASE_URL}/api/orders/${id}/return-ticket`,
    receiveReturn: (code: string) => `${API_BASE_URL}/api/orders/returns/${code}/receive`,
  },
  billingData: {
    my: `${API_BASE_URL}/api/user-billing-data/my`,
    base: `${API_BASE_URL}/api/user-billing-data`,
    detail: (id: string) => `${API_BASE_URL}/api/user-billing-data/${id}`,
  },
  userAddresses: {
    base: `${API_BASE_URL}/api/user-addresses`,
    detail: (id: string) => `${API_BASE_URL}/api/user-addresses/${id}`,
    setDefault: (id: string) => `${API_BASE_URL}/api/user-addresses/${id}/set-default`,
  },
  paymentMethods: {
    base: `${API_BASE_URL}/api/payment-methods`,
    detail: (id: string) => `${API_BASE_URL}/api/payment-methods/${id}`,
    setDefault: (id: string) => `${API_BASE_URL}/api/payment-methods/${id}/set-default`,
  },
  identityVerification: {
    me: `${API_BASE_URL}/api/identity-verification/me`,
    sessions: `${API_BASE_URL}/api/identity-verification/me/sessions`,
    sync: `${API_BASE_URL}/api/identity-verification/me/sync`,
  },
  shipments: {
    merchant: `${API_BASE_URL}/api/shipments/merchant`,
    receiveReturn: `${API_BASE_URL}/api/shipments/return/scan`,
    carrier: `${API_BASE_URL}/api/shipments/carrier`,
    byOrder: (orderId: string) => `${API_BASE_URL}/api/shipments/order/${orderId}`,
    riderReview: (orderId: string) => `${API_BASE_URL}/api/shipments/order/${orderId}/rider-review`,
    confirmReceipt: (id: string) => `${API_BASE_URL}/api/shipments/${id}/confirm-receipt`,
    uploadImage: (id: string) => `${API_BASE_URL}/api/shipments/${id}/upload-image`,
    handToCarrier: (id: string) => `${API_BASE_URL}/api/shipments/${id}/hand-to-carrier`,
    merchantPickupCode: (id: string) => `${API_BASE_URL}/api/shipments/${id}/merchant-pickup-code`,
    inTransit: (id: string) => `${API_BASE_URL}/api/shipments/${id}/in-transit`,
    delivered: (id: string) => `${API_BASE_URL}/api/shipments/${id}/delivered`,
    assign: (id: string) => `${API_BASE_URL}/api/shipments/${id}/assign`,
    assignOwnRider: (id: string) => `${API_BASE_URL}/api/shipments/${id}/assign-own-rider`,
    scan: (id: string) => `${API_BASE_URL}/api/shipments/scan/${id}`,
    startTrip: (id: string) => `${API_BASE_URL}/api/shipments/${id}/start-trip`,
    location: (id: string) => `${API_BASE_URL}/api/shipments/${id}/location`,
    preparing: (id: string) => `${API_BASE_URL}/api/shipments/${id}/preparing`,
    ready: (id: string) => `${API_BASE_URL}/api/shipments/${id}/ready`,
    arrivedAtStore: (id: string) => `${API_BASE_URL}/api/shipments/${id}/arrived-at-store`,
    cancel: (id: string) => `${API_BASE_URL}/api/shipments/${id}/cancel`,
  },
  branches: {
    riderCoverage: (companyId: number) => `${API_BASE_URL}/api/branches/company/${companyId}/rider-coverage`,
    enableOwnRidersForAll: (companyId: number) => `${API_BASE_URL}/api/branches/company/${companyId}/own-riders/enable-all`,
    base: `${API_BASE_URL}/api/branches`,
    byCompany: (companyId: number) => `${API_BASE_URL}/api/branches/company/${companyId}`,
    locations: (companyId: number) => `${API_BASE_URL}/api/branches/company/${companyId}/locations`,
    professionalLocations: (professionalId: number) => `${API_BASE_URL}/api/branches/professional/${professionalId}/locations`,
    main: (companyId: number) => `${API_BASE_URL}/api/branches/company/${companyId}/main`,
    detail: (id: string) => `${API_BASE_URL}/api/branches/${id}`,
  },
  liquidations: {
    base: `${API_BASE_URL}/api/liquidations`,
    detail: (id: string) => `${API_BASE_URL}/api/liquidations/${id}`,
  },
  reports: {
    merchantLiquidations: `${API_BASE_URL}/api/reports/merchant/liquidations`,
  },
  logistics: {
    dashboard: `${API_BASE_URL}/api/logistics/dashboard`,
    metrics: `${API_BASE_URL}/api/logistics/dashboard/metrics`,
    history: `${API_BASE_URL}/api/logistics/dashboard/history`,
    fleetTracking: `${API_BASE_URL}/api/logistics/dashboard/fleet-tracking`,
    employees: `${API_BASE_URL}/api/logistics/employees`,
    fleetVehicles: `${API_BASE_URL}/api/logistics/employees/fleet-vehicles`,
    fleetVehicle: (vehicleId: string) => `${API_BASE_URL}/api/logistics/employees/fleet-vehicles/${vehicleId}`,
    fleetVehicleDocuments: (vehicleId: string) => `${API_BASE_URL}/api/logistics/employees/fleet-vehicles/${vehicleId}/documents`,
    fleetVehicleDocumentUrl: (vehicleId: string, documentId: string) => `${API_BASE_URL}/api/logistics/employees/fleet-vehicles/${vehicleId}/documents/${documentId}/view-url`,
    fleetVehicleDocumentUploadUrl: (vehicleId: string) => `${API_BASE_URL}/api/logistics/employees/fleet-vehicles/${vehicleId}/documents/upload-url`,
    assignedVehicle: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/assigned-vehicle`,
    ownVehicle: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/own-vehicle`,
    employeeDetail: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}`,
    employeePassword: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/password`,
    vehicles: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/vehicles`,
    documents: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/documents`,
    documentUrl: (employeeId: string, documentId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/documents/${documentId}/view-url`,
    documentUploadUrl: (employeeId: string) => `${API_BASE_URL}/api/logistics/employees/${employeeId}/documents/upload-url`,
  },
  chats: {
    base: `${API_BASE_URL}/api/chats`,
    requests: `${API_BASE_URL}/api/chats/requests`,
    requestMessages: (requestId: string | number) =>
      `${API_BASE_URL}/api/chats/requests/${requestId}/messages`,
  },
  professionals: {
    list: `${API_BASE_URL}/api/professionals`,
    me: `${API_BASE_URL}/api/professionals/me`,
    ranking: `${API_BASE_URL}/api/professional-ranking`,
    categories: (professionalId: string) =>
      `${API_BASE_URL}/api/professional-details/${professionalId}/categories`,
    credentials: (professionalId: string) =>
      `${API_BASE_URL}/api/professional-details/${professionalId}/credentials`,
    detail: (id: string) => `${API_BASE_URL}/api/professionals/${id}`,
    incrementViews: (id: string) =>
      `${API_BASE_URL}/api/professionals/${id}/views`,
    cancelFreeSubscription: (id: string | number) =>
      `${API_BASE_URL}/api/professionals/${id}/cancel-free-subscription`,
  },
  availability: {
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional/availability/professional/${professionalId}`,
    bulk: `${API_BASE_URL}/api/professional/availability/bulk`,
    detail: (id: string | number) =>
      `${API_BASE_URL}/api/professional/availability/${id}`,
  },
  proposals: {
    base: `${API_BASE_URL}/api/professional-proposals`,
    sent: `${API_BASE_URL}/api/professional-proposals/sent`,
    received: `${API_BASE_URL}/api/professional-proposals/received`,
    detail: (id: string) => `${API_BASE_URL}/api/professional-proposals/${id}`,
    accept: (id: string) =>
      `${API_BASE_URL}/api/professional-proposals/${id}/accept`,
    count: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional-proposals/accepted/count/${professionalId}`,
  },
  companies: {
    base: `${API_BASE_URL}/api/companies`,
    detail: (id: string) => `${API_BASE_URL}/api/companies/${id}`,
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/companies/professional/${professionalId}`,
  },
  products: {
    list: `${API_BASE_URL}/api/products`,
    detail: (id: string) => `${API_BASE_URL}/api/products/${id}`,
    byName: (name: string) => `${API_BASE_URL}/api/products/name/${name}`,
    byCategory: (categoryId: number) =>
      `${API_BASE_URL}/api/products/category/${categoryId}`,
    byProfessional: (professionalId: number) =>
      `${API_BASE_URL}/api/products/professional/${professionalId}`,
    onlyProductsByProfessional: (professionalId: number) =>
      `${API_BASE_URL}/api/products/professional/${professionalId}/only-products`,
    updateProfessionalProduct: (professionalId: number, productId: string) =>
      `${API_BASE_URL}/api/products/professional/${professionalId}/product/${productId}`,
    updatePrices: `${API_BASE_URL}/api/products/update-prices`,
    massUpdatePrices: `${API_BASE_URL}/api/products/mass-update-prices`,
    assignProfessional: `${API_BASE_URL}/api/products/assign-professional`,
    unassignProfessional: (productId: string, professionalId: number) =>
      `${API_BASE_URL}/api/products/${productId}/professional/${professionalId}`,
    byEan: (ean: string) => `${API_BASE_URL}/api/products/ean/${ean}`,
    variants: (professionalProductId: string) =>
      `${API_BASE_URL}/api/products/variants/${professionalProductId}`,
    variantDetail: (id: string) =>
      `${API_BASE_URL}/api/products/variants/${id}`,
    freeShippingBulk: (professionalId: number) =>
      `${API_BASE_URL}/api/products/professional/${professionalId}/free-shipping-bulk`,
    shippingPolicy: (professionalId: number) =>
      `${API_BASE_URL}/api/products/professional/${professionalId}/shipping-policy`,
  },
  categoriesProducts: {
    list: `${API_BASE_URL}/api/categories/products`,
    detail: (id: number | string) =>
      `${API_BASE_URL}/api/categories/products/${id}`,
    subcategories: (categoryId?: number) =>
      `${API_BASE_URL}/api/categories/products/subcategories${
        categoryId !== undefined ? `?categoryId=${categoryId}` : ""
      }`,
    subcategoryDetail: (id: string) =>
      `${API_BASE_URL}/api/categories/products/subcategories/${id}`,
  },
  services: {
    list: `${API_BASE_URL}/api/services`,
    base: `${API_BASE_URL}/api/services`,
    detail: (id: string) => `${API_BASE_URL}/api/services/${id}`,
  },
  locations: {
    addresses: `${API_BASE_URL}/api/addresses`,
    provinces: `${API_BASE_URL}/api/provinces`,
    departments: (provinceId: string) =>
      `${API_BASE_URL}/api/province-departments/province/${provinceId}`,
  },
  communications: {
    base: `${API_BASE_URL}/api/communications`,
    userRequests: (userId: string) =>
      `${API_BASE_URL}/api/communications/requests/user/${userId}`,
    professionalRequests: (professionalId: string) =>
      `${API_BASE_URL}/api/communications/requests/professional/${professionalId}`,
  },
  notifications: {
    base: `${API_BASE_URL}/api/notifications`,
    stream: `${API_BASE_URL}/api/notifications/stream`,
  },
  payments: {
    mercadopagoWebhook: `${API_BASE_URL}/api/webhooks/mercadopago`,
  },
  multimedia: {
    uploadUrl: `${API_BASE_URL}/api/videos/upload-url`,
  },
  subscriptions: {
    getPrice: `${API_BASE_URL}/api/subscription-price`,
    byProfessional: (id: string | number) =>
      `${API_BASE_URL}/api/subscriptions/professional/${id}`,
  },
  reels: {
    base: `${API_BASE_URL}/api/professional-reels`,
    detail: (id: string | number) =>
      `${API_BASE_URL}/api/professional-reels/${id}`,
    stats: (id: string | number) =>
      `${API_BASE_URL}/api/professional-reels/${id}/stats`,
    professionalStats: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional-reels/professional/${professionalId}/stats`,
  },
  videos: {
    base: `${API_BASE_URL}/api/professional-videos`,
    detail: (id: string | number) =>
      `${API_BASE_URL}/api/professional-videos/${id}`,
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional-videos/professional/${professionalId}`,
    like: (id: string | number) =>
      `${API_BASE_URL}/api/professional-videos/${id}/like`,
    view: (id: string | number) =>
      `${API_BASE_URL}/api/professional-videos/${id}/view`,
  },
  professionalImages: {
    base: `${API_BASE_URL}/api/professional-images`,
    detail: (id: string | number) =>
      `${API_BASE_URL}/api/professional-images/${id}`,
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional-images/professional/${professionalId}`,
  },
  professionalPublications: {
    base: `${API_BASE_URL}/api/professional-publications`,
    uploadUrl: `${API_BASE_URL}/api/professional-publications/upload-url`,
  },
  bankPromotions: {
    base: `${API_BASE_URL}/api/bank-promotions`,
    my: `${API_BASE_URL}/api/bank-promotions/my-promotions`,
    detail: (id: string) => `${API_BASE_URL}/api/bank-promotions/${id}`,
  },
  banks: {
    base: `${API_BASE_URL}/api/banks`,
    detail: (id: number) => `${API_BASE_URL}/api/banks/${id}`,
  },
  professionalPromotions: {
    base: `${API_BASE_URL}/api/professional-promotions`,
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/professional-promotions/professional/${professionalId}`,
    detail: (id: string | number) =>
      `${API_BASE_URL}/api/professional-promotions/${id}`,
  },
  storage: {
    products: `${API_BASE_URL}/api/storage/products`,
    productComments: (productId: string) =>
      `${API_BASE_URL}/api/storage/products/${encodeURIComponent(productId)}/comments`,
    promotions: `${API_BASE_URL}/api/storage/promotions`,
    profile: `${API_BASE_URL}/api/storage/profile`,
    portfolio: `${API_BASE_URL}/api/storage/portfolio`,
    proposals: `${API_BASE_URL}/api/storage/proposals`,
    reviews: `${API_BASE_URL}/api/storage/reviews`,
    jobRequests: `${API_BASE_URL}/api/storage/job-requests`,
    chat: (fileName: string) =>
      `${API_BASE_URL}/api/storage/chat?fileName=${encodeURIComponent(fileName)}`,
    getSignedUrl: (path: string) =>
      `${API_BASE_URL}/api/storage/chat/view-url?path=${encodeURIComponent(path)}`,
    getProposalSignedUrl: (path: string) =>
      `${API_BASE_URL}/api/storage/proposals/view-url?path=${encodeURIComponent(path)}`,
  },
  profiles: {
    base: `${API_BASE_URL}/api/profiles`,
    detail: (id: string) => `${API_BASE_URL}/api/profiles/${id}`,
  },
  reviews: {
    base: `${API_BASE_URL}/api/reviews`,
    byProfessional: (professionalId: string | number) =>
      `${API_BASE_URL}/api/reviews/professional/${professionalId}`,
  },
  scoring: {
    professional: (id: string | number) => `${API_BASE_URL}/api/scoring/professionals/${id}`,
    professionalPublic: (id: string | number) => `${API_BASE_URL}/api/scoring/professionals/${id}/public`,
    rider: (id: string) => `${API_BASE_URL}/api/scoring/riders/${id}`,
    transport: (companyName: string) =>
      `${API_BASE_URL}/api/scoring/transport/${encodeURIComponent(companyName)}`,
  },
  arca: {
    verify: (
      cuit: string,
      companyName: string,
      professionalId: string | number,
    ) =>
      `${API_BASE_URL}/api/arca/verify/${cuit}/${encodeURIComponent(companyName)}/${professionalId}`,
    findByCompanyId: (companyId: number) =>
      `${API_BASE_URL}/api/arca/company/${companyId}`,
  },
  referrals: {
    base: `${API_BASE_URL}/api/referrals`,
    my: `${API_BASE_URL}/api/referrals/my`,
  },
  userDataBank: {
    base: `${API_BASE_URL}/api/user-data-bank`,
    my: `${API_BASE_URL}/api/user-data-bank/my`,
  },
  googleCalendar: {
    events: `${API_BASE_URL}/api/google-calendar/events`,
  },
  banners: {
    base: `${API_BASE_URL}/api/banners`,
  },
};
