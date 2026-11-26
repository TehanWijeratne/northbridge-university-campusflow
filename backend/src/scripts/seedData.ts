/**
 * Fictional sample data for Northbridge University (Harbourside Campus).
 * All people, buildings and records here are invented for demonstration purposes.
 */
import { Complaint, Facility, News, Payment, Reservation, Staff, User, Visitor } from '../models';
import { makeCode, toMinutes, todayISO } from '../utils/codes';

const img = (id: string) => ({ url: `https://images.unsplash.com/photo-${id}?w=1600&q=85&auto=format&fit=crop`, publicId: `seed:${id}` });

function dayOffset(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayISO(d);
}

const FACILITIES = [
  { name: 'Aldridge Main Library', code: 'LIB-MAIN', category: 'Library', building: 'Aldridge Library', location: 'Ground – Level 4', capacity: 600, openingTime: '07:00', closingTime: '22:00', hourlyRate: 0, amenities: ['Wi-Fi', 'Silent zones', 'Printing', 'Group pods'], description: 'The heart of academic life at Northbridge. Four floors of collections, silent study areas, bookable group pods and the Special Collections reading room overlooking the harbour.', image: img('1521587760476-6c12a4b040da') },
  { name: 'Postgraduate Reading Room', code: 'LIB-PGR', category: 'Study Space', building: 'Aldridge Library', location: 'Level 4, East Wing', capacity: 40, openingTime: '08:00', closingTime: '21:00', hourlyRate: 0, amenities: ['Wi-Fi', 'Lockers', 'Power at every desk'], description: 'A quiet, wood-panelled reading room reserved for focused study, with lockers and power at every desk.', image: img('1507842217343-583bb7270b66') },
  { name: 'Kepler Computing Lab A', code: 'KEP-LAB-A', category: 'Laboratory', building: 'Kepler Science Centre', location: 'Level 2, Room 204', capacity: 48, openingTime: '08:00', closingTime: '20:00', hourlyRate: 0, amenities: ['48 workstations', 'Dual monitors', 'Projector', 'Linux & Windows'], description: 'High-performance workstations with dual monitors, used for software engineering labs, hackathons and coursework.', image: img('1531482615713-2afd69097998') },
  { name: 'Innovation Hub Studio', code: 'INV-HUB', category: 'Laboratory', building: 'Innovation Hub', location: 'Level 1', capacity: 30, openingTime: '09:00', closingTime: '21:00', hourlyRate: 15, amenities: ['Whiteboard walls', '3D printers', 'Large display', 'Wi-Fi'], description: 'A flexible start-up style studio for team projects, prototyping and student societies. Includes 3D printers and writable walls.', image: img('1519389950473-47ba0277781c') },
  { name: 'Whitmore Lecture Theatre 1', code: 'WHT-LT1', category: 'Lecture Hall', building: 'Whitmore Hall', location: 'Ground Floor', capacity: 220, openingTime: '08:00', closingTime: '19:00', hourlyRate: 0, amenities: ['Tiered seating', 'Lecture capture', 'Dual projectors', 'Hearing loop'], description: 'Northbridge’s largest tiered lecture theatre with lecture capture, dual projection and an induction hearing loop.', image: img('1524178232363-1fb2b075b655') },
  { name: 'Whitmore Seminar Room 2.14', code: 'WHT-214', category: 'Lecture Hall', building: 'Whitmore Hall', location: 'Level 2, Room 2.14', capacity: 35, openingTime: '08:00', closingTime: '19:00', hourlyRate: 0, amenities: ['Smart screen', 'Movable desks'], description: 'A bright seminar room with movable desks, ideal for tutorials, study groups and society meetings.', image: img('1571260899304-425eee4c7efc') },
  { name: 'Meridian Sports Complex', code: 'SPT-MAIN', category: 'Sports', building: 'Meridian Sports Complex', location: 'North Campus', capacity: 300, openingTime: '06:00', closingTime: '22:00', hourlyRate: 20, amenities: ['Basketball', 'Badminton', 'Changing rooms', 'Showers'], description: 'Multi-sport indoor arena hosting basketball, badminton and futsal, with spectator seating and changing facilities.', image: img('1546519638-68e109498ffc') },
  { name: 'Harbourside Outdoor Courts', code: 'SPT-OUT', category: 'Sports', building: 'Meridian Sports Complex', location: 'Harbourside Fields', capacity: 40, openingTime: '06:00', closingTime: '20:00', hourlyRate: 10, amenities: ['Floodlights', 'Equipment hire'], description: 'Floodlit outdoor courts beside the harbour, available for casual games and society training.', image: img('1517649763962-0c623066013b') },
  { name: 'Grantham Auditorium', code: 'GRT-AUD', category: 'Auditorium', building: 'Grantham Centre', location: 'Main Hall', capacity: 850, openingTime: '08:00', closingTime: '23:00', hourlyRate: 120, amenities: ['Stage lighting', 'PA system', 'Green room', 'Live streaming'], description: 'Northbridge’s flagship venue for graduations, conferences, concerts and guest lectures, with professional sound and lighting.', image: img('1505373877841-8d25f7d46678') },
  { name: 'The Commons Café', code: 'CMN-CAFE', category: 'Cafeteria', building: 'The Commons', location: 'Ground Floor', capacity: 180, openingTime: '07:30', closingTime: '20:00', hourlyRate: 0, amenities: ['Hot food', 'Vegan options', 'Outdoor terrace'], description: 'The main student café serving hot meals, coffee and vegan options, with a sunny terrace facing the quad. Bookable for society socials.', image: img('1554118811-1e0d58224f24') },
  { name: 'Senate Meeting Room', code: 'ADM-SEN', category: 'Meeting Room', building: 'Administration Building', location: 'Level 3', capacity: 16, openingTime: '08:30', closingTime: '18:00', hourlyRate: 0, amenities: ['Video conferencing', 'Boardroom table', 'Whiteboard'], description: 'A boardroom with video conferencing, available to student representatives and society committees.', image: img('1497366216548-37526070297c'), isAvailable: true },
  { name: 'Kepler Chemistry Lab', code: 'KEP-CHEM', category: 'Laboratory', building: 'Kepler Science Centre', location: 'Level 1, Room 112', capacity: 24, openingTime: '09:00', closingTime: '17:00', hourlyRate: 0, amenities: ['Fume cupboards', 'Safety showers'], description: 'Teaching laboratory for practical chemistry classes. Currently closed for refurbishment of the ventilation system.', image: img('1580582932707-520aed937b7b'), isAvailable: false },
] as const;

const STAFF = [
  ['STF0101', 'Prof.', 'Eleanor', 'Whitcombe', 'Dean, Faculty of Computing', 'Computer Science', 'Kepler 3.01', 'Leads the Faculty of Computing and researches distributed systems.'],
  ['STF0102', 'Dr.', 'Rahul', 'Menon', 'Senior Lecturer in Software Engineering', 'Software Engineering', 'Kepler 2.18', 'Teaches mobile and web technologies; supervises final-year projects.'],
  ['STF0103', 'Dr.', 'Amara', 'Okafor', 'Lecturer in Human-Computer Interaction', 'Software Engineering', 'Kepler 2.20', 'Specialises in accessible interface design.'],
  ['STF0104', 'Mr.', 'Daniel', 'Hartley', 'Lab Technician', 'Computer Science', 'Kepler 2.04', 'Looks after the Kepler computing labs and lab equipment.'],
  ['STF0105', 'Prof.', 'Margaret', 'Lindqvist', 'Head of Business School', 'Business School', 'Whitmore 4.02', ''],
  ['STF0106', 'Dr.', 'Samuel', 'Adeyemi', 'Lecturer in Finance', 'Business School', 'Whitmore 4.11', ''],
  ['STF0107', 'Dr.', 'Priya', 'Raman', 'Senior Lecturer in Civil Engineering', 'Engineering', 'Faraday 1.09', ''],
  ['STF0108', 'Ms.', 'Hannah', 'Brooks', 'Head Librarian', 'Library Services', 'Aldridge G.02', 'Manages library collections, study spaces and research support.'],
  ['STF0109', 'Mr.', 'Owen', 'Pritchard', 'Student Experience Officer', 'Student Affairs', 'The Commons 1.05', 'First point of contact for student welfare and societies.'],
  ['STF0110', 'Ms.', 'Leila', 'Haddad', 'Accommodation & Wellbeing Advisor', 'Student Affairs', 'The Commons 1.07', ''],
  ['STF0111', 'Mr.', 'Marcus', 'Bell', 'Estates Manager', 'Estates & Facilities', 'Estates Yard', 'Oversees maintenance, cleaning and building operations.'],
  ['STF0112', 'Mr.', 'Tomasz', 'Nowak', 'Electrician', 'Estates & Facilities', 'Estates Yard', ''],
  ['STF0113', 'Mr.', 'Kwame', 'Mensah', 'Plumbing Technician', 'Estates & Facilities', 'Estates Yard', ''],
  ['STF0114', 'Ms.', 'Grace', 'Fernando', 'IT Service Desk Lead', 'Estates & Facilities', 'Kepler G.10', 'Runs the IT service desk, Wi-Fi and campus network support.'],
  ['STF0115', 'Ms.', 'Rebecca', 'Shaw', 'Finance Officer (Student Fees)', 'Finance Office', 'Administration 2.03', ''],
  ['STF0116', 'Mr.', 'Victor', 'Alvarez', 'Head of Campus Security', 'Campus Security', 'Main Gate Lodge', 'Manages campus security and the visitor desk.'],
  ['STF0117', 'Ms.', 'Chloe', 'Dunmore', 'Sports Centre Manager', 'Sports & Recreation', 'Meridian 0.01', ''],
] as const;

const STUDENTS = [
  { name: 'Peter Jackson', email: 'peter.jackson@student.northbridge.edu', studentId: 'NBU240101', faculty: 'Faculty of Computing', phone: '+1 555 010 2231' },
  { name: 'Aisha Rahman', email: 'aisha.rahman@student.northbridge.edu', studentId: 'NBU240117', faculty: 'Faculty of Computing', phone: '+1 555 010 4410' },
  { name: 'Lucas Moreau', email: 'lucas.moreau@student.northbridge.edu', studentId: 'NBU230342', faculty: 'Business School', phone: '+1 555 010 7788' },
  { name: 'Mei Lin Tan', email: 'meilin.tan@student.northbridge.edu', studentId: 'NBU250009', faculty: 'Faculty of Engineering', phone: '+1 555 010 1290' },
  { name: 'Jordan Ellis', email: 'jordan.ellis@student.northbridge.edu', studentId: 'NBU240288', faculty: 'Faculty of Humanities & Sciences', phone: '+1 555 010 6652' },
];

/** Password for the demo students in the LOCAL in-memory dev server and tests only. The real seed script requires SEED_STUDENT_PASSWORD. */
export const DEMO_STUDENT_PASSWORD = 'Student@123';

export async function seedDatabase(opts: { adminEmail: string; adminPassword: string; adminName?: string; studentPassword?: string; log?: boolean }) {
  const log = (...a: unknown[]) => opts.log !== false && console.log('[seed]', ...a);

  await Promise.all([
    User.deleteMany({}), Facility.deleteMany({}), Reservation.deleteMany({}), Staff.deleteMany({}),
    Payment.deleteMany({}), Complaint.deleteMany({}), Visitor.deleteMany({}), News.deleteMany({}),
  ]);

  // Users (created one-by-one so the password hashing hook runs)
  const admin = await User.create({ name: opts.adminName ?? 'Campus Administrator', email: opts.adminEmail, password: opts.adminPassword, role: 'admin', phone: '+1 555 010 0001' });
  const students = [];
  for (const s of STUDENTS) students.push(await User.create({ ...s, password: opts.studentPassword ?? DEMO_STUDENT_PASSWORD, role: 'student' }));
  const [peter, aisha, lucas, meilin, jordan] = students;
  log(`users: 1 admin, ${students.length} students`);

  const facilities = await Facility.insertMany(FACILITIES.map((f) => ({ ...f, amenities: [...f.amenities], createdBy: admin._id })));
  const F = Object.fromEntries(facilities.map((f) => [f.code, f]));
  log(`facilities: ${facilities.length}`);

  const staff = await Staff.insertMany(
    STAFF.map(([staffId, title, firstName, lastName, jobTitle, department, office, bio], i) => ({
      staffId, title, firstName, lastName, jobTitle, department, office, bio,
      email: `${firstName}.${lastName}`.toLowerCase() + '@northbridge.edu',
      phone: `+1 555 020 ${String(1100 + i * 7).padStart(4, '0')}`,
    })),
  );
  const S = Object.fromEntries(staff.map((m) => [m.staffId, m]));
  log(`staff: ${staff.length}`);

  // Reservations across all statuses
  const R = (user: typeof peter, code: string, date: string, startTime: string, endTime: string, purpose: string, status: string, attendees = 1, adminNote = '') => ({
    reference: makeCode('RSV'), user: user._id, facility: F[code]._id, date, startTime, endTime,
    startMinutes: toMinutes(startTime), endMinutes: toMinutes(endTime), purpose, status, attendees, adminNote,
    ...(status !== 'Pending' ? { reviewedBy: admin._id, reviewedAt: new Date() } : {}),
  });
  const reservations = await Reservation.insertMany([
    R(peter, 'KEP-LAB-A', dayOffset(1), '14:00', '16:00', 'SE2020 group project sprint', 'Approved', 6),
    R(peter, 'INV-HUB', dayOffset(3), '10:00', '12:00', 'Hackathon team prototyping', 'Approved', 5),
    R(peter, 'LIB-PGR', dayOffset(2), '09:00', '11:00', 'Exam revision', 'Pending', 1),
    R(peter, 'SPT-MAIN', dayOffset(-6), '18:00', '19:00', 'Basketball practice', 'Completed', 10),
    R(peter, 'WHT-214', dayOffset(-2), '13:00', '14:00', 'Study group', 'Cancelled', 4),
    R(aisha, 'WHT-214', dayOffset(1), '10:00', '12:00', 'Women in Tech society meeting', 'Pending', 20),
    R(aisha, 'GRT-AUD', dayOffset(10), '17:00', '20:00', 'Annual Computing Society showcase', 'Pending', 400),
    R(lucas, 'ADM-SEN', dayOffset(2), '15:00', '16:00', 'Student Union finance committee', 'Approved', 8),
    R(lucas, 'SPT-OUT', dayOffset(0), '18:00', '19:30', 'Futsal training', 'Approved', 12),
    R(meilin, 'KEP-LAB-A', dayOffset(1), '09:00', '11:00', 'CAD software practice', 'Rejected', 3, 'Lab reserved for scheduled teaching at this time.'),
    R(jordan, 'CMN-CAFE', dayOffset(5), '18:00', '20:00', 'Debating society social', 'Pending', 45),
  ]);
  log(`reservations: ${reservations.length}`);

  // Payments (simulated)
  const P = (student: typeof peter, type: string, description: string, amount: number, due: number, status: string, method?: string) => ({
    reference: makeCode('PAY', 8), student: student._id, type, description, amount,
    dueDate: new Date(`${dayOffset(due)}T00:00:00`), status, createdBy: admin._id,
    ...(status === 'Paid' ? { method: method ?? 'Card', paidAt: new Date(`${dayOffset(due - 3)}T10:00:00`) } : {}),
  });
  const innovation = reservations[1];
  const payments = await Payment.insertMany([
    P(peter, 'Tuition', 'Tuition fee – Semester 2, 2026 (instalment 1 of 2)', 2450, -40, 'Paid', 'Bank Transfer'),
    P(peter, 'Tuition', 'Tuition fee – Semester 2, 2026 (instalment 2 of 2)', 2450, 20, 'Pending'),
    P(peter, 'Library Fine', 'Overdue loan: "Designing Data-Intensive Applications"', 6.5, -5, 'Overdue'),
    P(peter, 'Exam Fee', 'Resit examination fee – SE2010', 75, -60, 'Paid'),
    { ...P(peter, 'Facility Booking', 'Innovation Hub Studio booking (2h)', 30, 3, 'Pending'), reservation: innovation._id },
    P(aisha, 'Tuition', 'Tuition fee – Semester 2, 2026', 4900, -30, 'Paid', 'Scholarship'),
    P(aisha, 'Accommodation', 'Harbourside Residences – Term 2 rent', 1850, 12, 'Pending'),
    P(lucas, 'Tuition', 'Tuition fee – Semester 2, 2026', 5200, -10, 'Overdue'),
    P(meilin, 'Accommodation', 'Harbourside Residences – Term 2 rent', 1850, -20, 'Paid', 'Card'),
    P(jordan, 'Other', 'Graduation gown hire deposit', 45, 30, 'Pending'),
  ]);
  innovation.payment = payments[4]._id;
  await innovation.save();
  log(`payments: ${payments.length}`);

  // Complaints & maintenance requests
  const ago = (days: number) => new Date(Date.now() - days * 86400000);
  const C = (
    user: typeof peter, type: string, category: string, title: string, description: string, location: string,
    priority: string, status: string, assigned?: string, response = '', days = 3,
  ) => {
    const flow = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];
    const steps = status === 'Rejected' ? ['Submitted', 'Rejected'] : flow.slice(0, flow.indexOf(status) + 1);
    return {
      ticketNo: makeCode(type === 'Maintenance' ? 'MNT' : 'CMP'), user: user._id, type, category, title, description,
      location, priority, status, adminResponse: response,
      ...(assigned ? { assignedTo: S[assigned]._id } : {}),
      ...(status === 'Resolved' ? { resolvedAt: ago(0) } : {}),
      history: steps.map((st, i) => ({
        status: st, at: ago(days - i), changedBy: i === 0 ? user._id : admin._id,
        note: i === 0 ? 'Request submitted' : st === status ? response : '',
      })),
      createdAt: ago(days),
    };
  };
  const complaints = await Complaint.insertMany([
    C(peter, 'Maintenance', 'IT & Network', 'Wi-Fi drops in Kepler Lab A', 'The NBU-Secure Wi-Fi disconnects every few minutes on the left side of Lab A, making it hard to push code during labs.', 'Kepler Science Centre, Room 204', 'High', 'In Progress', 'STF0114', 'An access point has been ordered; temporary repeater installed.', 4),
    C(peter, 'Maintenance', 'Furniture', 'Broken chair in Seminar Room 2.14', 'One of the chairs in the back row has a cracked seat and is unsafe to sit on.', 'Whitmore Hall, Room 2.14', 'Low', 'Resolved', 'STF0111', 'Chair replaced. Thank you for reporting it!', 9),
    C(peter, 'Complaint', 'Noise', 'Construction noise during exams', 'Drilling outside Aldridge Library during the exam period is very disruptive for students studying on Level 3.', 'Aldridge Library, Level 3', 'Medium', 'Submitted'),
    C(aisha, 'Maintenance', 'Plumbing', 'Leaking tap in The Commons washroom', 'The second tap in the ground-floor women’s washroom has been leaking constantly for two days.', 'The Commons, Ground Floor', 'Medium', 'Under Review', 'STF0113', '', 2),
    C(lucas, 'Maintenance', 'Electrical', 'Flickering lights in Lecture Theatre 1', 'Several ceiling lights at the front of Whitmore LT1 flicker during lectures.', 'Whitmore Hall, LT1', 'High', 'Submitted', undefined, '', 1),
    C(meilin, 'Complaint', 'Cleaning', 'Overflowing bins near sports complex', 'The bins by the Meridian entrance have been overflowing since the weekend.', 'Meridian Sports Complex entrance', 'Low', 'Rejected', undefined, 'Duplicate of an existing ticket – already resolved by Estates.', 6),
  ]);
  log(`complaints: ${complaints.length}`);

  // Visitors
  const V = (by: typeof peter, visitorName: string, phone: string, purpose: string, hostType: string, date: string, time: string, status: string, extra: Record<string, unknown> = {}) => ({
    passCode: makeCode('VIS'), registeredBy: by._id, visitorName, phone, purpose, hostType, visitDate: date, expectedArrival: time, status,
    ...(status !== 'Pending' ? { reviewedBy: admin._id } : {}), ...extra,
  });
  const today = todayISO();
  const visitors = await Visitor.insertMany([
    V(peter, 'Margaret Jackson', '+1 555 300 1122', 'Family visit – campus tour', 'Self', dayOffset(2), '11:00', 'Pending', { email: 'm.jackson@example.com' }),
    V(peter, 'Ethan Clarke', '+1 555 300 8890', 'Industry mentor meeting for final-year project', 'Staff', today, '14:30', 'Approved', { hostStaff: S.STF0102._id, hostDepartment: 'Software Engineering', vehicleNumber: 'NB-4821' }),
    V(aisha, 'Fatima Rahman', '+1 555 300 4410', 'Dropping off belongings at residences', 'Self', today, '09:30', 'Checked In', { checkInAt: new Date(new Date().setHours(9, 34, 0, 0)) }),
    V(lucas, 'Sophie Laurent', '+1 555 300 7001', 'Guest speaker – Entrepreneurship society', 'Department', dayOffset(-3), '16:00', 'Checked Out', { hostDepartment: 'Business School', checkInAt: ago(3), checkOutAt: ago(3) }),
    V(jordan, 'Unknown courier', '+1 555 300 0000', 'Personal delivery', 'Self', dayOffset(-1), '12:00', 'Rejected', { adminNote: 'Deliveries must go to the mail room.' }),
    V(admin, 'Dr. Helen Park', '+1 555 300 5555', 'External examiner – Computing', 'Department', dayOffset(1), '10:00', 'Approved', { hostDepartment: 'Computer Science' }),
  ]);
  log(`visitors: ${visitors.length}`);

  // News & Events (fictional Northbridge stories; images use the same Unsplash photo set)
  const N = (type: 'News' | 'Event', title: string, summary: string, content: string, category: string, image: string, extra: Record<string, unknown> = {}) => ({
    type, title, summary, content, category, image: img(image), createdBy: admin._id, isPublished: true, ...extra,
  });
  const news = await News.insertMany([
    N('News', 'Aldridge Library extends opening hours for exams', 'From next week the Main Library stays open until midnight, with extra group pods on Level 2.',
      'To support students during the exam period, Aldridge Main Library will stay open until 00:00 from Monday to Friday. Additional group study pods are available on Level 2 and can be reserved in CampusFlow. Silent zones on Levels 3 and 4 remain strictly quiet.', 'Academic', '1521587760476-6c12a4b040da', { createdAt: ago(1) }),
    N('News', 'New 3D printers arrive at the Innovation Hub', 'Four new 3D printers are ready for student projects - book the studio to use them.',
      'The Innovation Hub Studio now has four additional 3D printers for coursework and society projects. Book the studio through CampusFlow and complete the short safety briefing at the front desk before your first print.', 'Campus', '1519389950473-47ba0277781c', { createdAt: ago(3) }),
    N('News', 'Harbourside courts reopen with new floodlights', 'The outdoor courts are back with brighter LED floodlights for evening games.',
      'Estates & Facilities have finished upgrading the Harbourside Outdoor Courts. The new LED floodlights mean courts can be booked until 20:00 all year round.', 'Sports', '1546519638-68e109498ffc', { createdAt: ago(6) }),
    N('News', 'Wellbeing drop-in sessions every Wednesday', 'Free, confidential drop-in sessions with the Student Affairs team at The Commons.',
      'Student Affairs runs a wellbeing drop-in every Wednesday from 12:00 to 14:00 at The Commons. No appointment needed.', 'Wellbeing', '1554118811-1e0d58224f24', { createdAt: ago(9) }),
    N('Event', 'Northbridge Careers Fair 2026', 'Meet 40+ employers, get your CV reviewed and attend short talks from alumni.',
      'The annual Careers Fair brings employers from technology, finance, engineering and the public sector to Grantham Auditorium. Bring printed CVs and your student card.', 'Careers', '1505373877841-8d25f7d46678', { eventDate: dayOffset(5), startTime: '10:00', endTime: '16:00', location: 'Grantham Auditorium' }),
    N('Event', 'Hackathon: Build for Campus', 'A 24-hour hackathon to build tools that make campus life easier. Teams of 2-4.',
      'Form a team of two to four and build something that improves life at Northbridge. Mentors from the Software Engineering department will be on hand throughout. Food provided.', 'Clubs & Societies', '1531482615713-2afd69097998', { eventDate: dayOffset(9), startTime: '09:00', endTime: '21:00', location: 'Kepler Computing Lab A' }),
    N('Event', 'Guest lecture: The future of sustainable cities', 'Professor Amara Osei on designing low-carbon cities. Open to all students.',
      'Join Professor Amara Osei for a guest lecture on sustainable urban design, followed by a Q&A session.', 'Academic', '1524178232363-1fb2b075b655', { eventDate: dayOffset(2), startTime: '15:00', endTime: '16:30', location: 'Whitmore Lecture Theatre 1' }),
    N('Event', 'Inter-faculty basketball final', 'Faculty of Computing vs. Business School - come and support your team!', 'The final of the inter-faculty basketball league at the Meridian Sports Complex. Free entry.',
      'Sports', '1546519638-68e109498ffc', { eventDate: dayOffset(-4), startTime: '18:00', endTime: '20:00', location: 'Meridian Sports Complex' }),
  ]);
  log(`news & events: ${news.length}`);

  return { admin: admin.email, students: students.map((s) => s.email) };
}
