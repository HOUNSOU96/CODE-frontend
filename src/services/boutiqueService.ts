import api from "@/utils/axios";

const BASE = "/api/boutique";

export const boutiqueApi = {
  wallet: () => api.get(`${BASE}/wallet`),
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
  businesses: (profession?: string, city?: string) =>
    api.get(`${BASE}/businesses`, { params: { profession, city } }),
  business: (slug: string) =>
    api.get(`${BASE}/businesses/slug/${encodeURIComponent(slug)}`),
  myBusinesses: () => api.get(`${BASE}/businesses/mine`),
  createBusiness: (data: Record<string, unknown>) =>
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
};

export default boutiqueApi;
