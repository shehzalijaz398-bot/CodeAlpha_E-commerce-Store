const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LOCAL_DATA_DIR = path.join(__dirname, '..', '..', '.local-data');
const DEV_SECRET_FILE = path.join(LOCAL_DATA_DIR, 'dev-jwt-secret');

/**
 * Resolve JWT secret from environment or generate/reuse a persistent local
 * development secret so the app boots cleanly on a fresh clone without .env.
 */
function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) {
    return process.env.JWT_SECRET.trim();
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }

  try {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    if (fs.existsSync(DEV_SECRET_FILE)) {
      const existing = fs.readFileSync(DEV_SECRET_FILE, 'utf8').trim();
      if (existing) {
        process.env.JWT_SECRET = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(DEV_SECRET_FILE, generated, 'utf8');
    process.env.JWT_SECRET = generated;
    return generated;
  } catch {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'winterwear_local_dev_fallback_secret';
    return process.env.JWT_SECRET;
  }
}

function getLocalMongoDataDir() {
  const dir = path.join(LOCAL_DATA_DIR, 'mongo');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

module.exports = { getJwtSecret, getLocalMongoDataDir };
