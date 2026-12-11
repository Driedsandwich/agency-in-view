export const HEADLINE_LIMIT = 280;

export const kinds = {
  'actor-omitted': {
    label: 'Actor omitted',
    guidance: 'Check the source for who acted and keep any attribution. If the source leaves the actor open, keep that uncertainty in the headline.',
  },
  'blame-framing': {
    label: 'Possible blame framing',
    guidance: 'Check whether the person’s choices are presented as a cause. Keep that detail only when the source supports its relevance and the wording preserves attribution.',
  },
};

const harm = String.raw`(?:grabbed|shoved|assaulted|harassed|attacked|threatened|followed|stalked|cornered|struck|hit|pushed|groped|abused|harmed|hurt)`;
const passive = new RegExp(String.raw`\b(?:(?:was|were|is|are|been|got)\s+(?:(?:reportedly|allegedly|repeatedly|never|not)\s+)*)${harm}\b`, 'giu');
const headlinePassive = new RegExp(String.raw`^(?:an?\s+|the\s+|two\s+|three\s+)?(?:student(?:s)?|girl(?:s)?|woman|women|teen(?:s)?|reporter(?:s)?|resident(?:s)?|volunteer(?:s)?)\s+(${harm})\b(?!\s+(?:an?\s|the\s|her\s|his\s|their\s|another\s|some\s|someone\b|a?nyone\b))(?=\s*(?:[.!?]?$|[,;:]|(?:at|near|in|after|outside|during|while|on|by)\b))`, 'iu');
const byAgent = /\bby\s+(?:an?\s+|the\s+|another\s+|some\s+|two\s+|three\s+)?(?:person|people|visitor|stranger|classmate|student|man|men|woman|women|peer|group|attacker|driver|teacher|coach|organizer|supervisor|guard|neighbou?r|boys?|girls?|teens?|officer|police|staff|someone|them|him|her|partner|ex)\b/iu;
const blame =
  /\b(?:because of|due to|for wearing|brought it on (?:her|them)self by)\s+(?:(?:her|their|his)\s+)?(?:(?:choice of|wearing|going out in)\s+)?(?:(?:short|tight|revealing|bright|red|black)\s+)?(?:outfit|clothes|clothing|skirt|dress|shorts|appearance|makeup|curfew)\b|\b(?:because|since)\s+(?:she|they|he)\s+(?:wore\s+[^.!?;]{1,46}|(?:went|walked|travelled|traveled|stayed out)\s+alone\b)|\b(?:asked for it|brought it on (?:her|them)self)\b/giu;
const harmInText = new RegExp(String.raw`\b${harm}\b|\b(?:assault|harassment|stalking|threats?|abuse)\b`, 'iu');
const simplePassiveDraft = new RegExp(String.raw`^(?:(?:a|the)\s+)?(?:student|woman|girl|teen)\s+was\s+${harm}(?:\s+(?:at|near|in|outside|after|during)\s+[\p{L}\p{N} -]{1,90})?$`, 'iu');


/** @param {unknown} input */
export function checkHeadline(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > HEADLINE_LIMIT) {
    throw new TypeError(`Provide a non-blank headline of up to ${HEADLINE_LIMIT} characters.`);
  }
  const headline = input.trim();
  /** @type {{ kind: keyof typeof kinds, quote: string, start: number, end: number, guidance: string }[]} */
  const findings = [];
  /** @param {keyof typeof kinds} kind @param {string} quote @param {number} start */
  function add(kind, quote, start) {
    findings.push({ kind, quote, start, end: start + quote.length, guidance: kinds[kind].guidance });
  }

  for (const match of headline.matchAll(passive)) {
    const trail = headline.slice(match.index + match[0].length).split(/[;!?]|\s+(?:but|and)\s+/iu, 1)[0];
    if (!byAgent.test(trail)) add('actor-omitted', match[0], match.index);
  }

  const shortened = headline.match(headlinePassive);
  if (!findings.length && shortened && !byAgent.test(headline.slice(shortened[0].length))) {
    const quote = shortened[1];
    add('actor-omitted', quote, shortened[0].length - quote.length);
  }

  if (harmInText.test(headline)) {
    for (const match of headline.matchAll(blame)) add('blame-framing', match[0], match.index);
  }

  findings.sort((left, right) => left.start - right.start);
  const terminalBlame = findings.find(({ kind, quote, end }) => kind === 'blame-framing' &&
    /^(?:because of|due to|for wearing)\b/iu.test(quote) && /^[.!?]?$/u.test(headline.slice(end)));
  let suggestedRewrite = null;
  if (terminalBlame) {
    const prefix = headline.slice(0, terminalBlame.start).trimEnd().replace(/,$/u, '');
    if (simplePassiveDraft.test(prefix) && !/\b(?:not|never|only)\s*$/iu.test(prefix)) {
      suggestedRewrite = prefix + headline.slice(terminalBlame.end);
    }
  }
  return { headline, offsetUnit: 'UTF-16 code units', findings, suggestedRewrite };
}
