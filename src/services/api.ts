import axios from 'axios';
import {
  ApiResponse,
  Category,
  IndianState,
  City,
  User,
  Requirement,
  Quotation,
  Job,
  ProfessionalPlan,
  CreditBatch,
  CreditLedgerItem,
  DetailedCreditWallet,
  BoostPackage,
  ChatThread,
  Message,
  CallRequest,
  CallSession,
  Dispute,
  ProfessionalTransaction,
  NotificationListResponse,
  ProfileStrengthResult,
  TrustScoreResult,
  PublicProfessionalProfile,
  Employee,
  FeaturedStatus,
} from '../types';

const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const API_BASE_URL = import.meta.env.VITE_API_URL || (isLocal ? 'http://localhost:5000/api/v1' : 'https://api.vaziro.in/api/v1');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('vaziro_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
      error.message = 'The server is taking longer than expected to respond. It may be starting up or updating. Please try again in a few seconds.';
    }
    if (error.response?.status === 401) {
      const code = error.response?.data?.error?.code;
      const message = error.response?.data?.error?.message || '';
      const requestUrl = error.config?.url || '';
      const isCredentialAttempt = /\/auth\/(login|register|google\/exchange|send-otp|resend-otp|verify-otp|complete-signup|forgot-password|verify-reset-code|reset-password|send-email-otp|verify-email-otp|check-mobile)/.test(requestUrl);
      if (
        !isCredentialAttempt &&
        (code === 'TOKEN_EXPIRED_OR_INVALID' ||
          code === 'AUTH_REQUIRED' ||
          message.toLowerCase().includes('expired'))
      ) {
        localStorage.removeItem('vaziro_token');
        localStorage.removeItem('vaziro_user');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('vaziro:auth_expired', { detail: { code, message } }));
        }
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  // Auth
  googleExchange: (code: string) =>
    apiClient.post<ApiResponse<{ accessToken: string; user: User }>>('/auth/google/exchange', { code }),
  login: (identifier: string, password: string) =>
    apiClient.post<ApiResponse<{ accessToken: string; user: User }>>('/auth/login', { identifier, password }),

  register: (payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
    role: 'CUSTOMER' | 'PROFESSIONAL';
    verificationChannel?: 'EMAIL' | 'MOBILE' | 'PHONE';
    otpCode?: string;
    signupToken?: string;
    consent?: { service: boolean; marketing: boolean; version: string; source: string };
  }) =>
    apiClient.post<ApiResponse<{ accessToken: string; refreshToken?: string; user: User }>>('/auth/register', payload),

  getConsents: () => apiClient.get<ApiResponse<any>>('/auth/consents'),
  recordConsent: (payload: {
    purpose: 'service' | 'marketing' | 'public_profile' | 'booking';
    granted: boolean;
    version: string;
    source: string;
    entityId?: string;
  }) => apiClient.post<ApiResponse<any>>('/auth/consents', payload),

  sendEmailOtp: (email: string, purpose: string = 'signup', name?: string) =>
    apiClient.post<ApiResponse<{ email: string; cooldownSeconds: number; devOtp?: string }>>('/auth/send-email-otp', { email, purpose, name }),

  verifyEmailOtp: (email: string, otp: string, purpose: string = 'signup') =>
    apiClient.post<ApiResponse<{ verified: boolean; email: string }>>('/auth/verify-email-otp', { email, otp, purpose }),

  profileSendEmailOtp: (email?: string) =>
    apiClient.post<ApiResponse<{ email: string; cooldownSeconds: number; devOtp?: string }>>('/auth/profile/send-email-otp', { email }),

  profileVerifyEmailOtp: (otp: string, email?: string) =>
    apiClient.post<ApiResponse<{ user: User }>>('/auth/profile/verify-email-otp', { otp, email }),

  profileSendMobileOtp: (mobile?: string) =>
    apiClient.post<ApiResponse<{ mobile: string; cooldownSeconds: number; devOtp?: string }>>('/auth/profile/send-mobile-otp', { mobile }),

  profileVerifyMobileOtp: (otp: string, mobile?: string) =>
    apiClient.post<ApiResponse<{ user: User }>>('/auth/profile/verify-mobile-otp', { otp, mobile }),

  loginWithPassword: (identifier: string, password: string) =>
    apiClient.post<ApiResponse<{ accessToken: string; user: User }>>('/auth/login', { identifier, password }),

  checkMobile: (mobile: string) =>
    apiClient.post<ApiResponse<{ exists: boolean; mobile: string; isPhoneVerified?: boolean; isEmailVerified?: boolean; message: string }>>('/auth/check-mobile', { mobile }),

  sendOtp: (mobile: string, purpose: string = 'login', widgetDispatched?: boolean) =>
    apiClient.post<ApiResponse<{ mobile: string; cooldownSeconds: number; devOtp?: string }>>('/auth/send-otp', { mobile, purpose, widgetDispatched }),

  resendOtp: (mobile: string, purpose: string = 'login', widgetDispatched?: boolean) =>
    apiClient.post<ApiResponse<{ mobile: string; cooldownSeconds: number; devOtp?: string }>>('/auth/resend-otp', { mobile, purpose, widgetDispatched }),

  requestOtp: (phone: string) =>
    apiClient.post<ApiResponse<{ phone: string; cooldownSeconds: number; devOtp?: string }>>('/auth/otp/request', { phone }),

  verifyOtp: (payload: {
    phone?: string;
    mobile?: string;
    otp?: string;
    role?: 'CUSTOMER' | 'PROFESSIONAL';
    firstName?: string;
    lastName?: string;
    purpose?: string;
    msg91Verified?: boolean;
    msg91Token?: string;
  }) =>
    apiClient.post<ApiResponse<{ accessToken?: string; refreshToken?: string; isNewUser: boolean; signupToken?: string; user?: User }>>('/auth/verify-otp', payload),

  completeSignup: (payload: {
    mobile?: string;
    signupToken?: string;
    role: 'CUSTOMER' | 'PROFESSIONAL';
    name: string;
    email: string;
    city?: string;
    businessName?: string;
    category?: string;
    consent?: { service: boolean; marketing: boolean; version: string; source: string };
    experience?: number | string;
  }) =>
    apiClient.post<ApiResponse<{ accessToken: string; refreshToken?: string; isNewUser: boolean; user: User }>>('/auth/complete-signup', payload),

  getMe: () => apiClient.get<ApiResponse<{ user: User }>>('/auth/me'),

  updateProfile: (data: any) =>
    apiClient.put<ApiResponse<{ user: User }>>('/auth/profile', data),

  changePassword: (data: { currentPassword?: string; newPassword: string }) =>
    apiClient.put<ApiResponse<{ success: boolean; message: string }>>('/auth/password', data),

  forgotPassword: (identifier: string) =>
    apiClient.post<ApiResponse<{ success: boolean; message: string }>>('/auth/forgot-password', { identifier }),

  verifyResetCode: (identifier: string, code: string) =>
    apiClient.post<ApiResponse<{ resetToken: string }>>('/auth/verify-reset-code', { identifier, code }),

  resetPassword: (payload: { identifier: string; code?: string; resetToken?: string; newPassword: string }) =>
    apiClient.post<ApiResponse<{ success: boolean; message: string }>>('/auth/reset-password', payload),

  logout: () => apiClient.post<ApiResponse<{ success: boolean; message: string }>>('/auth/logout'),

  // Notifications & Alerts
  getNotifications: (params?: { limit?: number; offset?: number; unreadOnly?: boolean }) =>
    apiClient.get<ApiResponse<NotificationListResponse>>('/notifications', { params }),

  markNotificationRead: (id: string) =>
    apiClient.patch<ApiResponse<{ id: string; isRead: boolean; unreadCount: number }>>(`/notifications/${encodeURIComponent(id)}/read`),

  markAllNotificationsRead: () =>
    apiClient.patch<ApiResponse<{ count: number; unreadCount: number }>>('/notifications/read-all'),

  // Categories & Locations
  getCategories: () => apiClient.get<ApiResponse<Category[]>>('/categories'),
  getStates: () => apiClient.get<ApiResponse<IndianState[]>>('/locations/states'),
  getCities: (params?: any) => apiClient.get<ApiResponse<City[]>>('/locations/cities', { params }),
  getCitiesByState: (stateId: string) => apiClient.get<ApiResponse<City[]>>(`/locations/cities/${encodeURIComponent(stateId)}`),

  // Requirements
  createRequirement: (data: any) => apiClient.post<ApiResponse<Requirement>>('/requirements', data),
  getRequirements: (params?: any) => apiClient.get<ApiResponse<Requirement[]>>('/requirements', { params }),
  getMyRequirements: () => apiClient.get<ApiResponse<Requirement[]>>('/requirements/my'),
  getRequirementById: (id: string) => apiClient.get<ApiResponse<Requirement>>(`/requirements/${encodeURIComponent(id)}`),
  updateRequirementStatus: (id: string, status: string) => apiClient.patch<ApiResponse<any>>(`/requirements/${encodeURIComponent(id)}/status`, { status }),
  deleteRequirement: (id: string) => apiClient.delete<ApiResponse<any>>(`/requirements/${encodeURIComponent(id)}`),

  // Quotations & Applications
  submitQuotation: (data: any) => apiClient.post<ApiResponse<any>>('/quotations/apply', data),
  getQuotationsForRequirement: (requirementId: string) => apiClient.get<ApiResponse<Quotation[]>>(`/quotations/requirement/${encodeURIComponent(requirementId)}`),
  shortlistQuotation: (id: string) => apiClient.patch<ApiResponse<any>>(`/quotations/${encodeURIComponent(id)}/shortlist`),
  rejectQuotation: (id: string) => apiClient.patch<ApiResponse<any>>(`/quotations/${encodeURIComponent(id)}/reject`),
  getMyQuotations: () => apiClient.get<ApiResponse<Quotation[]>>('/quotations/my'),

  // Hiring & Jobs
  hireProfessional: (quotationId: string, usePaymentProtection: boolean) =>
    apiClient.post<ApiResponse<Job>>('/jobs/hire', { quotationId, usePaymentProtection }),
  getMyJobs: () => apiClient.get<ApiResponse<Job[]>>('/jobs'),
  getJobDetails: (id: string) => apiClient.get<ApiResponse<Job>>(`/jobs/${encodeURIComponent(id)}`),
  updateJobStatus: (id: string, newStatus: string, reason?: string) =>
    apiClient.patch<ApiResponse<Job>>(`/jobs/${encodeURIComponent(id)}/status`, { newStatus, reason }),
  updateJobWorkStatus: (jobId: string, workStatus: string, notes?: string) =>
    apiClient.patch<ApiResponse<Job>>(`/jobs/${encodeURIComponent(jobId)}/work-status`, { workStatus, notes }),
  confirmJobCompletion: (jobId: string) =>
    apiClient.post<ApiResponse<Job>>(`/jobs/${encodeURIComponent(jobId)}/confirm-completion`),
  raiseJobDispute: (jobId: string, reason: string, description: string) =>
    apiClient.post<ApiResponse<Job>>(`/jobs/${encodeURIComponent(jobId)}/dispute`, { reason, description }),

  // Credits & Wallet
  getCreditWallet: () => apiClient.get<ApiResponse<DetailedCreditWallet>>('/credits/wallet'),
  getCreditBatches: () => apiClient.get<ApiResponse<CreditBatch[]>>('/credits/batches'),
  getCreditLedger: () => apiClient.get<ApiResponse<CreditLedgerItem[]>>('/credits/ledger'),
  getProfessionalTransactions: (params?: { type?: string; limit?: number; offset?: number }) =>
    apiClient.get<ApiResponse<{ transactions: ProfessionalTransaction[]; total: number }>>('/credits/transactions', { params }),
  getCreditPlans: () => apiClient.get<ApiResponse<ProfessionalPlan[]>>('/credits/plans'),
  calculateCreditFee: (budgetMin: number, budgetMax?: number) =>
    apiClient.post<ApiResponse<{ creditsRequired: number; nominalCostInr: number }>>('/credits/calculate-fee', { budgetMin, budgetMax }),
  createCreditOrder: (planId: string, idempotencyKey?: string) =>
    apiClient.post<ApiResponse<any>>('/credits/create-order', { planId }, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  verifyCreditPayment: (data: { orderId: string; paymentId: string; signature: string; planId: string }) =>
    apiClient.post<ApiResponse<any>>('/credits/verify-payment', data),

  // Customer Boost
  getBoostPackages: () => apiClient.get<ApiResponse<BoostPackage[]>>('/boost/packages'),
  createBoostOrder: (requirementId: string, packageId: string, idempotencyKey?: string) =>
    apiClient.post<ApiResponse<any>>('/boost/create-order', { requirementId, packageId }, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  verifyBoostPayment: (data: { orderId: string; paymentId: string; signature: string; requirementId: string; packageId: string }) =>
    apiClient.post<ApiResponse<any>>('/boost/verify-payment', data),
  getRequirementBoost: (requirementId: string) =>
    apiClient.get<ApiResponse<any>>(`/boost/requirement/${encodeURIComponent(requirementId)}`),

  // Chat, Messaging & Call Requests
  getConversations: (params?: { status?: string; search?: string }) =>
    apiClient.get<ApiResponse<ChatThread[]>>('/conversations', { params }),
  createConversation: (data: { jobId?: string; requirementId?: string; otherUserId?: string; professionalProfileId?: string }) =>
    apiClient.post<ApiResponse<ChatThread>>('/conversations', data),
  getConversation: (id: string) =>
    apiClient.get<ApiResponse<ChatThread>>(`/conversations/${encodeURIComponent(id)}`),
  getConversationMessages: (id: string, params?: { limit?: number; beforeId?: string }) =>
    apiClient.get<ApiResponse<Message[]>>(`/conversations/${encodeURIComponent(id)}/messages`, { params }),
  sendConversationMessage: (id: string, data: { content?: string; body?: string; messageType?: string; attachmentUrl?: string; fileName?: string; fileType?: string; fileSize?: number }) =>
    apiClient.post<ApiResponse<Message>>(`/conversations/${encodeURIComponent(id)}/messages`, data),
  markConversationRead: (id: string) =>
    apiClient.post<ApiResponse<any>>(`/conversations/${encodeURIComponent(id)}/read`),
  archiveConversation: (id: string, isArchived: boolean) =>
    apiClient.post<ApiResponse<any>>(`/conversations/${encodeURIComponent(id)}/archive`, { isArchived }),
  uploadConversationAttachment: (id: string, data: { fileName: string; base64Data: string }) =>
    apiClient.post<ApiResponse<{ fileUrl: string; fileSize: number; fileType: string }>>(`/conversations/${encodeURIComponent(id)}/attachments`, data, { timeout: 60000 }),

  // Call Requests
  createCallRequest: (conversationId: string, data: { requestedDate: string; requestedStartTime: string; requestedEndTime?: string; message?: string }) =>
    apiClient.post<ApiResponse<CallRequest>>(`/conversations/${encodeURIComponent(conversationId)}/call-requests`, data),
  getCallRequests: (conversationId: string) =>
    apiClient.get<ApiResponse<CallRequest[]>>(`/conversations/${encodeURIComponent(conversationId)}/call-requests`),
  acceptCallRequest: (id: string) =>
    apiClient.post<ApiResponse<{ callRequest: CallRequest; session: CallSession }>>(`/call-requests/${encodeURIComponent(id)}/accept`),
  declineCallRequest: (id: string, reason?: string) =>
    apiClient.post<ApiResponse<CallRequest>>(`/call-requests/${encodeURIComponent(id)}/decline`, { reason }),
  cancelCallRequest: (id: string) =>
    apiClient.post<ApiResponse<CallRequest>>(`/call-requests/${encodeURIComponent(id)}/cancel`),

  // Moderation & Safety
  reportConversation: (id: string, data: { reportedUserId: string; messageId?: string; reason: string; description?: string }) =>
    apiClient.post<ApiResponse<any>>(`/conversations/${encodeURIComponent(id)}/report`, data),
  blockConversationUser: (id: string, data: { blockedUserId: string; reason?: string }) =>
    apiClient.post<ApiResponse<any>>(`/conversations/${encodeURIComponent(id)}/block`, data),
  unblockConversationUser: (id: string, data: { blockedUserId: string }) =>
    apiClient.post<ApiResponse<any>>(`/conversations/${encodeURIComponent(id)}/unblock`, data),

  // Backward-Compatible Chat & Calling Aliases
  getChatThreads: () => apiClient.get<ApiResponse<ChatThread[]>>('/conversations'),
  getChatMessages: (threadId: string) => apiClient.get<ApiResponse<Message[]>>(`/conversations/${encodeURIComponent(threadId)}/messages`),
  sendMessage: (threadId: string, content: string) => apiClient.post<ApiResponse<Message>>(`/conversations/${encodeURIComponent(threadId)}/messages`, { content }),
  initiateMaskedCall: (jobId: string) => apiClient.post<ApiResponse<any>>('/calls/initiate', { jobId }),

  // Payments & Payouts
  getPaymentConfig: () => apiClient.get<ApiResponse<{ keyId: string; currency: string }>>('/payments/config'),
  // Amount is calculated by the server from the job; the client never sends one.
  createPaymentOrder: (jobId: string, paymentMethod?: string, idempotencyKey?: string) =>
    apiClient.post<ApiResponse<any>>('/payments/create-order', { jobId, paymentMethod }, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  verifyJobPayment: (data: { orderId: string; paymentId: string; signature: string; jobId: string; internalPaymentId?: string }) =>
    apiClient.post<ApiResponse<any>>('/payments/verify-payment', data),
  releasePayment: (jobId: string) => apiClient.post<ApiResponse<any>>(`/payments/${encodeURIComponent(jobId)}/release`),
  getInvoice: (jobId: string) => apiClient.get<ApiResponse<any>>(`/payments/invoice/${encodeURIComponent(jobId)}`),
  getPaymentTransactions: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    apiClient.get<ApiResponse<{ payments: any[]; pagination: any }>>('/payments/transactions', { params }),

  // Professional Profiles & Verification
  getMyProfessionalProfile: () => apiClient.get<ApiResponse<any>>('/professionals/me'),
  getProfessionalMe: () => apiClient.get<ApiResponse<any>>('/professionals/me'),
  updateProfessionalProfile: (data: any) => apiClient.put<ApiResponse<any>>('/professionals/me', data),
  getProfileStrength: () => apiClient.get<ApiResponse<ProfileStrengthResult>>('/professionals/profile/strength'),
  getTrustScore: () => apiClient.get<ApiResponse<TrustScoreResult>>('/professionals/profile/trust-score'),
  getProfilePreview: () => apiClient.get<ApiResponse<PublicProfessionalProfile>>('/professionals/profile/preview'),
  getFeaturedStatus: () => apiClient.get<ApiResponse<FeaturedStatus>>('/professionals/featured/status'),
  buyFeatured: (days: number) =>
    apiClient.post<ApiResponse<FeaturedStatus & { balance?: number }>>('/professionals/featured/buy', { days }),
  uploadAvatar: (avatarUrl: string) => apiClient.post<ApiResponse<{ avatarUrl: string }>>('/professionals/avatar', { avatarUrl }),
  getVerificationStatus: () => apiClient.get<ApiResponse<any>>('/professionals/verification/status'),
  startVerification: () =>
    apiClient.post<ApiResponse<{ authUrl: string; state: string; requestId: string; provider: string }>>('/professionals/verification/start'),
  completeVerification: (code: string, state: string) =>
    apiClient.post<ApiResponse<any>>('/professionals/verification/callback', { code, state }),
  retryVerification: () =>
    apiClient.post<ApiResponse<{ authUrl: string; state: string; requestId: string; provider: string }>>('/professionals/verification/retry'),
  verifyDigiLocker: (aadhaarReference?: string) =>
    apiClient.post<ApiResponse<any>>('/professionals/verify/digilocker', { aadhaarReference, consentGiven: true }),
  initiateApiSetuVerification: () =>
    apiClient.post<ApiResponse<{ authUrl: string; state: string; requestId: string; provider: string }>>('/professionals/verification/start'),
  completeApiSetuVerification: (code: string, state: string) =>
    apiClient.post<ApiResponse<any>>('/professionals/verification/callback', { code, state }),
  getProfessionals: (params?: {
    q?: string;
    category?: string;
    subcategory?: string;
    city?: string;
    verifiedOnly?: boolean;
    featured?: boolean;
    minRate?: number;
    maxRate?: number;
    minExperience?: number;
    sortBy?: string;
    page?: number;
    limit?: number;
  }) =>
    apiClient.get<
      ApiResponse<{
        professionals: PublicProfessionalProfile[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>
    >('/professionals', { params }),
  getPublicProfessionalProfile: (idOrSlug: string) => apiClient.get<ApiResponse<PublicProfessionalProfile>>(`/professionals/${encodeURIComponent(idOrSlug)}`),

  // Disputes & Reviews
  raiseDispute: (data: { jobId: string; reason: string; description: string; evidenceUrls?: string[] }) =>
    apiClient.post<ApiResponse<Dispute>>('/disputes', data),
  getDispute: (id: string) => apiClient.get<ApiResponse<Dispute>>(`/disputes/${encodeURIComponent(id)}`),
  resolveDispute: (id: string, outcome: string, refundAmountInr?: number, notes?: string) =>
    apiClient.post<ApiResponse<any>>(`/disputes/${encodeURIComponent(id)}/resolve`, { outcome, refundAmountInr, notes }),
  createReview: (data: { jobId: string; rating: number; comment?: string; tags?: string[] }) =>
    apiClient.post<ApiResponse<any>>('/reviews', data),
  getProfessionalReviews: (profId: string) => apiClient.get<ApiResponse<any[]>>(`/reviews/professional/${encodeURIComponent(profId)}`),

  // Admin Console & Full Web App Control
  getAdminMetrics: () => apiClient.get<ApiResponse<any>>('/admin/metrics'),

  // Staff & Employee Governance (SUPPORT, FINANCE, VERIFICATION_ADMIN, ADMIN, SUPER_ADMIN)
  getAdminEmployees: () => apiClient.get<ApiResponse<Employee[]>>('/admin/employees'),
  createAdminEmployee: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: string;
    password: string;
  }) => apiClient.post<ApiResponse<Employee>>('/admin/employees', data),
  updateAdminEmployee: (
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      role?: string;
      status?: string;
    }
  ) => apiClient.put<ApiResponse<Employee>>(`/admin/employees/${encodeURIComponent(id)}`, data),
  updateAdminEmployeeStatus: (id: string, status: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/employees/${encodeURIComponent(id)}/status`, { status }),
  resetAdminEmployeePassword: (id: string, data: { newPassword: string }) =>
    apiClient.post<ApiResponse<any>>(`/admin/employees/${encodeURIComponent(id)}/reset-password`, data),
  deleteAdminEmployee: (id: string) =>
    apiClient.delete<ApiResponse<any>>(`/admin/employees/${encodeURIComponent(id)}`),

  getAdminUsers: () => apiClient.get<ApiResponse<any[]>>('/admin/users'),
  getAdminUserActivity: (id: string) => apiClient.get<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}/activity`),
  getAdminCategories: () => apiClient.get<ApiResponse<Category[]>>('/admin/categories'),
  deleteAdminCategory: (id: string) => apiClient.delete<ApiResponse<any>>(`/admin/categories/${encodeURIComponent(id)}`),
  updateAdminUser: (id: string, data: any) => apiClient.put<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}`, data),
  deleteAdminUser: (id: string) => apiClient.delete<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}`),
  updateUserStatus: (id: string, status: string) => apiClient.patch<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}/status`, { status }),
  bulkAdminUsersAction: (data: { userIds: string[]; action: 'DELETE' | 'STATUS_UPDATE' | 'VERIFY'; status?: string }) =>
    apiClient.post<ApiResponse<{ affectedCount: number }>>('/admin/users/bulk-action', data),
  adjustAdminUserCredits: (id: string, data: { amount: number; mode: 'ADD' | 'DEDUCT' | 'SET'; notes?: string }) =>
    apiClient.post<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}/credits`, data),
  resetAdminUserPassword: (id: string, data: { newPassword: string }) =>
    apiClient.post<ApiResponse<any>>(`/admin/users/${encodeURIComponent(id)}/reset-password`, data),
  getAdminRequirements: () => apiClient.get<ApiResponse<any[]>>('/admin/requirements'),
  updateAdminRequirementStatus: (id: string, status: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/requirements/${encodeURIComponent(id)}/status`, { status }),
  bulkAdminRequirementsAction: (data: { requirementIds: string[]; action: 'DELETE' | 'STATUS_UPDATE'; status?: string }) =>
    apiClient.post<ApiResponse<{ affectedCount: number }>>('/admin/requirements/bulk-action', data),
  getAdminJobs: () => apiClient.get<ApiResponse<any[]>>('/admin/jobs'),
  updateAdminJobStatus: (id: string, status: string, reason?: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/jobs/${encodeURIComponent(id)}/status`, { status, reason }),
  bulkAdminJobsAction: (data: { jobIds: string[]; action: 'DELETE' | 'STATUS_UPDATE'; status?: string }) =>
    apiClient.post<ApiResponse<{ affectedCount: number }>>('/admin/jobs/bulk-action', data),
  getAdminVerifications: (params?: { status?: string; search?: string }) =>
    apiClient.get<ApiResponse<any[]>>('/admin/verifications', { params }),
  getAdminVerificationById: (id: string) => apiClient.get<ApiResponse<any>>(`/admin/verifications/${encodeURIComponent(id)}`),
  markAdminVerificationReview: (id: string, reviewReason: string) =>
    apiClient.post<ApiResponse<any>>(`/admin/verifications/${encodeURIComponent(id)}/review`, { reviewReason }),
  adminVerificationOverride: (id: string, action: 'APPROVE' | 'REJECT', reason: string) =>
    apiClient.post<ApiResponse<any>>(`/admin/verifications/${encodeURIComponent(id)}/override`, { action, reason }),
  reviewVerification: (id: string, status: string, rejectionReason?: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/verifications/${encodeURIComponent(id)}`, { status, rejectionReason }),
  bulkAdminVerificationsAction: (data: { verificationIds: string[]; action: 'APPROVE' | 'REJECT' | 'RESET' | 'DELETE'; rejectionReason?: string }) =>
    apiClient.post<ApiResponse<{ affectedCount: number }>>('/admin/verifications/bulk-action', data),
  getAdminSettings: () => apiClient.get<ApiResponse<any[]>>('/admin/settings'),
  updateAdminSetting: (key: string, value: any) => apiClient.put<ApiResponse<any>>('/admin/settings', { key, value }),
  getAdminLocations: () => apiClient.get<ApiResponse<any[]>>('/admin/locations'),
  toggleAdminLocation: (type: string, id: string, isActive: boolean) =>
    apiClient.patch<ApiResponse<any>>('/admin/locations/toggle', { type, id, isActive }),

  // Admin Plans & Boost Governance
  getAdminPlans: () => apiClient.get<ApiResponse<ProfessionalPlan[]>>('/admin/plans'),
  createAdminPlan: (data: any) => apiClient.post<ApiResponse<ProfessionalPlan>>('/admin/plans', data),
  updateAdminPlan: (id: string, data: any) => apiClient.put<ApiResponse<ProfessionalPlan>>(`/admin/plans/${encodeURIComponent(id)}`, data),
  getAdminBoostPackages: () => apiClient.get<ApiResponse<BoostPackage[]>>('/admin/boost-packages'),
  createAdminBoostPackage: (data: any) => apiClient.post<ApiResponse<BoostPackage>>('/admin/boost-packages', data),
  updateAdminBoostPackage: (id: string, data: any) => apiClient.put<ApiResponse<BoostPackage>>(`/admin/boost-packages/${encodeURIComponent(id)}`, data),
  getAdminCreditBatches: () => apiClient.get<ApiResponse<CreditBatch[]>>('/admin/credits/batches'),
  getAdminCreditLedger: () => apiClient.get<ApiResponse<CreditLedgerItem[]>>('/admin/credits/ledger'),
  triggerBatchExpiry: () => apiClient.post<ApiResponse<any>>('/admin/credits/process-expired'),
  createAdminCategory: (data: any) => apiClient.post<ApiResponse<Category>>('/admin/categories', data),
  updateAdminCategory: (id: string, data: any) => apiClient.put<ApiResponse<Category>>(`/admin/categories/${encodeURIComponent(id)}`, data),
  createAdminSubcategory: (data: any) => apiClient.post<ApiResponse<any>>('/admin/subcategories', data),
  updateAdminSubcategory: (id: string, data: any) => apiClient.put<ApiResponse<any>>(`/admin/subcategories/${encodeURIComponent(id)}`, data),
  deleteAdminSubcategory: (id: string) => apiClient.delete<ApiResponse<any>>(`/admin/subcategories/${encodeURIComponent(id)}`),
  getAdminReports: (params?: any) => apiClient.get<ApiResponse<any>>('/admin/reports', { params }),
  getAdminReportById: (id: string) => apiClient.get<ApiResponse<any>>(`/admin/reports/${encodeURIComponent(id)}`),
  resolveAdminReport: (id: string, data: { status: string; adminNotes?: string }) =>
    apiClient.post<ApiResponse<any>>(`/admin/reports/${encodeURIComponent(id)}/resolve`, data),
  bulkAdminReportsAction: (data: { reportIds: string[]; action: 'RESOLVE' | 'DISMISS' | 'DELETE'; adminNotes?: string }) =>
    apiClient.post<ApiResponse<{ affectedCount: number }>>('/admin/reports/bulk-action', data),

  // Owner Control: featured professionals
  getAdminFeaturedProfessionals: () => apiClient.get<ApiResponse<any>>('/admin/featured-professionals'),
  updateAdminFeaturedProfessional: (
    id: string,
    data: { featured: boolean; days?: number; order?: number }
  ) => apiClient.put<ApiResponse<any>>(`/admin/featured-professionals/${encodeURIComponent(id)}`, data),

  // Owner Control: website CMS, quotes, refunds, audit log, cities
  getSiteContent: () => apiClient.get<ApiResponse<any>>('/site-content'),
  getAdminSiteContent: () => apiClient.get<ApiResponse<any>>('/admin/site-content'),
  updateAdminSiteContent: (data: any) => apiClient.put<ApiResponse<any>>('/admin/site-content', data),
  getAdminQuotes: (params?: any) => apiClient.get<ApiResponse<any>>('/admin/quotes', { params }),
  updateAdminQuoteStatus: (id: string, status: string, notes?: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/quotes/${encodeURIComponent(id)}/status`, { status, notes }),
  getAdminPayments: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    apiClient.get<ApiResponse<any>>('/admin/payments', { params }),
  getAdminRefunds: (params?: any) => apiClient.get<ApiResponse<any>>('/admin/refunds', { params }),
  // Default initiates a REAL Razorpay refund; recordOnly only bookkeeps a
  // refund already processed outside Vaziro.
  createAdminRefundRecord: (
    paymentId: string,
    data: { amount: number; reason?: string; recordOnly?: boolean; idempotencyKey?: string }
  ) => apiClient.post<ApiResponse<any>>(`/admin/payments/${encodeURIComponent(paymentId)}/refunds`, data),
  reconcileAdminPayment: (paymentId: string) =>
    apiClient.post<ApiResponse<any>>(`/admin/payments/${encodeURIComponent(paymentId)}/reconcile`, {}),
  reconcileAdminRefund: (refundId: string) =>
    apiClient.post<ApiResponse<any>>(`/admin/refunds/${encodeURIComponent(refundId)}/reconcile`, {}),
  updateAdminRefundStatus: (id: string, status: string, notes?: string, providerRefundId?: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/refunds/${encodeURIComponent(id)}/status`, {
      status,
      ...(notes ? { reason: notes } : {}),
      ...(providerRefundId ? { providerRefundId } : {}),
    }),
  getAdminDisputes: (params?: { status?: string; page?: number; limit?: number }) =>
    apiClient.get<ApiResponse<any>>('/admin/disputes', { params }),
  getAdminDispute: (id: string) => apiClient.get<ApiResponse<any>>(`/admin/disputes/${encodeURIComponent(id)}`),
  updateAdminDisputeStatus: (id: string, status: string, reason?: string) =>
    apiClient.patch<ApiResponse<any>>(`/admin/disputes/${encodeURIComponent(id)}/status`, { status, reason }),
  resolveAdminDispute: (id: string, data: { outcome: string; refundAmount?: number; notes?: string }) =>
    apiClient.post<ApiResponse<any>>(`/admin/disputes/${encodeURIComponent(id)}/resolve`, data),
  getAdminAuditLogs: (params?: any) => apiClient.get<ApiResponse<any>>('/admin/audit-logs', { params }),
  createAdminCity: (data: any) => apiClient.post<ApiResponse<any>>('/admin/cities', data),
  updateAdminCity: (id: string, data: any) =>
    apiClient.put<ApiResponse<any>>(`/admin/cities/${encodeURIComponent(id)}`, data),
  deleteAdminCity: (id: string) => apiClient.delete<ApiResponse<any>>(`/admin/cities/${encodeURIComponent(id)}`),
  createAdminState: (data: any) => apiClient.post<ApiResponse<any>>('/admin/locations/states', data),
  createAdminArea: (data: any) => apiClient.post<ApiResponse<any>>('/admin/areas', data),
  updateAdminArea: (id: string, data: any) => apiClient.put<ApiResponse<any>>(`/admin/areas/${encodeURIComponent(id)}`, data),
  deleteAdminArea: (id: string) => apiClient.delete<ApiResponse<any>>(`/admin/areas/${encodeURIComponent(id)}`),

  // Isha AI Assistant Endpoints
  aiChat: (message: string, history?: any[]) =>
    apiClient.post<ApiResponse<{ reply: string; isAccountSpecific?: boolean; source?: string; suggestHandover?: boolean }>>('/ai/chat', { message, history }),
  requestSupportCallback: (data: { phone?: string; name?: string; email?: string; notes?: string; transcript?: string }) =>
    apiClient.post<ApiResponse<{ message: string; phone?: string; name?: string; status: string }>>('/ai/request-callback', data),
  aiExtractRequirement: (text: string) =>
    apiClient.post<ApiResponse<{ category?: string; service?: string; location?: string; urgency?: string; requirements?: string[]; isAIExtracted: boolean }>>('/ai/extract-requirement', { text }),
  aiPolishRequirement: (data: { categoryName?: string; rawDescription: string; city?: string }) =>
    apiClient.post<ApiResponse<{ title: string; description: string; suggestedBudgetMin: number; suggestedBudgetMax: number; timelineDays: number; isAIPolished: boolean }>>('/ai/polish-requirement', data),
  aiMatchRationale: (data: { requirement: any; professional: any; quotation?: any }) =>
    apiClient.post<ApiResponse<{ score: number; ratingGrade: string; reasons: string[]; isAIMatch: boolean }>>('/ai/match-rationale', data),
};
