(()=>{
 const make=(tag,parent,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;parent.append(e);return e};
 const button=(parent,text,fn)=>{const b=make('button',parent,text);b.type='button';b.onclick=fn;return b};
 function confirmTemplate(text){return new Promise(resolve=>{const d=make('dialog',document.body);make('p',d,text);let accepted=false;button(d,'Confirm',()=>{accepted=true;d.close()});button(d,'Cancel',()=>d.close());d.onclose=()=>{d.remove();resolve(accepted)};d.showModal()})}
 let settings=null;
 const templates=make('details',nutritionPanel);make('summary',templates,'My meal templates');
 const label=make('label',templates,'Template name');const name=make('input',label);name.maxLength=60;name.placeholder='My breakfast';
 const message=make('p',templates);message.setAttribute('role','status');const list=make('div',templates);
 async function save(next){const value=await action('simple-features',next);settings=value;render();return value}
 button(templates,'Save selected meal as template',async()=>{try{
  if(!settings)throw Error('Settings not loaded. Reopen the app.');
  const foods=$('notes').value.split('\n').map(readMeal).filter(m=>m?.slot===mealSlot.value).map(m=>m.text);
  if(!name.value.trim()||!foods.length)throw Error('Enter a name and add foods to the selected meal first.');
  if(settings.templates.some(t=>t.name===name.value.trim()))throw Error('Choose a different template name.');
  await save({...settings,templates:[...settings.templates,{name:name.value.trim(),foods}]});message.textContent='Meal template saved.';name.value='';
 }catch(e){message.textContent=e.message}});
 function render(){list.replaceChildren();for(const t of settings.templates){const row=make('p',list);button(row,'+ '+t.name,async()=>{if(await confirmTemplate('Add '+t.foods.length+' foods to '+mealSlot.value+' on '+state.date+'?')){t.foods.forEach(addToMeal);message.textContent='Template added. Review quantities before finishing.'}});button(row,'Remove template',async()=>{if(!await confirmTemplate('Remove template '+t.name+'? Logged meals stay unchanged.'))return;try{await save({...settings,templates:settings.templates.filter(x=>x.name!==t.name)})}catch(e){message.textContent=e.message}})}}
 const statusLabel=make('label',workoutSection,'Day status');const dayStatus=make('select',statusLabel);
 for(const value of ['Normal','Pause','Sick']){const o=make('option',dayStatus,value);o.value=value}
 const statusMessage=make('p',workoutSection,'Pause and sick days are separate from missed workouts.');
 dayStatus.onchange=()=>{let lines=$('notes').value.split('\n').filter(l=>!/^Workout status: (Pause|Sick|Missed)$/.test(l));if(dayStatus.value!=='Normal')lines.push('Workout status: '+dayStatus.value);$('notes').value=lines.filter(Boolean).join('\n');$('notes').dispatchEvent(new Event('input',{bubbles:true}));statusMessage.textContent='Day status: '+dayStatus.value};
 const priorLoad=load;load=async()=>{await priorLoad();dayStatus.value=$('notes').value.match(/^Workout status: (Pause|Sick)$/m)?.[1]||'Normal'};
 const oldMeals=renderMeals;renderMeals=function(){oldMeals();dayStatus.value=$('notes').value.match(/^Workout status: (Pause|Sick)$/m)?.[1]||'Normal'};
 const progress=make('section',document.querySelector('main'));progress.hidden=true;groups.Progress.push(progress);all.push(progress);
 make('h3',progress,'Weekly consistency & weight trend');
 const targetLabel=make('label',progress,'Workout days per week (1–7)');const target=make('input',targetLabel);target.type='number';target.min=1;target.max=7;target.step=1;
 const feedback=make('p',progress);feedback.setAttribute('role','status');
 button(progress,'Save weekly target',async()=>{try{if(!settings)throw Error('Settings unavailable');await save({...settings,target:Number(target.value)});feedback.textContent='Weekly target saved.';await refresh()}catch(e){feedback.textContent=e.message}});
 const summary=make('p',progress);make('h3',progress,'Search workout history');const search=make('input',progress);search.placeholder='e.g. Pull-ups';search.ariaLabel='Search workout history';const results=make('div',progress);let history=null,ticket=0;
 const csvButton=button(progress,'Export workout & weight CSV',()=>{if(!history){feedback.textContent='History is still loading.';return}const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['date','weight_kg','water_l','sleep_hours','energy','pain','notes','exercise','sets','reps','weight','done']];for(const d of history.logs){const ex=history.exercises.filter(e=>e.date===d.date);if(ex.length)for(const e of ex)rows.push([d.date,d.weight,d.water,d.sleep,d.energy,d.pain,d.notes,e.exercise,e.sets,e.reps,e.weight,e.done]);else rows.push([d.date,d.weight,d.water,d.sleep,d.energy,d.pain,d.notes,'','','','',''])}const blob=new Blob([rows.map(r=>r.map(esc).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='FITLOKI-history-'+localDate()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);feedback.textContent='CSV downloaded.'});
 function show(){results.replaceChildren();const q=search.value.trim().toLowerCase();if(!q){make('p',results,'Type an exercise name to see saved sets.');return}const matches=(history?.exercises||[]).filter(e=>e.done&&e.exercise.toLowerCase().includes(q)).slice(0,50);for(const e of matches){let text=e.reps;try{const sets=JSON.parse(e.reps);if(Array.isArray(sets))text=sets.map((s,i)=>'Set '+(i+1)+': '+s.reps+' · '+s.weight).join('; ')}catch{}make('p',results,e.date+' · '+e.exercise+' · '+text)}if(!matches.length)make('p',results,'No completed exercises match.');}
 search.oninput=show;
 async function refresh(){const request=++ticket;try{const r=await fetch('/api/upgrade/history');if(!r.ok)throw Error('History could not load');const h=await r.json();if(request!==ticket)return;history=h;
  const today=localDate(),end=new Date(today+'T12:00:00'),monday=new Date(end);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);const start=dateString(monday);
  const completed=new Set(h.exercises.filter(e=>e.done&&e.date>=start&&e.date<=today).map(e=>e.date)).size;
  const from=new Date(end);from.setDate(from.getDate()-6);const weights=h.logs.filter(d=>d.date>=dateString(from)&&d.date<=today&&Number.isFinite(d.weight)&&d.weight>0);
  summary.textContent=`This week (${start} to ${today}): ${completed} / ${settings?.target??'—'} workout days. A day counts when at least one exercise is completed. Last 7 days: ${weights.length?(weights.reduce((n,d)=>n+d.weight,0)/weights.length).toFixed(1)+' kg average from '+weights.length+' recorded days':'no weight entries'}. Missing days are excluded.`;show();
 }catch(e){feedback.textContent=e.message}}
 const select=selectPage;selectPage=function(page){select(page);if(page==='Progress')refresh()};
 fetch('/api/upgrade/simple-features').then(async r=>{if(!r.ok)throw Error('Settings unavailable');settings=await r.json();target.value=settings.target;render()}).catch(e=>message.textContent=e.message);
 const oldSave=document.querySelector('.save');if(oldSave)oldSave.textContent='Save today';
 const legacyAi=document.querySelector('section.ai');if(legacyAi)legacyAi.hidden=true;
 const formEl=document.querySelector('#form');if(formEl&&!document.querySelector('.friendly-help')){const help=document.createElement('p');help.className='friendly-help';help.textContent='Tick completed exercises, enter today’s weight and water, then tap Save today. Food can be added from the Food tab.';formEl.prepend(help)}
})();

