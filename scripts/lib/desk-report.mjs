/**
 * desk-report.mjs: the Studio report that leads a Desk story, and the persona vote.
 *
 * Until S429 a Desk article was a summary, a list of source claims and a short
 * persona exchange. With the personas hidden there was no article left. The
 * founder asked for an independent Studio account of everything material, with
 * the short recap kept apart from the full narrative.
 *
 * `story.report` is that account. It has no persona voice. Every paragraph names
 * the sources that support it, and the checks below are mechanical:
 *   - a cited URL must belong to the story's evidence
 *   - a figure must appear in a cited excerpt, the story facts or a story date
 *   - quoted words must appear in an excerpt exactly as printed
 *   - a section about what is unknown must exist
 * They catch invented numbers, quotes and sources. They cannot prove that a
 * paraphrase is fair, so the page still links every paragraph to its source.
 *
 * `story.ballot` is an all-persona vote. Each ballot comes from its own model
 * call. A persona that returned nothing usable is recorded as no response, and
 * turnout, dissent and abstentions are always derived from the ballots.
 *
 * Pure functions only. Callers own network, files and model calls.
 */
import { PERSONAS, personaById, extractFigures } from './news-desk.mjs';

export const REPORT_VERSION = 1;

/** Reading order. Required sections carry the questions the founder asked for. */
export const REPORT_SECTIONS = Object.freeze([
  { id: 'happened', name: 'What happened', required: true, cites: true },
  { id: 'background', name: 'How it got here', required: false, cites: true },
  { id: 'people', name: 'Who it affects', required: true, cites: true },
  { id: 'readings', name: 'How the sides read it', required: true, cites: true },
  { id: 'unknown', name: 'What is still unknown', required: true, cites: false },
  { id: 'next', name: 'What happens next', required: true, cites: false },
]);
const SECTION = new Map(REPORT_SECTIONS.map((s, i) => [s.id, { ...s, order: i }]));

/** Below this, the page calls the piece a brief and says the evidence is limited. */
export const FULL_REPORT_WORDS = 600;
export const MIN_REPORT_WORDS = 220;
export const MAX_REPORT_WORDS = 3500;
export const RECAP_WORDS = Object.freeze([35, 130]);
export const MAX_EXCERPT_CHARS = 320;

export const countWords = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

/** Curly and straight marks, and any whitespace, compare as equal. */
const flat = (text) => String(text || '')
  .replace(/[‘’‚′]/g, "'")
  .replace(/[“”„″]/g, '"')
  .replace(/[‐-―]/g, '-')
  .replace(/…/g, '...')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

export function reportWords(report) {
  return (report?.sections || []).reduce((n, s) => n + (s.paragraphs || []).reduce((m, p) => m + countWords(p?.text), 0), 0);
}

/** `report`, `brief` or `none`. Derived from the copy, never declared by it. */
export function reportDepth(story) {
  if (!story?.report) return 'none';
  return reportWords(story.report) >= FULL_REPORT_WORDS ? 'report' : 'brief';
}

/** Words a reader can read with every persona panel hidden. */
export function independentWords(story) {
  const narration = (story?.body || []).filter((b) => !b?.voice).reduce((n, b) => n + countWords(b.text), 0);
  return reportWords(story?.report) + countWords(story?.report?.recap) + narration;
}

/** Quoted passages of four words or more. Shorter marks are usually names or scare quotes. */
export function quotedPassages(text) {
  const out = [];
  for (const match of String(text || '').matchAll(/[“"]([^“”"]{8,})[”"]/g)) {
    const inner = match[1].replace(/[,.;:!?]+$/, '').trim();
    if (countWords(inner) >= 4) out.push(inner);
  }
  return out;
}

/** A run this long outside quotation marks is the publisher's sentence, not ours. */
export const MAX_COPIED_WORDS = 15;
const tokens = (text) => flat(text).replace(/[^a-z0-9$%.' -]+/g, ' ').replace(/[.'-]+(?=\s|$)/g, '').split(/\s+/).filter(Boolean);

/** First passage that repeats a source for more than MAX_COPIED_WORDS words, or ''. */
export function copiedRun(text, sourceText) {
  const unquoted = String(text || '').replace(/[\u201c"][^\u201c\u201d"]*[\u201d"]/g, ' \u00a7 ').split('\u00a7');
  const source = ` ${tokens(sourceText).join(' ')} `;
  for (const part of unquoted) {
    const words = tokens(part);
    for (let i = 0; i + MAX_COPIED_WORDS < words.length; i += 1) {
      const run = words.slice(i, i + MAX_COPIED_WORDS + 1).join(' ');
      if (source.includes(` ${run} `)) return run;
    }
  }
  return '';
}

/** Years, months and days a story may state because its own dates carry them. */
function dateFigures(dates) {
  const out = new Set();
  for (const value of dates) {
    const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(value || ''));
    if (!match) continue;
    out.add(match[1]);
    for (const part of [match[2], match[3]]) if (part) out.add(part).add(String(Number(part)));
  }
  return out;
}

const validDate = (value) => {
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(value || ''));
  if (!match) return false;
  const iso = `${match[1]}-${match[2] || '01'}-${match[3] || '01'}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso;
};

/**
 * Validate `story.report`. Returns a list of plain-language problems; an empty
 * list means it may publish. A story without a report returns no problems: the
 * archive predates the format, and the caller decides when one is required.
 */
export function validateReport(story, { date = null } = {}) {
  const report = story?.report;
  if (report === undefined) return [];
  const errors = [];
  const add = (message) => errors.push(`report: ${message}`);
  if (!report || typeof report !== 'object' || Array.isArray(report)) return ['report: must be an object'];
  if (report.version !== REPORT_VERSION) add(`version must be ${REPORT_VERSION}`);

  const recap = String(report.recap || '').trim();
  const recapCount = countWords(recap);
  if (recapCount < RECAP_WORDS[0] || recapCount > RECAP_WORDS[1]) add(`recap is ${recapCount} words; it needs ${RECAP_WORDS[0]} to ${RECAP_WORDS[1]}`);

  const evidence = Array.isArray(report.evidence) ? report.evidence : [];
  if (!evidence.length) add('evidence is required');
  const urls = new Set((story.facts || []).map((f) => f?.sourceUrl).filter(Boolean));
  evidence.forEach((item, i) => {
    if (!/^https?:\/\/\S+$/.test(item?.url || '')) add(`evidence ${i + 1} needs a source URL`);
    else urls.add(item.url);
    if (!String(item?.publisher || '').trim()) add(`evidence ${i + 1} needs a publisher`);
    const excerpt = String(item?.excerpt || '').trim();
    if (!excerpt) add(`evidence ${i + 1} needs a verbatim excerpt`);
    if (excerpt.length > MAX_EXCERPT_CHARS) add(`evidence ${i + 1} excerpt is ${excerpt.length} characters; keep quotes to ${MAX_EXCERPT_CHARS}`);
  });

  const corpus = flat([...evidence.map((e) => e?.excerpt), ...(story.facts || []).map((f) => f?.text), story.headline].join(' ¶ '));
  const excerpts = evidence.map((e) => e?.excerpt).join(' \u00b6 ');
  const timeline = Array.isArray(report.timeline) ? report.timeline : [];
  const figures = extractFigures(corpus);
  for (const value of dateFigures([date, ...timeline.map((t) => t?.date)])) figures.add(value);

  const checkText = (text, where) => {
    const value = String(text || '');
    if (!value.trim()) { add(`${where} is empty`); return; }
    if (/https?:\/\//i.test(value)) add(`${where} carries a raw URL`);
    if (/^#|\*\*|^\s*[-*]\s/m.test(value)) add(`${where} must be prose, not markdown`);
    for (const figure of extractFigures(value)) {
      if (!figures.has(figure)) add(`${where} states "${figure}", which appears in no excerpt`);
    }
    const copied = copiedRun(value, excerpts);
    if (copied) add(`${where} copies the source wording ("${copied.slice(0, 80)}..."); use your own words or quote it`);
    for (const quote of quotedPassages(value)) {
      if (!corpus.includes(flat(quote))) add(`${where} quotes "${quote.slice(0, 80)}", which appears in no excerpt`);
    }
  };
  checkText(recap, 'recap');

  const sections = Array.isArray(report.sections) ? report.sections : [];
  const seen = new Set();
  const sentences = new Map();
  let lastOrder = -1;
  for (const section of sections) {
    const spec = SECTION.get(section?.id);
    if (!spec) { add(`unknown section "${section?.id}"`); continue; }
    if (seen.has(spec.id)) add(`section "${spec.id}" appears twice`);
    seen.add(spec.id);
    if (spec.order < lastOrder) add(`section "${spec.id}" is out of order`);
    lastOrder = spec.order;
    if (!String(section.heading || '').trim() || section.heading.length > 90) add(`section "${spec.id}" needs a heading of 90 characters or fewer`);
    const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
    if (!paragraphs.length) add(`section "${spec.id}" has no paragraphs`);
    paragraphs.forEach((paragraph, i) => {
      const where = `${spec.id} paragraph ${i + 1}`;
      checkText(paragraph?.text, where);
      const cited = Array.isArray(paragraph?.sources) ? paragraph.sources : [];
      if (spec.cites && !cited.length) add(`${where} cites no source`);
      for (const url of cited) if (!urls.has(url)) add(`${where} cites a source outside the evidence: ${url}`);
      for (const sentence of String(paragraph?.text || '').split(/(?<=[.!?])\s+/)) {
        const key = flat(sentence);
        if (countWords(key) < 8) continue;
        if (sentences.has(key)) add(`${where} repeats a sentence from ${sentences.get(key)}`);
        else sentences.set(key, where);
      }
    });
  }
  for (const spec of REPORT_SECTIONS) if (spec.required && !seen.has(spec.id)) add(`section "${spec.id}" is missing`);

  let previous = '';
  timeline.forEach((event, i) => {
    const where = `timeline ${i + 1}`;
    if (!validDate(event?.date)) add(`${where} needs a date as YYYY, YYYY-MM or YYYY-MM-DD`);
    if (String(event?.date || '') < previous.slice(0, String(event?.date || '').length)) add(`${where} is out of date order`);
    previous = String(event?.date || '');
    if (!urls.has(event?.source)) add(`${where} cites a source outside the evidence`);
    checkText(event?.text, where);
  });

  const words = reportWords(report);
  if (words < MIN_REPORT_WORDS) add(`${words} words; a brief needs at least ${MIN_REPORT_WORDS}`);
  if (words > MAX_REPORT_WORDS) add(`${words} words; the limit is ${MAX_REPORT_WORDS}`);
  return errors;
}

/**
 * Confirm each excerpt is printed in the captured source text. Used when a
 * report is written, while the fetched pages are still on hand.
 */
export function verifyExcerpts(report, textByUrl) {
  const errors = [];
  for (const [i, item] of (report?.evidence || []).entries()) {
    const text = textByUrl.get(item.url);
    if (!text) errors.push(`evidence ${i + 1}: no captured text for ${item.url}`);
    else if (!flat(text).includes(flat(item.excerpt))) errors.push(`evidence ${i + 1}: excerpt is not in the captured page: "${String(item.excerpt).slice(0, 90)}"`);
  }
  return errors;
}

/** Published corrections: a date and a plain statement of what was wrong. */
export function validateCorrections(story) {
  if (story?.corrections === undefined) return [];
  if (!Array.isArray(story.corrections) || !story.corrections.length) return ['corrections: must be a list'];
  return story.corrections.flatMap((c, i) => (/^\d{4}-\d{2}-\d{2}$/.test(c?.date || '') && validDate(c.date) && countWords(c?.text) >= 8 ? [] : [`corrections: entry ${i + 1} needs a date and a full sentence`]));
}

/* Persona vote ----------------------------------------------------------- */

export const BALLOT_CHOICES = Object.freeze(['yes', 'no', 'abstain']);

/** Validate `story.ballot`. Every eligible persona must be accounted for. */
export function validateBallot(story) {
  const ballot = story?.ballot;
  if (ballot === undefined) return [];
  const errors = [];
  const add = (message) => errors.push(`ballot: ${message}`);
  if (!/\?$/.test(String(ballot?.question || '').trim())) add('question must be a question');
  if (Number.isNaN(Date.parse(ballot?.heldAt || ''))) add('heldAt must be a timestamp');
  const eligible = Array.isArray(ballot?.eligible) ? ballot.eligible : [];
  for (const id of eligible) if (!personaById(id)) add(`unknown persona "${id}"`);
  if (new Set(eligible).size !== eligible.length || eligible.length < 2) add('eligible roster must list distinct personas');
  const votes = Array.isArray(ballot?.votes) ? ballot.votes : [];
  const voted = new Set();
  for (const vote of votes) {
    if (!eligible.includes(vote?.personaId)) add(`vote from "${vote?.personaId}", who was not eligible`);
    if (voted.has(vote?.personaId)) add(`${vote.personaId} voted twice`);
    voted.add(vote?.personaId);
    if (!BALLOT_CHOICES.includes(vote?.choice)) add(`${vote?.personaId} has no valid choice`);
    for (const key of ['reason', 'uncertainty']) {
      const length = String(vote?.[key] || '').trim().length;
      if (length < 15 || length > 420) add(`${vote?.personaId} ${key} must be 15 to 420 characters`);
    }
    if (!/^[a-f0-9]{64}$/.test(vote?.responseSha256 || '')) add(`${vote?.personaId} has no recorded response hash`);
    if (!String(vote?.model || '').trim()) add(`${vote?.personaId} has no recorded model`);
  }
  for (const rebuttal of ballot?.rebuttals || []) {
    if (!voted.has(rebuttal?.personaId) || !voted.has(rebuttal?.to) || rebuttal.personaId === rebuttal.to) add('a rebuttal must come from one voter to another');
    if (countWords(rebuttal?.text) < 6) add(`${rebuttal?.personaId} rebuttal is empty`);
    if (!/^[a-f0-9]{64}$/.test(rebuttal?.responseSha256 || '')) add(`${rebuttal?.personaId} rebuttal has no recorded response hash`);
  }
  return errors;
}

/** Counts and dissent. A tie has no majority, so it has no dissenters. */
export function ballotSummary(ballot) {
  const votes = ballot?.votes || [];
  const count = (choice) => votes.filter((v) => v.choice === choice).length;
  const yes = count('yes'), no = count('no'), abstain = count('abstain');
  const majority = yes === no ? null : yes > no ? 'yes' : 'no';
  return {
    eligible: (ballot?.eligible || []).length, voted: votes.length, yes, no, abstain, majority,
    dissent: majority ? votes.filter((v) => v.choice !== 'abstain' && v.choice !== majority).map((v) => v.personaId) : [],
    noResponse: (ballot?.eligible || []).filter((id) => !votes.some((v) => v.personaId === id)),
  };
}

export const eligiblePersonaIds = () => PERSONAS.map((p) => p.id);
