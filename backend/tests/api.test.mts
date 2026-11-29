import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ADMIN, PNG, STUDENT, STUDENT2, app, dayOffset, login, startDb, stopDb } from './setup.mts';

let admin: string;
let student: string;
let student2: string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  await startDb();
  [admin, student, student2] = await Promise.all([login(ADMIN), login(STUDENT), login(STUDENT2)]);
});
afterAll(stopDb);

describe('Authentication', () => {
  it('registers a student, hashes the password and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Nia Thompson', email: 'nia.t@student.northbridge.edu', password: 'Campus2026', studentId: 'nbu250777',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.studentId).toBe('NBU250777');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('ignores an attempt to self-register as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky', email: 'sneaky@student.northbridge.edu', password: 'Campus2026', studentId: 'NBU250778', role: 'admin',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('student');
  });

  it('rejects a taken email or student ID with the same 409, without saying which', async () => {
    const takenEmail = await request(app).post('/api/auth/register').send({
      name: 'Dup', email: STUDENT.email, password: 'Campus2026', studentId: 'NBU250779',
    });
    const takenId = await request(app).post('/api/auth/register').send({
      name: 'Dup', email: 'brand.new@student.northbridge.edu', password: 'Campus2026', studentId: 'NBU250777',
    });
    expect(takenEmail.status).toBe(409);
    expect(takenId.status).toBe(409);
    expect(takenEmail.body.message).toBe(takenId.body.message);
    expect(takenEmail.body.errors).toBeUndefined();
    expect(takenId.body.errors).toBeUndefined();
  });

  it('only lets university email domains sign up', async () => {
    const outside = await request(app).post('/api/auth/register').send({
      name: 'Outsider', email: 'someone@gmail.com', password: 'Campus2026', studentId: 'NBU250781',
    });
    expect(outside.status).toBe(400);
    expect(outside.body.errors.email).toMatch(/university email/i);
    const { hasAllowedDomain } = await import('../src/validation/schemas');
    const allowed = ['student.northbridge.edu'];
    expect(hasAllowedDomain('a@student.northbridge.edu', allowed)).toBe(true);
    expect(hasAllowedDomain('a@student.northbridge.edu.evil.com', allowed)).toBe(false);
    expect(hasAllowedDomain('a@evilstudent.northbridge.edu', allowed)).toBe(false);
    expect(hasAllowedDomain('student.northbridge.edu', allowed)).toBe(false);
  });

  it('answers an unknown email exactly like a wrong password', async () => {
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@student.northbridge.edu', password: 'Wrong123' });
    const wrong = await request(app).post('/api/auth/login').send({ ...STUDENT, password: 'Wrong123' });
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('returns field errors for invalid registration input', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short', studentId: 'X' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors)).toEqual(expect.arrayContaining(['name', 'email', 'password', 'studentId']));
  });

  it('rejects wrong passwords with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ ...ADMIN, password: 'Wrong123' });
    expect(res.status).toBe(401);
  });

  it('protects routes: no token -> 401, bad token -> 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth('garbage'))).status).toBe(401);
    const me = await request(app).get('/api/auth/me').set(auth(student));
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(STUDENT.email);
  });

  it('enforces roles: students get 403 on admin routes', async () => {
    expect((await request(app).get('/api/dashboard/admin').set(auth(student))).status).toBe(403);
    expect((await request(app).post('/api/staff').set(auth(student)).send({})).status).toBe(403);
    expect((await request(app).get('/api/users').set(auth(student))).status).toBe(403);
  });

  it('changes password and updates profile', async () => {
    const t = await login(STUDENT2);
    const p = await request(app).patch('/api/auth/me').set(auth(t)).field('phone', '+1 555 999 1234').attach('avatar', PNG, 'me.png');
    expect(p.status).toBe(200);
    expect(p.body.data.avatar.url).toContain('/uploads/');
    const bad = await request(app).patch('/api/auth/password').set(auth(t)).send({ currentPassword: 'nope', newPassword: 'NewPass123' });
    expect(bad.status).toBe(400);
    const good = await request(app).patch('/api/auth/password').set(auth(t)).send({ currentPassword: STUDENT2.password, newPassword: 'NewPass123' });
    expect(good.status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email: STUDENT2.email, password: 'NewPass123' })).status).toBe(200);
    // Every token issued before the change is now invalid; the token returned by the change works.
    expect((await request(app).get('/api/auth/me').set(auth(t))).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth(student2))).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth(good.body.data.token))).status).toBe(200);
    student2 = good.body.data.token;
  });

  it('logout invalidates the token (and other sessions of the account)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Logout Tester', email: 'logout.tester@student.northbridge.edu', password: 'Campus2026', studentId: 'NBU250780',
    });
    const phone = res.body.data.token as string;
    const laptop = await login({ email: 'logout.tester@student.northbridge.edu', password: 'Campus2026' });
    expect((await request(app).get('/api/auth/me').set(auth(phone))).status).toBe(200);
    expect((await request(app).post('/api/auth/logout').set(auth(phone))).status).toBe(200);
    const after = await request(app).get('/api/auth/me').set(auth(phone));
    expect(after.status).toBe(401);
    expect(after.body.message).toMatch(/session has ended/i);
    expect((await request(app).get('/api/auth/me').set(auth(laptop))).status).toBe(401);
    // Signing in again works and the new token is accepted
    const fresh = await login({ email: 'logout.tester@student.northbridge.edu', password: 'Campus2026' });
    expect((await request(app).get('/api/auth/me').set(auth(fresh))).status).toBe(200);
  });

  it('accepts tokens issued before token versioning (no "ver" claim) until the account signs out', async () => {
    const { signToken } = await import('../src/utils/jwt');
    const { User } = await import('../src/models/User');
    const u = await User.findOne({ email: 'nia.t@student.northbridge.edu' });
    const legacy = signToken({ sub: String(u!._id), role: 'student' });
    expect((await request(app).get('/api/auth/me').set(auth(legacy))).status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(auth(legacy))).body.data.tokenVersion).toBeUndefined();
  });

  it('refuses to start without a strong JWT secret outside tests', async () => {
    const { resolveJwtSecret } = await import('../src/config/env');
    expect(() => resolveJwtSecret('development', undefined)).toThrow(/JWT_SECRET is not set/);
    expect(() => resolveJwtSecret('production', '')).toThrow(/JWT_SECRET is not set/);
    expect(() => resolveJwtSecret('production', 'too-short')).toThrow(/at least 32/);
    expect(resolveJwtSecret('production', 'x'.repeat(48))).toBe('x'.repeat(48));
    // Tests get a random secret when none is given - never a fixed, publicly known one
    const a = resolveJwtSecret('test', undefined);
    expect(a).toHaveLength(64);
    expect(resolveJwtSecret('test', undefined)).not.toBe(a);
  });

  it('keeps the dev:memory random secret out of production', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { spawnSync } = await import('node:child_process');
    // 1. Only the dev:memory script imports the module that generates a random secret.
    const src = path.resolve(process.cwd(), 'src');
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, f.name);
        if (f.isDirectory()) walk(full);
        else if (f.name.endsWith('.ts') && fs.readFileSync(full, 'utf8').includes("'./devMemorySecret'")) importers.push(f.name);
      }
    };
    walk(src);
    expect(importers).toEqual(['devMemoryServer.ts']);
    // 2. The module itself refuses to run in production.
    const tsx = path.resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const run = spawnSync(process.execPath, [tsx, path.join(src, 'scripts', 'devMemorySecret.ts')], {
      env: { ...process.env, NODE_ENV: 'production' },
      encoding: 'utf8',
    });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('must not run with NODE_ENV=production');
  });
});

describe('Module 1 - Facilities', () => {
  let id: string;

  it('lists, searches and filters facilities', async () => {
    const all = await request(app).get('/api/facilities').set(auth(student));
    expect(all.body.data.length).toBe(12);
    const avail = await request(app).get('/api/facilities?available=true').set(auth(student));
    expect(avail.body.data.every((f: { isAvailable: boolean }) => f.isAvailable)).toBe(true);
    const sports = await request(app).get('/api/facilities?category=Sports').set(auth(student));
    expect(sports.body.data.length).toBe(2);
    const search = await request(app).get('/api/facilities?search=auditorium').set(auth(student));
    expect(search.body.data[0].code).toBe('GRT-AUD');
  });

  it('admin creates a facility with an image upload (multipart)', async () => {
    const res = await request(app).post('/api/facilities').set(auth(admin))
      .field('name', 'Media Production Suite').field('code', 'kep-med').field('category', 'Laboratory')
      .field('building', 'Kepler Science Centre').field('capacity', '12').field('amenities', 'Green screen, Mac Studio')
      .field('openingTime', '09:00').field('closingTime', '18:00').field('isAvailable', 'true')
      .attach('image', PNG, 'suite.png');
    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('KEP-MED');
    expect(res.body.data.amenities).toEqual(['Green screen', 'Mac Studio']);
    expect(res.body.data.image.url).toMatch(/\/uploads\/facilities-/);
    id = res.body.data._id;
  });

  it('stores local uploads with an extension from the image type, never the uploader filename', async () => {
    const res = await request(app).patch('/api/auth/me').set(auth(student))
      .attach('avatar', PNG, { filename: 'page.html', contentType: 'image/png' });
    expect(res.status).toBe(200);
    const url: string = res.body.data.avatar.url;
    expect(url).toMatch(/\/uploads\/avatars-[\w-]+\.png$/);
    const file = await request(app).get(new URL(url).pathname);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(file.headers['x-content-type-options']).toBe('nosniff');
    expect(file.headers['content-security-policy']).toContain('sandbox');
  });

  it('never serves non-image files from /uploads', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const { UPLOAD_DIR } = await import('../src/services/storage.service');
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const planted = path.join(UPLOAD_DIR, 'planted-test.html');
    await fs.writeFile(planted, '<script>alert(1)</script>');
    try {
      expect((await request(app).get('/uploads/planted-test.html')).status).toBe(404);
      expect((await request(app).get('/uploads/')).status).toBe(404);
    } finally {
      await fs.unlink(planted);
    }
  });

  it('rejects non-image uploads and invalid hours', async () => {
    const bad = await request(app).post('/api/facilities').set(auth(admin))
      .field('name', 'X Room').field('code', 'XR-1').field('category', 'Laboratory').field('building', 'B').field('capacity', '5')
      .attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(bad.status).toBe(400);
    const hours = await request(app).put(`/api/facilities/${id}`).set(auth(admin)).send({ openingTime: '19:00' });
    expect(hours.status).toBe(400);
  });

  it('updates and deletes a facility', async () => {
    const up = await request(app).put(`/api/facilities/${id}`).set(auth(admin)).send({ capacity: 15, isAvailable: false });
    expect(up.status).toBe(200);
    expect(up.body.data.capacity).toBe(15);
    expect(up.body.data.isAvailable).toBe(false);
    expect((await request(app).delete(`/api/facilities/${id}`).set(auth(admin))).status).toBe(200);
    expect((await request(app).get(`/api/facilities/${id}`).set(auth(admin))).status).toBe(404);
  });

  it('blocks deleting a facility with upcoming bookings', async () => {
    const lab = (await request(app).get('/api/facilities?search=KEP-LAB-A').set(auth(admin))).body.data[0];
    const res = await request(app).delete(`/api/facilities/${lab._id}`).set(auth(admin));
    expect(res.status).toBe(409);
  });
});

describe('Module 2 - Reservations', () => {
  let labId: string;
  let hubId: string;
  let resId: string;

  beforeAll(async () => {
    const list = (await request(app).get('/api/facilities').set(auth(student))).body.data;
    labId = list.find((f: { code: string }) => f.code === 'KEP-LAB-A')._id;
    hubId = list.find((f: { code: string }) => f.code === 'INV-HUB')._id;
  });

  it('creates a pending reservation', async () => {
    const res = await request(app).post('/api/reservations').set(auth(student))
      .send({ facility: labId, date: dayOffset(4), startTime: '10:00', endTime: '12:00', purpose: 'Group study', attendees: 4 });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Pending');
    expect(res.body.data.facility.name).toBe('Kepler Computing Lab A');
    resId = res.body.data._id;
  });

  it('prevents overlapping bookings (409) but allows back-to-back slots', async () => {
    const clash = await request(app).post('/api/reservations').set(auth(student2))
      .send({ facility: labId, date: dayOffset(4), startTime: '11:00', endTime: '13:00', purpose: 'Overlap' });
    expect(clash.status).toBe(409);
    const next = await request(app).post('/api/reservations').set(auth(student2))
      .send({ facility: labId, date: dayOffset(4), startTime: '12:00', endTime: '13:00', purpose: 'Back to back' });
    expect(next.status).toBe(201);
  });

  it('enforces business rules: past dates, opening hours, capacity, unavailable facility', async () => {
    const base = { facility: labId, startTime: '10:00', endTime: '11:00', purpose: 'Rules' };
    expect((await request(app).post('/api/reservations').set(auth(student)).send({ ...base, date: dayOffset(-1) })).status).toBe(400);
    expect((await request(app).post('/api/reservations').set(auth(student)).send({ ...base, date: dayOffset(5), startTime: '06:00' })).status).toBe(400);
    expect((await request(app).post('/api/reservations').set(auth(student)).send({ ...base, date: dayOffset(5), attendees: 500 })).status).toBe(400);
    expect((await request(app).post('/api/reservations').set(auth(student)).send({ ...base, date: dayOffset(5), endTime: '09:00' })).status).toBe(400);
    const chem = (await request(app).get('/api/facilities?search=KEP-CHEM').set(auth(student))).body.data[0];
    expect((await request(app).post('/api/reservations').set(auth(student)).send({ ...base, facility: chem._id, date: dayOffset(5) })).status).toBe(400);
  });

  it('students only see their own reservations', async () => {
    const mine = await request(app).get('/api/reservations').set(auth(student));
    const ids = new Set(mine.body.data.map((r: { user: { email: string } }) => r.user.email));
    expect([...ids]).toEqual([STUDENT.email]);
    const other = await request(app).get('/api/reservations').set(auth(student2));
    const foreign = other.body.data[0]._id;
    expect((await request(app).get(`/api/reservations/${foreign}`).set(auth(student))).status).toBe(404);
  });

  it('owner edits a pending reservation', async () => {
    const res = await request(app).put(`/api/reservations/${resId}`).set(auth(student)).send({ startTime: '09:00', endTime: '11:00' });
    expect(res.status).toBe(200);
    expect(res.body.data.startTime).toBe('09:00');
  });

  it('admin approves a paid facility booking -> payment is generated', async () => {
    const r = await request(app).post('/api/reservations').set(auth(student))
      .send({ facility: hubId, date: dayOffset(6), startTime: '13:00', endTime: '15:00', purpose: 'Prototype build' });
    const approved = await request(app).patch(`/api/reservations/${r.body.data._id}/status`).set(auth(admin)).send({ status: 'Approved', adminNote: 'Enjoy!' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('Approved');
    expect(approved.body.data.payment.amount).toBe(30); // 2h x $15
    // cancelling removes the unpaid invoice
    const cancel = await request(app).patch(`/api/reservations/${r.body.data._id}/cancel`).set(auth(student));
    expect(cancel.body.data.status).toBe('Cancelled');
    expect(cancel.body.data.payment).toBeNull();
  });

  it('rejects invalid status transitions and student approvals', async () => {
    expect((await request(app).patch(`/api/reservations/${resId}/status`).set(auth(student)).send({ status: 'Approved' })).status).toBe(403);
    await request(app).patch(`/api/reservations/${resId}/status`).set(auth(admin)).send({ status: 'Rejected' });
    expect((await request(app).patch(`/api/reservations/${resId}/status`).set(auth(admin)).send({ status: 'Approved' })).status).toBe(400);
    expect((await request(app).patch(`/api/reservations/${resId}/cancel`).set(auth(student))).status).toBe(400);
  });

  it('refuses to approve a pending booking that overlaps an approved one, whatever order the database returns', async () => {
    // Overlapping requests can only coexist after a race (both validated before either was saved), so the
    // state is created directly in the database.
    const { Reservation } = await import('../src/models/Reservation');
    const { User } = await import('../src/models/User');
    const s1 = await User.findOne({ email: STUDENT.email });
    const s2 = await User.findOne({ email: STUDENT2.email });
    const base = { facility: labId, date: dayOffset(8), purpose: 'Race test', attendees: 2 };
    const pendingOther = await Reservation.create({ ...base, reference: 'RSV-RACE01', user: s2!._id, startTime: '10:00', endTime: '11:00', startMinutes: 600, endMinutes: 660, status: 'Pending' });
    const approved = await Reservation.create({ ...base, reference: 'RSV-RACE02', user: s2!._id, startTime: '10:30', endTime: '11:30', startMinutes: 630, endMinutes: 690, status: 'Approved' });
    const candidate = await Reservation.create({ ...base, reference: 'RSV-RACE03', user: s1!._id, startTime: '10:00', endTime: '12:00', startMinutes: 600, endMinutes: 720, status: 'Pending' });

    // MongoDB gives no ordering guarantee for findOne. The current index happens to return 'Approved' before
    // 'Pending', which hid the original bug (approval looked only at the FIRST overlapping booking). Force the
    // opposite order - pending rows first, as a collection scan or another index could return them - so the
    // check must not depend on ordering.
    const realFindOne = Reservation.findOne.bind(Reservation);
    const spy = vi.spyOn(Reservation, 'findOne').mockImplementation(
      ((filter: Record<string, unknown>, ...rest: unknown[]) =>
        (realFindOne as (...a: unknown[]) => ReturnType<typeof Reservation.findOne>)(filter, ...rest).sort({ status: -1, _id: 1 })) as typeof Reservation.findOne,
    );
    try {
      const res = await request(app).patch(`/api/reservations/${candidate._id}/status`).set(auth(admin)).send({ status: 'Approved' });
      expect(res.status).toBe(409);
      expect(res.body.message).toContain('RSV-RACE02');
      expect((await Reservation.findById(candidate._id))!.status).toBe('Pending');

      // A pending overlap alone does not block approval; once one is approved, the other is blocked.
      await approved.deleteOne();
      const ok2 = await request(app).patch(`/api/reservations/${candidate._id}/status`).set(auth(admin)).send({ status: 'Approved' });
      expect(ok2.status).toBe(200);
      const blocked = await request(app).patch(`/api/reservations/${pendingOther._id}/status`).set(auth(admin)).send({ status: 'Approved' });
      expect(blocked.status).toBe(409);
    } finally {
      spy.mockRestore();
      await Reservation.deleteMany({ reference: { $in: ['RSV-RACE01', 'RSV-RACE02', 'RSV-RACE03'] } });
    }
  });

  it('returns booked slots for availability', async () => {
    const res = await request(app).get(`/api/facilities/${labId}/availability?date=${dayOffset(4)}`).set(auth(student));
    expect(res.status).toBe(200);
    expect(res.body.data.booked.length).toBe(1); // the rejected one is excluded
  });
});

describe('Module 3 - Staff', () => {
  let id: string;
  it('lists, searches and filters staff by department', async () => {
    const dept = await request(app).get('/api/staff?department=Estates%20%26%20Facilities').set(auth(student));
    expect(dept.body.data.length).toBe(4);
    const search = await request(app).get('/api/staff?search=menon').set(auth(student));
    expect(search.body.data[0].fullName).toBe('Dr. Rahul Menon');
    const depts = await request(app).get('/api/staff/departments').set(auth(student));
    expect(depts.body.data.find((d: { name: string }) => d.name === 'Software Engineering').count).toBe(2);
  });
  it('admin full CRUD with photo upload', async () => {
    const c = await request(app).post('/api/staff').set(auth(admin))
      .field('staffId', 'stf0200').field('title', 'Dr.').field('firstName', 'Iris').field('lastName', 'Vance')
      .field('jobTitle', 'Lecturer in AI').field('department', 'Computer Science').field('email', 'iris.vance@northbridge.edu')
      .attach('photo', PNG, 'iris.png');
    expect(c.status).toBe(201);
    expect(c.body.data.photo.url).toBeTruthy();
    id = c.body.data._id;
    const dup = await request(app).post('/api/staff').set(auth(admin)).send({
      staffId: 'STF0201', firstName: 'A', lastName: 'B', jobTitle: 'Tutor', department: 'Computer Science', email: 'iris.vance@northbridge.edu',
    });
    expect(dup.status).toBe(409);
    const u = await request(app).put(`/api/staff/${id}`).set(auth(admin)).send({ jobTitle: 'Senior Lecturer in AI' });
    expect(u.body.data.jobTitle).toBe('Senior Lecturer in AI');
    expect((await request(app).delete(`/api/staff/${id}`).set(auth(admin))).status).toBe(200);
  });
});

describe('Module 4 - Payments', () => {
  it('students see only their payments and a summary', async () => {
    const list = await request(app).get('/api/payments').set(auth(student));
    expect(list.body.data.length).toBeGreaterThan(0);
    expect(list.body.data.every((p: { student: { email: string } }) => p.student.email === STUDENT.email)).toBe(true);
    const sum = await request(app).get('/api/payments/summary').set(auth(student));
    expect(sum.body.data.outstanding).toBeGreaterThan(0);
  });

  it('admin CRUD + student simulated pay', async () => {
    const users = await request(app).get('/api/users?role=student&search=peter').set(auth(admin));
    const studentId = users.body.data[0]._id;
    const c = await request(app).post('/api/payments').set(auth(admin))
      .send({ student: studentId, type: 'Exam Fee', description: 'Late registration fee', amount: 25, dueDate: dayOffset(10) });
    expect(c.status).toBe(201);
    expect(c.body.data.status).toBe('Pending');
    const id = c.body.data._id;
    expect((await request(app).post(`/api/payments/${id}/pay`).set(auth(student2)).send({ method: 'Card' })).status).toBe(404);
    const paid = await request(app).post(`/api/payments/${id}/pay`).set(auth(student)).send({ method: 'Card' });
    expect(paid.body.data.status).toBe('Paid');
    expect(paid.body.data.paidAt).toBeTruthy();
    expect((await request(app).post(`/api/payments/${id}/pay`).set(auth(student)).send({ method: 'Card' })).status).toBe(400);
    const up = await request(app).put(`/api/payments/${id}`).set(auth(admin)).send({ status: 'Refunded' });
    expect(up.body.data.status).toBe('Refunded');
    expect((await request(app).delete(`/api/payments/${id}`).set(auth(admin))).status).toBe(200);
  });

  it('validates payment input', async () => {
    const res = await request(app).post('/api/payments').set(auth(admin)).send({ student: 'x', amount: -1 });
    expect(res.status).toBe(400);
  });
});

describe('Module 5 - Complaints & maintenance', () => {
  let id: string;
  it('student submits a request with photo attachments', async () => {
    const res = await request(app).post('/api/complaints').set(auth(student))
      .field('type', 'Maintenance').field('category', 'Electrical').field('title', 'Socket not working')
      .field('description', 'The power socket at desk 14 in the library does not work.').field('location', 'Aldridge L2')
      .attach('attachments', PNG, 'a.png').attach('attachments', PNG, 'b.png');
    expect(res.status).toBe(201);
    expect(res.body.data.ticketNo).toMatch(/^MNT-/);
    expect(res.body.data.attachments.length).toBe(2);
    expect(res.body.data.status).toBe('Submitted');
    id = res.body.data._id;
  });

  it('admin assigns staff, updates status and responds (history kept)', async () => {
    const staff = (await request(app).get('/api/staff?search=Nowak').set(auth(admin))).body.data[0];
    const res = await request(app).patch(`/api/complaints/${id}/manage`).set(auth(admin))
      .send({ status: 'In Progress', assignedTo: staff._id, adminResponse: 'Electrician on the way' });
    expect(res.status).toBe(200);
    expect(res.body.data.assignedTo.lastName).toBe('Nowak');
    expect(res.body.data.history.map((h: { status: string }) => h.status)).toEqual(['Submitted', 'In Progress']);
    expect((await request(app).put(`/api/complaints/${id}`).set(auth(student)).send({ title: 'Edited title' })).status).toBe(400);
    expect((await request(app).delete(`/api/complaints/${id}`).set(auth(student))).status).toBe(400);
    const done = await request(app).patch(`/api/complaints/${id}/manage`).set(auth(admin)).send({ status: 'Resolved' });
    expect(done.body.data.resolvedAt).toBeTruthy();
  });

  it('validates and scopes complaints', async () => {
    expect((await request(app).post('/api/complaints').set(auth(student)).send({ type: 'Maintenance', title: 'x' })).status).toBe(400);
    const other = await request(app).get('/api/complaints').set(auth(student2));
    expect(other.body.data.every((c: { user: { email: string } }) => c.user.email === STUDENT2.email)).toBe(true);
    expect((await request(app).get(`/api/complaints/${id}`).set(auth(student2))).status).toBe(404);
    expect((await request(app).post('/api/complaints').set(auth(admin)).send({})).status).toBe(403);
  });
});

describe('Module 6 - Visitors', () => {
  let id: string;
  it('student registers a visitor (Pending) with host validation', async () => {
    const missingHost = await request(app).post('/api/visitors').set(auth(student)).send({
      visitorName: 'Tom Jackson', phone: '+1 555 123 4567', purpose: 'Visit', hostType: 'Staff', visitDate: dayOffset(0), expectedArrival: '15:00',
    });
    expect(missingHost.status).toBe(400);
    const res = await request(app).post('/api/visitors').set(auth(student)).send({
      visitorName: 'Tom Jackson', phone: '+1 555 123 4567', purpose: 'Family visit', hostType: 'Self', visitDate: dayOffset(0), expectedArrival: '15:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Pending');
    expect(res.body.data.passCode).toMatch(/^VIS-/);
    id = res.body.data._id;
  });

  it('cannot check in before approval; full approve -> check-in -> check-out flow', async () => {
    expect((await request(app).patch(`/api/visitors/${id}/check-in`).set(auth(admin))).status).toBe(400);
    const ap = await request(app).patch(`/api/visitors/${id}/review`).set(auth(admin)).send({ status: 'Approved' });
    expect(ap.body.data.status).toBe('Approved');
    const pass = await request(app).get(`/api/visitors/pass/${ap.body.data.passCode}`).set(auth(admin));
    expect(pass.body.data._id).toBe(id);
    const ci = await request(app).patch(`/api/visitors/${id}/check-in`).set(auth(admin));
    expect(ci.body.data.status).toBe('Checked In');
    const co = await request(app).patch(`/api/visitors/${id}/check-out`).set(auth(admin));
    expect(co.body.data.status).toBe('Checked Out');
    expect(co.body.data.checkOutAt).toBeTruthy();
  });

  it('admin-registered visitors are pre-approved; students cannot review', async () => {
    const res = await request(app).post('/api/visitors').set(auth(admin)).send({
      visitorName: 'Inspector Gray', phone: '+1 555 222 3333', purpose: 'Fire safety audit', hostType: 'Department',
      hostDepartment: 'Estates & Facilities', visitDate: dayOffset(1), expectedArrival: '10:00',
    });
    expect(res.body.data.status).toBe('Approved');
    expect((await request(app).patch(`/api/visitors/${res.body.data._id}/review`).set(auth(student)).send({ status: 'Approved' })).status).toBe(403);
  });
});

describe('Module 7 - News & Events', () => {
  it('lists published news newest first and upcoming events soonest first', async () => {
    const n = await request(app).get('/api/news?type=News').set(auth(student));
    expect(n.status).toBe(200);
    expect(n.body.data.length).toBeGreaterThan(0);
    expect(n.body.data.every((x: { type: string }) => x.type === 'News')).toBe(true);
    const e = await request(app).get('/api/news?type=Event&scope=upcoming').set(auth(student));
    const dates = e.body.data.map((x: { eventDate: string }) => x.eventDate);
    expect(dates.length).toBeGreaterThan(1);
    expect([...dates].sort()).toEqual(dates);
    expect(dates.every((d: string) => d >= dayOffset(0))).toBe(true);
  });

  it('admin creates an event with an image upload; students cannot create', async () => {
    const res = await request(app).post('/api/news').set(auth(admin))
      .field('type', 'Event').field('title', 'Robotics showcase').field('summary', 'Student robots on show in the Innovation Hub.')
      .field('category', 'Clubs & Societies').field('eventDate', dayOffset(3)).field('startTime', '14:00').field('endTime', '16:00')
      .field('location', 'Innovation Hub').attach('image', PNG, { filename: 'event.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.image.url).toMatch(/^http/);
    expect((await request(app).post('/api/news').set(auth(student)).send({ type: 'News', title: 'Nope', summary: 'Students cannot post news.' })).status).toBe(403);
  });

  it('validates input: events need a date, end after start, news clears event fields', async () => {
    const noDate = await request(app).post('/api/news').set(auth(admin)).send({ type: 'Event', title: 'Mystery event', summary: 'An event without a date.' });
    expect(noDate.status).toBe(400);
    expect(noDate.body.errors.eventDate).toBeDefined();
    const badTime = await request(app).post('/api/news').set(auth(admin)).send({ type: 'Event', title: 'Backwards', summary: 'Ends before it starts.', eventDate: dayOffset(2), startTime: '15:00', endTime: '14:00' });
    expect(badTime.status).toBe(400);
    const newsPost = await request(app).post('/api/news').set(auth(admin)).send({ type: 'News', title: 'Plain news', summary: 'News posts have no event date.', eventDate: dayOffset(2) });
    expect(newsPost.status).toBe(201);
    expect(newsPost.body.data.eventDate).toBeUndefined();
  });

  it('drafts are hidden from students; admin can publish, update and delete', async () => {
    const draft = await request(app).post('/api/news').set(auth(admin)).send({ type: 'News', title: 'Draft notice', summary: 'Not visible to students yet.', isPublished: false });
    const id = draft.body.data._id;
    expect((await request(app).get(`/api/news/${id}`).set(auth(student))).status).toBe(404);
    const list = await request(app).get('/api/news?type=News').set(auth(student));
    expect(list.body.data.some((x: { _id: string }) => x._id === id)).toBe(false);
    const pub = await request(app).put(`/api/news/${id}`).set(auth(admin)).send({ isPublished: true, title: 'Published notice' });
    expect(pub.status).toBe(200);
    expect((await request(app).get(`/api/news/${id}`).set(auth(student))).body.data.title).toBe('Published notice');
    expect((await request(app).delete(`/api/news/${id}`).set(auth(admin))).status).toBe(200);
    expect((await request(app).get(`/api/news/${id}`).set(auth(admin))).status).toBe(404);
  });
});

describe('Security', () => {
  it('redacts MongoDB credentials and secret env values from log text', async () => {
    const { redact, describeMongoUri } = await import('../src/utils/redact');
    // Fake value, assembled from parts so secret scanners don't mistake the fixture for a real leak.
    const fakePassword = ['not', 'a', 'real', 'pw'].join('-');
    const uri = `mongodb+srv://demo-user:${fakePassword}@cluster0.example.mongodb.net/campusflow?retryWrites=true`;
    expect(redact(new Error(`failed for ${uri}`))).not.toContain(fakePassword);
    expect(redact(`failed for ${uri}`)).toContain('***:***@cluster0.example.mongodb.net');
    expect(describeMongoUri(uri)).toBe('mongodb+srv://cluster0.example.mongodb.net/campusflow');
    process.env.CLOUDINARY_API_SECRET = 'cloud-secret-value-123';
    expect(redact('signature mismatch for cloud-secret-value-123')).not.toContain('cloud-secret-value-123');
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it('students never receive administrator account IDs', async () => {
    const adminId = String((await request(app).get('/api/auth/me').set(auth(admin))).body.data._id);
    const paths = ['/api/news', '/api/reservations', '/api/visitors', '/api/complaints', '/api/payments', '/api/facilities'];
    for (const p of paths) {
      const res = await request(app).get(p).set(auth(student));
      expect(res.status, p).toBe(200);
      expect(JSON.stringify(res.body), p).not.toContain(adminId);
    }
    // Display names are kept where the app shows them ("Posted by ...").
    const news = (await request(app).get('/api/news').set(auth(student))).body.data;
    expect(news.find((n: { createdBy?: unknown }) => n.createdBy)?.createdBy).toEqual({ name: expect.any(String) });
    // Administrators still get the full record.
    expect(JSON.stringify((await request(app).get('/api/reservations').set(auth(admin))).body)).toContain(adminId);
  });

  it('refuses plain HTTP when HTTPS is required (except health checks and localhost)', async () => {
    const { createApp } = await import('../src/app');
    const strict = createApp({ requireHttps: true });
    const plain = await request(strict).get('/api/auth/me').set('Host', 'api.example.com');
    expect(plain.status).toBe(403);
    expect(plain.body.message).toMatch(/https/i);
    const viaProxy = await request(strict).get('/api/auth/me').set('Host', 'api.example.com').set('X-Forwarded-Proto', 'https');
    expect(viaProxy.status).toBe(401); // reached the API (no token), not blocked
    expect((await request(strict).get('/api/health').set('Host', 'api.example.com')).status).toBe(200);
    expect((await request(strict).get('/api/auth/me').set('Host', 'localhost')).status).toBe(401);
  });

  it('CORS: no wildcard in production; only listed origins get access', async () => {
    const { resolveCorsOrigins } = await import('../src/config/env');
    expect(resolveCorsOrigins('production', '*')).toEqual([]);
    expect(resolveCorsOrigins('production', undefined)).toEqual([]);
    expect(resolveCorsOrigins('production', 'https://a.example, *')).toEqual(['https://a.example']);
    expect(resolveCorsOrigins('development', undefined)).toBe('*');

    const { createApp } = await import('../src/app');
    const none = createApp({ corsOrigins: [] });
    const blocked = await request(none).get('/api/health').set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
    const listed = createApp({ corsOrigins: ['https://app.example'] });
    const okRes = await request(listed).get('/api/health').set('Origin', 'https://app.example');
    expect(okRes.headers['access-control-allow-origin']).toBe('https://app.example');
    const other = await request(listed).get('/api/health').set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('health check never exposes configuration values', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/mongodb|secret|password/i);
  });
});

describe('Dashboards & errors', () => {
  it('returns admin and student dashboards', async () => {
    const a = await request(app).get('/api/dashboard/admin').set(auth(admin));
    expect(a.status).toBe(200);
    expect(a.body.data.counts.facilities).toBeGreaterThan(0);
    expect(a.body.data.reservationsNext7Days.length).toBe(7);
    const s = await request(app).get('/api/dashboard/student').set(auth(student));
    expect(s.status).toBe(200);
    expect(s.body.data.upcomingReservations.length).toBeGreaterThan(0);
  });

  it('returns 404 for unknown routes and 400 for malformed ids', async () => {
    expect((await request(app).get('/api/nope').set(auth(admin))).status).toBe(404);
    expect((await request(app).get('/api/facilities/not-an-id').set(auth(admin))).status).toBe(400);
  });
});
