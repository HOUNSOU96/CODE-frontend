import api from "@/utils/axios";

const BASE = "/api/boutique";

export const boutiqueApi = {
  walletStatus: () => api.get(`${BASE}/wallet/status`),
  setWalletPin: (pin: string, confirmation: string) =>
    api.post(`${BASE}/wallet/set-pin`, { pin, confirmation }),
  consultWallet: (pin: string) =>
    api.post(`${BASE}/wallet/consult`, { pin }),
  personalCard: () => api.get(`${BASE}/personal-card`),
  requestPersonalCard: () => api.post(`${BASE}/personal-card/request`),
  transactions: () => api.get(`${BASE}/transactions`),
  rechargeRequests: () => api.get(`${BASE}/recharges/my-requests`),
  requestRecharge: (data: {
    requested_amount: number;
    payment_method: string;
    payment_reference?: string;
    notes?: string;
  }) => api.post(`${BASE}/recharges/request`, data),

  professions: () => api.get(`${BASE}/businesses/professions`),
  professionFamilies: () =>
    api.get(`${BASE}/businesses/profession-families`),

  // Administration du catalogue officiel des métiers et de ses familles.
  adminProfessionFamilies: () =>
    api.get(`${BASE}/businesses/admin/profession-families`),

  adminCreateProfessionFamily: (data: {
    name: string;
    description?: string;
    sort_order?: number;
  }) =>
    api.post(`${BASE}/businesses/admin/profession-families`, data),

  adminUpdateProfessionFamily: (
    familyId: number,
    data: {
      name?: string;
      description?: string;
      sort_order?: number;
      is_active?: boolean;
    }
  ) =>
    api.patch(
      `${BASE}/businesses/admin/profession-families/${familyId}`,
      data
    ),

  adminProfessions: () =>
    api.get(`${BASE}/businesses/admin/professions`),

  adminCreateProfession: (data: {
    name: string;
    description?: string;
    family_id: number;
  }) =>
    api.post(`${BASE}/businesses/admin/professions`, data),

  adminUpdateProfession: (
    professionId: number,
    data: {
      name?: string;
      description?: string;
      family_id?: number;
      is_active?: boolean;
    }
  ) =>
    api.patch(
      `${BASE}/businesses/admin/professions/${professionId}`,
      data
    ),
  businesses: (profession?: string, city?: string) =>
    api.get(`${BASE}/businesses`, { params: { profession, city } }),
  business: (slug: string) =>
    api.get(`${BASE}/businesses/slug/${encodeURIComponent(slug)}`),
  myBusinesses: () => api.get(`${BASE}/businesses/mine`),
  createBusiness: (data: FormData) =>
    api.post(`${BASE}/businesses`, data),
  requestBusinessCard: (id: number) =>
    api.post(`${BASE}/businesses/${id}/card/request`),
  businessCard: (id: number) =>
    api.get(`${BASE}/businesses/${id}/card`),

  products: (businessId: number) =>
    api.get(`/api/boutique/products/business/${businessId}`),
  myProducts: (businessId: number) =>
    api.get(`/api/boutique/products/mine/${businessId}`),
  createProduct: (businessId: number, data: FormData) =>
    api.post(`/api/boutique/products/business/${businessId}`, data),

  // Administration Boutique CODE
  adminPersonalCards: () => api.get(`${BASE}/admin/personal-cards/pending`),
  adminApprovePersonalCard: (id: number) =>
    api.post(`${BASE}/admin/personal-cards/${id}/approve`),
  adminRejectPersonalCard: (id: number, reason: string) =>
    api.post(`${BASE}/admin/personal-cards/${id}/reject`, { reason }),

  adminRecharges: () => api.get(`${BASE}/admin/recharges/pending`),
  adminApproveRecharge: (id: number, data: Record<string, unknown>) =>
    api.post(`${BASE}/admin/recharges/${id}/approve`, data),
  adminRejectRecharge: (id: number, reason: string) =>
    api.post(`${BASE}/admin/recharges/${id}/reject`, { reason }),

  adminBusinesses: () => api.get(`/api/boutique/businesses/admin/pending`),
  adminApproveBusiness: (id: number) =>
    api.post(`/api/boutique/businesses/admin/${id}/approve`),
  adminRejectBusiness: (id: number, reason: string) =>
    api.post(`/api/boutique/businesses/admin/${id}/reject`, { reason }),

  adminBusinessCards: () =>
    api.get(`/api/boutique/businesses/admin/cards/pending`),
  adminApproveBusinessCard: (id: number) =>
    api.post(`/api/boutique/businesses/admin/cards/${id}/approve`),
  adminRejectBusinessCard: (id: number) =>
    api.post(`/api/boutique/businesses/admin/cards/${id}/reject`),

  adminProducts: () => api.get(`/api/boutique/products/admin/pending`),
  adminApproveProduct: (id: number, data: Record<string, unknown>) =>
    api.post(`/api/boutique/products/admin/${id}/approve`, data),
  adminRejectProduct: (id: number, reason: string) =>
    api.post(`/api/boutique/products/admin/${id}/reject`, { reason }),

  adminCustomerCards: () =>
    api.get(`/api/boutique/customer-cards/admin/pending`),
  adminApproveCustomerCard: (id: number) =>
    api.post(`/api/boutique/customer-cards/admin/${id}/approve`),
  adminRejectCustomerCard: (id: number) =>
    api.post(`/api/boutique/customer-cards/admin/${id}/reject`),

  customerCards: () => api.get(`/api/boutique/customer-cards/mine`),
  requestCustomerCard: (businessId: number) =>
    api.post(`/api/boutique/customer-cards/request/${businessId}`),

  // Mise en relation payante : indépendante de la carte personnelle/client.
  connectionPrice: () =>
    api.get(`${BASE}/mise-en-relation/tarif`),
  requestContact: (businessId: number, payer: "client" | "business") =>
    api.post(`${BASE}/mise-en-relation/entreprise/${businessId}/demander`, { payer }),
  myContactRequests: () =>
    api.get(`${BASE}/mise-en-relation/mes-demandes`),
  businessContactRequests: (businessId: number) =>
    api.get(`${BASE}/mise-en-relation/entreprise/${businessId}/demandes`),
  decideContactRequest: (requestId: number, decision: "approve" | "reject") =>
    api.post(`${BASE}/mise-en-relation/demande/${requestId}/decision`, { decision }),
  contactDetails: (requestId: number) =>
    api.get(`${BASE}/mise-en-relation/demande/${requestId}/coordonnees`),
  setBusinessFeeCoverage: (businessId: number, enabled: boolean) =>
    api.put(`${BASE}/mise-en-relation/entreprise/${businessId}/prise-en-charge`, { enabled }),

  // CODE Communication : conversations issues des mises en relation payées.
  communicationOpen: (requestId: number) =>
    api.post(`/api/communication/conversations/${requestId}`),
  communicationConversations: () =>
    api.get(`/api/communication/conversations`),
  communicationMessages: (conversationId: number) =>
    api.get(`/api/communication/conversations/${conversationId}/messages`),
  communicationSendMessage: (conversationId: number, content: string) =>
    api.post(`/api/communication/conversations/${conversationId}/messages`, { content }),

  // Musique d'ambiance des entreprises : catalogue, playlist et historique.
  musicPrice: () =>
    api.get(`${BASE}/musique/tarif`),
  musicVideos: () =>
    api.get(`${BASE}/musique/videos`),
  musicPlaylist: (businessId: number) =>
    api.get(`${BASE}/musique/entreprises/${businessId}/playlist`),
  musicCurrentSelection: (businessId: number) =>
    api.get(`${BASE}/musique/entreprises/${businessId}/selection`),
  musicHistory: (businessId: number) =>
    api.get(`${BASE}/musique/entreprises/${businessId}/historique`),

  // Activation payante d'un titre pour une entreprise.
  musicSelectVideo: (
    businessId: number,
    videoId: number,
    idempotencyKey: string
  ) =>
    api.post(`${BASE}/musique/entreprises/${businessId}/selection`, {
      video_id: videoId,
      idempotency_key: idempotencyKey,
    }),

  // Administration du catalogue musical.
  adminMusicVideos: () =>
    api.get(`${BASE}/musique/admin/videos`),
  adminCreateMusicVideo: (data: {
    title: string;
    description?: string;
    youtube_video_id: string;
    sort_order?: number;
    is_active?: boolean;
  }) =>
    api.post(`${BASE}/musique/admin/videos`, data),
  adminUpdateMusicVideo: (
    videoId: number,
    data: {
      title: string;
      description?: string;
      youtube_video_id: string;
      sort_order?: number;
      is_active?: boolean;
    }
  ) =>
    api.put(`${BASE}/musique/admin/videos/${videoId}`, data),
  adminDeactivateMusicVideo: (videoId: number) =>
    api.delete(`${BASE}/musique/admin/videos/${videoId}`),
  adminSetMusicPrice: (amount: number) =>
    api.put(`${BASE}/musique/admin/tarif`, { amount }),
  adminDefaultMusic: () =>
    api.get(`${BASE}/musique/admin/musique-gratuite`),
  adminSetDefaultMusic: (videoId: number) =>
    api.put(`${BASE}/musique/admin/musique-gratuite`, {
      video_id: videoId,
    }),
};

export default boutiqueApi;
