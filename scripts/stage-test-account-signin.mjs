#!/usr/bin/env node
// Staging only. Runs the existing staging native sign-in check in its automatic
// mode and answers each of its "ready for a code" prompts with the staging test
// account's current authenticator code. The Studio Owner approved this account
// for staging on 2026-12-21 in place of their own staging sign-ins.
//
// It starts nothing but the staging mode, never a production check, and the
// account exists only on the Obelisk staging service. The account name and
// secret come from the Studio Ops secrets gateway and are never printed,
// logged or written to disk.
//
// Usage:
//   node scripts/stage-test-account-signin.mjs --source-commit=<sha> \
//     --runtime-bindings=<.cache/...json> --runtime-bindings-sha256=<hex> --channel=chrome
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from './lib/safe-spawn.mjs';
import {base32Decode,hotp,freshStep,stepAt} from './lib/stage-test-account-totp.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const STAGE_MODE='--publish-install-native-current';
export const CAPABILITY='website.stage-test-account';
export const NAME_KEY='WEBSITE_STAGE_TEST_ACCOUNT_NAME';
export const SECRET_KEY='WEBSITE_STAGE_TEST_ACCOUNT_TOTP_SECRET';
export const MAX_PROMPTS=8;
const need=(v,c)=>{if(!v)throw Error('stage-test-account:'+c);};

export function parseArgs(argv){
 const flags={};
 for(const arg of argv){
  const m=/^--([a-z0-9-]+)=(.+)$/.exec(arg);need(m,'argument-shape');
  need(!Object.hasOwn(flags,m[1]),'duplicate-argument');flags[m[1]]=m[2];
 }
 need(Object.keys(flags).sort().join('|')==='channel|runtime-bindings|runtime-bindings-sha256|source-commit','argument-set');
 need(/^[0-9a-f]{40}$/.test(flags['source-commit']),'source-commit');
 need(/^[0-9a-f]{64}$/.test(flags['runtime-bindings-sha256']),'runtime-bindings-sha256');
 // The current staging projection accepts Chrome only.
 need(flags.channel==='chrome','channel');
 const bindings=path.resolve(ROOT,flags['runtime-bindings']);
 need(bindings.startsWith(path.join(ROOT,'.cache')+path.sep)&&bindings.endsWith('.json'),'runtime-bindings-path');
 return flags;
}

// The exact child command: the staging mode with the automatic readiness.
export function stageCommand(flags){
 return [path.join(ROOT,'scripts/isolated-staging-evidence.mjs'),STAGE_MODE,
  `--source-commit=${flags['source-commit']}`,`--runtime-bindings=${flags['runtime-bindings']}`,
  `--runtime-bindings-sha256=${flags['runtime-bindings-sha256']}`,`--channel=${flags.channel}`,
  '--actor-ready=existing-authorized-actor'];
}

// Classifies one line the staging run printed. Only the code prompt is
// answered; an email prompt ends the run, because this account never uses one.
export function classifyLine(line){
 let value;try{value=JSON.parse(line);}catch{return 'other';}
 if(value?.scope==='current-stage-provider-totp'&&value.ready===true&&value.oneUse===true)return 'code-prompt';
 if(typeof value?.scope==='string'&&value.scope.startsWith('current-stage-provider-email'))return 'email-prompt';
 return 'other';
}

// The staging publisher pauses stdin after each answer. On Windows that pipe
// can keep the finished child alive. Close our end only after its final
// publishMetadata line. The child's exit status and the release verifier
// still decide the result.
export function finishPublishedInput(line,input){
 if(input.destroyed||input.writableEnded)return false;
 const match=/^\{"id":([1-9]\d{0,15}),"sha256":"[a-f0-9]{64}"\}$/.exec(line);
 if(!match||!Number.isSafeInteger(Number(match[1])))return false;
 input.end();
 return true;
}

async function loadAccount(){
 const {getSecret}=await import('./lib/secrets.mjs');
 const accountName=getSecret(NAME_KEY,CAPABILITY),secret=getSecret(SECRET_KEY,CAPABILITY);
 need(typeof accountName==='string'&&/^[A-Za-z0-9_.@-]{1,128}$/.test(accountName),'account-name-missing-or-invalid');
 need(typeof secret==='string','authenticator-secret-missing');
 return {accountName,key:base32Decode(secret)};
}

async function main(){
 const flags=parseArgs(process.argv.slice(2));
 const account=await loadAccount();
 const child=spawn(process.execPath,stageCommand(flags),{cwd:ROOT,stdio:['pipe','pipe','inherit'],windowsHide:true});
 // Start past the current step, so a run started right after another one never
 // sends a code the provider has already accepted (RFC 6238 section 5.2).
 let buffer='',prompts=0,lastStep=stepAt(Date.now()),queue=Promise.resolve(),failed=null,closed=false;
 child.stdin.on('error',()=>{closed=true;});child.on('exit',()=>{closed=true;});
 const stop=reason=>{if(!failed){failed=reason;process.stderr.write(JSON.stringify({scope:'stage-test-account',refused:reason})+'\n');}closed=true;child.stdin.end();};
 const answer=async()=>{
  prompts+=1;if(prompts>MAX_PROMPTS)return stop('too-many-code-prompts');
  const {step,waitMs}=freshStep(Date.now(),lastStep);
  if(waitMs>0)await new Promise(r=>setTimeout(r,waitMs));
  if(closed||failed)return;
  lastStep=step;
  const code=hotp(account.key,step);
  child.stdin.write(JSON.stringify({accountName:account.accountName,code})+'\n');
  process.stderr.write(JSON.stringify({scope:'stage-test-account',codeSent:prompts,rawAuthMaterialLogged:false})+'\n');
 };
 child.stdout.setEncoding('utf8');
 child.stdout.on('data',chunk=>{
  process.stdout.write(chunk);buffer+=chunk;
  let i;while((i=buffer.indexOf('\n'))>=0){
   const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);
   const kind=classifyLine(line);
   if(kind==='code-prompt')queue=queue.then(answer).catch(()=>stop('code-entry-failed'));
   else if(kind==='email-prompt')stop('email-prompt-refused');
   else if(!closed&&!failed&&prompts>0&&finishPublishedInput(line,child.stdin))closed=true;
  }
 });
 const code=await new Promise(resolve=>child.on('close',c=>resolve(c??1)));
 account.key.fill(0);account.accountName='';
 process.exitCode=failed?1:code;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(error=>{process.stderr.write(JSON.stringify({scope:'stage-test-account',error:String(error.message).replace(/[^\w:.-]/g,'')})+'\n');process.exitCode=1;});
}
