/* DailyForm v9 unified strength builder. Existing DailyFormStorage keys and records remain intact. */
(()=>{'use strict';
const $=id=>document.getElementById(id), KEY='dailyform-phase12-v1', LEGACY='dailyform-workouts-v1', META='dailyform-unified-v1';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{return JSON.parse(DailyFormStorage.getItem(key)||'null')??fallback}catch{return fallback}};
const save=(key,obj)=>{try{const value=JSON.stringify(obj);DailyFormStorage.setItem(key,value);return DailyFormStorage.getItem(key)===value}catch{return false}};
const clone=obj=>JSON.parse(JSON.stringify(obj));
const notice=msg=>{$('unifiedFeedback').textContent=msg};
let meta=read(META,{imported:{},autoStrength:{},draft:''});if(!meta||typeof meta!=='object')meta={imported:{},draft:''};if(!meta.imported||typeof meta.imported!=='object')meta.imported={};if(!meta.autoStrength||typeof meta.autoStrength!=='object')meta.autoStrength={};
let selectedName='';
const day=()=>selectedDate;
const phase=()=>{const obj=read(KEY,{});if(!obj.sets||typeof obj.sets!=='object')obj.sets={};return obj};
const daySets=()=>phase().sets[day()]||[];
const legacy=()=>read(LEGACY,{});
const validDay=()=>day()<=dateKey(new Date());
function writeSets(fn){
 if(!validDay()){notice('Choose today or a previous date to edit sets.');return false;}
 const obj=phase(),key=day(),arr=Array.isArray(obj.sets[key])?obj.sets[key]:[];
 const before=DailyFormStorage.getItem(KEY),beforeLegacy=DailyFormStorage.getItem(LEGACY),beforeMeta=DailyFormStorage.getItem(META);
 const wasAuto=Boolean(meta.autoStrength?.[key]);
 obj.sets[key]=arr;fn(arr);
 if(!arr.length)delete obj.sets[key];
 const completed=arr.filter(s=>s.done),names=new Set(completed.map(s=>String(s.exercise||'').toLowerCase()));
 const legacyData=legacy(),dayRecord=legacyData[key]||{},prior=dayRecord.strength;
 const auto=meta.autoStrength||{};
 // Never overwrite a manually entered session. Only manage records created by this builder.
 if(completed.length){
   if(!prior||auto[key]){
     dayRecord.strength={duration:prior?.duration||0,metric:String(names.size),notes:prior?.notes||'Completed detailed strength sets',updatedAt:new Date().toISOString()};
     legacyData[key]=dayRecord;auto[key]=true;
   }
 }else if(auto[key]){
   delete dayRecord.strength;delete auto[key];
   if(!Object.keys(dayRecord).length)delete legacyData[key];else legacyData[key]=dayRecord;
 }
 meta.autoStrength=auto;
 const needsLegacy=Boolean(completed.length&&(!prior||auto[key])||!completed.length&&wasAuto);
 const ok=save(KEY,obj)&&(!needsLegacy||save(LEGACY,legacyData))&&save(META,meta);
 if(!ok){
   for(const [k,v] of [[KEY,before],[LEGACY,beforeLegacy],[META,beforeMeta]]){
     try{if(v===null)DailyFormStorage.removeItem(k);else DailyFormStorage.setItem(k,v)}catch{}
   }
   notice('Save failed. Previous records were restored where possible. Export a backup and check browser storage.');return false;
 }
 if(needsLegacy){records=loadRecords();}
 if(typeof render==='function')render();draw();notice('✓ Saved to this browser.');return true;
}
function groupSets(sets){const groups=new Map();sets.forEach((s,i)=>{const name=String(s.exercise||'Unnamed exercise').trim();const k=name.toLowerCase();if(!groups.has(k))groups.set(k,{name,rows:[]});groups.get(k).rows.push({s,i});});return [...groups.values()]}
function draw(){const sets=daySets(),groups=groupSets(sets);$('unifiedWorkout').innerHTML=groups.length?groups.map(g=>`<article class="unified-exercise"><div class="unified-exercise-head"><h3>${escape(g.name)}</h3><small>${g.rows.filter(x=>x.s.done).length}/${g.rows.length} sets complete</small></div>${g.rows.map(({s,i},n)=>`<div class="unified-set"><label>Set <strong>${n+1}</strong></label><label>Weight (lb)<input type="number" min="0" max="2000" step="0.5" data-field="weight" data-i="${i}" value="${Number(s.weight)||0}"></label><label>Reps<input type="number" min="1" max="200" step="1" data-field="reps" data-i="${i}" value="${Number(s.reps)||1}"></label><label>Type<select data-field="type" data-i="${i}">${['working','warmup','dropset'].map(t=>`<option value="${t}" ${s.type===t?'selected':''}>${t==='warmup'?'Warm-up':t==='dropset'?'Drop set':'Working'}</option>`).join('')}</select></label><label>Done<input type="checkbox" data-field="done" data-i="${i}" ${s.done?'checked':''}></label><button class="v12-delete" data-remove="${i}" type="button" aria-label="Delete set">×</button></div>`).join('')}<div class="unified-actions"><button class="phase-btn" data-add="${escape(g.name)}" type="button">+ Add set</button><button class="phase-btn secondary" data-repeat="${escape(g.name)}" type="button">Repeat last set</button></div></article>`).join(''):'<div class="unified-empty">No strength sets yet. Add an exercise to get started.</div>';
const completed=sets.filter(s=>s.done),volume=completed.filter(s=>s.type!=='warmup').reduce((a,s)=>a+(Number(s.weight)||0)*(Number(s.reps)||0),0);
$('unifiedTotals').innerHTML=`<span><strong>${groups.length}</strong> exercises</span><span><strong>${completed.length}/${sets.length}</strong> sets completed</span><span><strong>${Math.round(volume).toLocaleString()}</strong> lb volume</span>`;
const old=legacy()[day()]?.exercises||[];
$('unifiedLegacy').innerHTML=old.filter(x=>x.type==='strength').length?old.map((x,i)=>x.type==='strength'?`<div class="phase-item"><div><strong>${escape(x.name)}</strong><small>${escape(x.sets||0)} sets × ${escape(x.reps||0)} reps · ${escape(x.weight||0)} lb</small></div>${meta.imported[day()+'|'+i]===JSON.stringify(x)?'<span class="unified-muted">Imported ✓</span>':`<button type="button" data-import="${i}">Import as detailed sets</button>`}</div>`:'').join(''):'<p class="helper">No older strength summaries for this date.</p>';
}
function addSet(name,previous){name=String(name||'').trim().slice(0,90);if(!name){notice('Enter an exercise name first.');return;}selectedName=name;writeSets(arr=>arr.push({exercise:name,weight:previous?.weight??0,reps:previous?.reps??8,rpe:previous?.rpe??null,type:previous?.type||'working',done:false}));}
$('unifiedAddExercise').addEventListener('click',()=>{const name=$('unifiedExercise').value.trim();if(!name){notice('Choose or enter an exercise.');return;}addSet(name);$('unifiedExercise').value='';});
$('unifiedExercise').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('unifiedAddExercise').click();}});
$('unifiedWorkout').addEventListener('click',e=>{const rm=e.target.closest('[data-remove]'),add=e.target.closest('[data-add]'),repeat=e.target.closest('[data-repeat]');if(rm){const i=Number(rm.dataset.remove);writeSets(arr=>arr.splice(i,1));}else if(add){addSet(add.dataset.add);}else if(repeat){const name=repeat.dataset.repeat;const last=daySets().filter(s=>s.exercise.toLowerCase()===name.toLowerCase()).at(-1);addSet(name,last);}});
$('unifiedWorkout').addEventListener('change',e=>{const field=e.target.dataset.field;if(!field)return;const i=Number(e.target.dataset.i),raw=e.target.value;let value=field==='done'?e.target.checked:field==='type'?raw:Number(raw);if(field==='weight'&&(!Number.isFinite(value)||value<0||value>2000)||field==='reps'&&(!Number.isInteger(value)||value<1||value>200)){notice('Enter a valid weight (0–2000) and reps (1–200).');draw();return;}writeSets(arr=>{if(arr[i])arr[i][field]=value;});});
$('unifiedLegacy').addEventListener('click',e=>{const btn=e.target.closest('[data-import]');if(!btn)return;const i=Number(btn.dataset.import),entry=legacy()[day()]?.exercises?.[i];if(!entry||entry.type!=='strength')return;const id=day()+'|'+i,signature=JSON.stringify(entry);if(meta.imported[id]===signature){notice('Already imported.');return;}const count=Number(entry.sets),reps=Number(entry.reps),weight=Number(entry.weight);if(!Number.isInteger(count)||count<1||count>30||!Number.isInteger(reps)||reps<1||reps>200||!Number.isFinite(weight)||weight<0||weight>2000){notice('This older entry has incomplete sets/reps/weight. Edit it in the original log before importing.');return;}if(writeSets(arr=>{for(let n=0;n<count;n++)arr.push({exercise:entry.name,weight,reps,type:'working',rpe:null,done:true})})){meta.imported[id]=signature;if(!save(META,meta))notice('Sets imported, but import marker could not be saved. Avoid importing again.');draw();}});
// Keep legacy exercise logs and templates visible in the expandable section; existing app listeners remain active.
const previousRender=render;render=function(){previousRender();draw()};
draw();
})();
