export const authRedirect = 'com.ovacare.ai.qa://auth/callback';

export function authorizationCode(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'com.ovacare.ai.qa:' || url.host !== 'auth' ||
        url.pathname !== '/callback' || url.username || url.password || url.hash) return null;
    const codes = url.searchParams.getAll('code');
    return codes.length === 1 && /^[A-Za-z0-9_-]{1,256}$/.test(codes[0]) ? codes[0] : null;
  } catch {
    return null;
  }
}
