import { OpportunityType } from './opportunity';

export interface AiChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiRecommendedOpportunity {
  id: string;
  type: OpportunityType;
  title: string;
  company: string;
  country: string;
  city: string;
  category: string;
  deadline: string | null;
  salary: string;
  job_type: string;
  experience_level: string;
}

export interface AiRecommendation {
  opportunity: AiRecommendedOpportunity;
  whyItMatches: string;
}

export interface AiSuggestedField {
  slug: string;
  name: string;
}

export interface AiAssistantResponse {
  reply: string;
  recommendations: AiRecommendation[];
  suggestedFields: AiSuggestedField[];
  followUpPrompt?: string;
  disclaimer: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendations?: AiRecommendation[];
  suggestedFields?: AiSuggestedField[];
  followUpPrompt?: string;
  disclaimer?: string;
  error?: boolean;
}
