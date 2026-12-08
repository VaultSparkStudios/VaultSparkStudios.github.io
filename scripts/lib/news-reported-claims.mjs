// Limited lexical guard for known unsupported claim families in new Workers AI
// prose. This is not a general fact checker: the prompt's grounding rule remains
// broader. Historical/other authoring routes are selected by runStandards.
const RULES=[
  {id:'community-reaction',patterns:[/\b(?:sent|sends?|sending)\s+shockwaves?\b/i,/\b(?:community|industry|developers?|users?|researchers?)\b.{0,100}\b(?:reacted|celebrated|panicked|welcomed|condemned)\b/i]},
  {id:'cost-magnitude',patterns:[/\b(?:costs?|expense|expenses|bill)\b.{0,180}\b(?:significant|high|expensive|costly|catastrophic|substantial)\b/i,/\b(?:significant|high|substantial)\s+(?:costs?|expenses?)\b/i,/\b(?:will|going to|won['’]t|will not)\s+(?:be\s+)?(?:expensive|costly)\b/i,/\b(?:won['’]t|will not|is not|isn['’]t)\s+(?:be\s+)?cheap\b/i]},
  {id:'spending-amount',patterns:[/\b(?:millions?|billions?|trillions?)\s+(?:of\s+)?dollars\b.{0,100}\b(?:spent|spending|spend|cost)\b/i,/\b(?:spent|spending|spend|cost)\b.{0,100}\b(?:millions?|billions?|trillions?)\b/i]},
  {id:'investment-activity',patterns:[/\b(?:companies|organizations|firms|industry)\b.{0,100}\b(?:investing|invested|investments?)\b/i]},
  {id:'startup-activity',patterns:[/\bstartups?\b.{0,100}\b(?:emerg(?:e|es|ed|ing)|launch(?:ed|ing)?|fund(?:ed|ing)|invest(?:ed|ing))\b/i]},
  {id:'new-standard-development',patterns:[/\b(?:develop(?:s|ed|ing|ment)?|creat(?:e|ed|ing)|introduc(?:e|ed|ing))\b.{0,100}\bnew\s+(?:(?:encryption|cryptographic|cryptography|security)\s+)?standards?\b/i,/\bnew\s+(?:(?:encryption|cryptographic|cryptography|security)\s+)?standards?\b.{0,60}\b(?:developed|created|introduced)\b/i]},
];
const normalize=text=>String(text||'').toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9]+/g,' ').trim();
const STOP=new Set('a an the and or but of to for in on at from with by as is are was were be been being has have had will would can could may might should must it its their they them this that these those we our you your i my said says say report reported companies company costs cost incur incurred incurring new standard standards develop developing developed development startup startups emerging emerge spent spending spend dollars dollar significant high expensive costly substantial million millions billion billions trillion trillions'.split(' '));
const anchors=text=>new Set(normalize(text).split(' ').filter(word=>word.length>2&&!STOP.has(word)).map(word=>word.replace(/(?:ing|ed|s)$/,'')));
const clauses=text=>String(text||'').split(/(?<=[.!?;])\s+/).flatMap(sentence=>{
  const parts=sentence.split(/\s+[—–]\s+|,\s*(?:(?:but|however|yet|and)\s+)?|\s+(?:but|however|yet)\s+|\s+and\s+(?=(?:the\s+)?(?:costs?|expenses?|bill|companies|organizations|firms|startups?|community|industry|developers?|researchers?)\b[^,;.!?]{0,80}\b(?:will|would|could|may|might|are|is|have|has|did|do|does|were|was)\b)/i).map(value=>value.trim()).filter(Boolean);
  // Preserve an explicit antecedent with its immediate consequence, while an
  // unrelated neighboring clause cannot borrow its qualification or unknown.
  if(/^if\b/i.test(parts[0]||'')&&parts.length>1)parts.splice(0,2,`${parts[0]}, ${parts[1]}`);
  return parts;
});
const unknown=clause=>/\b(?:no|without)\s+(?:evidence|estimate|report|support)\b|\b(?:not|never)\s+(?:yet\s+)?(?:reported|established|known|confirmed)\b|\b(?:remains?|is|are)\s+unknown\b/i.test(clause);
const negated=clause=>! /\b(?:won['’]t|will not|is not|isn['’]t)\s+(?:be\s+)?cheap\b/i.test(clause)&& /^(?:no|neither|none|without)\b|\b(?:denied|denies|refuted)\b|\b(?:did|does|do|has|have|had|is|are|was|were|will)\s+not\b|\b(?:hasn['’]t|haven['’]t|didn['’]t|doesn['’]t|isn['’]t|aren['’]t)\b|\bnot\s+(?:significant|high|expensive|costly|substantial)\b/i.test(clause);
const speculative=clause=>/\b(?:if|could|might|may|hypothetically|suppose)\b|\b(?:my|our)\s+(?:call|bet|read|concern|view|guess|judgment)\s*:|\b(?:i|we)\s+(?:predict|suspect|expect|bet|fear)\b/i.test(clause);
const observed=clause=>! /\b(?:if|suppose|hypothetically)\b|\b(?:may|might|could|would)\s+(?:(?:have|be|been)\s+){0,3}(?:sent|reacted|celebrated|panicked|welcomed|condemned|spent|invested|emerged|launched|funded|developed|created|introduced)\b/i.test(clause)&& /\b(?:sent|reacted|celebrated|panicked|welcomed|condemned|spent|invested|emerged|launched|funded|developed|created|introduced)\b/i.test(clause);
const matches=(rule,clause)=>rule.patterns.some(pattern=>pattern.test(clause));
function supported(rule,clause,factClauses){
  const key=normalize(clause),needed=anchors(clause);
  return factClauses.some(fact=>{
    if(!matches(rule,fact)||unknown(fact)||negated(fact)||speculative(fact))return false;
    if(normalize(fact).includes(key))return true;
    const magnitude=text=>new Set((text.match(/\b(?:millions?|billions?|trillions?)\b|\b\d[\d.,]*/gi)||[]).map(value=>value.toLowerCase().replace(/s$/,'').replace(/,$/,'')));
    const amounts=magnitude(fact);
    if([...magnitude(clause)].some(value=>!amounts.has(value)))return false;
    // Conservative same-clause support: relation + polarity must agree, and all
    // non-template claim anchors must occur together, never across unrelated facts.
    const available=anchors(fact);
    return needed.size>=2&&[...needed].every(token=>available.has(token));
  });
}

export function reportedClaimFindings(story){
  const fields=[];
  const add=(field,value,forecast=false)=>{if(typeof value==='string'&&value.trim())fields.push({field,value,forecast});};
  for(const field of ['headline','hook','tldr'])add(field,story?.[field]);
  add('memeLine',typeof story?.memeLine==='string'?story.memeLine:story?.memeLine?.text);
  for(const [key,text] of [['stances','position'],['body','text'],['transcript','text'],['predictions','claim']])
    for(const [i,row] of (story?.[key]||[]).entries())add(`${key}[${i}].${text}`,row?.[text],key==='predictions');
  const visual=(value,field)=>{
    if(typeof value==='string')add(field,value);
    else if(Array.isArray(value))value.forEach((item,i)=>visual(item,`${field}[${i}]`));
    else if(value&&typeof value==='object')for(const [key,item] of Object.entries(value))if(!['pixelInspection','artSource'].includes(key))visual(item,`${field}.${key}`);
  };
  visual(story?.visual,'visual');
  const facts=(story?.facts||[]).flatMap(fact=>clauses(fact?.text));
  const findings=[];
  for(const {field,value,forecast} of fields)for(const clause of clauses(value))for(const rule of RULES){
    if(!matches(rule,clause)||unknown(clause)||negated(clause))continue;
    // A structured prediction or explicit persona forecast licenses FUTURE
    // judgment, never a fabricated report that an event has already happened.
    if(!observed(clause)&&(forecast||speculative(clause)))continue;
    if(supported(rule,clause,facts))continue;
    findings.push({severity:'block',role:'standards',code:`unsupported-${rule.id}`,field,detail:`${field}: unsupported ${rule.id} assertion; quote matching sourced evidence, state the unknown, or make a future judgment explicitly conditional`});
  }
  return findings;
}
