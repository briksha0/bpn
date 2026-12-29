import jwt from 'jsonwebtoken';

const DEV_FALLBACK_SECRET = 'dev-only-change-jwt-secret-in-production';

export function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  return DEV_FALLBACK_SECRET;
}

export function signAuthToken(user, isDemo = false) {
  return jwt.sign(
    { userId: user.id, email: user.email, isDemo },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: payload.userId,
      email: payload.email,
      isDemo: Boolean(payload.isDemo),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}