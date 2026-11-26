export type Role = 'student' | 'admin';

export interface FileRef {
  url: string;
  publicId: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  studentId?: string;
  phone?: string;
  faculty?: string;
  avatar?: FileRef;
  isActive: boolean;
  createdAt: string;
}

export interface Facility {
  _id: string;
  name: string;
  code: string;
  category: string;
  building: string;
  location: string;
  description: string;
  capacity: number;
  amenities: string[];
  openingTime: string;
  closingTime: string;
  hourlyRate: number;
  isAvailable: boolean;
  image?: FileRef;
}

export type ReservationStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Completed';

export interface Reservation {
  _id: string;
  reference: string;
  user: Pick<User, '_id' | 'name' | 'email' | 'studentId'>;
  facility: Pick<Facility, '_id' | 'name' | 'code' | 'building' | 'location' | 'category' | 'image' | 'hourlyRate' | 'capacity'>;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  attendees: number;
  status: ReservationStatus;
  adminNote: string;
  payment?: { _id: string; reference: string; amount: number; status: PaymentStatus; currency: string } | null;
  createdAt: string;
}

export interface Availability {
  date: string;
  openingTime: string;
  closingTime: string;
  isAvailable: boolean;
  booked: { _id: string; startTime: string; endTime: string; status: string }[];
}

export interface Staff {
  _id: string;
  staffId: string;
  title: string;
  firstName: string;
  lastName: string;
  fullName: string;
  jobTitle: string;
  department: string;
  email: string;
  phone: string;
  office: string;
  bio: string;
  photo?: FileRef;
  isActive: boolean;
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Overdue' | 'Refunded';

export interface Payment {
  _id: string;
  reference: string;
  student: Pick<User, '_id' | 'name' | 'email' | 'studentId'>;
  reservation?: { _id: string; reference: string; date: string; startTime: string; endTime: string } | null;
  type: string;
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  paidAt?: string;
  status: PaymentStatus;
  method?: string;
  notes: string;
}

export interface PaymentSummary {
  currency: string;
  paid: { total: number; count: number };
  pending: { total: number; count: number };
  overdue: { total: number; count: number };
  refunded: { total: number; count: number };
  outstanding: number;
  collectedByType: { type: string; total: number; count: number }[];
}

export type ComplaintStatus = 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved' | 'Rejected';

export interface Complaint {
  _id: string;
  ticketNo: string;
  user: Pick<User, '_id' | 'name' | 'email' | 'studentId'>;
  type: 'Maintenance' | 'Complaint';
  category: string;
  title: string;
  description: string;
  location: string;
  priority: 'Low' | 'Medium' | 'High';
  attachments: FileRef[];
  status: ComplaintStatus;
  assignedTo?: Pick<Staff, '_id' | 'title' | 'firstName' | 'lastName' | 'jobTitle' | 'department' | 'photo' | 'email' | 'phone'> | null;
  adminResponse: string;
  history: { status: ComplaintStatus; note: string; at: string; changedBy?: { name: string; role: Role } }[];
  createdAt: string;
  resolvedAt?: string;
}

export type VisitorStatus = 'Pending' | 'Approved' | 'Rejected' | 'Checked In' | 'Checked Out';

export interface Visitor {
  _id: string;
  passCode: string;
  registeredBy: Pick<User, '_id' | 'name' | 'email' | 'studentId' | 'role'>;
  visitorName: string;
  phone: string;
  email: string;
  idNumber: string;
  purpose: string;
  hostType: 'Self' | 'Staff' | 'Department';
  hostStaff?: Pick<Staff, '_id' | 'title' | 'firstName' | 'lastName' | 'jobTitle' | 'department' | 'office'> | null;
  hostDepartment: string;
  visitDate: string;
  expectedArrival: string;
  vehicleNumber: string;
  status: VisitorStatus;
  adminNote: string;
  checkInAt?: string;
  checkOutAt?: string;
  createdAt: string;
}

export interface AdminDashboard {
  counts: {
    students: number; staff: number; facilities: number; availableFacilities: number;
    pendingReservations: number; todaysReservations: number; openComplaints: number; highPriority: number;
    visitorsToday: number; visitorsOnCampus: number; pendingVisitors: number;
  };
  payments: { collected: number; outstanding: number; overdue: number; currency: string };
  reservationsNext7Days: { date: string; count: number }[];
  recentReservations: Reservation[];
  recentComplaints: Complaint[];
}

export interface StudentDashboard {
  upcomingReservations: Reservation[];
  counts: { pendingReservations: number; openRequests: number; upcomingVisitors: number; totalBookings: number };
  paymentsDue: { total: number; count: number; currency: string };
  featuredFacilities: Facility[];
}

// Option lists mirror backend/src/config/constants.ts
export const FACILITY_CATEGORIES = ['Library', 'Laboratory', 'Lecture Hall', 'Sports', 'Auditorium', 'Cafeteria', 'Meeting Room', 'Study Space'];
export const DEPARTMENTS = [
  'Computer Science', 'Software Engineering', 'Business School', 'Engineering', 'Library Services',
  'Student Affairs', 'Estates & Facilities', 'Finance Office', 'Campus Security', 'Sports & Recreation',
];
export const PAYMENT_TYPES = ['Tuition', 'Facility Booking', 'Library Fine', 'Accommodation', 'Exam Fee', 'Other'];
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Overdue', 'Refunded'];
export const PAYMENT_METHODS = ['Card', 'Bank Transfer', 'Cash', 'Scholarship'];
// Module 7 - News & Events
export type NewsType = 'News' | 'Event';
export interface NewsItem {
  _id: string;
  type: NewsType;
  title: string;
  summary: string;
  content: string;
  category: string;
  image?: FileRef;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  isPublished: boolean;
  createdBy?: { _id: string; name: string };
  createdAt: string;
}
export const NEWS_CATEGORIES = ['Campus', 'Academic', 'Sports', 'Clubs & Societies', 'Careers', 'Wellbeing'];

export const COMPLAINT_CATEGORIES = ['Electrical', 'Plumbing', 'IT & Network', 'Furniture', 'Cleaning', 'Safety', 'Noise', 'Academic', 'Other'];
export const COMPLAINT_STATUSES: ComplaintStatus[] = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
export const FACULTIES = ['Faculty of Computing', 'Business School', 'Faculty of Engineering', 'Faculty of Humanities & Sciences'];
