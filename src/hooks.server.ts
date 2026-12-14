import type { Handle } from '@sveltejs/kit/hooks';

/** Pages are never cached, so OBS always gets the current version (scripts have hashed names). */
export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	if (response.headers.get('content-type')?.startsWith('text/html')) response.headers.set('cache-control', 'no-store');
	return response;
};
