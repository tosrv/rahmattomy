import type { Context, Hono } from 'hono';
import type { z } from 'zod';
import { ApiError } from '../errors';
import type { Crud } from '../../services/admin';
import type { AdminEnv } from './index';
import { orderInput, parseBody } from './validate';

export const idParam = (raw: string) => {
	const id = Number(raw);
	if (!/^[1-9]\d{0,9}$/.test(raw) || !Number.isSafeInteger(id)) throw new ApiError(404, 'not_found', 'Not found');
	return id;
};

/** Mounts list, create, order, read, update and delete routes for one resource. */
export function mountResource(
	app: Hono<AdminEnv>,
	path: string,
	input: z.ZodType,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	service: (c: Context<AdminEnv, any>) => Crud,
) {
	app.get(path, async (c) => c.json({ data: await service(c).list() }));
	app.post(path, async (c) => c.json({ data: await service(c).create((await parseBody(c, input)) as object) }, 201));
	app.put(`${path}/order`, async (c) => {
		await service(c).reorder((await parseBody(c, orderInput)).ids);
		return c.body(null, 204);
	});
	app.get(`${path}/:id`, async (c) => c.json({ data: await service(c).get(idParam(c.req.param('id'))) }));
	app.put(`${path}/:id`, async (c) => {
		const id = idParam(c.req.param('id'));
		return c.json({ data: await service(c).update(id, (await parseBody(c, input)) as object) });
	});
	app.delete(`${path}/:id`, async (c) => {
		await service(c).remove(idParam(c.req.param('id')));
		return c.body(null, 204);
	});
}
