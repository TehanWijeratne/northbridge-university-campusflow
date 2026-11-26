import type { Request, Response } from 'express';
import { currentUser, isAdmin } from '../middleware/auth';
import { Complaint } from '../models/Complaint';
import { Staff } from '../models/Staff';
import { deleteImage, uploadImage } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';
import { makeCode } from '../utils/codes';
import { assertOwnerOrAdmin, ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

const POPULATE = [
  { path: 'user', select: 'name email studentId' },
  { path: 'assignedTo', select: 'title firstName lastName jobTitle department photo email phone' },
  { path: 'facility', select: 'name code building' },
  { path: 'history.changedBy', select: 'name role' },
];

function files(req: Request): Express.Multer.File[] {
  return Array.isArray(req.files) ? req.files : [];
}

/** GET /api/complaints?status=&type=&category=&priority=&search= */
export async function listComplaints(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  if (!isAdmin(req)) filter.user = currentUser(req)._id;
  for (const key of ['status', 'type', 'category', 'priority'] as const) {
    const v = str(req.query[key]);
    if (v) filter[key] = v;
  }
  const search = str(req.query.search);
  if (search) filter.$or = [{ title: containsRegex(search) }, { ticketNo: containsRegex(search) }];
  if (req.query.open === 'true') filter.status = { $in: ['Submitted', 'Under Review', 'In Progress'] };

  const complaints = await Complaint.find(filter).sort({ createdAt: -1 }).limit(200).populate(POPULATE);
  ok(res, complaints);
}

/** GET /api/complaints/:id */
export async function getComplaint(req: Request, res: Response) {
  const c = await Complaint.findById(param(req)).populate(POPULATE);
  if (!c) throw ApiError.notFound('Request not found');
  assertOwnerOrAdmin(req, c.user);
  ok(res, c);
}

/** POST /api/complaints (multipart, up to 3 "attachments") */
export async function createComplaint(req: Request, res: Response) {
  const user = currentUser(req);
  const attachments = await Promise.all(files(req).map((f) => uploadImage(f, 'complaints')));
  const prefix = req.body.type === 'Maintenance' ? 'MNT' : 'CMP';
  const c = await Complaint.create({
    ...req.body,
    ticketNo: makeCode(prefix),
    user: user._id,
    attachments,
    history: [{ status: 'Submitted', note: 'Request submitted', changedBy: user._id }],
  });
  ok(res, await c.populate(POPULATE), 201, `Request ${c.ticketNo} submitted`);
}

/** PUT /api/complaints/:id - owner edits details while still "Submitted"; may add photos. */
export async function updateComplaint(req: Request, res: Response) {
  const c = await Complaint.findById(param(req));
  if (!c) throw ApiError.notFound('Request not found');
  assertOwnerOrAdmin(req, c.user);
  if (c.status !== 'Submitted') throw ApiError.badRequest('This request is already being handled and can no longer be edited');

  c.set(req.body);
  const added = files(req);
  if (c.attachments.length + added.length > 3) throw ApiError.badRequest('A request can have at most 3 photos');
  for (const f of added) c.attachments.push(await uploadImage(f, 'complaints'));
  await c.save();
  ok(res, await c.populate(POPULATE), 200, 'Request updated');
}

/** PATCH /api/complaints/:id/manage (admin) - status, assignment, response, priority. */
export async function manageComplaint(req: Request, res: Response) {
  const c = await Complaint.findById(param(req));
  if (!c) throw ApiError.notFound('Request not found');
  const admin = currentUser(req);
  const { status, assignedTo, adminResponse, priority } = req.body;

  const notes: string[] = [];
  if (assignedTo !== undefined) {
    if (assignedTo) {
      const member = await Staff.findById(assignedTo);
      if (!member) throw ApiError.badRequest('Staff member not found', { assignedTo: 'Not found' });
      c.assignedTo = member._id;
      notes.push(`Assigned to ${member.firstName} ${member.lastName}`);
    } else {
      c.assignedTo = undefined;
      notes.push('Unassigned');
    }
  }
  if (priority) c.priority = priority;
  if (adminResponse !== undefined) c.adminResponse = adminResponse;

  if (status && status !== c.status) {
    if (['Resolved', 'Rejected'].includes(c.status)) {
      throw ApiError.badRequest(`This request is already ${c.status.toLowerCase()}`);
    }
    c.status = status;
    if (status === 'Resolved') c.resolvedAt = new Date();
    c.history.push({ status, note: [adminResponse, ...notes].filter(Boolean).join(' · '), changedBy: admin._id, at: new Date() });
  } else if (notes.length) {
    c.history.push({ status: c.status, note: notes.join(' · '), changedBy: admin._id, at: new Date() });
  }

  await c.save();
  ok(res, await c.populate(POPULATE), 200, 'Request updated');
}

/** DELETE /api/complaints/:id - owner (while Submitted) or admin. */
export async function deleteComplaint(req: Request, res: Response) {
  const c = await Complaint.findById(param(req));
  if (!c) throw ApiError.notFound('Request not found');
  assertOwnerOrAdmin(req, c.user);
  if (!isAdmin(req) && c.status !== 'Submitted') {
    throw ApiError.badRequest('Only requests that have not been reviewed yet can be withdrawn');
  }
  await Promise.all(c.attachments.map((a) => deleteImage(a)));
  await c.deleteOne();
  ok(res, null, 200, 'Request deleted');
}
