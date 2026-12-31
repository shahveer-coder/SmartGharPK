const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/chat.js');

function response() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = JSON.parse(value); }
  };
}

test('chat endpoint rejects methods other than POST', async () => {
  const res = response();
  await handler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('chat endpoint reports missing server-side key without exposing secrets', async () => {
  const oldKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const res = response();
  await handler({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 503);
  assert.match(res.body.error, /not configured/i);
  if (oldKey !== undefined) process.env.OPENAI_API_KEY = oldKey;
});

test('chat endpoint returns AI reply and uses catalog context server-side', async () => {
  const oldKey = process.env.OPENAI_API_KEY;
  const oldFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'test-only-not-a-real-key';
  let request;
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Yeh catalog ka jawab hai.' } }] }) };
  };
  try {
    const res = response();
    await handler({
      method: 'POST',
      headers: { 'x-forwarded-for': 'test-' + Date.now() },
      body: {
        messages: [{ role: 'user', content: 'Chopper ki price?' }],
        catalog: [{ title: 'Mini Chopper', category: 'Kitchen', short_description: 'Food prep', sale_price: 1200, stock_quantity: 5 }]
      }
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.reply, 'Yeh catalog ka jawab hai.');
    assert.equal(request.url, 'https://api.openai.com/v1/chat/completions');
    const posted = JSON.parse(request.options.body);
    assert.match(posted.messages[0].content, /Mini Chopper/);
    assert.equal(request.options.headers.Authorization, 'Bearer test-only-not-a-real-key');
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldKey;
  }
});
