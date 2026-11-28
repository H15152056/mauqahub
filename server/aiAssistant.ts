import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CAREER_FIELDS, getFieldBySlug, resolveFieldForCategory } from '../src/data/careerFields';
import { AiAssistantResponse, AiChatHistoryItem, AiRecommendation, AiSuggestedField } from '../src/types/ai';
import { Opportunity, OpportunityType } from '../src/types/opportunity';

export const MAUQAHUB_AI_DISCLAIMER =
  'MauqaHub AI provides informational guidance. Always verify opportunity details and eligibility through the official source.';

interface ExtractedSearchPlan {
  intent: 'opportunity_search' | 'career_guidance' | 'mixed';
  opportunityType: '' | OpportunityType;
  fieldSlugs: string[];
  countries: string[];
  cities: string[];
  scope: '' | 'pakistan' | 'international' | 'remote';
  educationLevel: string;
  experienceLevel: string;
  fundingOrPay: string;
  keywords: string[];
}

interface SynthesizedAiReply {
  reply: string;
  recommendations: Array<{
    id: string;
    whyItMatches: string;
  }>;
  suggestedFieldSlugs: string[];
  followUpPrompt: string;
}

const EUROPE_COUNTRIES = [
  'united kingdom',
  'germany',
  'switzerland',
  'norway',
  'sweden',
  'finland',
  'france',
  'netherlands',
  'italy',
  'spain',
  'europe',
];

const MIDDLE_EAST_COUNTRIES = ['saudi arabia', 'uae', 'qatar', 'oman', 'kuwait', 'bahrain'];

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSearchableText(job: Opportunity): string {
  return [
    job.title,
    job.company,
    job.country,
    job.city,
    job.category,
    job.subcategory,
    job.job_type,
    job.experience_level,
    job.salary,
    job.eligibility,
    job.description,
  ]
    .join(' ')
    .toLowerCase();
}

function matchesLocationToken(job: Opportunity, rawToken: string): boolean {
  const token = rawToken.trim().toLowerCase();
  if (!token) return false;
  const country = job.country.toLowerCase();
  const city = job.city.toLowerCase();
  const eligibility = job.eligibility.toLowerCase();
  const description = job.description.toLowerCase();
  const title = job.title.toLowerCase();
  const fullText = `${country} ${city} ${title} ${eligibility} ${description}`;

  if (
    token === 'abroad' ||
    token === 'overseas' ||
    token === 'international' ||
    token === 'global' ||
    token === 'worldwide'
  ) {
    return country !== 'pakistan';
  }
  if (token === 'europe' || token === 'european') {
    return EUROPE_COUNTRIES.some((c) => fullText.includes(c));
  }
  if (token === 'middle east' || token === 'gulf' || token === 'gcc') {
    return MIDDLE_EAST_COUNTRIES.some((c) => fullText.includes(c));
  }
  if (token === 'uk' || token === 'britain') {
    return fullText.includes('united kingdom') || /\buk\b/.test(fullText);
  }
  if (token === 'usa' || token === 'us' || token === 'america') {
    return fullText.includes('united states') || /\bu\.s\./.test(fullText);
  }
  if (token === 'ksa') {
    return fullText.includes('saudi arabia');
  }
  if (token === 'pakistan' || token === 'pakistani') {
    if (job.type === 'Scholarship') {
      return (
        country === 'pakistan' ||
        fullText.includes('pakistan') ||
        fullText.includes('pakistani') ||
        fullText.includes('worldwide') ||
        fullText.includes('developing countries')
      );
    }
    return country === 'pakistan' || city.includes('pakistan') || description.includes('pakistan');
  }

  return country.includes(token) || city.includes(token) || description.includes(token);
}

function scoreAndFilterOpportunities(
  jobs: Opportunity[],
  plan: ExtractedSearchPlan
): Opportunity[] {
  if (plan.intent === 'career_guidance') {
    return [];
  }

  let candidates = [...jobs];

  if (plan.opportunityType) {
    candidates = candidates.filter((j) => j.type === plan.opportunityType);
  }

  if (plan.scope === 'remote') {
    candidates = candidates.filter(
      (j) =>
        j.is_remote ||
        j.country.toLowerCase() === 'remote' ||
        j.job_type.toLowerCase().includes('remote')
    );
  } else if (plan.scope === 'international') {
    candidates = candidates.filter((j) => j.country.toLowerCase() !== 'pakistan');
  } else if (plan.scope === 'pakistan') {
    candidates = candidates.filter((j) => matchesLocationToken(j, 'pakistan'));
  }

  const validFieldSlugs = plan.fieldSlugs.filter((s) => Boolean(getFieldBySlug(s)));
  if (validFieldSlugs.length > 0) {
    const fieldMatched = candidates.filter((j) => {
      const resolved = resolveFieldForCategory(j.category);
      return resolved ? validFieldSlugs.includes(resolved.slug) : false;
    });
    if (fieldMatched.length > 0) {
      candidates = fieldMatched;
    } else if (plan.keywords.length === 0) {
      return [];
    }
  }

  const locationTokens = [...plan.countries, ...plan.cities]
    .map((t) => t.trim())
    .filter(Boolean);

  if (locationTokens.length > 0) {
    const locationMatched = candidates.filter((j) =>
      locationTokens.some((tok) => matchesLocationToken(j, tok))
    );
    if (locationMatched.length > 0) {
      candidates = locationMatched;
    } else {
      return [];
    }
  }

  const scored = candidates.map((job) => {
    const text = buildSearchableText(job);
    let score = 0;

    if (plan.opportunityType && job.type === plan.opportunityType) score += 5;

    const resolvedField = resolveFieldForCategory(job.category);
    if (resolvedField && validFieldSlugs.includes(resolvedField.slug)) {
      score += 6;
    }

    for (const loc of locationTokens) {
      const lower = loc.toLowerCase();
      if (job.country.toLowerCase().includes(lower)) score += 6;
      else if (job.city.toLowerCase().includes(lower)) score += 5;
      else if (matchesLocationToken(job, loc)) score += 3;
    }

    if (plan.educationLevel) {
      const ed = plan.educationLevel.toLowerCase();
      if (ed.includes('master') && (text.includes('master') || text.includes('postgraduate') || text.includes('graduate'))) {
        score += 4;
      } else if (ed.includes('phd') && (text.includes('phd') || text.includes('doctoral') || text.includes('research'))) {
        score += 4;
      } else if (
        (ed.includes('bachelor') || ed.includes('undergraduate')) &&
        (text.includes('bachelor') || text.includes('undergraduate') || text.includes('student'))
      ) {
        score += 4;
      } else if (text.includes(ed)) {
        score += 3;
      }
    }

    if (plan.experienceLevel) {
      const exp = plan.experienceLevel.toLowerCase();
      if (job.experience_level.toLowerCase().includes(exp) || text.includes(exp)) {
        score += 3;
      }
    }

    if (plan.fundingOrPay) {
      const fp = plan.fundingOrPay.toLowerCase();
      if (fp.includes('fully funded') && text.includes('fully funded')) {
        score += 5;
      } else if (fp.includes('paid') && (text.includes('paid') || text.includes('stipend') || text.includes('allowance'))) {
        score += 4;
      } else if (text.includes(fp)) {
        score += 3;
      }
    }

    let keywordHits = 0;
    for (const kw of plan.keywords) {
      const lowerKw = kw.trim().toLowerCase();
      if (!lowerKw) continue;
      if (job.title.toLowerCase().includes(lowerKw) || job.subcategory.toLowerCase().includes(lowerKw)) {
        score += 5;
        keywordHits += 1;
      } else if (text.includes(lowerKw)) {
        score += 3;
        keywordHits += 1;
      }
    }

    if (job.deadline) {
      score += 0.5;
    }

    return { job, score, keywordHits };
  });

  const hasSpecificKeywords = plan.keywords.length > 0 && validFieldSlugs.length === 0;
  const filtered = scored
    .filter((entry) => (!hasSpecificKeywords || entry.keywordHits > 0 || entry.score >= 6))
    .sort((a, b) => b.score - a.score);

  return filtered.slice(0, 6).map((entry) => entry.job);
}

function summarizeFieldsForPrompt(): string {
  return CAREER_FIELDS.map(
    (f) => `- ${f.slug} (${f.name}): ${f.subcategories.join(', ')}`
  ).join('\n');
}

function formatConversationHistory(history: AiChatHistoryItem[]): string {
  if (history.length === 0) return 'No prior messages.';
  return history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 600)}`)
    .join('\n');
}

async function generateWithRetry<T>(operation: () => Promise<T>): Promise<T> {
  const delays = [500, 1200];
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.toLowerCase().includes('high demand');
      if (!isTransient || attempt === delays.length) {
        if (isTransient) {
          throw new Error(
            'MauqaHub AI is experiencing brief high demand. Please try again in a few seconds.'
          );
        }
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
  throw new Error('MauqaHub AI failed to respond.');
}

export async function runMauqaHubAiAssistant(params: {
  message: string;
  history: AiChatHistoryItem[];
  publicJobs: Opportunity[];
}): Promise<AiAssistantResponse> {
  const ai = getGeminiClient();
  const cleanMessage = params.message.trim();
  const fieldCatalog = summarizeFieldsForPrompt();
  const historyText = formatConversationHistory(params.history);

  // Stage 1: Parse intent & structured database filters
  const planResponse = await generateWithRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Recent conversation:\n${historyText}\n\nLatest user message:\n${cleanMessage}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: `You are the query planner for MauqaHub, an international jobs, internships, and scholarships directory.
Convert the user's natural language request (taking recent conversation context into account) into structured search filters.

Available Career Field slugs:
${fieldCatalog}

Rules:
- Set intent to "career_guidance" ONLY when the user is solely asking general advice (CV writing, interview prep, cover letter/email tips, choosing a career field, difference between job and internship, skills to learn) without asking to find listings.
- Set intent to "opportunity_search" when the user asks to find jobs, internships, or scholarships (even broadly like "opportunities abroad" or "find jobs according to my education").
- Set intent to "mixed" when the user asks both for guidance/field advice and matching listings.
- Set opportunityType to "Job", "Internship", "Scholarship", or "" if unspecified/all.
- Only include fieldSlugs from the canonical list above when the request implies specific field(s).
- If user says "abroad" or "Europe" or "international", reflect that in scope ("international") or countries (e.g. ["Europe"]).
- If user says "Pakistan" or "Pakistani students", include "Pakistan" in countries or set scope appropriately.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: {
            type: Type.STRING,
            description: 'One of: opportunity_search, career_guidance, mixed',
          },
          opportunityType: {
            type: Type.STRING,
            description: 'One of: "", "Job", "Internship", "Scholarship"',
          },
          fieldSlugs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          countries: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          cities: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          scope: {
            type: Type.STRING,
            description: 'One of: "", "pakistan", "international", "remote"',
          },
          educationLevel: { type: Type.STRING },
          experienceLevel: { type: Type.STRING },
          fundingOrPay: { type: Type.STRING },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'intent',
          'opportunityType',
          'fieldSlugs',
          'countries',
          'cities',
          'scope',
          'educationLevel',
          'experienceLevel',
          'fundingOrPay',
          'keywords',
        ],
      },
    },
  })
  );

  let searchPlan: ExtractedSearchPlan = {
    intent: 'mixed',
    opportunityType: '',
    fieldSlugs: [],
    countries: [],
    cities: [],
    scope: '',
    educationLevel: '',
    experienceLevel: '',
    fundingOrPay: '',
    keywords: [],
  };

  try {
    const parsed = JSON.parse((planResponse.text ?? '{}').trim()) as Partial<ExtractedSearchPlan>;
    const validType =
      parsed.opportunityType === 'Job' ||
      parsed.opportunityType === 'Internship' ||
      parsed.opportunityType === 'Scholarship'
        ? parsed.opportunityType
        : '';
    const validIntent =
      parsed.intent === 'opportunity_search' ||
      parsed.intent === 'career_guidance' ||
      parsed.intent === 'mixed'
        ? parsed.intent
        : 'mixed';
    const validScope =
      parsed.scope === 'pakistan' ||
      parsed.scope === 'international' ||
      parsed.scope === 'remote'
        ? parsed.scope
        : '';

    searchPlan = {
      intent: validIntent,
      opportunityType: validType,
      fieldSlugs: Array.isArray(parsed.fieldSlugs) ? parsed.fieldSlugs.map(String) : [],
      countries: Array.isArray(parsed.countries) ? parsed.countries.map(String) : [],
      cities: Array.isArray(parsed.cities) ? parsed.cities.map(String) : [],
      scope: validScope,
      educationLevel: String(parsed.educationLevel ?? ''),
      experienceLevel: String(parsed.experienceLevel ?? ''),
      fundingOrPay: String(parsed.fundingOrPay ?? ''),
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.map(String) : [],
    };
  } catch {
    // Fallback to keyword extraction from raw message if JSON parsing fails
    searchPlan.keywords = cleanMessage
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5);
  }

  // Deterministic DB query against real verified public listings
  const matchedJobs = scoreAndFilterOpportunities(params.publicJobs, searchPlan);

  const matchedForPrompt = matchedJobs.map((job) => ({
    id: job.id,
    type: job.type,
    title: job.title,
    company: job.company,
    country: job.country,
    city: job.city,
    category: job.category,
    subcategory: job.subcategory,
    job_type: job.job_type,
    experience_level: job.experience_level,
    salary: job.salary,
    eligibility: job.eligibility,
    deadline: job.deadline || 'Rolling / Check official page',
    is_remote: job.is_remote,
  }));

  // Stage 2: Grounded answer synthesis using strictly matched DB listings
  const synthesisResponse = await generateWithRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: JSON.stringify({
        conversationHistory: historyText,
        latestUserMessage: cleanMessage,
        extractedSearchFilters: searchPlan,
        matchedOpportunitiesFromDatabase: matchedForPrompt,
        availableCareerFields: CAREER_FIELDS.map((f) => ({
          slug: f.slug,
          name: f.name,
          subcategories: f.subcategories,
        })),
      }),
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `You are MauqaHub AI ("Your personal opportunity assistant").

STRICT GROUNDING & ACCURACY RULES:
1. NEVER invent, fabricate, or guess any job, internship, scholarship, organization, deadline, salary, URL, or eligibility criteria.
2. You may ONLY recommend opportunities whose exact "id" appears in "matchedOpportunitiesFromDatabase". Pick at most 4 of the best matches.
3. For each recommended item, provide a crisp 1-sentence "whyItMatches" grounded strictly in that record's facts.
4. If the user searched for opportunities and "matchedOpportunitiesFromDatabase" is empty, say honestly that no matching active listing is currently in the MauqaHub database for those exact filters, and suggest up to 3 relevant "suggestedFieldSlugs" from "availableCareerFields" or broader search criteria.
5. For scholarship questions: never guarantee eligibility or selection; state clearly that applicants should verify eligibility and deadlines on the official scholarship or university website.
6. For career guidance (CV preparation, interview tips, job application emails, choosing a career field, required skills/qualifications, job vs internship), give practical, concise, well-structured advice using short headings (### Heading) and bullet points (- item). Place actual newline characters (\\n) before each heading and each "- " bullet point. Do NOT output raw HTML.
7. Keep "reply" concise (around 60–180 words), helpful, and easy to scan. Do not repeat full listing metadata in prose if you already return those cards in "recommendations".
8. If the user's request is broad (e.g. "Find jobs according to my education"), invite them in "followUpPrompt" to share their degree/field, preferred country, or experience level (without forcing them).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  whyItMatches: { type: Type.STRING },
                },
                required: ['id', 'whyItMatches'],
              },
            },
            suggestedFieldSlugs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            followUpPrompt: { type: Type.STRING },
          },
          required: ['reply', 'recommendations', 'suggestedFieldSlugs', 'followUpPrompt'],
        },
      },
    })
  );

  const jobById = new Map(matchedJobs.map((j) => [j.id, j]));
  let synthesized: SynthesizedAiReply;
  try {
    synthesized = JSON.parse((synthesisResponse.text ?? '{}').trim()) as SynthesizedAiReply;
  } catch {
    synthesized = {
      reply:
        matchedJobs.length > 0
          ? 'Here are verified opportunities from MauqaHub that match your request:'
          : 'I could not find an exact active listing in MauqaHub for that request right now. Try browsing the related career fields below or broadening your country or field keywords.',
      recommendations: matchedJobs.slice(0, 3).map((j) => ({
        id: j.id,
        whyItMatches: `Matches ${j.category} (${j.type}) in ${j.country}.`,
      })),
      suggestedFieldSlugs: searchPlan.fieldSlugs.slice(0, 3),
      followUpPrompt: 'Share your degree, career field, or preferred country to narrow these down.',
    };
  }

  // Strictly hydrate recommendations from the authoritative database records
  const verifiedRecommendations: AiRecommendation[] = [];
  const seenIds = new Set<string>();
  for (const rec of Array.isArray(synthesized.recommendations) ? synthesized.recommendations : []) {
    const dbJob = jobById.get(String(rec.id || '').trim());
    if (!dbJob || seenIds.has(dbJob.id)) continue;
    seenIds.add(dbJob.id);
    verifiedRecommendations.push({
      opportunity: {
        id: dbJob.id,
        type: dbJob.type,
        title: dbJob.title,
        company: dbJob.company,
        country: dbJob.country,
        city: dbJob.city,
        category: dbJob.category,
        deadline: dbJob.deadline,
        salary: dbJob.salary,
        job_type: dbJob.job_type,
        experience_level: dbJob.experience_level,
      },
      whyItMatches: String(rec.whyItMatches || '').trim() || `Relevant ${dbJob.type.toLowerCase()} in ${dbJob.category}.`,
    });
    if (verifiedRecommendations.length >= 4) break;
  }

  const suggestedFields: AiSuggestedField[] = [];
  const seenSlugs = new Set<string>();
  for (const rawSlug of Array.isArray(synthesized.suggestedFieldSlugs) ? synthesized.suggestedFieldSlugs : []) {
    const field = getFieldBySlug(String(rawSlug || '').trim());
    if (!field || seenSlugs.has(field.slug)) continue;
    seenSlugs.add(field.slug);
    suggestedFields.push({ slug: field.slug, name: field.name });
    if (suggestedFields.length >= 3) break;
  }

  return {
    reply: String(synthesized.reply || '').trim() || 'Here is what I found on MauqaHub.',
    recommendations: verifiedRecommendations,
    suggestedFields,
    followUpPrompt: String(synthesized.followUpPrompt || '').trim() || undefined,
    disclaimer: MAUQAHUB_AI_DISCLAIMER,
  };
}
