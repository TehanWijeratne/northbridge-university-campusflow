export const ROLES = ['student', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const FACILITY_CATEGORIES = [
  'Library', 'Laboratory', 'Lecture Hall', 'Sports', 'Auditorium', 'Cafeteria', 'Meeting Room', 'Study Space',
] as const;

export const RESERVATION_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const DEPARTMENTS = [
  'Computer Science', 'Software Engineering', 'Business School', 'Engineering', 'Library Services',
  'Student Affairs', 'Estates & Facilities', 'Finance Office', 'Campus Security', 'Sports & Recreation',
] as const;

export const PAYMENT_TYPES = ['Tuition', 'Facility Booking', 'Library Fine', 'Accommodation', 'Exam Fee', 'Other'] as const;
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Overdue', 'Refunded'] as const;
export const PAYMENT_METHODS = ['Card', 'Bank Transfer', 'Cash', 'Scholarship'] as const;

export const COMPLAINT_TYPES = ['Maintenance', 'Complaint'] as const;
export const COMPLAINT_CATEGORIES = [
  'Electrical', 'Plumbing', 'IT & Network', 'Furniture', 'Cleaning', 'Safety', 'Noise', 'Academic', 'Other',
] as const;
export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'] as const;

export const NEWS_TYPES = ['News', 'Event'] as const;
export const NEWS_CATEGORIES = ['Campus', 'Academic', 'Sports', 'Clubs & Societies', 'Careers', 'Wellbeing'] as const;

export const VISITOR_STATUSES = ['Pending', 'Approved', 'Rejected', 'Checked In', 'Checked Out'] as const;
