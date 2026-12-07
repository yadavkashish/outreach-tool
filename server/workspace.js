import nodemailer from 'nodemailer';

const limit = (value, size = 3000) => typeof value === 'string' ? value.trim().slice(0, size) : '';
export const clean = limit;

export async function resumeText(file) {
  if (!file) throw Object.assign(new Error('Choose a PDF or TXT résumé.'), { status: 400 });
  if (file.size > 5 * 1024 * 1024) throw Object.assign(new Error('Résumé files must be smaller than 5 MB.'), { status: 400 });
  if (file.mimetype === 'text/plain' || file.originalname.toLowerCase().endsWith('.txt')) return file.buffer.toString('utf8').slice(0, 30000);
  if (file.mimetype !== 'application/pdf' && !file.originalname.toLowerCase().endsWith('.pdf')) throw Object.assign(new Error('Only PDF and TXT files are supported.'), { status: 400 });
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); const pdf = await pdfjs.getDocument({ data: new Uint8Array(file.buffer) }).promise;
  const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1).then(page => page.getTextContent()).then(content => content.items.map(item => item.str).join(' '))));
  return pages.join('\n').slice(0, 30000);
}

function heuristics(text) {
  const lines = text.split(/\n|(?<=\.)\s+/).map(x => x.trim()).filter(Boolean); const source = lines.slice(0, 8).join(' ').slice(0, 260);
  const pick = (pattern, category) => lines.filter(line => pattern.test(line)).slice(0, 4).map(value => ({ category, value: value.slice(0, 180), evidence: value.slice(0, 220), source: 'résumé', accepted: false }));
  return [...pick(/university|college|school|bachelor|master|b\.s|m\.s|mba/i, 'education'), ...pick(/intern|designer|engineer|analyst|manager|research|worked|experience/i, 'experience'), ...pick(/figma|python|react|research|design|excel|strategy|writing/i, 'skills'), ...pick(/club|volunteer|athlet|hiking|music|community|interest/i, 'interests')].slice(0, 12).concat(source ? [{ category: 'summary', value: 'Résumé imported', evidence: source, source: 'résumé', accepted: false }] : []);
}

export async function proposeFacts(text) {
  const fallback = heuristics(text);
  if (!process.env.OLLAMA_URL) return { facts: fallback, generator: 'heuristic fallback' };
  try {
    const prompt = `Extract factual resume claims only. Return JSON {"facts":[{"category":"education|experience|skills|interests|activities","value":"...","evidence":"short verbatim source"}]}. Do not infer. Resume:\n${text.slice(0, 12000)}`;
    const response = await fetch(`${process.env.OLLAMA_URL.replace(/\/$/, '')}/api/generate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.OLLAMA_MODEL || 'mistral:7b-instruct-v0.3', prompt, stream: false, format: 'json', options: { temperature: 0.1 } }), signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error('Ollama unavailable'); const result = JSON.parse((await response.json()).response); const facts = Array.isArray(result.facts) ? result.facts.slice(0, 16).map(f => ({ category: limit(f.category, 32), value: limit(f.value, 180), evidence: limit(f.evidence, 240), source: 'résumé + Ollama', accepted: false })).filter(f => f.value) : fallback;
    return { facts: facts.length ? facts : fallback, generator: process.env.OLLAMA_MODEL || 'mistral:7b-instruct-v0.3' };
  } catch { return { facts: fallback, generator: 'heuristic fallback (Ollama unavailable)' }; }
}

export function templateDraft(profile, prospect, type = 'initial') {
  const facts = Array.isArray(profile.facts) ? profile.facts.filter(f => f.accepted).map(f => f.value) : []; const overlap = (prospect.facts || []).filter(f => facts.some(value => value.toLowerCase().includes(String(f).toLowerCase()) || String(f).toLowerCase().includes(value.toLowerCase()))); const shared = overlap[0] || prospect.facts?.[0] || 'your work'; const first = prospect.name.split(' ')[0];
  if (type === 'follow-up') return { subject: `Following up — ${profile.goal || 'a quick question'}`, body: `Hi ${first},\n\nI wanted to follow up on my earlier note. I’m still interested in learning about your experience at ${prospect.company}, especially around ${shared}.\n\nIf a brief conversation is possible, I’d appreciate your perspective.\n\nBest,\n${profile.name}`, factsUsed: overlap, generator: 'deterministic template' };
  if (type === 'thank-you') return { subject: `Thank you`, body: `Hi ${first},\n\nThank you for taking the time to share your experience at ${prospect.company}. Your perspective on ${shared} was especially helpful as I continue pursuing ${profile.goal || 'my outreach goal'}.\n\nBest,\n${profile.name}`, factsUsed: overlap, generator: 'deterministic template' };
  return { subject: `A quick question about ${prospect.company}`, body: `Hi ${first},\n\nI’m ${profile.name}, and I’m exploring ${profile.goal || 'new opportunities'}. I noticed ${shared}, and your work as ${prospect.role} at ${prospect.company} stood out to me.\n\nWould you be open to a brief 15-minute conversation about your path and your team’s work? I’d value your perspective.\n\nBest,\n${profile.name}`, factsUsed: overlap, generator: 'deterministic template' };
}

export async function modelDraft(profile, prospect, type) {
  const fallback = templateDraft(profile, prospect, type); if (!process.env.OLLAMA_URL) return { ...fallback, generator: 'template fallback (Ollama not configured)' };
  const timeoutMs = Math.min(Math.max(Number(process.env.OLLAMA_TIMEOUT_MS || 35000), 5000), 60000);
  try { const prompt = `Write a concise ${type} outreach email. Use ONLY these facts. Profile: ${JSON.stringify({ name: profile.name, goal: profile.goal, facts: profile.facts?.filter(f => f.accepted).map(f => f.value) })}. Prospect: ${JSON.stringify({ name: prospect.name, role: prospect.role, company: prospect.company, facts: prospect.facts })}. Return JSON {"subject":"","body":"","factsUsed":[""]}. Do not invent shared connections.`; const response = await fetch(`${process.env.OLLAMA_URL.replace(/\/$/, '')}/api/generate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.OLLAMA_MODEL || 'mistral:7b-instruct-v0.3', prompt, stream: false, format: 'json', options: { temperature: 0.3 } }), signal: AbortSignal.timeout(timeoutMs) }); if (!response.ok) throw new Error(`Ollama returned ${response.status}`); const parsed = JSON.parse((await response.json()).response); if (!parsed.subject || !parsed.body) throw new Error('Ollama returned an invalid draft'); return { subject: limit(parsed.subject, 240), body: limit(parsed.body, 8000), factsUsed: Array.isArray(parsed.factsUsed) ? parsed.factsUsed.slice(0, 8) : fallback.factsUsed, generator: process.env.OLLAMA_MODEL || 'mistral:7b-instruct-v0.3' }; } catch (error) { const reason = error.name === 'TimeoutError' || error.name === 'AbortError' ? 'timed out' : 'unavailable'; return { ...fallback, generator: `template fallback (Ollama ${reason})` }; }
}

export async function deliverMailpit({ to, subject, body }) { if (!process.env.MAILPIT_HOST) return { delivered: false, message: 'Mailpit is not configured; test remains recorded.' }; const transport = nodemailer.createTransport({ host: process.env.MAILPIT_HOST, port: Number(process.env.MAILPIT_PORT || 1025), secure: false }); await transport.sendMail({ from: process.env.MAIL_FROM || 'relay-demo@local.test', to, subject, text: body }); return { delivered: true, message: 'Delivered to the local Mailpit inbox.' }; }
