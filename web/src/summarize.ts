// Summarize a note with OpenAI.
export async function summarize(text: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: `Summarize in one sentence:\n\n${text}` }],
    }),
  });
  const data = await res.json();
  return data.choices[0].message.content;
}
