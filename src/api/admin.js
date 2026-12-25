/** Every admin call the console makes, one function per endpoint. */
import { api, request } from './client.js';

const id = encodeURIComponent;

export const auth = {
  login: (identifier, password, remember) =>
    request('/auth/login', { method: 'POST', auth: false, body: { identifier, password, remember_me: remember } }),
  verify: (challenge, code) =>
    request('/auth/login/verify', { method: 'POST', auth: false, body: { challenge_token: challenge, code } }),
  resend: (challenge) => request('/auth/login/resend', { method: 'POST', auth: false, body: { challenge_token: challenge } }),
  logout: (refresh) => request('/auth/logout', { method: 'POST', body: { refresh_token: refresh } }),
  forgot: (identifier) => request('/auth/password/forgot', { method: 'POST', auth: false, body: { identifier } }),
  me: () => api.get('/me'),
};

export const overview = (days = 30) => api.get('/admin/overview', { days });

export const kyc = {
  list: (query) => api.get('/admin/kyc', query),
  get: (submission) => api.get(`/admin/kyc/${id(submission)}`),
  decide: (submission, approve, reason) =>
    api.post(`/admin/kyc/${id(submission)}/decision`, { approve, reason: reason || null }),
};

export const listings = {
  list: (query) => api.get('/admin/listings', query),
  get: (listing) => api.get(`/admin/listings/${id(listing)}`),
  reinstate: (listing) => api.post(`/admin/listings/${id(listing)}/reinstate`),
  decide: (listing, approve, reason) =>
    api.post(`/admin/listings/${id(listing)}/decision`, { approve, reason: reason || null }),
  suspend: (listing, reason) => api.post(`/admin/listings/${id(listing)}/suspend`, { reason }),
};

export const reports = {
  list: (query) => api.get('/admin/reports', query),
  resolve: (report, action) => api.post(`/admin/reports/${id(report)}/resolve`, { action }),
};

export const disputes = {
  list: (query) => api.get('/admin/disputes', query),
  get: (dispute) => api.get(`/disputes/${id(dispute)}`),
  reply: (dispute, body, internal) => api.post(`/disputes/${id(dispute)}/messages`, { body, internal }),
  resolve: (dispute, outcome, note) => api.post(`/admin/disputes/${id(dispute)}/resolve`, { outcome, note: note || null }),
};

export const sos = () => api.get('/admin/haulage/sos');

export const users = {
  list: (query) => api.get('/admin/users', query),
  get: (user) => api.get(`/admin/users/${id(user)}`),
  business: (user) => api.get(`/admin/users/${id(user)}/business`),
  setLogo: (user, file) => {
    const form = new FormData();
    form.append('file', file);
    return api.put(`/admin/users/${id(user)}/logo`, form);
  },
  removeLogo: (user) => api.del(`/admin/users/${id(user)}/logo`),
  suspend: (user, reason) => api.post(`/admin/users/${id(user)}/suspend`, { reason: reason || null }),
  reactivate: (user) => api.post(`/admin/users/${id(user)}/reactivate`, { reason: null }),
  makeStaff: (user, role) => api.post(`/admin/users/${id(user)}/staff-role/${id(role)}`),
  removeStaff: (user, role) => api.del(`/admin/users/${id(user)}/staff-role/${id(role)}`),
  remove: (user, reason) => api.post(`/admin/users/${id(user)}/remove`, { reason }),
  riskFlags: (days = 90) => api.get('/admin/risk-flags', { days }),
};

export const transactions = (query) => api.get('/admin/transactions', query);
export const transaction = (reference) => api.get(`/admin/transactions/${id(reference)}`);

export const finance = {
  commissions: () => api.get('/admin/finance/commissions'),
  setCommission: (category, body) => api.put(`/admin/finance/commissions/${id(category)}`, body),
  payoutSettings: () => api.get('/admin/finance/payout-settings'),
  setPayoutSettings: (body) => api.put('/admin/finance/payout-settings', body),
  payouts: (query) => api.get('/admin/finance/payouts', query),
  hold: (payout) => api.post(`/admin/finance/payouts/${id(payout)}/hold`),
  release: (payout) => api.post(`/admin/finance/payouts/${id(payout)}/release`),
  runEscrowRelease: () => api.post('/admin/finance/jobs/release-escrow'),
  runSchedulePayouts: () => api.post('/admin/finance/jobs/schedule-payouts'),
};

export const announcements = {
  list: (query) => api.get('/admin/announcements', query),
  create: (body) => api.post('/admin/announcements', body),
  cancel: (announcement) => api.del(`/admin/announcements/${id(announcement)}`),
};

export const audit = {
  list: (query) => api.get('/admin/audit', query),
  /** Downloads the filtered log as a CSV file (Super admin only). */
  async exportCsv(query) {
    const res = await request('/admin/audit/export', { query, raw: true });
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `autoscope-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  },
};
