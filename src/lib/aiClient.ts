import { CAREER_FIELDS } from '../data/careerFields';
import { AiAssistantResponse, AiChatHistoryItem, AiRecommendation } from '../types/ai';
import { Opportunity } from '../types/opportunity';
import { staticFetchPublicCatalog } from './staticBackend';

const DISCLAIMER =
  'MauqaHub AI provides informational guidance. Always verify opportunity details and eligibility through the official source.';

let aiMode: 'unknown' | 'server' | 'static' = 'unknown';

const STOP_WORDS = new Set([
  'find', 'jobs', 'job', 'for', 'the', 'and', 'in', 'me', 'my', 'a', 'an', 'to', 'of', 'on', 'with', 'help',
  'according', 'education', 'opportunities', 'opportunity', 'explore', 'students', 'student', 'show', 'any',
  'i', 'want', 'need', 'looking', 'are', 'there', 'is', 'can', 'you',
]);

function toRecommendation(job: Opportunity, why: string): AiRecommendation {
  return {
    opportunity: {
      id: job.id,
      type: job.type,
      title: job.title,
      company: job.company,
      country: job.country,
      city: job.city,
      category: job.category,
      deadline: job.deadline,
      salary: job.salary,
      job_type: job.job_type,
      experience_level: job.experience_level,
    },
    whyItMatches: why,
  };
}

/** Lightweight keyword matcher used when the Gemini-powered /api/ai-assistant is not available. */
async function localAssistant(message: string): Promise<AiAssistantResponse> {
  const lower = message.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOP_WORDS.has(t));
  const jobs = await staticFetchPublicCatalog();

  const wantsType = lower.includes('scholarship') ? 'Scholarship' : lower.includes('intern') ? 'Internship' : null;
  const wantsPakistan = lower.includes('pakistan');
  const wantsAbroad = lower.includes('abroad') || lower.includes('international') || lower.includes('overseas');

  const scored = jobs
    .map((job) => {
      if (wantsType && job.type !== wantsType) return { job, score: 0 };
      if (wantsPakistan && job.country.toLowerCase() !== 'pakistan') return { job, score: 0 };
      if (wantsAbroad && job.country.toLowerCase() === 'pakistan') return { job, score: 0 };
      const haystack = `${job.title} ${job.company} ${job.category} ${job.subcategory} ${job.country} ${job.city} ${job.description}`.toLowerCase();
      let score = tokens.reduce((n, t) => n + (haystack.includes(t) ? 1 : 0), 0);
      if (score === 0 && (wantsType || wantsPakistan || wantsAbroad)) score = 1;
      return { job, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const suggestedFields = CAREER_FIELDS.filter((f) => {
    const name = f.name.toLowerCase();
    return tokens.some((t) => name.includes(t) || f.aliases.some((a) => a.toLowerCase().includes(t)));
  })
    .slice(0, 3)
    .map((f) => ({ slug: f.slug, name: f.name }));

  if (scored.length === 0) {
    return {
      reply:
        'I could not find a close match right now. Try a keyword such as "engineering", "scholarship Pakistan" or "internship remote", or browse the career fields.',
      recommendations: [],
      suggestedFields: suggestedFields.length
        ? suggestedFields
        : CAREER_FIELDS.slice(0, 3).map((f) => ({ slug: f.slug, name: f.name })),
      followUpPrompt: 'Tell me your education and preferred country for better matches.',
      disclaimer: DISCLAIMER,
    };
  }

  return {
    reply: `I found ${scored.length} opportunit${scored.length === 1 ? 'y' : 'ies'} that match what you asked for. Open any card for full details and the official apply link.`,
    recommendations: scored.map(({ job }) =>
      toRecommendation(job, `Matches your search in ${job.category} (${job.type}, ${job.country}).`)
    ),
    suggestedFields,
    followUpPrompt: 'Want me to narrow this down by country, deadline or education level?',
    disclaimer: DISCLAIMER,
  };
}

export async function askMauqaHubAi(
  message: string,
  history: AiChatHistoryItem[]
): Promise<AiAssistantResponse> {
  if (aiMode !== 'static') {
    try {
      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
      });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      if (isJson) {
        aiMode = 'server';
        const data = await res.json().catch(() => ({}));
        if (res.ok) return data as AiAssistantResponse;
        const serverMsg = (data as { error?: unknown }).error;
        // No Gemini key / overloaded: degrade to the local matcher instead of an error bubble
        if (res.status === 503) return localAssistant(message);
        throw new Error(
          typeof serverMsg === 'string' ? serverMsg : 'MauqaHub AI is temporarily unavailable. Please try again.'
        );
      }
      aiMode = 'static';
    } catch (err) {
      if (aiMode === 'server') throw err;
      aiMode = 'static';
    }
  }
  return localAssistant(message);
}
