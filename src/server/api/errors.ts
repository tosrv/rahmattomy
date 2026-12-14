import type { ContentfulStatusCode } from 'hono/utils/http-status';

/** An error the API reports to the client as `{error:{code,message,fields?}}`. */
export class ApiError extends Error {
	constructor(
		readonly status: ContentfulStatusCode,
		readonly code: string,
		message: string,
		readonly fields?: Record<string, string>,
	) {
		super(message);
	}
}
