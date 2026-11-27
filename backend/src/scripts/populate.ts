/**
 * Adds demo facilities, upcoming events and news to the configured database (e.g. MongoDB Atlas)
 * WITHOUT deleting or changing anything that already exists.
 *
 *   npm run populate              # add what's missing
 *   npm run populate -- --dry-run # show what would be added, write nothing
 *
 * Safe to run repeatedly: a facility is matched by its code and a post by its type + title;
 * anything already present is skipped, never overwritten. Images are copied into Cloudinary with
 * fixed public IDs (reused on re-runs); without Cloudinary the original image URL is stored instead.
 */
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { cloudinaryEnabled, env } from '../config/env';
import { Facility, News, User } from '../models';
import type { FileRef } from '../models/common';
import { uploadImageFromUrl } from '../services/storage.service';
import { todayISO } from '../utils/codes';
import { redact } from '../utils/redact';
import { DEMO_EVENTS, DEMO_FACILITIES, DEMO_NEWS, unsplashUrl } from './demoContent';

const dryRun = process.argv.includes('--dry-run');

function addDaysISO(days: number): string {
  const [y, m, d] = todayISO().split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Cloudinary copy of the photo, or the original URL marked as external ("seed:" is never deleted from Cloudinary). */
async function image(photo: string, folder: string, name: string): Promise<FileRef> {
  try {
    const ref = await uploadImageFromUrl(unsplashUrl(photo), folder, slug(name));
    if (ref) return ref;
  } catch (err) {
    console.warn(`  ! Cloudinary upload failed for "${name}", using the original image URL: ${redact(err)}`);
  }
  return { url: unsplashUrl(photo), publicId: `seed:${photo}` };
}

async function main() {
  await connectDatabase(env.mongoUri);
  const admin = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 });
  if (!admin) throw new Error('No administrator account found. Run `npm run create-admin` first.');
  console.log(`${dryRun ? '[dry run] ' : ''}Images: ${cloudinaryEnabled ? 'Cloudinary' : 'original URLs (Cloudinary not configured)'}`);

  const totals = { facilities: [0, 0], events: [0, 0], news: [0, 0] }; // [added, skipped]

  console.log('\nFacilities');
  for (const f of DEMO_FACILITIES) {
    if (await Facility.exists({ code: f.code })) {
      totals.facilities[1]++;
      console.log(`  = ${f.name} (${f.code}) already exists - skipped`);
      continue;
    }
    totals.facilities[0]++;
    if (dryRun) { console.log(`  + would add ${f.name} (${f.code})`); continue; }
    const { photo, ...fields } = f;
    await Facility.create({ ...fields, image: await image(photo, 'facilities', f.code), createdBy: admin._id });
    console.log(`  + added ${f.name} (${f.code})`);
  }

  for (const [label, posts, key] of [['Upcoming events', DEMO_EVENTS, 'events'], ['News', DEMO_NEWS, 'news']] as const) {
    console.log(`\n${label}`);
    for (const p of posts) {
      if (await News.exists({ type: p.type, title: p.title })) {
        totals[key][1]++;
        console.log(`  = ${p.title} already exists - skipped`);
        continue;
      }
      totals[key][0]++;
      const when = p.type === 'Event' ? addDaysISO(p.days) : `published ${p.days} day(s) ago`;
      if (dryRun) { console.log(`  + would add ${p.title} (${when})`); continue; }
      const { photo, days, ...fields } = p;
      const published = new Date(Date.now() - days * 86_400_000);
      await News.create({
        ...fields,
        ...(p.type === 'Event' ? { eventDate: addDaysISO(days) } : { createdAt: published, updatedAt: published }),
        image: await image(photo, p.type === 'Event' ? 'events' : 'news', p.title),
        isPublished: true,
        createdBy: admin._id,
      });
      console.log(`  + added ${p.title} (${when})`);
    }
  }

  const v = dryRun ? 'would add' : 'added';
  console.log(`\nDone: ${v} ${totals.facilities[0]} facilities, ${totals.events[0]} events, ${totals.news[0]} news articles` +
    ` (skipped ${totals.facilities[1] + totals.events[1] + totals.news[1]} that already existed). Nothing was deleted or changed.`);
}

main()
  .catch((err) => {
    console.error('Populate failed:', redact(err));
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
