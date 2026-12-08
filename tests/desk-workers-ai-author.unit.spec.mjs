import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { selectedAuthoringRoute, selectedAuthoringInference, workersAiAuthor, authorDraft, authoredBy, buildPrompt, evaluate } from '../scripts/author-news-edition.mjs';
import { WORKERS_AI_ACCOUNT_SHA256, WORKERS_AI_MODEL } from '../scripts/lib/desk-workers-ai.mjs';
import {reportedClaimFindings} from '../scripts/lib/news-reported-claims.mjs';
import {runStandards,editorialReview} from '../scripts/lib/news-desk.mjs';
import {predictionDeadlineFindings} from '../scripts/lib/news-prediction-deadlines.mjs';

test('explicit Workers AI and Max routes are exclusive and never select implicit fallback', () => {
  const workers = () => 'workers', subscription = () => 'subscription', legacy = () => 'legacy';
  assert.equal(selectedAuthoringRoute(['--workers-ai']), 'cloudflare-workers-ai-free');
  assert.equal(selectedAuthoringInference(['--workers-ai'], { workers, subscription, legacy }), workers);
  assert.equal(selectedAuthoringInference(['--subscription-cli'], { workers, subscription, legacy }), subscription);
  assert.equal(selectedAuthoringInference([], { workers, subscription, legacy }), legacy);
  for (const args of [['--workers-ai', '--subscription-cli'], ['--workers-ai', '--workers-ai'], ['--workers-ai=true'], ['--subscription-cli=true']]) assert.throws(() => selectedAuthoringRoute(args));
});
test('Workers AI refuses absent account/Free/token rather than using other environment credentials', async () => {
  let calls = 0;
  const result = await workersAiAuthor({ messages: [{ role: 'user', content: 'ready' }], maxTokens: 2048, temperature: 0.7 }, {
    env: { HETZNER_INFERENCE_API_KEY: 'synthetic', ANTHROPIC_API_KEY: 'synthetic', CLOUDFLARE_API_TOKEN: 'synthetic' }, fetchImpl: () => { calls++; throw Error('must not call'); },
  });
  assert.equal(result.ok, false); assert.equal(calls, 0);
});
test('native JSON proposal uses original closed schema and preserves provider provenance', async () => {
  const account = 'a'.repeat(32), fingerprint = createHash('sha256').update(account).digest('hex');
  const data = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  const transportSource = fs.readFileSync(new URL('../scripts/lib/desk-workers-ai.mjs', import.meta.url), 'utf8').replace(WORKERS_AI_ACCOUNT_SHA256, fingerprint);
  const transportModule = data(transportSource);
  let source = fs.readFileSync(new URL('../scripts/author-news-edition.mjs', import.meta.url), 'utf8');
  source = source.replace("'./lib/desk-workers-ai.mjs'", JSON.stringify(transportModule));
  source = source.replace(/from '(\.\/?[^']+)'/g, (_, relative) => 'from ' + JSON.stringify(new URL(relative, new URL('../scripts/author-news-edition.mjs', import.meta.url)).href));
  // ROOT only locates real files in CLI/self-tests; this fixture calls only the
  // exported adapter. Replace the data-URL-incompatible root expression.
  source = source.replace('path.resolve(path.dirname(fileURLToPath(import.meta.url)), \'..\')', JSON.stringify(process.cwd()));
  const fixture = await import(data(source)); let calls = 0;
  const result = await fixture.workersAiAuthor({ messages: [{ role: 'user', content: 'proposal' }], maxTokens: 2048, temperature: 0.7 }, {
    env: { CLOUDFLARE_ACCOUNT_ID: account, DESK_WORKERS_AI_TOKEN: 'synthetic-worker-only', DESK_WORKERS_AI_FREE_CONFIRMED: 'Workers Free' },
    fetchImpl: async (_url, init) => { calls++; const body = JSON.parse(init.body);
      assert.equal(body.max_tokens, 2048); assert.equal(body.temperature,0.2); assert.equal(body.response_format.json_schema.additionalProperties, false);
      assert.ok(body.response_format.json_schema.properties.visual.properties.relationships); assert.equal(body.tools, undefined);
      return new Response(JSON.stringify({ success: true, result: { response: { headline: 'A proposal' } } }));
    },
  });
  assert.equal(calls, 1); assert.equal(result.content, '{"headline":"A proposal"}');
  const receipt = authoredBy(result, 1); assert.equal(receipt.model, WORKERS_AI_MODEL); assert.equal(receipt.route, 'cloudflare-workers-ai-free'); assert.equal(receipt.fellBack, false);
});
test('provider refusal stops original author loop immediately without retry or draft write', async () => {
  let calls = 0;
  const draft = { topic: { title: 'Sourced item' }, story: { slug: 'sourced-item', facts: [{ text: 'An observed fact.', sourceUrl: 'https://example.test/source' }], stances: [], predictions: [] }, _authoring: { cast: [], constraints: {} } };
  const result = await authorDraft(draft, { attempts: 3, dryRun: true, infer: async () => { calls++; return { ok: false, state: 'quota-or-capacity-denied', reason: 'no fallback' }; } });
  assert.equal(result.ok, false); assert.equal(result.state, 'quota-or-capacity-denied'); assert.equal(calls, 1); assert.equal(result.attempt, 1);
});
test('CLI dry-run performs no credential/model work and excessive hosted attempts refuse', () => {
  const script = new URL('../scripts/author-news-edition.mjs', import.meta.url);
  const run = args => spawnSync(process.execPath, [fileURLToPath(script), ...args], { encoding: 'utf8', windowsHide: true, timeout: 15000 });
  const preview = run(['--workers-ai', '--dry-run']); assert.equal(preview.status, 0); assert.match(preview.stdout, /no processes, model calls or writes/);
  const excessive = run(['--workers-ai', '--attempts', '4', '--dry-run']); assert.notEqual(excessive.status, 0); assert.match(excessive.stderr, /at most 3 attempts/);
});
test('four existing hosted slots use only dedicated Workers AI token and retain all publication gates', () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/news-publish.yml', import.meta.url), 'utf8');
  const author = workflow.slice(workflow.indexOf('      - name: Author the judgment fields'), workflow.indexOf('      - name: Render and inspect article-bound editorial art'));
  assert.deepEqual([...author.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]), ['DESK_WORKERS_AI_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']);
  assert.match(author, /--workers-ai/); assert.match(author, /--edition/); assert.doesNotMatch(author, /HETZNER|ANTHROPIC|subscription-cli|CLOUDFLARE_STUDIO_TOKEN/);
  assert.equal((workflow.match(/- cron:/g) || []).length, 4);
  for (const marker of ['--scoped-draft', 'scripts/news-draft-edition.mjs --promote', 'Desk gates — the decision surface', 'scripts/check-news-claim-parity.mjs', 'scripts/build-news-desk.mjs --check']) assert.ok(workflow.includes(marker), marker);
});

// Exact rejected hosted story from reverted commit1e62afd654; no live provider dependency.
const rejectedHostedStory={
  "slug": "openai-and-anthropic-say-they-are-speeding-up-efforts",
  "format": "debate",
  "kind": "trending",
  "edition": "midday",
  "headline": "Cryptography Under Threat",
  "hook": "AI models find weaknesses in internet encryption",
  "tldr": "OpenAI and Anthropic have accelerated efforts to prevent cryptography attacks after their AI models found weaknesses in advanced encryption systems, posing no immediate threat to the public. Researchers are working with the U.S. government to address the issue, but the potential consequences are still unknown. As the situation unfolds, one thing is certain: the security of the internet is at stake, and the outcome will have significant implications for users and organizations alike. The question now is, what's next?",
  "facts": [
    {
      "text": "They reported their findings to the U.S. government and have been working with it since, the companies said.",
      "sourceUrl": "https://www.cnbc.com/2026/12/06/openai-anthropic-accelerating-efforts-to-prevent-cryptography-attacks.html"
    },
    {
      "text": "Anthropic announced Monday that its AI models found a way to solve math problems tied to advanced encryption systems .",
      "sourceUrl": "https://www.cnbc.com/2026/12/06/openai-anthropic-accelerating-efforts-to-prevent-cryptography-attacks.html"
    },
    {
      "text": "They said their researchers separately found weaknesses in some of the cryptography that protects the internet while testing unreleased AI models, but added that they do not pose an immediate threat to the public.",
      "sourceUrl": "https://www.cnbc.com/2026/12/06/openai-anthropic-accelerating-efforts-to-prevent-cryptography-attacks.html"
    }
  ],
  "stances": [
    {
      "personaId": "rex",
      "direction": 2,
      "horizon": 2,
      "verdict": "underhyped",
      "confidence": 0.8,
      "position": "AI models will revolutionize cryptography",
      "sources": [
        "https://www.cnbc.com/2026/12/06/openai-anthropic-accelerating-efforts-to-prevent-cryptography-attacks.html"
      ]
    },
    {
      "personaId": "dot",
      "direction": 0,
      "horizon": 0,
      "verdict": "fair",
      "confidence": 0.5,
      "position": "Cryptography weaknesses will incur significant costs",
      "sources": [
        "https://www.cnbc.com/2026/12/06/openai-anthropic-accelerating-efforts-to-prevent-cryptography-attacks.html"
      ]
    }
  ],
  "predictions": [
    {
      "id": "p-2026-12-07-rex-1",
      "personaId": "rex",
      "claim": "OpenAI and Anthropic will develop a new encryption standard within the next 18 months",
      "confidence": 0.7,
      "resolveBy": "2027-01-21",
      "status": "open"
    },
    {
      "id": "p-2026-12-07-dot-2",
      "personaId": "dot",
      "claim": "The cost of addressing cryptography weaknesses will exceed $1 billion in the next year",
      "confidence": 0.4,
      "resolveBy": "2027-04-06",
      "status": "open"
    }
  ],
  "transcript": [
    {
      "personaId": "rex",
      "text": "You are going to see a major shift in how we approach cryptography, and it's all because of AI."
    },
    {
      "personaId": "dot",
      "text": "Someone is going to have to pay for this, and it won't be cheap."
    }
  ],
  "memeLine": {
    "text": "AI vs Encryption",
    "personaId": "rex"
  },
  "body": [
    {
      "voice": "rex",
      "text": "The recent announcement from OpenAI and Anthropic has sent shockwaves through the tech community. You are going to see a lot of discussion about the potential consequences of AI models finding weaknesses in advanced encryption systems. According to the companies, their researchers found weaknesses in some of the cryptography that protects the internet, but they do not pose an immediate threat to the public. You are going to see a lot of collaboration between the companies and the U.S. government to address the issue. This collaboration will likely involve the sharing of research and resources, and may lead to the development of new encryption standards. You are going to see a lot of innovation in this space, and it's going to change the game. The use of AI models to identify weaknesses in encryption systems is a significant breakthrough, and it's going to have a major impact on the way we approach cryptography."
    },
    {
      "voice": "dot",
      "text": "The cost of addressing these weaknesses will be significant. The real question is, who will foot the bill? Will it be the companies themselves, or will it be the government? Either way, it's going to be expensive. The cost of developing new encryption standards, implementing them, and educating users about the importance of encryption is going to be high. And that's not even taking into account the potential costs of a security breach. If a breach were to occur, the costs could be catastrophic. You are going to see a lot of companies and organizations taking steps to mitigate these risks, and it's going to be a major challenge."
    },
    {
      "voice": "rex",
      "text": "As the situation unfolds, you are going to see a lot of companies investing in this space, and it's going to create new opportunities for growth. You are going to see a lot of startups emerging, focused on developing new encryption technologies and services. You are going to see a lot of innovation, and it's going to be exciting. The potential consequences of AI models finding weaknesses in advanced encryption systems are still unknown, but one thing is certain: the security of the internet is at stake, and the outcome will have significant implications for users and organizations alike. You are going to see a lot of discussion about this issue, and it's going to be a major topic of conversation in the tech community."
    }
  ],
  "visual": {
    "artSource": "data/news-desk/art/2026-12-07--openai-and-anthropic-say-they-are-speeding-up-efforts.png",
    "scene": "A group of researchers working together to develop new encryption standards, with AI models in the background The composition shows researchers collaborating encryption standards.",
    "alt": "A collaborative effort to secure the internet The composition shows researchers collaborating encryption standards.",
    "anchors": [
      "advanced encryption systems",
      "cryptography that protects",
      "unreleased AI models"
    ],
    "relationships": [
      {
        "id": "cryptography-research",
        "subject": [
          "researchers"
        ],
        "action": [
          "collaborating"
        ],
        "object": [
          "encryption standards"
        ],
        "evidenceAnchorRefs": [
          "advanced encryption systems"
        ]
      }
    ],
    "pixelInspection": {
      "sha256": "100be55cdfecdc357227ecebff72a0cf151a9ca4ce7b30452011cdb3b580e68d",
      "semanticVerified": false,
      "reviewed": false,
      "reviewer": "scripts/generate-news-art.mjs procedural fallback pixel-integrity review (real illustration pending)",
      "kind": "procedural-fallback",
      "entropy": 1.134
    },
    "generatedArt": false,
    "satire": {
      "target": "The National Institute of Standards and Technology",
      "setup": "Companies rushing to address cryptography weaknesses",
      "payoff": "Billions of dollars spent on encryption, but still vulnerable to AI attacks",
      "institutional": true
    }
  },
  "authoredBy": {
    "model": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    "requested": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    "fellBack": false,
    "attempt": 2,
    "at": "2026-12-07T13:40:05.820Z",
    "route": "cloudflare-workers-ai-free"
  }
};

const claimStory=(text,factTexts=[])=>({authoredBy:{route:'cloudflare-workers-ai-free'},facts:factTexts.map(text=>({text,sourceUrl:'https://example.test/evidence'})),body:[{voice:'rex',text}]});
const claimCodes=story=>reportedClaimFindings(story).map(finding=>finding.code);

test('exact rejected hosted story blocks actual unsupported reporting, including visual spending, in author and editor paths',async()=>{
  const findings=runStandards(rejectedHostedStory).filter(finding=>finding.code?.startsWith('unsupported-'));
  for(const category of ['community-reaction','cost-magnitude','spending-amount','investment-activity','startup-activity','new-standard-development'])assert.ok(findings.some(finding=>finding.code===`unsupported-${category}`),category);
  assert.ok(findings.some(finding=>finding.field==='visual.satire.payoff'&&finding.code==='unsupported-spending-amount'));
  assert.ok(findings.some(finding=>finding.field==='visual.scene'));
  const draft={date:'2026-12-07',edition:'midday',topic:{title:'OpenAI and Anthropic cryptography announcement'},story:structuredClone(rejectedHostedStory),_authoring:{cast:[],constraints:{}}};
  const before=structuredClone(draft.story.facts);assert.equal(evaluate(draft).ok,false);
  assert.equal(editorialReview(draft.story).decision,'spike');
  const freshDraft=structuredClone(draft);freshDraft.story.authoredBy={route:'legacy-hetzner'};
  const result=await authorDraft(freshDraft,{attempts:1,dryRun:true,infer:async()=>({ok:true,content:JSON.stringify({...rejectedHostedStory,authoredBy:{route:'legacy-hetzner'}}),model:WORKERS_AI_MODEL,authoringRoute:'cloudflare-workers-ai-free'})});
  assert.equal(result.ok,false);assert.match(result.reason,/unsupported community-reaction/);assert.match(result.reason,/unsupported spending-amount/);
  assert.deepEqual(draft.story.facts,before);
  assert.deepEqual(freshDraft.story.authoredBy,{route:'legacy-hetzner'});assert.deepEqual(freshDraft.story.facts,before);
});

test('matching affirmative same-clause evidence preserves supported claims in each limited family',()=>{
  for(const text of ['The Orion announcement sent shockwaves through the tech community.','The cost of the Orion migration will be high.','Billions of dollars spent on Orion encryption.','Orion companies are investing in encryption.','Orion startups are emerging after the funding round.','Orion researchers are developing new encryption standards.'])assert.deepEqual(claimCodes(claimStory(text,[text])),[],text);
  assert.deepEqual(claimCodes(claimStory('The Orion migration will incur significant costs.',['The Orion migration has high costs.'])),[]);
});

test('negated, speculative, unrelated or separately scattered evidence cannot authorize categorical claims',()=>{
  const reaction='The Orion announcement sent shockwaves through the tech community.';
  for(const evidence of ['The Orion announcement did not send shockwaves through the tech community.','The Orion announcement could send shockwaves through the tech community.','There is no evidence the Orion announcement sent shockwaves through the tech community.'])assert.ok(claimCodes(claimStory(reaction,[evidence])).includes('unsupported-community-reaction'));
  assert.ok(claimCodes(claimStory('The Orion migration costs will be high.',['The Lyra migration costs will be high.'])).includes('unsupported-cost-magnitude'));
  assert.ok(claimCodes(claimStory('The Orion migration costs will be high.',['The Orion migration is planned.','The Lyra migration costs will be high.'])).includes('unsupported-cost-magnitude'));
  assert.ok(claimCodes(claimStory('Orion startups emerged after the funding round.',['No Orion startups emerged after the funding round.'])).includes('unsupported-startup-activity'));
  assert.ok(claimCodes(claimStory('Billions of dollars spent on Orion encryption.',['Millions of dollars spent on Orion encryption.'])).includes('unsupported-spending-amount'));
  assert.ok(claimCodes(claimStory('Orion researchers are developing new encryption standards.',['Orion researchers said existing encryption standards remain unaffected.'])).includes('unsupported-new-standard-development'));
});

test('clearly conditional future judgments, explicit unknowns, supported uncertainty and strong persona humor remain allowed',()=>{
  for(const text of ['My bet: Orion startups will emerge after the funding round.','If adoption grows, Orion companies will be investing in encryption.','The collaboration may lead to the development of new encryption standards.','New encryption standards could be developed if researchers find a workable design.','The report supplies no cost estimate; migration costs remain unknown.','REX: This is bigger than the launch crowd admits. You are going to see the limits of that demo.','DOT has sent an invoice to gravity. Somebody audit the moon.','The costs are not high.'])assert.deepEqual(claimCodes(claimStory(text)),[],text);
  const prediction=claimStory('A sourced discovery raises a question.');prediction.predictions=[{claim:'Orion startups will emerge in 2027'}];assert.deepEqual(claimCodes(prediction),[]);
});

test('neighboring qualification or unknown does not excuse an unsupported event or categorical cost',()=>{
  for(const text of ['The work could help. The Orion announcement sent shockwaves through the tech community.','If adoption grows, costs could increase; the Orion announcement sent shockwaves through the tech community.','Costs remain unknown, but Orion companies are investing in encryption.','My bet: startups may emerge. The Orion migration will incur significant costs.'])assert.ok(claimCodes(claimStory(text)).length,text);
  assert.ok(claimCodes(claimStory('I predict the Orion announcement sent shockwaves through the tech community.')).includes('unsupported-community-reaction'));
  assert.ok(claimCodes(claimStory('It will not be cheap.')).includes('unsupported-cost-magnitude'));
  for(const text of ['The companies did not comment and the costs will be significant.','There is no estimate and the costs will be significant.','The companies did not comment and the costs of the Orion migration will be significant.'])assert.ok(claimCodes(claimStory(text)).includes('unsupported-cost-magnitude'),text);
  assert.deepEqual(claimCodes(claimStory('The Orion migration costs are high and significant.',['The Orion migration costs are high and significant.'])),[]);
  assert.deepEqual(claimCodes(claimStory('If the migration stalls, costs could be high and significant.')),[]);
  assert.deepEqual(claimCodes(claimStory('Orion migration costs and expenses are high.',['Orion migration costs and expenses are high.'])),[]);
});

test('all proposed prose and visual wording is inspected, while route scope and existing figure checks stay intact',()=>{
  const base=claimStory('A supported statement.');
  const cases=[['headline','The announcement sent shockwaves through the tech community.'],['hook','The announcement sent shockwaves through the tech community.'],['tldr','The announcement sent shockwaves through the tech community.'],['memeLine',{text:'Billions of dollars spent on encryption.'}],['stances',[{position:'The migration will incur significant costs.'}]],['transcript',[{text:'It will not be cheap.'}]],['visual',{satire:{payoff:'Billions of dollars spent on encryption.'}}]];
  for(const [field,value] of cases)assert.ok(reportedClaimFindings({...base,[field]:value}).length,field);
  for(const route of [undefined,'claude-max-cli','legacy-hetzner']){
    const story=structuredClone(rejectedHostedStory);story.authoredBy={route};assert.equal(runStandards(story).some(finding=>finding.code?.startsWith('unsupported-')),false);
  }
  const figures=claimStory('A sourced statement.');figures.tldr='The lab reported a 42 percent improvement.';assert.ok(runStandards(figures).some(finding=>/appears in no cited fact/.test(finding.detail)));
});

test('grounding prompt retains humor and explicitly distinguishes reported events from inference',()=>{
  const prompt=buildPrompt({story:{facts:[],stances:[],predictions:[]},_authoring:{}})[0].content;
  for(const marker of ['REPORTED EVENTS','YOUR JUDGMENT','Do not invent institutions','My bet:','Keep REX bold and DOT wry'])assert.ok(prompt.includes(marker));
});

test('historical non-Workers corpus retains the existing standards findings without migration',()=>{
  const directory=new URL('../data/news-desk/days/',import.meta.url);let checked=0;
  for(const file of fs.readdirSync(directory).filter(file=>/^\d{4}-\d{2}-\d{2}\.json$/.test(file)))for(const story of JSON.parse(fs.readFileSync(new URL(file,directory))).stories||[]){
    if(story.authoredBy?.route==='cloudflare-workers-ai-free')continue;
    const legacy=structuredClone(story);legacy.authoredBy={...legacy.authoredBy,route:'legacy-hetzner'};
    assert.deepEqual(runStandards(story),runStandards(legacy));checked++;
  }
  assert.ok(checked>=200,`measured historical stories: ${checked}`);
});

// Exact reverted Apple story from hosted artifact16068752750.
const predictionGapStory={
  "slug": "apple-has-discussed-creating-an-8216-app-store-for",
  "format": "debate",
  "kind": "trending",
  "edition": "midday",
  "headline": "Apple AI Store Rumors",
  "hook": "Internal discussions on AI agent store",
  "tldr": "Apple has reportedly discussed creating an App Store for AI agents, with internal discussions held on the matter. The implications of such a move are still unclear, but it could potentially change the way AI agents are distributed and used.",
  "facts": [
    {
      "text": "The report likens this to how an app can automatically install an iMessage extension today: A few weeks ago, I reported that Apple is building its own competitor to Muse, Dots and the other major AI agents.",
      "sourceUrl": "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
    },
    {
      "text": "Apple has explored a new App Store strategy in the world of AI, according to a new report.",
      "sourceUrl": "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
    },
    {
      "text": "Here’s a big new detail: The company has held internal discussions about building an App Store for AI agents.",
      "sourceUrl": "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
    }
  ],
  "stances": [
    {
      "personaId": "vera",
      "direction": 0,
      "horizon": 1,
      "verdict": "fair",
      "confidence": 0.5,
      "position": "Apple needs to focus on existing products",
      "sources": [
        "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
      ]
    },
    {
      "personaId": "rex",
      "direction": 2,
      "horizon": 2,
      "verdict": "underhyped",
      "confidence": 0.8,
      "position": "AI App Store will revolutionize the industry",
      "sources": [
        "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
      ]
    },
    {
      "personaId": "juno",
      "direction": 1,
      "horizon": 1,
      "verdict": "fair",
      "confidence": 0.6,
      "position": "AI agents will impact daily life",
      "sources": [
        "https://9to5mac.com/2026/12/07/apple-has-discussed-creating-an-app-store-for-ai-agents-per-new-report/"
      ]
    }
  ],
  "predictions": [
    {
      "id": "p-2026-12-07-vera-1",
      "personaId": "vera",
      "claim": "Apple will announce AI App Store by 2028",
      "confidence": 0.4,
      "resolveBy": "2027-01-21",
      "status": "open"
    },
    {
      "id": "p-2026-12-07-rex-2",
      "personaId": "rex",
      "claim": "AI App Store will have 1000 agents by 2029",
      "confidence": 0.7,
      "resolveBy": "2027-04-06",
      "status": "open"
    }
  ],
  "transcript": [
    {
      "personaId": "vera",
      "text": "The report mentions that Apple has discussed creating an App Store for AI agents, but it's unclear what this means for their existing products."
    },
    {
      "personaId": "rex",
      "text": "This could be a game-changer for the industry, with the potential to make AI agents more accessible to the general public."
    },
    {
      "personaId": "juno",
      "text": "As AI agents become more prevalent, it's likely that they will have a significant impact on daily life, from virtual assistants to smart home devices."
    }
  ],
  "memeLine": {
    "text": "AI agents on App Store",
    "personaId": "vera"
  },
  "body": [
    {
      "voice": "vera",
      "text": "According to the report, Apple has held internal discussions about building an App Store for AI agents. This could potentially change the way AI agents are distributed and used, but it's unclear what this means for their existing products. The company has a history of innovating and disrupting markets, but it's also important to consider the potential challenges and limitations of such a move. For example, how will Apple ensure the quality and safety of AI agents available on the App Store? How will developers be incentivized to create AI agents for the platform?"
    },
    {
      "voice": "rex",
      "text": "The idea of an App Store for AI agents is exciting, with the potential to make AI agents more accessible to the general public. This could be a game-changer for the industry, with new opportunities for developers and users alike. Imagine being able to download and install AI-powered virtual assistants, smart home devices, and other innovative products with just a few clicks. The possibilities are endless, and it's likely that we'll see a surge in innovation and investment in the AI sector as a result."
    },
    {
      "voice": "juno",
      "text": "As AI agents become more prevalent, it's likely that they will have a significant impact on daily life. From virtual assistants to smart home devices, AI agents will be integrated into various aspects of our lives, making it easier to manage tasks and access information. But what does this mean for the average person? How will AI agents change the way we work, communicate, and interact with each other? These are important questions that need to be considered as we move forward with the development and deployment of AI agents."
    },
    {
      "voice": "vera",
      "text": "It's also important to consider the potential risks and challenges associated with AI agents. For example, what if an AI agent is used for malicious purposes, such as spreading misinformation or stealing personal data? How will Apple and other companies ensure that AI agents are used responsibly and ethically? These are critical questions that need to be addressed as we move forward with the development and deployment of AI agents."
    }
  ],
  "visual": {
    "artSource": "data/news-desk/art/2026-12-07--apple-has-discussed-creating-an-8216-app-store-for.png",
    "scene": "A person interacting with a virtual assistant on their smartphone, with a cityscape in the background The composition shows Apple discussing App Store for AI agents.",
    "alt": "A person talking to a virtual assistant, with a blurred cityscape behind them The composition shows Apple discussing App Store for AI agents.",
    "anchors": [
      "App Store for AI agents",
      "new App Store strategy",
      "building an App Store"
    ],
    "relationships": [
      {
        "id": "apple-ai-store",
        "subject": [
          "Apple"
        ],
        "action": [
          "discussing"
        ],
        "object": [
          "App Store for AI agents"
        ],
        "evidenceAnchorRefs": [
          "App Store for AI agents"
        ]
      }
    ],
    "pixelInspection": {
      "sha256": "8eccebf686c2d1808bc4d3638251680f2952d60173f1decc38a0b44716eaf177",
      "semanticVerified": false,
      "reviewed": false,
      "reviewer": "scripts/generate-news-art.mjs procedural fallback pixel-integrity review (real illustration pending)",
      "kind": "procedural-fallback",
      "entropy": 1.138
    },
    "generatedArt": false,
    "satire": {
      "target": "The tech industry's tendency to overhype new technologies",
      "setup": "Announcing revolutionary products that don't quite live up to the hype",
      "payoff": "Leaving consumers disappointed and skeptical of future announcements",
      "institutional": true
    }
  },
  "authoredBy": {
    "model": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    "requested": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    "fellBack": false,
    "attempt": 3,
    "at": "2026-12-07T14:26:48.550Z",
    "route": "cloudflare-workers-ai-free"
  }
};

const deadlineStory=(claim,resolveBy='2027-04-06')=>({authoredBy:{route:'cloudflare-workers-ai-free'},predictions:[{id:'fixed-slot',claim,resolveBy}]});

test('actual Apple artifact has exactly two explicit target conflicts in shared author and editor checks',async()=>{
  const findings=runStandards(predictionGapStory).filter(finding=>finding.severity==='block');
  assert.equal(findings.length,2);assert.ok(findings.every(finding=>finding.code==='prediction-target-after-ledger'));
  assert.match(findings[0].detail,/2028.*2027-01-21/);assert.match(findings[1].detail,/2029.*2027-04-06/);
  const draft={date:'2026-12-07',edition:'midday',story:structuredClone(predictionGapStory),_authoring:{cast:[],constraints:{}}};
  const before=structuredClone(draft.story);
  assert.equal(evaluate(draft).blocks.filter(finding=>finding.code==='prediction-target-after-ledger').length,2);
  assert.equal(editorialReview(draft.story).decision,'spike');
  const malicious=structuredClone(predictionGapStory);for(const prediction of malicious.predictions)prediction.resolveBy='2099-12-31';
  const result=await authorDraft(draft,{attempts:1,dryRun:true,infer:async()=>({ok:true,content:JSON.stringify(malicious),authoringRoute:'cloudflare-workers-ai-free',model:WORKERS_AI_MODEL})});
  assert.equal(result.ok,false);assert.match(result.reason,/2028.*fixed resolveBy 2027-01-21/);assert.match(result.reason,/2029.*fixed resolveBy 2027-04-06/);
  assert.deepEqual(draft.story.predictions,before.predictions);assert.deepEqual(draft.story.facts,before.facts);
});

test('prompt exposes each immutable ledger deadline outside the unchanged JSON response shape',()=>{
  const draft={edition:'midday',story:predictionGapStory,_authoring:{cast:[],constraints:{}}};
  const messages=buildPrompt(draft),user=messages[1].content;
  for(const prediction of predictionGapStory.predictions)assert.ok(user.includes(`${prediction.id} · ${prediction.personaId} · resolveBy=${prediction.resolveBy}`));
  assert.match(messages[0].content,/must be on or before.*fixed resolveBy/);
  const shape=JSON.parse(user.split('Return exactly this JSON shape (same personaIds, same prediction ids, same order):\n')[1]);
  for(const prediction of shape.predictions)assert.deepEqual(Object.keys(prediction),['id','claim','confidence']);
});

test('equal and earlier ISO targets and genuinely earlier years pass without changing fixed dates',()=>{
  for(const claim of ['The store will launch by 2027-04-06','The store will launch by 2027-04-05','The store will launch by 2026','The store will launch in 2026','The company began planning in 2020 and will launch by 2027-04-06'])assert.deepEqual(predictionDeadlineFindings(deadlineStory(claim)),[],claim);
  assert.deepEqual(predictionDeadlineFindings(deadlineStory('The store will launch by 2027','2027-12-31')),[]);
  const story=deadlineStory('The store will launch by 2027-04-06');const before=structuredClone(story);predictionDeadlineFindings(story);assert.deepEqual(story,before);
});

test('later explicit targets and invalid named calendar dates fail instead of being clamped or guessed',()=>{
  for(const claim of ['The store will launch by 2027-04-07','The store will launch on 2028-01-01','The store will launch by 2028','The store will launch in 2029','The store will launch by the end of 2028','The store will launch by 2027'])assert.ok(predictionDeadlineFindings(deadlineStory(claim)).some(finding=>finding.code==='prediction-target-after-ledger'),claim);
  for(const claim of ['The store will launch by 2027-02-30','The store will launch by 2027-13-01','The store will launch by 2027-4-01'])assert.ok(predictionDeadlineFindings(deadlineStory(claim)).some(finding=>finding.code==='prediction-target-date-invalid'),claim);
  assert.ok(predictionDeadlineFindings(deadlineStory('The store will launch by 2027-01-01','bad-ledger-date')).some(finding=>finding.code==='prediction-ledger-date-invalid'));
});

test('ordinary quantities are not calendar targets and relative language is explicitly outside this check',()=>{
  for(const claim of ['The store will have 1000 agents','The store will grow by 1000 agents','The store will add models in 1000 days','The store will have 1000 agents by 2027-04-06','The store will launch within eighteen months'])assert.deepEqual(predictionDeadlineFindings(deadlineStory(claim)),[],claim);
});

test('date consistency stays CF-only while existing dated-measurable and horizon checks remain active',()=>{
  for(const route of [undefined,'claude-max-cli','legacy-hetzner']){
    const story=structuredClone(predictionGapStory);story.authoredBy={route};assert.equal(runStandards(story).some(finding=>finding.code?.startsWith('prediction-target-')),false);
  }
  const story=deadlineStory('The store will become popular');assert.ok(runStandards(story).some(finding=>/not falsifiable/.test(finding.detail)));
  story.date='2026-12-07';story.predictions[0]={id:'fixed-slot',claim:'The store will launch by 2028-12-31',resolveBy:'2028-12-31'};
  assert.deepEqual(predictionDeadlineFindings(story),[]);assert.ok(runStandards(story).some(finding=>/every prediction resolves/.test(finding.detail)));
});
