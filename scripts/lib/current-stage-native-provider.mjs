// The two fixed identity providers for native sign-in checks. Staging signs in
// only through the Obelisk staging service (owner decision D-S430.2, extended
// on 2026-12-21); production signs in only through production Obelisk. A
// caller names one of these two values and never supplies its own origin.
export const STAGE_PROVIDER='https://staging.obeliskgate.com';
export const PRODUCTION_PROVIDER='https://obeliskgate.com';
export function fixedProvider(value){
 if(value!==STAGE_PROVIDER&&value!==PRODUCTION_PROVIDER)throw Error('current-stage-native:fixed-provider');
 return value;
}
