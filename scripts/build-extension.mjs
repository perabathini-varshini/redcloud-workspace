import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const EXT_DIR = path.join(ROOT, 'akatsuki-dashboard');
const ICONS_DIR = path.join(EXT_DIR, 'assets', 'icons');
const PUBLIC_EXT_DIR = path.join(ROOT, 'public', 'akatsuki-dashboard');
const ZIP_OUTPUT = path.join(ROOT, 'public', 'akatsuki-dashboard.zip');

/* --------------------------------------------------------------------------
   1. CRC32 Helper (shared by PNG & ZIP builders)
   -------------------------------------------------------------------------- */
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/* --------------------------------------------------------------------------
   2. Pure Node Anti-Aliased Akatsuki Emblem PNG Generator
   -------------------------------------------------------------------------- */
function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

// Smooth minimum (polynomial smin) for organic Akatsuki cloud silhouette in normalized [-1, 1] space
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function sdAkatsukiCloud(px, py) {
  // Composition of 5 soft-blended lobes creating the iconic Akatsuki cloud shape
  const c1 = sdCircle(px, py, -0.34, 0.08, 0.24);
  const c2 = sdCircle(px, py, -0.10, -0.11, 0.27);
  const c3 = sdCircle(px, py, 0.22, -0.05, 0.25);
  const c4 = sdCircle(px, py, 0.40, 0.12, 0.20);
  const c5 = sdCircle(px, py, 0.04, 0.14, 0.26);
  let d = smin(c1, c2, 0.12);
  d = smin(d, c3, 0.12);
  d = smin(d, c4, 0.10);
  d = smin(d, c5, 0.14);
  return d;
}

function sampleIconColor(nx, ny) {
  const distCenter = Math.hypot(nx, ny);
  // Outside circular icon badge -> transparent
  if (distCenter > 0.96) {
    return [0, 0, 0, 0];
  }

  // Outer dark charcoal emblem disk (#141313) with crisp crimson rim (#A51F2B)
  let r = 20;
  let g = 19;
  let b = 20;

  if (distCenter > 0.87 && distCenter <= 0.96) {
    r = 56;
    g = 43;
    b = 45;
  }
  if (distCenter > 0.78 && distCenter <= 0.83) {
    r = 165;
    g = 31;
    b = 43;
  }

  // Akatsuki red cloud with crisp off-white outline
  const cloudD = sdAkatsukiCloud(nx, ny);
  if (cloudD <= 0.055 && cloudD > 0) {
    // Off-white Akatsuki cloud rim (#F2EEEE)
    return [242, 238, 238, 255];
  }
  if (cloudD <= 0) {
    // Crimson fill (#B32230 -> #8C1924 subtle vertical gradient)
    const t = Math.min(1, Math.max(0, (ny + 0.35) / 0.7));
    const cr = Math.round(186 - t * 44);
    const cg = Math.round(37 - t * 12);
    const cb = Math.round(50 - t * 14);

    // Subtle inner white swirl hints inside cloud lobes
    const sLeft = Math.abs(Math.hypot(nx + 0.25, ny - 0.05) - 0.11);
    const sRight = Math.abs(Math.hypot(nx - 0.22, ny - 0.03) - 0.10);
    if ((sLeft < 0.022 && nx < -0.18 && ny < 0.11) || (sRight < 0.022 && nx > 0.16 && ny > -0.05)) {
      return [242, 238, 238, 255];
    }

    return [cr, cg, cb, 255];
  }

  return [r, g, b, 255];
}

function generateIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const sub = 4; // 4x4 supersampling for clean anti-aliased edges

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;

      for (let sy = 0; sy < sub; sy += 1) {
        for (let sx = 0; sx < sub; sx += 1) {
          const nx = ((x + (sx + 0.5) / sub) / size) * 2 - 1;
          const ny = ((y + (sy + 0.5) / sub) / size) * 2 - 1;
          const [r, g, b, a] = sampleIconColor(nx, ny);
          sr += r * (a / 255);
          sg += g * (a / 255);
          sb += b * (a / 255);
          sa += a;
        }
      }

      const samples = sub * sub;
      const avgA = sa / samples;
      const idx = (y * size + x) * 4;
      if (avgA > 0) {
        rgba[idx] = Math.min(255, Math.round((sr / samples) / (avgA / 255)));
        rgba[idx + 1] = Math.min(255, Math.round((sg / samples) / (avgA / 255)));
        rgba[idx + 2] = Math.min(255, Math.round((sb / samples) / (avgA / 255)));
        rgba[idx + 3] = Math.min(255, Math.round(avgA));
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }

  return encodePngRgba(size, size, rgba);
}

/* --------------------------------------------------------------------------
   3. Pure Node Standards-Compliant ZIP Archive Builder (DEFLATE)
   -------------------------------------------------------------------------- */
function collectFilesRecursive(dir, baseDir) {
  const entries = [];
  const items = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const item of items) {
    if (item.name.startsWith('.') || item.name === 'Thumbs.db') continue;
    const abs = path.join(dir, item.name);
    const rel = path.relative(baseDir, abs).split(path.sep).join('/');
    if (item.isDirectory()) {
      entries.push(...collectFilesRecursive(abs, baseDir));
    } else if (item.isFile()) {
      entries.push({ abs, zipName: `akatsuki-dashboard/${rel}` });
    }
  }
  return entries;
}

function buildZipArchive(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 27;

  for (const file of files) {
    const nameBuf = Buffer.from(file.zipName, 'utf8');
    const rawData = fs.readFileSync(file.abs);
    const compressedData = zlib.deflateRawSync(rawData, { level: 9 });
    const checksum = crc32(rawData);

    // Local File Header (30 bytes + name)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // DEFLATE
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressedData.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressedData);

    // Central Directory Header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // DEFLATE
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressedData.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedData.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

/* --------------------------------------------------------------------------
   4. Execute Generation, Sync, and Strict MV3 Audit Validation
   -------------------------------------------------------------------------- */
fs.mkdirSync(ICONS_DIR, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const png = generateIconPng(size);
  fs.writeFileSync(path.join(ICONS_DIR, `icon-${size}.png`), png);
}

// Validate manifest.json and every referenced asset
const manifestPath = path.join(EXT_DIR, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.manifest_version !== 3) {
  throw new Error('Manifest must be version 3.');
}
const requiredFiles = [
  manifest.chrome_url_overrides?.newtab,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  'styles.css',
  'app.js',
  'quotes.js',
  'assets/akatsuki-cloud.svg',
  'assets/akatsuki-symbol.svg',
  'assets/background-elements.svg',
  'README.md'
];
for (const rel of requiredFiles) {
  if (!rel || !fs.existsSync(path.join(EXT_DIR, rel))) {
    throw new Error(`Missing required extension file: ${rel}`);
  }
}

// Strict MV3 CSP audit on newtab.html: no inline scripts, no inline event handlers, all local assets exist
const htmlContent = fs.readFileSync(path.join(EXT_DIR, 'newtab.html'), 'utf8');
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(htmlContent)) {
  throw new Error('MV3 CSP violation: inline <script> detected in newtab.html');
}
if (/\son[a-z]+\s*=/i.test(htmlContent)) {
  throw new Error('MV3 CSP violation: inline event handler detected in newtab.html');
}
for (const match of htmlContent.matchAll(/(?:src|href)="(assets\/[^"]+|styles\.css|quotes\.js|app\.js)"/g)) {
  const target = match[1];
  if (!fs.existsSync(path.join(EXT_DIR, target))) {
    throw new Error(`Broken HTML asset reference: ${target}`);
  }
}

// Validate CSS local asset references
const cssContent = fs.readFileSync(path.join(EXT_DIR, 'styles.css'), 'utf8');
for (const match of cssContent.matchAll(/url\(['"]?(assets\/[^'")]+)['"]?\)/g)) {
  const target = match[1];
  if (!fs.existsSync(path.join(EXT_DIR, target))) {
    throw new Error(`Broken CSS asset reference: ${target}`);
  }
}

// Mirror akatsuki-dashboard into public/akatsuki-dashboard for live preview
fs.rmSync(PUBLIC_EXT_DIR, { recursive: true, force: true });
fs.mkdirSync(path.dirname(PUBLIC_EXT_DIR), { recursive: true });
fs.cpSync(EXT_DIR, PUBLIC_EXT_DIR, { recursive: true });

// Package clean ZIP into public/akatsuki-dashboard.zip
const filesToZip = collectFilesRecursive(EXT_DIR, EXT_DIR);
const zipBuffer = buildZipArchive(filesToZip);
fs.writeFileSync(ZIP_OUTPUT, zipBuffer);

console.log(`Audit passed: generated icons, synced public preview, and packaged ${filesToZip.length} files into public/akatsuki-dashboard.zip (${zipBuffer.length} bytes).`);
