const base = process.argv[2] || 'https://devlumiq-ats-suite.vercel.app';

async function test(path, body) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  console.log(`${path} → ${res.status}`, json);
}

await test('/api/auth/login', { email: 'recruiter@demo.devlumiq.com', password: 'Demo@1234' });
await test('/api/auth/demo', { role: 'RECRUITER' });
