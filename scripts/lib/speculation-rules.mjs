// Source-owned document speculation rules. Never speculate stateful/private URLs.
// URLPattern pathname literals intentionally leave search/hash wildcarded.
export const SPECULATION_DENIED_PATHS=Object.freeze([
  '/login','/login/*','/auth','/auth/*','/api','/api/*',
  '/sign-out','/sign-out/*','/signout','/signout/*','/logout','/logout/*',
  '/vault-member','/vault-member/*','/investor-portal','/investor-portal/*',
  '/admin','/admin/*','/*/admin/*'
]);
export function speculationWhere(){return{and:[
  {href_matches:'/*'},
  {not:{href_matches:[...SPECULATION_DENIED_PATHS]}},
  {not:{selector_matches:'[data-no-prerender]'}},
  {not:{selector_matches:'.no-prerender'}}
]};}
export function staticSpeculationRules(){return{
  prerender:[{where:speculationWhere(),eagerness:'moderate'}],
  prefetch:[{where:speculationWhere(),eagerness:'conservative'}]
};}
export function renderSpeculationBlock(){return'<!-- vs-speculation:start -->\n  <script type="speculationrules">\n'+JSON.stringify(staticSpeculationRules(),null,2).split('\n').map(l=>'  '+l).join('\n')+'\n  </script>\n  <!-- vs-speculation:end -->';}
export function assertCanonicalSpeculationBlock(html){
 const blocks=[...html.matchAll(/<!-- vs-speculation:start -->[\s\S]*?<!-- vs-speculation:end -->/g)];
 if(blocks.length!==1||blocks[0][0]!==renderSpeculationBlock())throw Error('Unsafe or stale speculation block; regenerate from canonical source.');
 return true;
}
