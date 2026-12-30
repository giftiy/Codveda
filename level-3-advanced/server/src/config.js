function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4200),
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  sessionMs: 24 * 60 * 60 * 1000,
  demoMode: process.env.DEMO_MODE === 'true',
  loginAttemptsPer15Min: Number(process.env.LOGIN_ATTEMPTS ?? 20),
};
