/**
 * Per-route throttle settings, overridable per environment (the integration test
 * server raises them; production keeps the defaults). Read once at startup.
 */
export function rateLimit(envName: string, defaultPerMinute: number) {
  const configured = Number(process.env[envName]);
  const limit = Number.isInteger(configured) && configured > 0 ? configured : defaultPerMinute;
  return { default: { limit, ttl: 60_000 } };
}
