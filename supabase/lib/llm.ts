// Google Gemini in place of Base44's InvokeLLM.
// Set the key once with:  Supabase dashboard → Edge Functions → Secrets → GEMINI_API_KEY
const MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

function toBase64(bytes: Uint8Array) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}

async function filePart(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not read attached file (${res.status})`);
  const mime = (res.headers.get('content-type') || 'image/jpeg').split(';')[0];
  const bytes = new Uint8Array(await res.arrayBuffer());
  return { inline_data: { mime_type: mime, data: toBase64(bytes) } };
}

function cleanSchema(schema: any): any {
  if (!schema || typeof schema !== 'object') return schema;
  if (Array.isArray(schema)) return schema.map(cleanSchema);
  const out: any = {};
  for (const [key, value] of Object.entries(schema)) {
    if (['additionalProperties', '$schema', 'default', 'enumColors'].includes(key)) continue;
    out[key] = cleanSchema(value);
  }
  return out;
}

export async function invokeLLM({ prompt, file_urls, response_json_schema }: any) {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('AI is not configured yet (GEMINI_API_KEY missing)');

  const parts: any[] = [{ text: String(prompt || '') }];
  for (const url of (file_urls || []).slice(0, 4)) parts.push(await filePart(url));

  const generationConfig: any = { temperature: 0.3 };
  if (response_json_schema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseJsonSchema = cleanSchema(response_json_schema);
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig }),
    },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Gemini error ${res.status}`);
  const text = (json?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
  if (!response_json_schema) return text;
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw new Error('The AI returned an unreadable answer');
  }
}
