import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES, COMPLAINT_TYPES, DEPARTMENTS,
  FACILITY_CATEGORIES, NEWS_CATEGORIES, NEWS_TYPES, PAYMENT_METHODS, PAYMENT_STATUSES, PAYMENT_TYPES, RESERVATION_STATUSES,
} from '../config/constants';
import { env } from '../config/env';
import { boolish, isoDate, objectId, optionalEmpty, phone, stringList, time } from './helpers';

// ---------- Auth ----------
const password = z
  .string()
  .min(8, { error: 'Password must be at least 8 characters' })
  .max(72, { error: 'Password is too long' })
  .regex(/[A-Za-z]/, { error: 'Password must contain a letter' })
  .regex(/\d/, { error: 'Password must contain a number' });

/** True when the address ends in one of the allowed domains (exact domain match, not a suffix trick). */
export function hasAllowedDomain(email: string, domains: string[]): boolean {
  const at = email.lastIndexOf('@');
  return at > 0 && domains.includes(email.slice(at + 1).toLowerCase());
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, { error: 'Enter your full name' }).max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Enter a valid email address' }))
    .refine((e) => hasAllowedDomain(e, env.studentEmailDomains), {
      error: () => `Use your university email (@${env.studentEmailDomains[0] ?? 'student.northbridge.edu'})`,
    }),
  password,
  studentId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^NBU\d{6}$/, { error: 'Student ID must look like NBU240123' }),
  phone: optionalEmpty(phone),
  faculty: optionalEmpty(z.string().trim().max(80)),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email address' })),
  password: z.string().min(1, { error: 'Enter your password' }),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: optionalEmpty(phone),
  faculty: optionalEmpty(z.string().trim().max(80)),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { error: 'Enter your current password' }),
  newPassword: password,
});

// ---------- Facilities ----------
const facilityBase = z.object({
  name: z.string().trim().min(2, { error: 'Facility name is required' }).max(100),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,12}$/, { error: 'Code: 2-12 letters, numbers or dashes' }),
  category: z.enum(FACILITY_CATEGORIES, { error: 'Choose a category' }),
  building: z.string().trim().min(2, { error: 'Building is required' }).max(100),
  location: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  capacity: z.coerce.number({ error: 'Capacity must be a number' }).int().min(1, { error: 'Capacity must be at least 1' }).max(5000),
  amenities: stringList.optional(),
  openingTime: time.optional(),
  closingTime: time.optional(),
  hourlyRate: z.coerce.number().min(0).max(10000).optional(),
  isAvailable: boolish.optional(),
});

const hoursValid = (d: { openingTime?: string; closingTime?: string }) =>
  !d.openingTime || !d.closingTime || d.openingTime < d.closingTime;
const hoursMsg = { error: 'Closing time must be after opening time', path: ['closingTime'] };

export const createFacilitySchema = facilityBase.refine(hoursValid, hoursMsg);
export const updateFacilitySchema = facilityBase.partial().refine(hoursValid, hoursMsg);

// ---------- Reservations ----------
export const createReservationSchema = z
  .object({
    facility: objectId,
    date: isoDate,
    startTime: time,
    endTime: time,
    purpose: z.string().trim().min(3, { error: 'Describe the purpose of your booking' }).max(300),
    attendees: z.coerce.number().int().min(1).max(5000).optional(),
  })
  .refine((d) => d.startTime < d.endTime, { error: 'End time must be after start time', path: ['endTime'] });

// Facility cannot be changed on an existing booking; time order is re-checked in the service.
export const updateReservationSchema = z.object({
  date: isoDate.optional(),
  startTime: time.optional(),
  endTime: time.optional(),
  purpose: z.string().trim().min(3).max(300).optional(),
  attendees: z.coerce.number().int().min(1).max(5000).optional(),
});

export const reviewReservationSchema = z.object({
  status: z.enum(['Approved', 'Rejected', 'Completed'] satisfies (typeof RESERVATION_STATUSES)[number][]),
  adminNote: z.string().trim().max(300).optional(),
});

// ---------- Staff ----------
const staffBase = z.object({
  staffId: z.string().trim().toUpperCase().regex(/^STF\d{4}$/, { error: 'Staff ID must look like STF0123' }),
  title: z.string().trim().max(20).optional(),
  firstName: z.string().trim().min(1, { error: 'First name is required' }).max(40),
  lastName: z.string().trim().min(1, { error: 'Last name is required' }).max(40),
  jobTitle: z.string().trim().min(2, { error: 'Job title is required' }).max(80),
  department: z.enum(DEPARTMENTS, { error: 'Choose a department' }),
  email: z.string().trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email address' })),
  phone: optionalEmpty(phone),
  office: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(1000).optional(),
  isActive: boolish.optional(),
});
export const createStaffSchema = staffBase;
export const updateStaffSchema = staffBase.partial();

// ---------- Payments ----------
const paymentBase = z.object({
  student: objectId,
  reservation: optionalEmpty(objectId),
  type: z.enum(PAYMENT_TYPES, { error: 'Choose a payment type' }),
  description: z.string().trim().min(3, { error: 'Description is required' }).max(300),
  amount: z.coerce.number({ error: 'Amount must be a number' }).min(0).max(1_000_000),
  dueDate: isoDate,
  status: z.enum(PAYMENT_STATUSES).optional(),
  method: optionalEmpty(z.enum(PAYMENT_METHODS)),
  notes: z.string().trim().max(300).optional(),
});
export const createPaymentSchema = paymentBase;
export const updatePaymentSchema = paymentBase.partial();
export const payNowSchema = z.object({ method: z.enum(['Card', 'Bank Transfer']) });

// ---------- Complaints ----------
export const createComplaintSchema = z.object({
  type: z.enum(COMPLAINT_TYPES, { error: 'Choose maintenance or complaint' }),
  category: z.enum(COMPLAINT_CATEGORIES, { error: 'Choose a category' }),
  title: z.string().trim().min(4, { error: 'Title must be at least 4 characters' }).max(120),
  description: z.string().trim().min(10, { error: 'Please describe the issue (10+ characters)' }).max(2000),
  location: z.string().trim().max(120).optional(),
  facility: optionalEmpty(objectId),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
});

export const updateComplaintSchema = z.object({
  title: z.string().trim().min(4).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  location: z.string().trim().max(120).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
});

export const manageComplaintSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  assignedTo: z.union([objectId, z.literal(''), z.null()]).optional(),
  adminResponse: z.string().trim().max(1000).optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
});

// ---------- Visitors ----------
const visitorBase = z.object({
  visitorName: z.string().trim().min(2, { error: "Enter the visitor's full name" }).max(80),
  phone,
  email: optionalEmpty(z.string().trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email address' }))),
  idNumber: z.string().trim().max(30).optional(),
  purpose: z.string().trim().min(3, { error: 'State the purpose of the visit' }).max(300),
  hostType: z.enum(['Self', 'Staff', 'Department']),
  hostStaff: optionalEmpty(objectId),
  hostDepartment: optionalEmpty(z.enum(DEPARTMENTS)),
  visitDate: isoDate,
  expectedArrival: time,
  vehicleNumber: z.string().trim().max(15).optional(),
});

const hostValid = (d: { hostType?: string; hostStaff?: string; hostDepartment?: string }) =>
  (d.hostType !== 'Staff' || !!d.hostStaff) && (d.hostType !== 'Department' || !!d.hostDepartment);

export const createVisitorSchema = visitorBase.refine(hostValid, {
  error: 'Select the staff member or department being visited',
  path: ['hostType'],
});
export const updateVisitorSchema = visitorBase.partial();

export const reviewVisitorSchema = z.object({
  status: z.enum(['Approved', 'Rejected']),
  adminNote: z.string().trim().max(300).optional(),
});

// ---------- News & Events ----------
const newsBase = z.object({
  type: z.enum(NEWS_TYPES, { error: 'Choose News or Event' }),
  title: z.string().trim().min(3, { error: 'Title is required' }).max(120),
  summary: z.string().trim().min(10, { error: 'Write a short summary (10+ characters)' }).max(280),
  content: z.string().trim().max(5000).optional(),
  category: z.enum(NEWS_CATEGORIES, { error: 'Choose a category' }).optional(),
  eventDate: optionalEmpty(isoDate),
  startTime: optionalEmpty(time),
  endTime: optionalEmpty(time),
  location: z.string().trim().max(120).optional(),
  isPublished: boolish.optional(),
});

const newsTimesValid = (d: { startTime?: string; endTime?: string }) => !d.startTime || !d.endTime || d.startTime < d.endTime;
const newsTimesMsg = { error: 'End time must be after start time', path: ['endTime'] };

export const createNewsSchema = newsBase.refine(newsTimesValid, newsTimesMsg);
export const updateNewsSchema = newsBase.partial().refine(newsTimesValid, newsTimesMsg);
