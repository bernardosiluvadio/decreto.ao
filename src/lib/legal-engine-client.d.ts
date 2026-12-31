import type { SupabaseClient } from "@supabase/supabase-js";

export type LegalHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type LegalSource = {
  reference: string;
  diploma: string;
  title: string;
  legal_status: string;
  publication_date: string | null;
  effective_from: string | null;
  effective_until: string | null;
  provision: string;
  heading: string | null;
  text: string;
  official_source: string;
  url: string;
};

export type LegalAnswer = {
  answer: string;
  sources: LegalSource[];
  aiConfigured: boolean;
  aiInvoked?: boolean;
  sourceCount: number;
};

export function askLegalQuestion(options: {
  client: SupabaseClient | null;
  query: string;
  history?: LegalHistoryMessage[];
  timeoutMs?: number;
}): Promise<LegalAnswer>;
