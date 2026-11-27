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
  const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  if (afterScheme.includes(':') && !afterScheme.includes('@')) {
    throw new Error(
      'MONGODB_URI has a username and password but no "@cluster-host" part. Expected shape: ' +
        'mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/campusflow?retryWrites=true&w=majority ' +
        '- copy the string again from Atlas > Connect > Drivers and replace only <db_password>.',
    );
  }

  mongoose.set('strictQuery', true);
  const target = describeMongoUri(uri);
  console.log(`[db] connecting to ${target} ...`);

  mongoose.connection.on('disconnected', () => console.warn('[db] disconnected from MongoDB'));
  mongoose.connection.on('reconnected', () => console.log('[db] reconnected to MongoDB'));
  mongoose.connection.on('error', (err) => console.error('[db] connection error:', redact(err)));

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000, appName: 'campusflow-api' });
  } catch (err) {
    throw new Error(`Could not connect to MongoDB (${target}): ${redact(err)}${atlasHint(err)}`);
  }
  console.log(`[db] connected (database "${mongoose.connection.name}")`);
}

/** Friendly hints for the most common Atlas setup mistakes. */
function atlasHint(err: unknown): string {
  const msg = String((err as Error)?.message ?? err).toLowerCase();
  if (msg.includes('authentication failed') || msg.includes('bad auth')) {
    return '\n  Hint: the database username or password in MONGODB_URI is wrong (Atlas > Database Access). URL-encode special characters in the password.';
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
