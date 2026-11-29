import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase } from './supabase';
import { getNotes, updateProfile } from './api';
import { summarize } from './summarize';

type Note = { id: string; body: string };

function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [summary, setSummary] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) getNotes(data.user.id).then(setNotes);
    });
  }, []);

  return (
    <main>
      <h1>Notes</h1>
      <button onClick={() => updateProfile({ display_name: 'New name' })}>Rename me</button>
      <ul>
        {notes.map((n) => (
          <li key={n.id}>
            {n.body} <button onClick={async () => setSummary(await summarize(n.body))}>Summarize</button>
          </li>
        ))}
      </ul>
      {summary && <p>{summary}</p>}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
