/**
 * One function per backend endpoint, grouped by module. Screens never call axios directly.
 */
import { api, buildFormData, multipartConfig, request, type LocalImage } from './client';
import type {
  AdminDashboard, Availability, Complaint, Facility, NewsItem, NewsType, Payment, PaymentSummary, Reservation, Staff,
  StudentDashboard, User, Visitor,
} from './types';

type Params = Record<string, string | number | boolean | undefined>;
const clean = (p: Params = {}) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''));

// ---------- Auth ----------
export interface AuthResult { token: string; user: User }

export const authApi = {
  login: (email: string, password: string) => request<AuthResult>(api.post('/auth/login', { email, password })),
  register: (body: { name: string; email: string; password: string; studentId: string; phone?: string; faculty?: string }) =>
    request<AuthResult>(api.post('/auth/register', body)),
  me: () => request<User>(api.get('/auth/me')),
  logout: () => request<null>(api.post('/auth/logout')),
  updateProfile: async (fields: { name?: string; phone?: string; faculty?: string }, avatar?: LocalImage | null) =>
    request<User>(api.patch('/auth/me', await buildFormData(fields, { avatar }), multipartConfig)),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<AuthResult>(api.patch('/auth/password', { currentPassword, newPassword })),
};

// ---------- Module 1: Facilities ----------
export type FacilityInput = Omit<Facility, '_id' | 'image'>;

export const facilityApi = {
  list: (p?: { search?: string; category?: string; available?: boolean }) => request<Facility[]>(api.get('/facilities', { params: clean(p) })),
  get: (id: string) => request<Facility>(api.get(`/facilities/${id}`)),
  availability: (id: string, date: string) => request<Availability>(api.get(`/facilities/${id}/availability`, { params: { date } })),
  create: async (data: Partial<FacilityInput>, image?: LocalImage | null) =>
    request<Facility>(api.post('/facilities', await buildFormData(data, { image }), multipartConfig)),
  update: async (id: string, data: Partial<FacilityInput>, image?: LocalImage | null) =>
    request<Facility>(api.put(`/facilities/${id}`, await buildFormData(data, { image }), multipartConfig)),
  remove: (id: string) => request<null>(api.delete(`/facilities/${id}`)),
};

// ---------- Module 2: Reservations ----------
export interface ReservationInput { facility: string; date: string; startTime: string; endTime: string; purpose: string; attendees?: number }

export const reservationApi = {
  list: (p?: { status?: string; scope?: 'upcoming' | 'past'; date?: string; facility?: string }) =>
    request<Reservation[]>(api.get('/reservations', { params: clean(p) })),
  get: (id: string) => request<Reservation>(api.get(`/reservations/${id}`)),
  create: (body: ReservationInput) => request<Reservation>(api.post('/reservations', body)),
  update: (id: string, body: Partial<ReservationInput>) => request<Reservation>(api.put(`/reservations/${id}`, body)),
  review: (id: string, status: 'Approved' | 'Rejected' | 'Completed', adminNote?: string) =>
    request<Reservation>(api.patch(`/reservations/${id}/status`, { status, adminNote })),
  cancel: (id: string) => request<Reservation>(api.patch(`/reservations/${id}/cancel`)),
  remove: (id: string) => request<null>(api.delete(`/reservations/${id}`)),
};

// ---------- Module 3: Staff ----------
export type StaffInput = Omit<Staff, '_id' | 'photo' | 'fullName'>;

export const staffApi = {
  list: (p?: { search?: string; department?: string; active?: boolean }) => request<Staff[]>(api.get('/staff', { params: clean(p) })),
  departments: () => request<{ name: string; count: number }[]>(api.get('/staff/departments')),
  get: (id: string) => request<Staff>(api.get(`/staff/${id}`)),
  create: async (data: Partial<StaffInput>, photo?: LocalImage | null) =>
    request<Staff>(api.post('/staff', await buildFormData(data, { photo }), multipartConfig)),
  update: async (id: string, data: Partial<StaffInput>, photo?: LocalImage | null) =>
    request<Staff>(api.put(`/staff/${id}`, await buildFormData(data, { photo }), multipartConfig)),
  remove: (id: string) => request<null>(api.delete(`/staff/${id}`)),
};

// ---------- Module 4: Payments ----------
export interface PaymentInput { student: string; type: string; description: string; amount: number; dueDate: string; status?: string; method?: string; notes?: string }

export const paymentApi = {
  list: (p?: { status?: string; type?: string; search?: string; student?: string }) => request<Payment[]>(api.get('/payments', { params: clean(p) })),
  summary: () => request<PaymentSummary>(api.get('/payments/summary')),
  get: (id: string) => request<Payment>(api.get(`/payments/${id}`)),
  create: (body: PaymentInput) => request<Payment>(api.post('/payments', body)),
  update: (id: string, body: Partial<PaymentInput>) => request<Payment>(api.put(`/payments/${id}`, body)),
  remove: (id: string) => request<null>(api.delete(`/payments/${id}`)),
  pay: (id: string, method: 'Card' | 'Bank Transfer') => request<Payment>(api.post(`/payments/${id}/pay`, { method })),
};

// ---------- Module 5: Complaints ----------
export interface ComplaintInput { type: string; category: string; title: string; description: string; location?: string; priority?: string }

export const complaintApi = {
  list: (p?: { status?: string; type?: string; priority?: string; search?: string; open?: boolean }) =>
    request<Complaint[]>(api.get('/complaints', { params: clean(p) })),
  get: (id: string) => request<Complaint>(api.get(`/complaints/${id}`)),
  create: async (data: ComplaintInput, attachments: LocalImage[]) =>
    request<Complaint>(api.post('/complaints', await buildFormData({ ...data }, { attachments }), multipartConfig)),
  update: async (id: string, data: Partial<ComplaintInput>, attachments: LocalImage[] = []) =>
    request<Complaint>(api.put(`/complaints/${id}`, await buildFormData({ ...data }, { attachments }), multipartConfig)),
  manage: (id: string, body: { status?: string; assignedTo?: string | null; adminResponse?: string; priority?: string }) =>
    request<Complaint>(api.patch(`/complaints/${id}/manage`, body)),
  remove: (id: string) => request<null>(api.delete(`/complaints/${id}`)),
};

// ---------- Module 6: Visitors ----------
export interface VisitorInput {
  visitorName: string; phone: string; email?: string; idNumber?: string; purpose: string;
  hostType: 'Self' | 'Staff' | 'Department'; hostStaff?: string; hostDepartment?: string;
  visitDate: string; expectedArrival: string; vehicleNumber?: string;
}

export const visitorApi = {
  list: (p?: { status?: string; scope?: 'today' | 'upcoming'; search?: string; date?: string }) =>
    request<Visitor[]>(api.get('/visitors', { params: clean(p) })),
  get: (id: string) => request<Visitor>(api.get(`/visitors/${id}`)),
  byPass: (code: string) => request<Visitor>(api.get(`/visitors/pass/${encodeURIComponent(code)}`)),
  create: (body: VisitorInput) => request<Visitor>(api.post('/visitors', body)),
  update: (id: string, body: Partial<VisitorInput>) => request<Visitor>(api.put(`/visitors/${id}`, body)),
  review: (id: string, status: 'Approved' | 'Rejected', adminNote?: string) =>
    request<Visitor>(api.patch(`/visitors/${id}/review`, { status, adminNote })),
  checkIn: (id: string) => request<Visitor>(api.patch(`/visitors/${id}/check-in`)),
  checkOut: (id: string) => request<Visitor>(api.patch(`/visitors/${id}/check-out`)),
  remove: (id: string) => request<null>(api.delete(`/visitors/${id}`)),
};

// ---------- Module 7: News & Events ----------
export type NewsInput = Partial<Pick<NewsItem, 'type' | 'title' | 'summary' | 'content' | 'category' | 'eventDate' | 'startTime' | 'endTime' | 'location' | 'isPublished'>>;

export const newsApi = {
  list: (p?: { type?: NewsType; scope?: 'upcoming' | 'past'; search?: string; limit?: number }) =>
    request<NewsItem[]>(api.get('/news', { params: clean(p) })),
  get: (id: string) => request<NewsItem>(api.get(`/news/${id}`)),
  create: async (data: NewsInput, image?: LocalImage | null) =>
    request<NewsItem>(api.post('/news', await buildFormData(data, { image }), multipartConfig)),
  update: async (id: string, data: NewsInput, image?: LocalImage | null) =>
    request<NewsItem>(api.put(`/news/${id}`, await buildFormData(data, { image }), multipartConfig)),
  remove: (id: string) => request<null>(api.delete(`/news/${id}`)),
};

// ---------- Dashboards & users ----------
export const dashboardApi = {
  admin: () => request<AdminDashboard>(api.get('/dashboard/admin')),
  student: () => request<StudentDashboard>(api.get('/dashboard/student')),
};

export const userApi = {
  list: (p?: { role?: string; search?: string }) => request<User[]>(api.get('/users', { params: clean(p) })),
  setStatus: (id: string, isActive: boolean) => request<User>(api.patch(`/users/${id}/status`, { isActive })),
};
