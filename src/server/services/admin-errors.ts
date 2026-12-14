import { ApiError } from '../api/errors';

function messages(error: unknown): string {
	const parts: string[] = [];
	for (let e = error; e instanceof Error; e = e.cause) parts.push(e.message);
	return parts.join(' | ');
}

/** Turns database constraint errors into API errors the CMS can show. */
export async function guard<T>(work: Promise<T>, action: 'save' | 'delete' = 'save'): Promise<T> {
	try {
		return await work;
	} catch (error) {
		const text = messages(error);
		if (/UNIQUE constraint failed: case_studies\.project_id/.test(text)) {
			throw new ApiError(409, 'conflict', 'This project already has a case study', { projectId: 'This project already has a case study' });
		}
		if (/UNIQUE constraint failed: \w+\.slug/.test(text)) {
			throw new ApiError(409, 'conflict', 'This slug is already used', { slug: 'Already used' });
		}
		if (/UNIQUE constraint failed/.test(text)) throw new ApiError(409, 'conflict', 'This already exists');
		if (/FOREIGN KEY constraint failed/.test(text)) {
			throw action === 'delete'
				? new ApiError(409, 'in_use', 'Still used by other content')
				: new ApiError(422, 'invalid', 'A linked item no longer exists');
		}
		throw error;
	}
}

export const notFound = () => new ApiError(404, 'not_found', 'Not found');
