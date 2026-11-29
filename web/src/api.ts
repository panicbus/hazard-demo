import { supabase } from './supabase';

const API = import.meta.env.VITE_API_URL;

async function authHeader() {
  const { data } = await supabase.auth.getSession();
  return { authorization: `Bearer ${data.session?.access_token ?? ''}` };
}

export async function getNotes(userId: string) {
  const res = await fetch(`${API}/api/notes?userId=${userId}`);
  return res.json();
}

export async function updateProfile(profile: Record<string, unknown>) {
  const res = await fetch(`${API}/api/profile`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(await authHeader()) },
    body: JSON.stringify(profile),
  });
  return res.json();
}

export async function lookupUser(email: string) {
  const res = await fetch(`${API}/api/users/lookup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return res.json();
}
