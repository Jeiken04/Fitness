'use strict';
// Fixed namespace for the lifetime of a page: never redirect live in-memory writes.
(function(root){
 const auth='dailyform-auth-session-v1', active='dailyform-local-active-v1', legacy='dailyform-local-legacy-owner-v1', baseline='dailyform-sync-baseline-v1';
 const valid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
 function create(raw,callback=false){
  const parse=k=>{try{return JSON.parse(raw.getItem(k)||'null');}catch{return null;}};
  let owner=raw.getItem(legacy);
  if(owner===null){const b=parse(baseline);owner=valid(b?.id)?b.id:'guest';raw.setItem(legacy,owner);}
  if(owner!=='guest'&&!valid(owner))throw Error('Invalid legacy storage owner');
  const id=parse(auth)?.user?.id, marker=raw.getItem(active);
  const scope=!callback&&valid(id)&&id===marker?id:'guest';
  const map=k=>{k=String(k);return k.startsWith('dailyform-')&&k!==auth?(scope===owner?k:'df29:'+scope+':'+k):k;};
  const storage={getItem:k=>raw.getItem(map(k)),setItem:(k,v)=>raw.setItem(map(k),v),removeItem:k=>raw.removeItem(map(k))};
  return {scope,owner,storage,activate(id){if(id!=='guest'&&!valid(id))throw Error('Invalid account identity');if(id==='guest')raw.removeItem(active);else raw.setItem(active,id);return scope!==id;}};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={create};return;}
 const state=create(root.localStorage,new URLSearchParams(location.hash.slice(1)).has('access_token'));
 root.DailyFormLocal=state;root.DailyFormStorage=state.storage;
 root.addEventListener('storage',e=>{if(e.key===active||e.key===null){document.documentElement.style.visibility='hidden';location.reload();}});
})(typeof window!=='undefined'?window:globalThis);
