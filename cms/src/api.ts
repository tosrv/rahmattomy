/** An error from the admin API, with one message per field when the input was invalid. */
export class ApiFailure extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
		readonly fields: Record<string, string> = {},
	) {
		super(message);
	}
}

const messageFor = (status: number, fallback: string) =>
	status === 401 ? 'Your session expired. Reload the page to sign in again.' : fallback;

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
	const isForm = body instanceof FormData;
	let res: Response;
	try {
		res = await fetch(`/api/admin${path}`, {
			method,
			headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
			body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
			credentials: 'same-origin',
		});
	} catch {
		throw new ApiFailure(0, 'network', 'Could not reach the server. Check your connection.');
	}
	if (res.status === 204) return undefined as T;
	type Body = { data?: T; error?: { code?: string; message?: string; fields?: Record<string, string> } };
	const json = (await res.json().catch(() => undefined)) as Body | undefined;
	if (!res.ok) {
		const error = json?.error ?? {};
		throw new ApiFailure(res.status, error.code ?? 'error', messageFor(res.status, error.message ?? 'Something went wrong'), error.fields);
	}
	return json?.data as T;
}
