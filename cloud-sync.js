'use strict';
(() => {
 const keys=['dailyform-workouts-v1','dailyform-weight-v1','dailyform-templates-v1','dailyform-timer-preferences-v1','dailyform-phase12-v1','dailyform-unified-v1','dailyform-phase20-v1','dailyform-phase21-v1','dailyform-phase22-v1','dailyform-boxing-studio-v1','dailyform-boxing-programs-v1'];
 const $=id=>document.getElementById(id), status=$('syncStatus');
 const url='https://ynwqixqvztcjecbxisgn.supabase.co/rest/v1/dailyform_sync_snapshots';
 const key='sb_publishable_p4R46_uHk5-tUqJnd__7yw_ziK9IvIn';
 const baselineKey='dailyform-sync-baseline-v1';
 const capture=()=>Object.fromEntries(keys.map(k=>[k,DailyFormStorage.getItem(k)]));
 function payload(raw){const storage={};for(const k of keys)if(raw[k]!==null)storage[k]=JSON.parse(raw[k]);const p={format:'dailyform-backup',version:1,storage};validate(p);return p;}
 function validate(p){if(!p||!p.storage||Object.keys(p.storage).some(k=>!keys.includes(k)))throw Error('Unsupported snapshot data.');if(Object.keys(p.storage).length)DailyFormBackupSecurity.validate(p,keys);else if(p.format!=='dailyform-backup'||p.version!==1||Array.isArray(p.storage)||typeof p.storage!=='object')throw Error('Invalid snapshot.');if(new TextEncoder().encode(JSON.stringify(p)).length>900000)throw Error('Snapshot exceeds development size limit.');}
 async function api(a,query='',method='GET',body){const r=await fetch(url+query,{method,headers:{apikey:key,Authorization:'Bearer '+a.token,'Content-Type':'application/json',Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Cloud request failed (HTTP '+r.status+'). Check migration, account and connection.');return r.json();}
 function canonical(v){return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);}
 const query=a=>'?user_id=eq.'+encodeURIComponent(a.id);
 async function read(a){const rows=await api(a,query(a)+'&select=revision,payload');if(!Array.isArray(rows)||rows.length>1)throw Error('Unexpected cloud response.');return rows[0]||null;}
 function baseline(){try{return JSON.parse(DailyFormStorage.getItem(baselineKey)||'null');}catch{return null;}}
 function mark(a,rev,p){DailyFormStorage.setItem(baselineKey,JSON.stringify({id:a.id,revision:rev})); if(p) DailyFormStorage.setItem("dailyform-auto-baseline-v1",JSON.stringify({id:a.id,revision:rev,canonical:canonical(p.storage)}));}
 function unchanged(raw){return keys.every(k=>DailyFormStorage.getItem(k)===raw[k]);}
 function restore(p,raw){validate(p);try{for(const k of keys){if(Object.hasOwn(p.storage,k))DailyFormStorage.setItem(k,JSON.stringify(p.storage[k]));else DailyFormStorage.removeItem(k);if(DailyFormStorage.getItem(k)!==(Object.hasOwn(p.storage,k)?JSON.stringify(p.storage[k]):null))throw Error('Write verification failed.');}}catch(e){let failed=false;for(const k of keys){try{if(raw[k]===null)DailyFormStorage.removeItem(k);else DailyFormStorage.setItem(k,raw[k]);if(DailyFormStorage.getItem(k)!==raw[k])failed=true;}catch{failed=true;}}throw Error(failed?'Restore rollback failed. Use your external backup.':'Restore failed; local records restored.');}}
 let running=false; async function run(fn){if(running)return;running=true;const buttons=$('syncCard').querySelectorAll('button');buttons.forEach(b=>b.disabled=true);status.textContent='Checking cloud…';try{await window.DailyFormWithAccount(fn);}catch(e){status.textContent=e.message;}finally{running=false;buttons.forEach(b=>b.disabled=false);}}
 $('syncCheck').onclick=()=>run(async a=>{const row=await read(a);status.textContent=a.email+': '+(row?'Cloud snapshot revision '+row.revision+'.':'No cloud snapshot yet.')+' Local records unchanged.';});
 $('syncUpload').onclick=()=>run(async a=>{const raw=capture(),p=payload(raw),row=await read(a),b=baseline();if(row&&(!b||b.id!==a.id||b.revision!==row.revision))throw Error('Cloud version differs from this device. Export a backup and restore the cloud snapshot before uploading. No records overwritten.');if(b&&b.id!==a.id)throw Error('Local snapshot ownership differs. Stop and export a backup.');if(!confirm('Upload the active account’s local fitness records to '+a.email+'? Confirm they belong to you and are synthetic test records. Apple Health is excluded.')){status.textContent='Upload cancelled.';return;}if(!unchanged(raw))throw Error('Local records changed; retry.');const revision=row?row.revision+1:1;const rows=await api(a,row?query(a)+'&revision=eq.'+row.revision:'',row?'PATCH':'POST',{...(row?{}:{user_id:a.id}),payload:p,revision,updated_at:new Date().toISOString()});if(!Array.isArray(rows)||rows.length!==1||rows[0].revision!==revision)throw Error('Cloud changed during upload. No overwrite performed; check cloud.');mark(a,revision,p);status.textContent='Uploaded revision '+revision+'. Changes made later require another manual upload.';});
 $('syncDownload').onclick=()=>run(async a=>{const b=baseline();if(b&&b.id!==a.id)throw Error('Local snapshot ownership differs. Stop and export a backup.');const raw=capture(),row=await read(a);if(!row)throw Error('No cloud snapshot to restore.');validate(row.payload);if(!confirm('Have you exported an external backup? Restore revision '+row.revision+' from '+a.email+'? This replaces supported local records, including deletions. Apple Health stays local.')){status.textContent='Restore cancelled.';return;}if(!unchanged(raw))throw Error('Local records changed; retry.');restore(row.payload,raw);mark(a,row.revision,row.payload);location.reload();});
 const pref='dailyform-auto-sync-v1', checkpoint='dailyform-auto-baseline-v1';
 const toggle=$('autoSync'), autoStatus=$('autoStatus');
 const enabled=()=>DailyFormStorage.getItem(pref)==='yes';
 const current=a=>{try{return DailyFormLocal.scope===a.id&&JSON.parse(localStorage.getItem('dailyform-auth-session-v1')||'null')?.user?.id===a.id&&localStorage.getItem('dailyform-local-active-v1')===a.id;}catch{return false;}};
 toggle.checked=enabled();toggle.disabled=DailyFormLocal.scope==='guest';
 let lastAttempt=0;
 async function auto(force=false){
  if(running||!enabled()||DailyFormLocal.scope==='guest'||document.hidden)return;
  if(!navigator.onLine){autoStatus.textContent='Offline — changes remain saved locally.';return;}
  if(!force&&Date.now()-lastAttempt<30000)return;
  lastAttempt=Date.now();running=true;
  const buttons=$('syncCard').querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{await DailyFormWithAccount(async a=>{
   const raw=capture(),p=payload(raw),local=canonical(p.storage),row=await read(a);
   if(!current(a)||!enabled()||!unchanged(raw))throw Error('Account or records changed; retrying later.');
   if(row)validate(row.payload);
   const remote=row?canonical(row.payload.storage):null;
   let b;try{b=JSON.parse(DailyFormStorage.getItem(checkpoint)||'null');}catch{}
   if(row&&local===remote){mark(a,row.revision,p);autoStatus.textContent='Up to date · revision '+row.revision;return;}
   if(!b||b.id!==a.id||!row){throw Error('Manual upload or restore required to establish a matching baseline.');}
   const localChanged=local!==b.canonical,remoteChanged=row.revision!==b.revision||remote!==b.canonical;
   if(localChanged&&remoteChanged)throw Error('Conflict: both devices changed. Export a backup and resolve manually.');
   if(remoteChanged){
    // Reload is needed because feature modules retain in-memory records.
    // Never replace records while the user is editing or another tab may be active.
    autoStatus.textContent='New cloud records available. Use Restore cloud records to apply safely.';return;
   }
   if(!localChanged){autoStatus.textContent='Up to date.';return;}
   const revision=row.revision+1;
   const rows=await api(a,query(a)+'&revision=eq.'+row.revision,'PATCH',{payload:p,revision,updated_at:new Date().toISOString()});
   if(!Array.isArray(rows)||rows.length!==1||rows[0].revision!==revision)throw Error('Cloud changed during upload. Resolve manually.');
   if(!current(a))throw Error('Account changed. Check cloud before continuing.');
   mark(a,revision,p);autoStatus.textContent=unchanged(raw)?'Up to date · revision '+revision:'More local changes pending.';
  });}catch(e){autoStatus.textContent='Sync paused: '+e.message;}finally{running=false;buttons.forEach(b=>b.disabled=false);}
 }
 toggle.onchange=()=>{if(toggle.checked&&!confirm('Enable automatic upload of supported fitness records for this account? Apple Health is excluded. Use synthetic records during development.')){toggle.checked=false;return;}DailyFormStorage.setItem(pref,toggle.checked?'yes':'no');autoStatus.textContent=toggle.checked?'Automatic upload enabled.':'Automatic upload disabled.';if(toggle.checked)auto(true);};
 $('autoNow').onclick=()=>auto(true);
 window.addEventListener('online',()=>auto(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)auto(true);});
 setInterval(()=>auto(),5000);setTimeout(()=>auto(true),3000);

})();
