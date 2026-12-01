import { createHash } from 'node:crypto';
import { rename, writeFile } from 'node:fs/promises';

export function requireDisposableDatabase(value = process.env.DATABASE_URL) {
  const target = value ? new URL(value) : null;
  if (!target || !['postgres:', 'postgresql:'].includes(target.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
      target.pathname !== '/pokedex_security_test' || target.search || target.hash) {
    throw new Error('Writes require a verified disposable loopback pokedex_security_test database');
  }
  return target.host + target.pathname;
}

export function requireLegacyReset() {
  if (!process.argv.includes('--allow-legacy-reset')) throw new Error('Legacy seed is disabled by default. See docs/DATA_SYNC.md');
  requireDisposableDatabase();
}

export function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function writePlan(file: string, value: unknown) {
  const document = JSON.stringify(value, null, 2) + '\n';
  const temporary = file + '.' + process.pid + '.tmp';
  await writeFile(temporary, document, { mode: 0o600, flag: 'wx' });
  await rename(temporary, file);
  console.log(JSON.stringify({ file, sha256: hash(document) }));
}

export function requireReviewedPlan(document: string, digest: string | undefined, target: string) {
  if (hash(document) !== digest || target !== requireDisposableDatabase()) {
    throw new Error('The plan digest or database target differs from the reviewed plan');
  }
}

export function databaseTarget() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  return url.host + url.pathname;
}

export const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
