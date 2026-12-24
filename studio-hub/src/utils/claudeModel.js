// One place for the Hub's direct Claude calls: the model, the request fields
// every short call sends, and how a reply is read. Pure module (no DOM, no
// imports) so Node tests can load it.

export const HAIKU_MODEL = "claude-haiku-5-5";

// Haiku 5.5 thinks by default, and thinking counts toward max_tokens. The Hub's
// calls ask for a sentence or a short answer under a small cap, so they turn
// thinking off; otherwise the cap can be spent before any text is written.
// "disabled" is accepted at the default effort level.
export const SHORT_REPLY_FIELDS = Object.freeze({ thinking: Object.freeze({ type: "disabled" }) });

export const DECLINED_MESSAGE = "Claude declined this request. Try rewording it.";

// Build the JSON body for a Messages request. Sampling settings and a trailing
// assistant turn are both rejected by this model, so neither is ever added.
export function shortRequestBody({ maxTokens, messages, system, stream }) {
  const body = { model: HAIKU_MODEL, max_tokens: maxTokens, ...SHORT_REPLY_FIELDS, messages };
  if (system) body.system = system;
  if (stream) body.stream = true;
  return body;
}

// Read a Messages reply. Text blocks are found by type, never by position: a
// reply can begin with blocks of another type. A refusal comes back as a normal
// 200 with stop_reason "refusal".
export function readReply(data) {
  const refused = data?.stop_reason === "refusal";
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .filter((block) => block && block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("")
    .trim();
  return { text, refused };
}

// The API requires the first message to come from the user. A trimmed history
// window can begin with an assistant turn, so drop turns until it does not.
export function startWithUserTurn(messages) {
  const list = Array.isArray(messages) ? messages.slice() : [];
  while (list.length && list[0].role !== "user") list.shift();
  return list;
}
