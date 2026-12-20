const subjects = {
  suggest: 'New source suggestion',
  review: 'Reference review request'
};

const response = status => new Response(null, {
  status, headers: {'Cache-Control':'no-store'}
});

async function submit(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/contact') return response(404);
  const ready = Boolean(env.CONTACT_TO && env.CONTACT_MAIL && env.CONTACT_LIMIT);
  if (request.method === 'GET') return response(ready ? 204 : 503);
  if (request.method !== 'POST') return response(405);
  if (request.headers.get('Origin') !== url.origin) return response(403);
  if (!ready) return response(503);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return response(415);
  const size = Number(request.headers.get('Content-Length'));
  if (!size || size > 16384) return response(413);
  const key = request.headers.get('CF-Connecting-IP') || 'local';
  if (!(await env.CONTACT_LIMIT.limit({key})).success) return response(429);

  const data = await request.json().catch(() => null);
  if (!data || typeof data.category !== 'string' || !Object.hasOwn(subjects, data.category)
      || data.company || typeof data.reference !== 'string' || typeof data.message !== 'string'
      || typeof data.reply !== 'string') return response(400);
  const reference = data.reference.trim();
  const message = data.message.trim();
  const reply = data.reply.trim();
  if (!reference || reference.length > 700 || /[\r\n]/.test(reference)
      || !message || message.length > 2500 || reply.length > 254
      || (reply && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(reply))) return response(400);

  // Only the server chooses the envelope and subject. All visitor input is plain text.
  await env.CONTACT_MAIL.send({
    from: 'library@santimj.com',
    to: env.CONTACT_TO,
    subject: '[Consciousness] ' + subjects[data.category],
    text: [
      'Reference', reference, '', 'Message', message,
      '', 'Visitor email (unverified)', reply || 'Not supplied'
    ].join('\n')
  });
  return response(204);
}

export default {
  async fetch(request, env) {
    try { return await submit(request, env); }
    catch { return response(503); }
  }
};
