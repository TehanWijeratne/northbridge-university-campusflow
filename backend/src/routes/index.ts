import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.controller';
import * as complaints from '../controllers/complaint.controller';
import * as dashboard from '../controllers/dashboard.controller';
import * as facilities from '../controllers/facility.controller';
import * as news from '../controllers/news.controller';
import * as payments from '../controllers/payment.controller';
import * as reservations from '../controllers/reservation.controller';
import * as staff from '../controllers/staff.controller';
import * as users from '../controllers/user.controller';
import * as visitors from '../controllers/visitor.controller';
import { env } from '../config/env';
import { adminOnly, authorize, protect } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { validateBody } from '../middleware/validate';
import * as s from '../validation/schemas';

/*
 * Middleware order on each route:
 *   protect (JWT) -> adminOnly / authorize (role) -> upload (multer) -> validateBody (zod) -> controller
 * Multer must run before validation because it is what parses multipart bodies into req.body.
 */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
});

// ---------- Auth ----------
const authRouter = Router();
authRouter.post('/register', authLimiter, validateBody(s.registerSchema), auth.register);
authRouter.post('/login', authLimiter, validateBody(s.loginSchema), auth.login);
authRouter.post('/logout', protect, auth.logout);
authRouter.get('/me', protect, auth.me);
authRouter.patch('/me', protect, upload.single('avatar'), validateBody(s.updateProfileSchema), auth.updateMe);
authRouter.patch('/password', protect, validateBody(s.changePasswordSchema), auth.changePassword);

// ---------- Module 1: Facilities ----------
const facilityRouter = Router();
facilityRouter.use(protect);
facilityRouter.get('/', facilities.listFacilities);
facilityRouter.get('/:id', facilities.getFacility);
facilityRouter.get('/:id/availability', facilities.getAvailability);
facilityRouter.post('/', adminOnly, upload.single('image'), validateBody(s.createFacilitySchema), facilities.createFacility);
facilityRouter.put('/:id', adminOnly, upload.single('image'), validateBody(s.updateFacilitySchema), facilities.updateFacility);
facilityRouter.delete('/:id', adminOnly, facilities.deleteFacility);

// ---------- Module 2: Reservations ----------
const reservationRouter = Router();
reservationRouter.use(protect);
reservationRouter.get('/', reservations.listReservations);
reservationRouter.get('/:id', reservations.getReservation);
reservationRouter.post('/', authorize('student'), validateBody(s.createReservationSchema), reservations.createReservation);
reservationRouter.put('/:id', validateBody(s.updateReservationSchema), reservations.updateReservation);
reservationRouter.patch('/:id/status', adminOnly, validateBody(s.reviewReservationSchema), reservations.reviewReservation);
reservationRouter.patch('/:id/cancel', reservations.cancelReservation);
reservationRouter.delete('/:id', adminOnly, reservations.deleteReservation);

// ---------- Module 3: Staff ----------
const staffRouter = Router();
staffRouter.use(protect);
staffRouter.get('/', staff.listStaff); // students can browse the directory (e.g. to pick a visitor host)
staffRouter.get('/departments', staff.listDepartments);
staffRouter.get('/:id', staff.getStaff);
staffRouter.post('/', adminOnly, upload.single('photo'), validateBody(s.createStaffSchema), staff.createStaff);
staffRouter.put('/:id', adminOnly, upload.single('photo'), validateBody(s.updateStaffSchema), staff.updateStaff);
staffRouter.delete('/:id', adminOnly, staff.deleteStaff);

// ---------- Module 4: Payments (simulated) ----------
const paymentRouter = Router();
paymentRouter.use(protect);
paymentRouter.get('/', payments.listPayments);
paymentRouter.get('/summary', payments.paymentSummary);
paymentRouter.get('/:id', payments.getPayment);
paymentRouter.post('/', adminOnly, validateBody(s.createPaymentSchema), payments.createPayment);
paymentRouter.put('/:id', adminOnly, validateBody(s.updatePaymentSchema), payments.updatePayment);
paymentRouter.delete('/:id', adminOnly, payments.deletePayment);
paymentRouter.post('/:id/pay', authorize('student'), validateBody(s.payNowSchema), payments.payNow);

// ---------- Module 5: Maintenance & complaints ----------
const complaintRouter = Router();
complaintRouter.use(protect);
complaintRouter.get('/', complaints.listComplaints);
complaintRouter.get('/:id', complaints.getComplaint);
complaintRouter.post('/', authorize('student'), upload.array('attachments', 3), validateBody(s.createComplaintSchema), complaints.createComplaint);
complaintRouter.put('/:id', upload.array('attachments', 3), validateBody(s.updateComplaintSchema), complaints.updateComplaint);
complaintRouter.patch('/:id/manage', adminOnly, validateBody(s.manageComplaintSchema), complaints.manageComplaint);
complaintRouter.delete('/:id', complaints.deleteComplaint);

// ---------- Module 6: Visitors ----------
const visitorRouter = Router();
visitorRouter.use(protect);
visitorRouter.get('/', visitors.listVisitors);
visitorRouter.get('/pass/:code', adminOnly, visitors.findByPass);
visitorRouter.get('/:id', visitors.getVisitor);
visitorRouter.post('/', validateBody(s.createVisitorSchema), visitors.createVisitor);
visitorRouter.put('/:id', validateBody(s.updateVisitorSchema), visitors.updateVisitor);
visitorRouter.patch('/:id/review', adminOnly, validateBody(s.reviewVisitorSchema), visitors.reviewVisitor);
visitorRouter.patch('/:id/check-in', adminOnly, visitors.checkIn);
visitorRouter.patch('/:id/check-out', adminOnly, visitors.checkOut);
visitorRouter.delete('/:id', visitors.deleteVisitor);

// ---------- Dashboards & users ----------
const dashboardRouter = Router();
dashboardRouter.get('/admin', protect, adminOnly, dashboard.adminDashboard);
dashboardRouter.get('/student', protect, authorize('student'), dashboard.studentDashboard);

// ---------- News & Events ----------
const newsRouter = Router();
newsRouter.use(protect);
newsRouter.get('/', news.listNews);
newsRouter.get('/:id', news.getNews);
newsRouter.post('/', adminOnly, upload.single('image'), validateBody(s.createNewsSchema), news.createNews);
newsRouter.put('/:id', adminOnly, upload.single('image'), validateBody(s.updateNewsSchema), news.updateNews);
newsRouter.delete('/:id', adminOnly, news.deleteNews);

const userRouter = Router();
userRouter.use(protect, adminOnly);
userRouter.get('/', users.listUsers);
userRouter.patch('/:id/status', users.setUserStatus);

export const apiRouter = Router();
apiRouter.use('/auth', authRouter);
apiRouter.use('/facilities', facilityRouter);
apiRouter.use('/reservations', reservationRouter);
apiRouter.use('/staff', staffRouter);
apiRouter.use('/payments', paymentRouter);
apiRouter.use('/complaints', complaintRouter);
apiRouter.use('/visitors', visitorRouter);
apiRouter.use('/news', newsRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/users', userRouter);
