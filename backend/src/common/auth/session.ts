/** Session cookie settings shared by the auth controller and the guard. */
export const SESSION_COOKIE = "ca_session";
/** Header every state-changing request must carry (CSRF defence in depth with SameSite=Lax). */
export const CSRF_HEADER = "x-codearena-request";

export interface SessionClaims {
  sub: string;
  /** Matches users.token_version; bumping it revokes every outstanding session. */
  tv: number;
}
