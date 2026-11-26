import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { Facility } from '../models/Facility';
import { Reservation } from '../models/Reservation';
import { deleteImage, uploadImage } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';
import { todayISO } from '../utils/codes';
import { ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';
import { isoDate } from '../validation/helpers';

/** GET /api/facilities?search=&category=&available=true&building= */
export async function listFacilities(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  const search = str(req.query.search);
  const category = str(req.query.category);
  const building = str(req.query.building);
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ name: rx }, { code: rx }, { building: rx }, { description: rx }];
  }
  if (category) filter.category = category;
  if (building) filter.building = building;
  if (req.query.available === 'true') filter.isAvailable = true;

  const facilities = await Facility.find(filter).sort({ name: 1 });
  ok(res, facilities);
}

/** GET /api/facilities/:id */
export async function getFacility(req: Request, res: Response) {
  const facility = await Facility.findById(param(req));
  if (!facility) throw ApiError.notFound('Facility not found');
  ok(res, facility);
}

/** GET /api/facilities/:id/availability?date=YYYY-MM-DD - booked slots for a day. */
export async function getAvailability(req: Request, res: Response) {
  const parsed = isoDate.safeParse(req.query.date ?? todayISO());
  if (!parsed.success) throw ApiError.badRequest('Invalid date');
  const facility = await Facility.findById(param(req));
  if (!facility) throw ApiError.notFound('Facility not found');

  const booked = await Reservation.find({
    facility: facility._id,
    date: parsed.data,
    status: { $in: ['Pending', 'Approved'] },
  })
    .select('startTime endTime status')
    .sort({ startMinutes: 1 });

  ok(res, {
    date: parsed.data,
    openingTime: facility.openingTime,
    closingTime: facility.closingTime,
    isAvailable: facility.isAvailable,
    booked,
  });
}

/** POST /api/facilities (admin, multipart with optional "image") */
export async function createFacility(req: Request, res: Response) {
  const data = { ...req.body, createdBy: currentUser(req)._id };
  if (await Facility.exists({ code: data.code })) {
    throw ApiError.conflict('A facility with this code already exists', { code: 'Code already in use' });
  }
  if (req.file) data.image = await uploadImage(req.file, 'facilities');
  const facility = await Facility.create(data);
  ok(res, facility, 201, 'Facility created');
}

/** PUT /api/facilities/:id (admin) */
export async function updateFacility(req: Request, res: Response) {
  const facility = await Facility.findById(param(req));
  if (!facility) throw ApiError.notFound('Facility not found');

  if (req.body.code && req.body.code !== facility.code && (await Facility.exists({ code: req.body.code }))) {
    throw ApiError.conflict('A facility with this code already exists', { code: 'Code already in use' });
  }
  facility.set(req.body);

  const open = facility.openingTime ?? '00:00';
  const close = facility.closingTime ?? '23:59';
  if (open >= close) throw ApiError.badRequest('Closing time must be after opening time', { closingTime: 'Must be after opening time' });

  if (req.file) {
    const old = facility.image;
    facility.image = await uploadImage(req.file, 'facilities');
    await deleteImage(old);
  }
  await facility.save();
  ok(res, facility, 200, 'Facility updated');
}

/** DELETE /api/facilities/:id (admin) - blocked while upcoming bookings exist. */
export async function deleteFacility(req: Request, res: Response) {
  const facility = await Facility.findById(param(req));
  if (!facility) throw ApiError.notFound('Facility not found');

  const upcoming = await Reservation.countDocuments({
    facility: facility._id,
    date: { $gte: todayISO() },
    status: { $in: ['Pending', 'Approved'] },
  });
  if (upcoming > 0) {
    throw ApiError.conflict(
      `This facility has ${upcoming} upcoming reservation(s). Reject or cancel them, or mark the facility unavailable instead.`,
    );
  }
  await deleteImage(facility.image);
  await facility.deleteOne();
  ok(res, null, 200, 'Facility deleted');
}
