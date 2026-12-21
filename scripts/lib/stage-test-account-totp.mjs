// Authenticator codes for the staging-only test account (RFC 6238: HMAC-SHA1,
// 30-second steps, 6 digits). Pure functions; nothing here reads a secret,
// writes a file or logs a value.
import crypto from 'node:crypto';
const need=(v,c)=>{if(!v)throw Error('stage-test-account:'+c);};
export const STEP_MS=30000;
// A code is not sent this close to the end of its step, so the provider never
// receives one that expires in transit.
export const MIN_REMAINING_MS=8000;

export function base32Decode(text){
 need(typeof text==='string','base32-text');
 const clean=text.replace(/[\s=-]/g,'').toUpperCase();
 need(clean.length>=16&&clean.length<=128&&/^[A-Z2-7]+$/.test(clean),'base32-shape');
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
 let bits=0,value=0;const out=[];
 for(const ch of clean){value=(value<<5)|alphabet.indexOf(ch);bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}
 return Buffer.from(out);
}

export function hotp(key,counter,digits=6){
 need(Buffer.isBuffer(key)&&key.length>=10,'key-length');
 need(Number.isSafeInteger(counter)&&counter>=0,'counter');
 need(digits===6||digits===8,'digits');
 const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));
 const mac=crypto.createHmac('sha1',key).update(msg).digest();
 const offset=mac[mac.length-1]&15;
 const binary=((mac[offset]&127)<<24)|(mac[offset+1]<<16)|(mac[offset+2]<<8)|mac[offset+3];
 return String(binary%10**digits).padStart(digits,'0');
}

export const stepAt=nowMs=>Math.floor(nowMs/STEP_MS);

// The first step at or after nowMs that is later than lastUsedStep and still has
// at least MIN_REMAINING_MS left. Returns the step and how long to wait for it.
export function freshStep(nowMs,lastUsedStep=-1){
 need(Number.isFinite(nowMs)&&nowMs>=0,'clock');
 let step=stepAt(nowMs);
 if(step<=lastUsedStep||(step+1)*STEP_MS-nowMs<MIN_REMAINING_MS)step=Math.max(step+1,lastUsedStep+1);
 return {step,waitMs:Math.max(0,step*STEP_MS-nowMs)};
}
