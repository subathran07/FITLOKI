(()=>{
const form=$('form'),save=form.querySelector('.save')||dailySaveBar.querySelector('.save'),status=$('status');
const make=(tag,parent,text,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;parent.append(el);return el};
function button(parent,title,fn,cls){const b=make('button',parent,title,cls);b.type='button';b.onclick=fn;return b}
const dayShift=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return dateString(d)};
let history={logs:[],exercises:[]},prefs={favorites:[],water:null},ready=false,version=0,pending=null,delay,undo=null,historyRequest=0;
const metrics=make('div',form,null,'metrics');dailyGrid.before(metrics);
const water=$('water');water.step='0.01';water.min='0';water.max='30';
const quick=make('div',water.parentElement,null,'water-actions');
for(const ml of [250,500])button(quick,'+'+ml+' ml',e=>{e.preventDefault();water.value=+(Number(water.value)+ml/1000).toFixed(2);water.dispatchEvent(new Event('input',{bubbles:true}))});
const undoBtn=button(dailySaveBar,'Undo edit',async()=>{
 if(!undo||pending||dirty||undo.date!==state.date)return;
 if(!confirm('Undo the last autosave for '+state.date+'?'))return;
 const prior=undo;undo=null;
 try{
 if(!prior.log.date){await action('clear-day',{date:state.date,previous:{log:state.log,exercises:state.exercises}});}
 else await post({...prior.log,exercises:prior.exercises,previous:{log:state.log,exercises:state.exercises}});
 await load();status.textContent='Last edit undone.';
 }catch(e){status.textContent=e.message}
},'quiet');undoBtn.hidden=true;
save.textContent='Save now';status.textContent='Auto-save on';
const lines=()=>String($('notes').value).split('\n');
const mealLines=d=>String(d?.notes||'').split('\n').filter(l=>readMeal(l));
function dashboard(){
 metrics.replaceChildren();
 const meals=lines().map(readMeal).filter(Boolean),boxes=[...$('exercises').querySelectorAll('[data-done]')];
 function tile(name,value,target,unit,page,focus){
  const b=button(metrics,'',()=>{selectPage(page);focus.scrollIntoView({block:'center',behavior:'smooth'})});
  make('small',b,name);make('strong',b,value==null?'—':value+' '+unit);
  make('span',b,name==='Workout'?(target?'of '+target+' exercises':'No exercises planned'):target?'of '+target+' '+unit:value==null?'Not logged':'Logged');
  if(target){const bar=make('progress',b);bar.max=target;bar.value=value||0;bar.setAttribute('aria-label',name)}
 }
 tile('Workout',boxes.filter(b=>b.checked).length,boxes.length,'done','Workout',workoutSection);
 for(const [name,key,unit] of [['Calories','calories','kcal'],['Protein','protein','g'],['Fiber','fiber','g']]){
  const partial=meals.some(m=>m[key]==null);
  tile(name+(partial?' · partial':''),meals.some(m=>m[key]!=null)?+meals.reduce((s,m)=>s+(m[key]||0),0).toFixed(1):null,nutritionTargets[key],unit,'Food',dayFood)
 }
 tile('Water',water.value===''?null:Number(water.value),prefs.water,'L','Workout',recoverySection);
}
const foodTools=make('details',nutritionPanel,null,'repeat-food');
make('summary',foodTools,'Recent foods & favourites');
mealLabel.after(foodTools);
const copy=button(foodTools,'Copy yesterday’s meals',()=>{
 const yesterday=history.logs.find(d=>d.date===dayShift(state.date,-1));
 const add=mealLines(yesterday).filter(l=>!lines().includes(l));
 if(!add.length){foodFeedback.textContent='No new meal entries to copy.';return}
 if(!confirm('Add '+add.length+' meal entries from '+yesterday.date+' to '+state.date+'? Existing meals stay.'))return;
 $('notes').value=[$('notes').value,...add].filter(Boolean).join('\n');$('notes').dispatchEvent(new Event('input',{bubbles:true}));foodFeedback.textContent='Copied '+add.length+' entries.';
});
const foodFeedback=make('p',foodTools);foodFeedback.setAttribute('role','status');
const recentList=make('div',foodTools);
async function preference(next){
 try{prefs=await action('preferences',{...prefs,...next});dashboard();recent();return true}catch(e){alert(e.message);return false}
}
function recent(){
 recentList.replaceChildren();
 const saved=history.logs.flatMap(mealLines).map(l=>readMeal(l).text);
 const current=lines().map(readMeal).filter(Boolean).map(m=>m.text);
 const recentFoods=[...new Set([...current.reverse(),...saved])].filter(t=>!prefs.favorites.includes(t)).slice(0,8);
 for(const [heading,items] of [['Favourites',prefs.favorites],['Recently added',recentFoods]]){
  make('h4',recentList,heading);
  if(!items.length)make('small',recentList,heading==='Favourites'?'Star a portion to keep it here.':'Add a food to reuse its portion.');
  for(const item of items){
   const row=make('div',recentList,null,'food-shortcut'),star=prefs.favorites.includes(item);
   const fav=button(row,star?'★':'☆',()=>preference({favorites:star?prefs.favorites.filter(f=>f!==item):[item,...prefs.favorites]}));
   fav.setAttribute('aria-label',(star?'Remove favourite ':'Favourite ')+item.split('|')[0]);
   const add=button(row,'+ '+item.split('|')[0],()=>{addToMeal(item);foodFeedback.textContent='Added to '+mealSlot.value+'.'});add.title=item;
  }
 }
}
const waterGoal=make('label',goalPanel,'Daily water goal (L)');
const goalInput=make('input',waterGoal);goalInput.type='number';goalInput.step='0.05';goalInput.min='0.05';goalInput.max='30';goalInput.placeholder='Optional';
button(goalPanel,'Save water goal',async()=>{if(goalInput.reportValidity()&&await preference({water:goalInput.value?Number(goalInput.value):null}))$('goalMessage').textContent='Water goal updated.'});
const timer=make('div',workoutSection,null,'rest-clock');$('exercises').before(timer);
const clock=make('strong',timer,'Rest timer');let interval,deadline;
function stop(){clearInterval(interval);clock.textContent='Rest timer';timer.classList.remove('timing')}
for(const seconds of [30,60,90,120])button(timer,seconds+'s',()=>{
 stop();deadline=Date.now()+seconds*1000;timer.classList.add('timing');
 function tick(){const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));clock.textContent='Rest '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');if(!n){stop();clock.textContent='Rest complete ✓';clock.setAttribute('role','status')}}
 interval=setInterval(tick,250);tick()
});
button(timer,'Reset',stop);

const progress=make('section',document.querySelector('main'),null,'monthly');
progressOverview.after(progress);progress.hidden=true;groups.Progress.push(progress);all.push(progress);
const controls=make('div',progress,null,'calendar-nav');
let month=new Date(localDate()+'T12:00:00');month.setDate(1);
button(controls,'‹',()=>{month.setMonth(month.getMonth()-1);calendar()}).ariaLabel='Previous month';
const monthName=make('h3',controls);
button(controls,'›',()=>{month.setMonth(month.getMonth()+1);calendar()}).ariaLabel='Next month';
const grid=make('div',progress,null,'calendar-grid');
const legend=make('div',progress,null,'legend');
for(const [key,label] of Object.entries({workout:'Workout',rest:'Rest',missed:'Missed',paused:'Pause / sick',logged:'Other log',blank:'No log'}))make('span',legend,label,key);
const records=make('div',progress,null,'records');
const missed=button(workoutSection,'Mark workout missed',()=>{
 if($('exercises').querySelector('[data-done]:checked'))return;
 if(/^Workout status: (Pause|Sick)$/m.test($('notes').value)){alert('Change Day status to Normal before marking missed.');return;}
 const marker='Workout status: Missed';
 $('notes').value=lines().includes(marker)?lines().filter(l=>l!==marker).join('\n'):lines().concat(marker).filter(Boolean).join('\n');
 $('notes').dispatchEvent(new Event('input',{bubbles:true}));
},'quiet');
function calendar(){
 monthName.textContent=month.toLocaleDateString('en-IN',{month:'long',year:'numeric'});grid.replaceChildren();
 for(const day of ['Mo','Tu','We','Th','Fr','Sa','Su'])make('small',grid,day);
 for(let i=0;i<(month.getDay()+6)%7;i++)make('span',grid);
 const completed=history.exercises.filter(e=>e.done);
 for(let i=1;i<=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();i++){
  const d=dateString(new Date(month.getFullYear(),month.getMonth(),i)),log=history.logs.find(l=>l.date===d),notes=log?.notes||'';
  const type=completed.some(e=>e.date===d)?'workout':/^Workout status: (Pause|Sick)$/m.test(notes)?'paused':/^Workout status: Missed$/m.test(notes)?'missed':/^Morning activity: Rest$/m.test(notes)?'rest':log?'logged':'blank';
  const b=button(grid,i,async()=>{await openDay(d);selectPage('Workout');hero.scrollIntoView()},type);
  b.title=d+' · '+type;b.ariaLabel=b.title;if(d===localDate())b.classList.add('now')
 }
 records.replaceChildren();make('h3',records,'Personal records');
 let run=0,runDate='';const best=new Map();
 for(const d of history.logs){const km=Number(d.notes?.match(/^Morning activity: Running — ([\d.]+) km$/m)?.[1]);if(km>run){run=km;runDate=d.date}}
 if(run)make('p',records,'Longest run · '+run+' km · '+runDate);
 for(const e of completed){
  const entry=best.get(e.exercise)||{};
  for(const set of sets(e)){
   const kg=String(set.weight).trim().match(/^(\d+(?:\.\d+)?)\s*(?:kg)?(?:\s+each)?$/i);
   const reps=String(set.reps).trim().match(/^(\d+)(?:\s*reps?)?(?:\/(?:leg|side))?$/i);
   if(kg&&+kg[1]>(entry.kg||0)){entry.kg=+kg[1];entry.load=kg[1]+' kg'+(/each/i.test(set.weight)?' each':'')+' ('+e.date+')'}
   if(reps&&+reps[1]>(entry.reps||0)){entry.reps=+reps[1];entry.count=set.reps+' reps ('+e.date+')'}
  }
  if(entry.kg||entry.reps)best.set(e.exercise,entry);
 }
 for(const [name,v] of best)make('p',records,name+' · '+[v.load,v.count].filter(Boolean).join(' · '));
 make('small',records,'Based on saved runs and completed sets with exact numbers. Ranges and timed holds are excluded from rep records.');
 for(const [i,row] of [...$('exercises').children].entries()){
  row.querySelector('.previous')?.remove();
  const prior=completed.find(e=>e.date<state.date&&e.exercise===state.plan?.exercises[i]?.[0]);
  if(prior){const values=sets(prior).map(s=>[s.reps,s.weight].filter(Boolean).join(' × '));
   const info=row.querySelector('b').parentElement;
   make('small',info,'Last · '+prior.date+' · '+(values.length?[...new Set(values)].map(v=>values.filter(x=>x===v).length+' sets of '+v).join(', '):'Completed'), 'previous');
   const copy=button(info,'Use last workout',()=>{
    if(!confirm('Copy last saved sets for '+state.plan.exercises[i][0]+'? You can edit them before saving.'))return;
    const priorSets=sets(prior);const reps=row.querySelector('[data-reps]'),setsInput=row.querySelector('[data-sets]');
    setsInput.value=prior.sets??priorSets.length;reps.value=priorSets.map(s=>[s.reps,s.weight].filter(Boolean).join(' · ')).join(', ');
    reps.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Copied last workout. Review and save.';
   },'previous-copy');copy.title='Copy the last saved sets and weight';
  }
 }
}
function sets(e){try{const a=JSON.parse(e.reps);if(Array.isArray(a))return a.filter(s=>s&&typeof s==='object')}catch{}return [{reps:e.reps,weight:e.weight}]}
function refresh(){
 dashboard();recent();calendar();
 missed.hidden=!$('exercises').children.length||!!$('exercises').querySelector('[data-done]:checked')||state.date>localDate();
 missed.textContent=lines().includes('Workout status: Missed')?'Undo missed workout':'Mark workout missed';
}
async function syncHistory(){
 const request=++historyRequest;
 const r=await fetch('/api/upgrade/history');if(!r.ok)throw Error('History unavailable');
 const snapshot=await r.json();if(request!==historyRequest)return;
 history=snapshot;refresh();
}
async function post(data){
 const r=await fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!r.ok)throw Error((await r.json()).error||'Could not save');
 return r.json()
}
function payload(){
 const data={date:state.date,previous:{log:state.log,exercises:state.exercises}};
 for(const key of ['weight','water','energy','sleep','pain','meals','notes'])data[key]=$(key).value;
 data.exercises=[...$('exercises').children].map((row,i)=>{
  const exercise=state.plan.exercises[i][0],old=state.exercises.find(e=>e.exercise===exercise);
  return {exercise,done:row.querySelector('[data-done]').checked,sets:row.querySelector('[data-sets]').value,reps:row.querySelector('[data-reps]').value,weight:old?.weight||''}
 });
 const names=new Set(data.exercises.map(e=>e.exercise));
 data.exercises.push(...state.exercises.filter(e=>!names.has(e.exercise)));
 return data;
}
function schedule(){
 if(!ready||state.date!==dateField.value)return;
 version++;dirty=true;undoBtn.hidden=true;status.textContent='Unsaved changes';
 clearTimeout(delay);delay=setTimeout(flush,650);
 dashboard();missed.hidden=!!$('exercises').querySelector('[data-done]:checked')||!$('exercises').children.length||state.date>localDate();
 missed.textContent=lines().includes('Workout status: Missed')?'Undo missed workout':'Mark workout missed';
}
async function flush(){
 clearTimeout(delay);
 if(pending){if(!await pending)return false;return dirty?flush():true}
 if(!dirty||!ready||dateField.value!==state.date)return !dirty;
 const invalid=[...recoverySection.querySelectorAll('input'),...Object.values(activityInputs)].find(i=>!i.disabled&&(!i.checkValidity()||Object.values(activityInputs).includes(i)&&!i.value));
 if(invalid){status.textContent='Check '+(invalid.ariaLabel||invalid.parentElement.firstChild.textContent);return false}
 const v=version,data=payload();
 status.textContent='Saving…';save.disabled=true;
 pending=(async()=>{
  try{
   const result=await post(data);
   historyRequest++;
   undo={date:data.date,...data.previous};state.log=result.log;state.exercises=result.exercises;
   dirty=version!==v;undoBtn.hidden=dirty;
   status.textContent=dirty?'Unsaved changes':'Saved locally ✓';
   history.logs=[result.log,...history.logs.filter(l=>l.date!==data.date)].sort((a,b)=>b.date.localeCompare(a.date));
   history.exercises=[...result.exercises,...history.exercises.filter(e=>e.date!==data.date)].sort((a,b)=>b.date.localeCompare(a.date));
   refresh();if(weeklyFold.open)drawWeek();return true;
  }catch(e){status.textContent='Not saved. '+e.message;return false}
  finally{save.disabled=false;pending=null;if(dirty&&version!==v){clearTimeout(delay);delay=setTimeout(flush,650)}}
 })();
 return pending
}

form.addEventListener('input',e=>{
 if(e.target.closest('.exercise')||recoverySection.contains(e.target)||activityBox.contains(e.target)||diarySection.contains(e.target)){
  if(e.target.matches('[data-done]:checked'))$('notes').value=lines().filter(l=>l!=='Workout status: Missed').join('\n');
  schedule()
 }
});
form.onsubmit=e=>{e.preventDefault();flush()};
window.fitlokiFlush=flush;
window.addEventListener('beforeunload',e=>{if(dirty||pending){e.preventDefault();e.returnValue='';}});
status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const saveDock=make('div',document.body,null,'save-dock');
const dockStatus=make('span',saveDock,'Auto-save on');dockStatus.setAttribute('role','status');
const retrySave=button(saveDock,'Save / Retry',()=>flush());
new MutationObserver(()=>{dockStatus.textContent=status.textContent;retrySave.hidden=!dirty;retrySave.disabled=!!pending;saveDock.classList.toggle('save-error',/^Not saved|^Check|^Could not/.test(status.textContent));}).observe(status,{childList:true,characterData:true,subtree:true});
form.noValidate=true;
const switchDay=openDay;
openDay=async date=>{
 if(!ready||dateField.disabled)return;
 const previous=state.date;dateField.value=previous;
 if(!await flush()){selectPage('Workout');return}
 await switchDay(date)
};
const loadExisting=load;
load=async()=>{
 ready=false;clearTimeout(delay);undo=null;undoBtn.hidden=true;
 try{await loadExisting();dirty=false;ready=true;status.textContent='Auto-save on';refresh();syncHistory().catch(()=>status.textContent='History unavailable')}
 finally{form.inert=!ready}
};
for(const b of [clearDay,undoClear,$('activatePdf'),$('restoreButton'),$('report')]){
 const original=b.onclick;
 b.onclick=async e=>{if(await flush())return original.call(b,e);selectPage('Workout')}
}
const oldSelect=selectPage;
selectPage=name=>{oldSelect(name);metrics.hidden=name!=='Workout';if(name==='Progress')syncHistory().catch(()=>records.textContent='History unavailable')};
const oldMeals=renderMeals;renderMeals=function(){oldMeals();dashboard()};
weeklyFold.addEventListener('toggle',()=>{if(weeklyFold.open)drawWeek()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)flush()});
make('p',backupFold,'Weekly SQLite copies are stored locally in %LOCALAPPDATA%\\FITLOKI\\Backups. Use Download backup for a JSON file to merge here.');
form.inert=true;
fetch('/api/upgrade/preferences').then(r=>r.json()).then(p=>{if(Array.isArray(p.favorites)){prefs=p;goalInput.value=p.water??'';dashboard();recent()}}).catch(()=>foodFeedback.textContent='Could not load favourites.');
load().catch(()=>{status.textContent='Could not load this day. Reopen FITLOKI.';form.inert=true});
})();

