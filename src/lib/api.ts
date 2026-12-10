const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const homePath = basePath + '/';
// Safari reports any network-level fetch failure (DNS, offline, CORS) as a bare
// "Load failed" TypeError, which means nothing to players. Surface a readable message instead.
// Uses the server's own wording so translateError can show it in the selected language.
const NETWORK_ERROR = '接続に失敗しました。少し待って再度お試しください';
export async function roomFetch(query = '', init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  let url = basePath + '/api/rooms' + query;
  if (supabaseUrl) {
    const token = headers.get('Authorization')?.replace(/^Bearer /, '');
    headers.delete('Authorization');
    if (token) headers.set('x-jewel-token', token);
    url = supabaseUrl + '/functions/v1/jewel-rooms' + query;
  }
  try {
    return await fetch(url, { ...init, headers });
  } catch (e) {
    if (e instanceof TypeError) throw new Error(NETWORK_ERROR);
    throw e;
  }
}
