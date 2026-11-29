import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const app = express();
app.set('trust proxy', true);
app.use(cors());
app.use(express.json());

async function currentUser(req: express.Request) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  return data.user;
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Notes for a user
app.get('/api/notes', async (req, res) => {
  const { data } = await db.from('notes').select('*').eq('user_id', req.query.userId);
  res.json(data ?? []);
});

// Update the signed-in user's profile
app.patch('/api/profile', async (req, res) => {
  const user = await currentUser(req);
  if (!user) return res.status(401).end();
  const { data } = await db.from('profiles').update(req.body).eq('id', user.id).select().single();
  res.json(data);
});

// Check whether an email has an account
const lookupLimit = rateLimit({ windowMs: 60_000, limit: 10 });
app.post('/api/users/lookup', lookupLimit, async (req, res) => {
  const { data } = await db.from('profiles').select('id').eq('email', req.body.email).maybeSingle();
  res.json({ exists: Boolean(data) });
});

// Summarize text server-side
app.post('/api/summarize', async (req, res) => {
  const user = await currentUser(req);
  if (!user) return res.status(401).end();
  const out = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: `Summarize:\n\n${req.body.text}` }],
  });
  res.json({ summary: out.choices[0].message.content });
});

// Reset demo data
app.post('/api/admin/reset', async (_req, res) => {
  await db.from('notes').delete().neq('id', '');
  res.json({ ok: true });
});

app.listen(Number(process.env.PORT ?? 3001));
