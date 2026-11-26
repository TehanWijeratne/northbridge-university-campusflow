import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { News } from '../models/News';
import { deleteImage, uploadImage } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';
import { todayISO } from '../utils/codes';
import { ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

/**
 * GET /api/news?type=News|Event&scope=upcoming|past&category=&search=
 * Students only ever see published posts. News is newest first; upcoming events are soonest first.
 */
export async function listNews(req: Request, res: Response) {
  const isAdmin = req.user?.role === 'admin';
  const filter: Record<string, unknown> = {};
  const type = str(req.query.type);
  const scope = str(req.query.scope);
  const category = str(req.query.category);
  const search = str(req.query.search);

  if (type === 'News' || type === 'Event') filter.type = type;
  if (category) filter.category = category;
  if (!isAdmin || req.query.published === 'true') filter.isPublished = true;
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ title: rx }, { summary: rx }, { location: rx }];
  }
  if (scope === 'upcoming') filter.eventDate = { $gte: todayISO() };
  if (scope === 'past') filter.eventDate = { $lt: todayISO() };

  let sort: Record<string, 1 | -1> = { createdAt: -1 };
  if (type === 'Event') sort = scope === 'past' ? { eventDate: -1, startTime: -1 } : { eventDate: 1, startTime: 1 };
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const items = await News.find(filter).sort(sort).limit(limit).populate('createdBy', 'name');
  ok(res, items);
}

/** GET /api/news/:id - unpublished drafts are invisible to students. */
export async function getNews(req: Request, res: Response) {
  const item = await News.findById(param(req)).populate('createdBy', 'name');
  if (!item || (!item.isPublished && req.user?.role !== 'admin')) throw ApiError.notFound('Post not found');
  ok(res, item);
}

/** Events need a date; news posts must not carry event-only fields. */
function normaliseEventFields(data: Record<string, unknown>, type: unknown) {
  if (type === 'News') {
    data.eventDate = undefined;
    data.startTime = undefined;
    data.endTime = undefined;
  } else if (!data.eventDate) {
    throw ApiError.badRequest('Events need a date', { eventDate: 'Choose the event date' });
  }
}

/** POST /api/news (admin, multipart with optional "image") */
export async function createNews(req: Request, res: Response) {
  const data: Record<string, unknown> = { ...req.body, createdBy: currentUser(req)._id };
  normaliseEventFields(data, data.type);
  if (req.file) data.image = await uploadImage(req.file, 'news');
  const item = await News.create(data);
  ok(res, item, 201, data.type === 'Event' ? 'Event published' : 'News published');
}

/** PUT /api/news/:id (admin) */
export async function updateNews(req: Request, res: Response) {
  const item = await News.findById(param(req));
  if (!item) throw ApiError.notFound('Post not found');
  const data: Record<string, unknown> = { ...req.body };
  const nextType = data.type ?? item.type;
  if (nextType === 'Event' && !data.eventDate) data.eventDate = item.eventDate;
  normaliseEventFields(data, nextType);
  item.set(data);
  if (req.file) {
    const old = item.image;
    item.image = await uploadImage(req.file, 'news');
    await deleteImage(old);
  }
  await item.save();
  ok(res, item, 200, 'Post updated');
}

/** DELETE /api/news/:id (admin) */
export async function deleteNews(req: Request, res: Response) {
  const item = await News.findById(param(req));
  if (!item) throw ApiError.notFound('Post not found');
  await deleteImage(item.image);
  await item.deleteOne();
  ok(res, null, 200, 'Post deleted');
}
