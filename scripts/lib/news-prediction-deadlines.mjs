// Limited explicit-date consistency, not temporal NLP. Named ISO days are
// compared as written; a year-only target conservatively includes Dec31.
const validDay=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
};

export function predictionDeadlineFindings(story){
  const findings=[];
  for(const [index,prediction] of (story?.predictions||[]).entries()){
    const field=`predictions[${index}].claim`,fixed=prediction?.resolveBy;
    if(!validDay(fixed)){
      findings.push({severity:'block',role:'standards',code:'prediction-ledger-date-invalid',field,detail:`prediction ${prediction?.id||index} has an invalid fixed resolveBy; the ledger must supply a valid immutable date`});
      continue;
    }
    const claim=String(prediction?.claim||''),targets=new Map();
    for(const match of claim.matchAll(/\b\d{4}-\d{1,2}-\d{1,2}\b/g))targets.set(match[0],match[0]);
    // A bare quantity is not a calendar year. Relative durations and other date
    // language are outside this guard; existing measurable/horizon checks remain.
    for(const match of claim.matchAll(/\b(?:by|before|on|in)\s+(?:the\s+end\s+of\s+)?(\d{4})(?![-\d])\b(?!\s*(?:agents?|users?|models?|systems?|percent|%|times|days?|months?|years?|dollars?|tokens?|requests?|devices?|companies)\b)/gi))targets.set(match[1],`${match[1]}-12-31`);
    for(const [literal,target] of targets){
      if(!validDay(target))findings.push({severity:'block',role:'standards',code:'prediction-target-date-invalid',field,detail:`prediction ${prediction.id}: explicit target "${literal}" is not a valid ISO calendar date`});
      else if(target>fixed)findings.push({severity:'block',role:'standards',code:'prediction-target-after-ledger',field,detail:`prediction ${prediction.id}: explicit target "${literal}" extends beyond fixed resolveBy ${fixed}; use a claim resolvable by that unchanged ledger date`});
    }
  }
  return findings;
}
