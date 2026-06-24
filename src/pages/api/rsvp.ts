import type { APIRoute } from 'astro';
import { confirmGuest } from '../../lib/sheets';
import { RSVP_DEADLINE } from '../../lib/config';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  let nombre: unknown;
  let restriccion: unknown;
  try {
    ({ nombre, restriccion } = await request.json());
  } catch {
    return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }

  if (Date.now() > RSVP_DEADLINE.getTime()) {
    return Response.json({ ok: false, error: 'deadline_passed' }, { status: 410 });
  }

  if (typeof nombre !== 'string' || nombre.trim().length === 0) {
    return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }

  const restriccionStr = typeof restriccion === 'string' ? restriccion.trim() : '';
  const result = await confirmGuest(nombre, restriccionStr);

  switch (result.status) {
    case 'ok':
      return Response.json({ ok: true });
    case 'not_found':
      return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
    case 'not_configured':
      return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });
    case 'error':
      return Response.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
};
