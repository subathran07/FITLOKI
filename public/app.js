function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
const $=id=>document.getElementById(id);let state={};$('date').value=localDate();async function load(){state=await fetch('/api/today?date='+$('date').value).then(r=>r.json());$('title').textContent=`${state.date} · ${state.day}: ${state.plan.title}`;$('morning').textContent=`Morning plan: ${state.plan.morning}`;for(const k of ['weight','water','sleep','energy','pain','meals','notes'])$(k).value=state.log[k]??'';const saved=Object.fromEntries(state.exercises.map(x=>[x.exercise,x]));$('exercises').innerHTML=state.plan.exercises.map(([name,target,w],i)=>{let x=saved[name]||{};return `<div class="exercise"><input type="checkbox" data-done ${x.done?'checked':''}><div><b>${escapeHtml(name)}</b><br><small>Plan: ${escapeHtml(target)} · ${escapeHtml(w)}</small></div><input data-sets type="number" placeholder="sets" value="${escapeHtml(x.sets??'')}"><input data-reps placeholder="reps / wt" value="${escapeHtml(x.reps??'')}" title="Actual reps"></div>`}).join('');estimateFood()}$('date').onchange=load;$('form').onsubmit=async e=>{e.preventDefault();let exercises=[...document.querySelectorAll('.exercise')].map((row,i)=>({exercise:state.plan.exercises[i][0],done:row.querySelector('[data-done]').checked,sets:row.querySelector('[data-sets]').value,reps:row.querySelector('[data-reps]').value,weight:''}));let payload={date:$('date').value,exercises};for(const k of ['weight','water','sleep','energy','pain','meals','notes'])payload[k]=$(k).value;const savedResponse=await fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!savedResponse.ok)throw Error('Save failed');$('status').textContent='Saved locally.'};$('report').onclick=async()=>{$('reportText').textContent=JSON.stringify(await fetch('/api/report').then(r=>r.json()),null,2);$('reportBox').showModal()};$('ask').onclick=async()=>{$('answer').textContent=(await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:$('prompt').value})}).then(r=>r.json())).response};
const foodOutput=document.createElement('pre');
$('meals').after(foodOutput);
$('meals').placeholder='Example: 2 eggs, 1 banana, 200 g rice. Separate foods with commas.';
function estimateFood(){
 let kcal=0,protein=0,rows=[];
 for(const part of $('meals').value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean)){
 const chicken=/\b(chicken|kozhi)\b/i.test(part);
 if(chicken&&/\b(curry|fried|biryani|biriyani|thigh|wings?|skin|bone)\b/i.test(part)){rows.push(part+': recipe/cut varies — plain breast estimate not applied');continue;}
 const f=chicken?(/\braw\b/i.test(part)?[120,22.5,100,'100 g raw skinless chicken breast']:[165,31.02,100,'100 g cooked skinless chicken breast (assumed; oil excluded)']):/\b(eggs?|muttai)\b/i.test(part)?[72,6.3,50,'large egg']:/\b(bananas?|vazhaipazham)\b/i.test(part)?[105,1.3,118,'medium banana']:/\b(rice|sadam|saadam)\b/i.test(part)?[205,4.3,158,'cup cooked rice']:null;
 const m=part.match(/(\d+(?:\.\d+)?)\s*(kg|grams?|g|cups?)?\b/i);
 if(!f||!m){rows.push(part+': not estimated — add a supported food and quantity');continue;}
 let n=Number(m[1]),unit=(m[2]||'').toLowerCase();
 if(chicken&&!/^(kg|g|gram|grams)$/.test(unit)){rows.push(part+': enter chicken weight in g or kg');continue;}
 if(unit==='kg')n=n*1000/f[2];else if(unit==='g'||unit.startsWith('gram'))n=n/f[2];
 else if((f[3]==='cup cooked rice'&&!unit)||(unit.startsWith('cup')&&f[3]!=='cup cooked rice')){rows.push(part+': specify grams or a supported portion');continue;}
 kcal+=n*f[0];protein+=n*f[1];rows.push(part+': ~'+Math.round(n*f[0])+' kcal, '+(n*f[1]).toFixed(1)+' g protein ('+n.toFixed(2)+' × '+f[3]+')');
 }
 foodOutput.textContent=rows.length?'Approximate matched-food subtotal: '+Math.round(kcal)+' kcal / '+protein.toFixed(1)+' g protein\n'+rows.join('\n')+'\nSupported: egg/muttai, banana/vazhaipazham, cooked rice/sadam. Generic USDA-based portions; oil, sauces and unmatched foods excluded. Estimates only.':'';
}
$('meals').addEventListener('input',estimateFood);


