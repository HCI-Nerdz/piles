import type { Sentiment, Urgency } from '@hci-nerdz/piles-core';

export interface SentimentInput {
  subject: string;
  previewText: string;
  bodyText?: string;
  senderDomain: string;
  senderName: string;
}

export interface SentimentResult {
  sentiment: Sentiment;
  urgency: Urgency;
  important: boolean;
  reason?: string;
}

export interface LlmSentimentAdapter {
  score(input: SentimentInput): Promise<SentimentResult>;
}

const SCAM_PATTERNS = [
  /\bssn\b/i,
  /routing number/i,
  /bank details/i,
  /within 24 hours/i,
  /immediate offer/i,
  /wire transfer/i,
  /crypto wallet/i,
];

const URGENT_PATTERNS = [
  /verification code/i,
  /sign-in code/i,
  /login code/i,
  /your code is/i,
  /urgent:/i,
  /deadline/i,
  /by \d{1,2}(:\d{2})?\s*(am|pm)/i,
  /expires in/i,
];

const BAD_FINANCE_PATTERNS = [
  /apy.*(?:from|decrease|lower|drop|change).*[\d.]+%.*[\d.]+%/i,
  /interest rate.*(?:increase|raise|higher)/i,
  /overdraft fee/i,
  /account suspended/i,
  /payment failed/i,
  /past due/i,
];

const GOOD_PATTERNS = [
  /refund/i,
  /approved/i,
  /congratulations/i,
  /settlement offer/i,
  /merged/i,
  /shipped/i,
  /delivered/i,
];

/** Rule-based scorer — works offline. */
export function scoreHeuristic(input: SentimentInput): SentimentResult {
  const text = `${input.subject} ${input.previewText} ${input.bodyText ?? ''}`.toLowerCase();

  if (SCAM_PATTERNS.some((p) => p.test(text))) {
    return {
      sentiment: 'bad',
      urgency: 'none',
      important: true,
      reason: 'Possible scam indicators',
    };
  }

  if (URGENT_PATTERNS.some((p) => p.test(text))) {
    const isCode = /code is \d+/i.test(text) || /verification code/i.test(text);
    return {
      sentiment: 'neutral',
      urgency: 'now',
      important: true,
      reason: isCode ? 'Login / verification code' : 'Urgent deadline language',
    };
  }

  if (BAD_FINANCE_PATTERNS.some((p) => p.test(text))) {
    const apyDrop = /apy.*(?:from|change).*[\d.]+%.*[\d.]+%/i.test(text);
    return {
      sentiment: apyDrop ? 'bad' : 'mostly_bad',
      urgency: 'soon',
      important: true,
      reason: 'Financial negative change',
    };
  }

  if (GOOD_PATTERNS.some((p) => p.test(text))) {
    const urgent = /deadline|urgent/i.test(text);
    return {
      sentiment: 'good',
      urgency: urgent ? 'now' : 'none',
      important: urgent,
      reason: 'Positive outcome language',
    };
  }

  if (input.senderDomain.includes('github.com') || input.senderDomain.includes('notifications.github')) {
    return {
      sentiment: 'mostly_good',
      urgency: 'none',
      important: false,
      reason: 'Platform notification',
    };
  }

  if (/newsletter|unsubscribe|weekly digest/i.test(text)) {
    return {
      sentiment: 'neutral',
      urgency: 'none',
      important: false,
      reason: 'Newsletter / digest',
    };
  }

  return {
    sentiment: 'neutral',
    urgency: 'none',
    important: false,
  };
}

/** Score with optional LLM fallback for ambiguous messages. */
export async function scoreMessage(
  input: SentimentInput,
  llm?: LlmSentimentAdapter,
): Promise<SentimentResult> {
  const heuristic = scoreHeuristic(input);
  if (heuristic.sentiment !== 'neutral' || heuristic.important || !llm) {
    return heuristic;
  }
  try {
    return await llm.score(input);
  } catch {
    return heuristic;
  }
}

/** OpenAI-compatible fetch adapter. */
export function createFetchLlmAdapter(options: {
  endpoint: string;
  apiKey?: string;
  model?: string;
}): LlmSentimentAdapter {
  const model = options.model ?? 'gpt-4o-mini';
  return {
    async score(input: SentimentInput): Promise<SentimentResult> {
      const res = await fetch(options.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(options.apiKey ? { Authorization: `Bearer ${options.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'Classify email sentiment as good|mostly_good|neutral|mostly_bad|bad, urgency as none|soon|now, important boolean. Reply JSON only: {"sentiment","urgency","important","reason"}',
            },
            {
              role: 'user',
              content: JSON.stringify(input),
            },
          ],
          response_format: { type: 'json_object' },
        }),
      });
      if (!res.ok) throw new Error(`LLM ${res.status}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty LLM response');
      return JSON.parse(content) as SentimentResult;
    },
  };
}
