export interface ModerationResult {
  allowed: boolean;
  flagged: boolean;
  reason?: string;
}

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(kill yourself|kys|self[- ]harm instructions|commit suicide)\b/i,
    reason: "Content containing self-harm encouragement or harassment is not permitted.",
  },
  {
    pattern: /\b(stop taking your (insulin|medication|meds|prescribed|thyroid|hormone)s? immediately)\b/i,
    reason:
      "Direct instructions to stop prescribed medication are not permitted. Please encourage speaking with a clinician.",
  },
  {
    pattern: /\b(guaranteed cure|100% cure[sd]?|cures? (cancer|pcos|pcod|endometriosis|diabetes) (in \d+ days|permanently|naturally))\b/i,
    reason:
      "Unverified or guaranteed cure claims are not permitted in the community space.",
  },
];

const FLAGGED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(idiot|stupid|loser|slut|whore|bitch|ugly|shut up)\b/i,
    reason: "Potentially disrespectful language detected — held for review.",
  },
  {
    pattern: /\b(miracle (pill|tea|cure)|secret detox|no doctor needed|skip (your )?doctor)\b/i,
    reason: "Possible medical misinformation claim detected — held for review.",
  },
];

export function moderateText(text: string): ModerationResult {
  for (const rule of BLOCKED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { allowed: false, flagged: true, reason: rule.reason };
    }
  }
  for (const rule of FLAGGED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { allowed: true, flagged: true, reason: rule.reason };
    }
  }
  return { allowed: true, flagged: false };
}
