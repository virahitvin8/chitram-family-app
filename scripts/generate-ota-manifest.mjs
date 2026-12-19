import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const versionMeta = JSON.parse(fs.readFileSync(path.resolve('./src/app/version.json'), 'utf8'));
const distDir = path.resolve('./dist');
const zipPath = path.join(distDir, 'familyplayer-ota-bundle.zip');
const manifestPath = path.join(distDir, 'ota-manifest.json');

const version =
  process.env.VITE_APP_VERSION ||
  `${versionMeta.appVersion}${process.env.COMMIT_REF ? '' : ''}`;

let hasZip = false;
try {
  execSync('command -v zip', { stdio: 'ignore' });
  hasZip = true;
} catch {}

let sha256 = '';
let bytes = 0;
if (hasZip && fs.existsSync(distDir)) {
  const tmpZip = path.resolve('./familyplayer-ota-bundle.tmp.zip');
  execSync(`(cd "${distDir}" && zip -rq "${tmpZip}" . -x "familyplayer-ota-bundle.zip" "ota-manifest.json")`);
  const buf = fs.readFileSync(tmpZip);
  sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  bytes = buf.length;
  fs.copyFileSync(tmpZip, zipPath);
  fs.unlinkSync(tmpZip);
}

const deployUrl = (process.env.URL || process.env.DEPLOY_PRIME_URL || '').replace(/\/$/, '');
const bundleUrl =
  hasZip && deployUrl
    ? `${deployUrl}/familyplayer-ota-bundle.zip`
    : 'https://aorljuausaulfewubqze.supabase.co/storage/v1/object/public/ota-bundles/familyplayer-ota-bundle.zip';

const manifest = {
  version,
  minNativeVersionCode: Number(versionMeta.minNativeVersionCode || 4),
  sha256,
  bytes,
  bundleUrl,
  apkUrl: 'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk',
  notes: 'FamilyPlayer v5 Resilience Core + Astra Offline GNSS/AI/Mesh',
  publishedAt: new Date().toISOString(),
};

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Generated ${manifestPath} (v${manifest.version}, bundleUrl=${manifest.bundleUrl})`);
