import type { Request, Response } from 'express';
import { DEPARTMENTS } from '../config/constants';
import { Complaint } from '../models/Complaint';
import { Staff } from '../models/Staff';
import { deleteImage, uploadImage } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';
import { ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

/** GET /api/staff?search=&department=&active=true */
export async function listStaff(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  const search = str(req.query.search);
  const department = str(req.query.department);
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ firstName: rx }, { lastName: rx }, { jobTitle: rx }, { email: rx }, { staffId: rx }];
  }
  if (department) filter.department = department;
  if (req.query.active === 'true') filter.isActive = true;

  const staff = await Staff.find(filter).sort({ lastName: 1, firstName: 1 });
  ok(res, staff);
}

/** GET /api/staff/departments - each department with its head-count (for filter chips). */
export async function listDepartments(_req: Request, res: Response) {
  const counts = await Staff.aggregate<{ _id: string; count: number }>([
    { $group: { _id: '$department', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [c._id, c.count]));
  ok(res, DEPARTMENTS.map((name) => ({ name, count: map.get(name) ?? 0 })));
}

/** GET /api/staff/:id */
export async function getStaff(req: Request, res: Response) {
  const member = await Staff.findById(param(req));
  if (!member) throw ApiError.notFound('Staff member not found');
  ok(res, member);
}

/** POST /api/staff (admin, multipart with optional "photo") */
export async function createStaff(req: Request, res: Response) {
  const data = { ...req.body };
  if (req.file) data.photo = await uploadImage(req.file, 'staff');
  const member = await Staff.create(data);
  ok(res, member, 201, 'Staff member added');
}

/** PUT /api/staff/:id (admin) */
export async function updateStaff(req: Request, res: Response) {
  const member = await Staff.findById(param(req));
  if (!member) throw ApiError.notFound('Staff member not found');
  member.set(req.body);
  if (req.file) {
    const old = member.photo;
    member.photo = await uploadImage(req.file, 'staff');
    await deleteImage(old);
  }
  await member.save();
  ok(res, member, 200, 'Staff profile updated');
}

/** DELETE /api/staff/:id (admin) - also un-assigns any open complaints. */
export async function deleteStaff(req: Request, res: Response) {
  const member = await Staff.findById(param(req));
  if (!member) throw ApiError.notFound('Staff member not found');
  await Complaint.updateMany({ assignedTo: member._id }, { $unset: { assignedTo: 1 } });
  await deleteImage(member.photo);
  await member.deleteOne();
  ok(res, null, 200, 'Staff member removed');
}
