// PRIVATE EXPERIMENT ONLY. No inference on import, no publication authority, no provider fallback.
import { createHash } from 'node:crypto';

export const WORKERS_AI_MODEL = '@cf/google/gemma-4-26b-a4b-it';
export const WORKERS_AI_ACCOUNT_SHA256 = 'f122c227a8be3c39a9d4a4a89b1cd10a048f9264d4e57e2e6301d73b8d06ea19';
export const OBSERVED_PROVIDER_MODEL_SHA256 = '4ca2c82dcf9cc239db76d832cfc387397d4f444221618ae404925280938832a2';
export const WORKERS_AI_MAX_TOKENS = 2048;
export const WORKERS_AI_RESPONSE_LIMIT = 131072;
export function confirmedWorkersAiAccount(account, freeConfirmed) {
  return freeConfirmed === true && typeof account === 'string' && /^[a-f0-9]{32}$/.test(account)
    && createHash('sha256').update(account).digest('hex') === WORKERS_AI_ACCOUNT_SHA256;
}
const unavailable = state => ({ ok: false, state, reason: `Workers AI ${state}; no fallback`, advisory: true, authoritative: false });

// Metadata only: never expose completion text, reasoning, IDs or arbitrary keys/labels.

// Label diagnostics never authorize model acceptance. Parent directories are never exposed.
export function safeGemmaFamilyBasename(model,{token,account}={}) {
  if(typeof model!=='string')return null;
  const lower=model.toLowerCase();
  if([token,account].some(v=>typeof v==='string'&&v.length&&lower.includes(v.toLowerCase())))return null;
  const basename=model.split(/[\\/]/).pop();
  return basename.length<=100&&/^(?:google[-_])?gemma[-_]?4[a-z0-9._-]*$/i.test(basename)?basename:null;
}

export function protocolDiagnostic(payload, secrets={}) {
  const kind=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
  const allowed=['success','result','errors','messages','id','object','model','choices','usage','output','response'];
  const keys=v=>v&&typeof v==='object'?allowed.filter(k=>Object.hasOwn(v,k)):[];
  const result=payload?.result, model=result?.model;
  const known=new Map([['@cf/google/gemma-4-26b-a4b-it','fixed-model'],['google/gemma-4-26b-a4b-it','without-cf-prefix'],['gemma-4-26b-a4b-it','short-model-name']]);
  const choices=result?.choices, choice=Array.isArray(choices)?choices[0]:null, message=choice?.message;
  const enumValue=(v,values)=>values.includes(v)?v:'other';
  const usage={};for(const key of ['prompt_tokens','completion_tokens','total_tokens','neurons']){const value=result?.usage?.[key];if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER)usage[key]=value;}
  return {topType:kind(payload),topKeys:keys(payload),resultType:kind(result),resultKeys:keys(result),
    gemmaFamilyBasename:safeGemmaFamilyBasename(model,secrets),
    modelType:kind(model),modelSha256:typeof model==='string'?createHash('sha256').update(model).digest('hex'):null,modelLabel:known.get(model)||'unrecognized',
    choicesType:kind(choices),choicesCount:Array.isArray(choices)?Math.min(choices.length,4):null,choicesCountOver4:Array.isArray(choices)&&choices.length>4,
    firstChoiceType:kind(choice),index:choice?.index===0?'zero':Number.isInteger(choice?.index)?'other-integer':'absent-or-invalid',
    role:enumValue(message?.role,['assistant','user','system','developer','tool','function']),
    finishReason:enumValue(choice?.finish_reason,['stop','length','tool_calls','content_filter','function_call']),
    messageType:kind(message),contentType:kind(message?.content),contentLength:typeof message?.content==='string'?Math.min(message.content.length,131072):null,
    refusalPresent:message?.refusal!==undefined&&message.refusal!==null&&message.refusal!=='',
    toolCallsPresent:message?.tool_calls!==undefined&&message.tool_calls!==null,
    functionCallPresent:message?.function_call!==undefined&&message.function_call!==null,
    responseType:kind(result?.response),outputType:kind(result?.output),
    responsePresent:result!=null&&typeof result==='object'&&Object.hasOwn(result,'response'),outputPresent:result!=null&&typeof result==='object'&&Object.hasOwn(result,'output'),usage};
}

export async function workersAiJson({ account, token, freeConfirmed = false, messages, schema, maxTokens = 64, temperature = 0, fetchImpl = fetch } = {}) {
  if (!confirmedWorkersAiAccount(account, freeConfirmed)) return unavailable('account-or-free-plan-unconfirmed');
  if (typeof token !== 'string' || !token.trim()) return unavailable('credential-missing');
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > WORKERS_AI_MAX_TOKENS
      || !Array.isArray(messages) || !messages.length || !schema || typeof schema !== 'object' || Array.isArray(schema)
      || !Number.isFinite(temperature) || temperature < 0 || temperature > 2) return unavailable('invalid-request');
  let body;
  try { body = JSON.stringify({ messages, response_format: { type: 'json_schema', json_schema: { name: 'desk_proposal', schema, strict: true } },
    max_completion_tokens: maxTokens, temperature, stream: false, n: 1, chat_template_kwargs: { enable_thinking: false } }); }
  catch { return unavailable('invalid-request'); }
  if (Buffer.byteLength(body) > 131072) return unavailable('request-too-large');
  let response, payload;
  try {
    response = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${WORKERS_AI_MODEL}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body, redirect: 'error', signal: AbortSignal.timeout(45000),
    });
    const chunks = []; let bytes = 0;
    for await (const chunk of response.body) { bytes += chunk.length; if (bytes > WORKERS_AI_RESPONSE_LIMIT) throw Error('response-bound'); chunks.push(chunk); }
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch { return unavailable(response ? 'invalid-or-oversize-response' : 'transport-error'); }
  const metadata = { protocolDiagnostic: protocolDiagnostic(payload,{token,account}), http: response.status, providerCodes: (Array.isArray(payload?.errors) ? payload.errors : []).map(e => e?.code).filter(Number.isInteger).slice(0, 8) };
  if (!response.ok || payload?.success !== true) return { ...unavailable(response.status === 429 ? 'quota-or-capacity-denied' : 'provider-refused'), ...metadata };
  // Experimental contract from current model-specific schema; hosted envelope is unproven.
  // Refuse any alternate envelope/model instead of guessing or falling back.
  const result = payload?.result;
  const observedProviderModelSha256=typeof result?.model==='string'?createHash('sha256').update(result.model).digest('hex'):null;
  if (!result || (result.model !== WORKERS_AI_MODEL && observedProviderModelSha256 !== OBSERVED_PROVIDER_MODEL_SHA256) || !Array.isArray(result.choices) || result.choices.length !== 1)
    return { ...unavailable('unexpected-model-or-choices'), ...metadata };
  const choice = result.choices[0], message = choice?.message;
  if (choice?.index !== 0 || choice.finish_reason !== 'stop' || message?.role !== 'assistant'
      || typeof message.content !== 'string' || !message.content.trim()
      || (message.refusal !== undefined && message.refusal !== null && message.refusal !== '')
      || (message.tool_calls !== undefined && (!Array.isArray(message.tool_calls) || message.tool_calls.length))
      || (message.function_call !== undefined && message.function_call !== null))
    return { ...unavailable('refused-or-incomplete-choice'), ...metadata };
  const output = message.content;
  let object;
  try { object = typeof output === 'string' ? JSON.parse(output) : output; } catch { return { ...unavailable('invalid-json-output'), ...metadata }; }
  if (!object || typeof object !== 'object' || Array.isArray(object)) return { ...unavailable('invalid-json-output'), ...metadata };
  const usage = {};
  for (const key of ['prompt_tokens', 'completion_tokens', 'total_tokens', 'neurons']) {
    const value = result.usage?.[key]; if (typeof value === 'number' && Number.isFinite(value) && value >= 0) usage[key] = value;
  }
  return { ok: true, state: 'ok', content: JSON.stringify(object), model: WORKERS_AI_MODEL,
    requestedModel: WORKERS_AI_MODEL, observedProviderModelSha256, identityBasis: 'fixed Cloudflare endpoint/catalog; opaque returned identifier',
    authoringRoute: 'cloudflare-workers-ai-free', advisory: true, authoritative: false, usage, ...metadata };
}
