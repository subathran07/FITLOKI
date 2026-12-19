(()=>{
 const el=(tag,parent,text)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;parent.append(x);return x};
 const btn=(parent,text,fn)=>{const x=el('button',parent,text);x.type='button';x.onclick=fn;return x};
 const oldRender=renderMeals;
 renderMeals=function(){oldRender();
  const lines=$('notes').value.split('\n');
  for(const [slot,box] of [...$('mealGroups').children].entries()){
   const name=['Morning','Afternoon','Evening','Night'][slot];
   const entries=lines.map((line,index)=>({line,index,meal:readMeal(line)})).filter(x=>x.meal?.slot===name);
   [...box.querySelectorAll('p')].forEach((p,i)=>{const entry=entries[i];if(!entry)return;
    const controls=el('span',p);controls.className='meal-controls';
    btn(controls,'Edit',()=>edit(entry));
    btn(controls,'Delete',()=>{if(confirm('Delete this food entry from '+name+'?'))replace(entry,null)});
   });
  }
 };
 function replace(entry,line){const current=$('notes').value.split('\n');if(current[entry.index]!==entry.line){alert('Meals changed. Open Edit again.');return false}if(line===null)current.splice(entry.index,1);else current[entry.index]=line;$('notes').value=current.join('\n');$('notes').dispatchEvent(new Event('input',{bubbles:true}));renderMeals();return true}
 function edit(entry){
  const dialog=el('dialog',document.body);el('h3',dialog,'Edit food entry');el('p',dialog,entry.meal.text);
  const m=entry.meal.text.match(/^(.*?)(\d+(?:\.\d+)?)\s*(g|ml|serving(?:s)?)\b/);
  const label=el('label',dialog,'Meal time');const select=el('select',label);for(const s of ['Morning','Afternoon','Evening','Night']){const o=el('option',select,s);o.value=s}select.value=entry.meal.slot;
  let input;if(m){const l=el('label',dialog,'Quantity ('+m[3]+')');input=el('input',l);input.type='number';input.min='0.1';input.max='10000';input.step='any';input.value=m[2];}
  else el('p',dialog,'This older entry has no editable quantity. You can change its meal time, or delete and add it again.');
  const preview=el('p',dialog);function update(){try{preview.textContent=input?mealEdit.resize(entry.meal.text,Number(input.value)):entry.meal.text}catch(e){preview.textContent=e.message}}if(input)input.oninput=update;update();
  btn(dialog,'Apply',()=>{try{const text=input?mealEdit.resize(entry.meal.text,Number(input.value)):entry.meal.text;if(replace(entry,`Meal [${select.value}]: ${text}`))dialog.close()}catch(e){preview.textContent=e.message}});
  btn(dialog,'Cancel',()=>dialog.close());dialog.onclose=()=>dialog.remove();dialog.showModal();
 }
 renderMeals();
 const full=el('section',backupFold);el('h3',full,'Complete backup');
 el('p',full,'Includes all saved logs, goals, plans, favourites, measurements and photos. Save this personal file somewhere safe.');
 const message=el('p',full);message.setAttribute('role','status');
 btn(full,'Download complete backup',async()=>{try{if(!await window.fitlokiFlush())return;const r=await fetch('/api/upgrade/complete-backup');if(!r.ok)throw Error('Backup failed');const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='FITLOKI-complete-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);message.textContent='Complete backup downloaded.'}catch(e){message.textContent=e.message}});
 const file=el('input',full);file.type='file';file.accept='.json';file.ariaLabel='Complete backup file';
 const restore=btn(full,'Restore complete backup',async()=>{try{
  if(!file.files[0])throw Error('Choose a complete backup first.');if(file.files[0].size>100000000)throw Error('Backup exceeds the 100 MB restore limit.');
  const backup=JSON.parse(await file.files[0].text());if(backup.format!=='FITLOKI'||backup.version!==2)throw Error('Choose a version 2 complete backup. Use Merge backup for older files.');
  if(!await window.fitlokiFlush())return;
  if(!confirm('Replace ALL current saved data with this backup? A full safety copy of current data will be kept locally.'))return;
  restore.disabled=true;document.querySelector('main').inert=true;message.textContent='Restoring…';
  await action('complete-restore',{confirm:true,backup});location.reload();
 }catch(e){message.textContent=e.message;document.querySelector('main').inert=false;restore.disabled=false}});
 const storage=el('section',backupFold);el('h3',storage,'Local storage');const sizes=el('p',storage);
 const retentionLabel=el('label',storage,'Weekly backups to keep');const retention=el('select',retentionLabel);
 for(const n of [0,4,8,12,26,52]){const o=el('option',retention,n?n+' weekly copies':'Keep all (default)');o.value=n}
 el('p',storage,'A limit removes only older automatic weekly copies after a successful backup. Before-restore safety copies are always kept. Browser cache is capped at approximately 100 MB on the next desktop launch; the browser profile may use more space.');
 btn(storage,'Save backup limit',async()=>{try{if(+retention.value&&!confirm('Keep only the newest '+retention.value+' weekly backups? Older automatic copies will be removed after a successful backup.'))return;await action('backup-retention',{weeks:+retention.value});sizes.textContent='Backup limit saved. It applies on the next automatic backup.'}catch(e){sizes.textContent=e.message}});
 async function measure(){try{sizes.textContent='Measuring…';const r=await fetch('/api/upgrade/storage');if(!r.ok)throw Error('Could not measure storage');const s=await r.json();retention.value=s.retention;const mb=n=>(n/1048576).toFixed(1)+' MB';sizes.textContent=`Database ${mb(s.database)} · Backups ${mb(s.backups)} · Browser profile ${mb(s.browser)} · Total ${mb(s.total)}`}catch(e){sizes.textContent=e.message}}
 btn(storage,'Refresh storage usage',measure);backupFold.addEventListener('toggle',()=>{if(backupFold.open)measure()});
})();

