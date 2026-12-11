export type ModelRequest =
  | { action: 'load' }
  | { action: 'review'; id: number; headline: string }
  | { action: 'interrupt' }
  | { action: 'remove' };

export type Suggestion = {
  findings: { kind: 'actor-omitted' | 'blame-framing'; quote: string }[];
  rewrite: string;
  translation: string;
};

export type ModelResponse =
  | { action: 'progress'; progress: number }
  | { action: 'loaded' | 'load-failed' | 'removed' | 'remove-failed' }
  | { action: 'reviewed'; id: number; suggestion: Suggestion | null };
