import dns from 'node:dns';
import mongoose from 'mongoose';
import { describeMongoUri, redact } from '../utils/redact';

/**
 * Connects Mongoose to MongoDB (Atlas in production).
 * Logs only the host and database name - the username and password in MONGODB_URI are never printed.
 */
export async function connectDatabase(uri: string): Promise<void> {
  if (!uri) {
    throw new Error('MONGODB_URI is not set (or is empty). Add your MongoDB Atlas connection string to backend/.env and SAVE the file (local), or to the Render environment variables (production).');
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv:// - copy it from Atlas > Connect > Drivers.');
  }
  // "user:password.mongodb.net" (the "@cluster" part was lost) - but "127.0.0.1:27017" is a host and port, not credentials.
  const authority = uri.replace(/^mongodb(\+srv)?:\/\//, '').split(/[/?]/)[0];
  if (!authority.includes('@') && /:(?!\d+(,|$))/.test(authority)) {
    throw new Error(
      'MONGODB_URI has a username and password but no "@cluster-host" part. Expected shape: ' +
        'mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/campusflow?retryWrites=true&w=majority ' +
        '- copy the string again from Atlas > Connect > Drivers and replace only <db_password>.',
    );
  }

  if (uri.startsWith('mongodb+srv://')) useWorkingDnsForSrv();

  mongoose.set('strictQuery', true);
  // Atlas's default string ends in ".mongodb.net/" with no database - default to "campusflow" instead of "test".
  const hasDbInUri = /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);
  const dbName = hasDbInUri ? undefined : 'campusflow';
  const target = describeMongoUri(uri) + (dbName ? ` (database "${dbName}")` : '');
  console.log(`[db] connecting to ${target} ...`);

  mongoose.connection.on('disconnected', () => console.warn('[db] disconnected from MongoDB'));
  mongoose.connection.on('reconnected', () => console.log('[db] reconnected to MongoDB'));
  mongoose.connection.on('error', (err) => console.error('[db] connection error:', redact(err)));

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000, appName: 'campusflow-api', ...(dbName ? { dbName } : {}) });
  } catch (err) {
    throw new Error(`Could not connect to MongoDB (${target}): ${redact(err)}${atlasHint(err)}`);
  }
  console.log(`[db] connected (database "${mongoose.connection.name}")`);
}

/**
 * mongodb+srv:// needs a DNS SRV lookup. On some Windows machines Node cannot read the system DNS
 * settings and falls back to 127.0.0.1, where nothing answers (error: querySrv ECONNREFUSED), even
 * though the browser and Windows resolve the host fine. Only in that case, use public resolvers.
 * Override with DNS_SERVERS=1.1.1.1,8.8.8.8 (comma-separated) if needed.
 */
function useWorkingDnsForSrv() {
  const custom = (process.env.DNS_SERVERS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const current = dns.getServers();
  const onlyLoopback = current.length === 0 || current.every((s) => /^(127\.|::1$|\[::1\])/.test(s));
  const servers = custom.length ? custom : onlyLoopback ? ['1.1.1.1', '8.8.8.8'] : null;
  if (!servers) return;
  dns.setServers(servers);
  dns.promises.setServers(servers);
  console.log(`[db] using DNS servers ${servers.join(', ')} for the Atlas lookup`);
}

/** Friendly hints for the most common Atlas setup mistakes. */
function atlasHint(err: unknown): string {
  const msg = String((err as Error)?.message ?? err).toLowerCase();
  if (msg.includes('authentication failed') || msg.includes('bad auth')) {
    return '\n  Hint: the database username or password in MONGODB_URI is wrong (Atlas > Database Access). URL-encode special characters in the password.';
  }
  if (msg.includes('querysrv') && (msg.includes('econnrefused') || msg.includes('etimeout'))) {
    return '\n  Hint: the DNS lookup for the cluster was refused/timed out (a DNS problem on this machine, not a wrong host). Set DNS_SERVERS=1.1.1.1,8.8.8.8 in backend/.env and try again.';
  }
  if (msg.includes('enotfound') || msg.includes('querysrv')) {
    return '\n  Hint: the cluster host name looks wrong - copy the string again from Atlas > Connect > Drivers.';
  }
  if (msg.includes('whitelist') || msg.includes('timed out') || msg.includes('server selection') || msg.includes('econnrefused')) {
    return '\n  Hint: Atlas may be blocking this machine. Atlas > Network Access: add your current IP (local) or 0.0.0.0/0 (Render).';
  }
  return '';
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
