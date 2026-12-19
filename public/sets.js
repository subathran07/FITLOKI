// PDF defaults are drafts until Done is checked or values are explicitly edited.
const originalLoad=load;
load=async function(){
 await originalLoad();
 document.querySelectorAll('.exercise').forEach((row,i)=>{
  const [name,target,weight]=state.plan.exercises[i],saved=state.exercises.find(x=>x.exercise===name);
  const done=row.querySelector('[data-done]'),count=row.querySelector('[data-sets]'),output=row.querySelector('[data-reps]');
  count.hidden=true;output.hidden=true;done.setAttribute('aria-label','Done: '+name);
  let previous=[];try{const v=JSON.parse(saved?.reps||'null');if(Array.isArray(v))previous=v;}catch{}
  const match=target.match(/^(\d+)\s*[x×]\s*(.+)$/i);
  const defaults=()=>Array.from({length:match?Math.min(50,Number(match[1])):1},()=>({reps:match?match[2]:target,weight,reason:''}));
  let entries=previous.length?previous:defaults(),edited=false;
  const details=document.createElement('details');details.style.gridColumn='1 / -1';
  const summary=document.createElement('summary');summary.textContent='Edit sets / weight';
  const area=document.createElement('div');const label=document.createElement('p');label.style.gridColumn='1 / -1';label.style.margin='0';label.style.fontSize='12px';
  function sync(){
   if(edited||done.checked){count.value=entries.length;output.value=JSON.stringify(entries);}
   else{count.value=saved?.sets??'';output.value=saved?.reps??'';}
   label.textContent=done.checked?'✓ Completed':edited?'Edited values — tick Done when completed':saved?.reps?'Previously saved values kept. Edit if needed.':'Tick when done.';
  }
  function mark(){edited=true;sync();row.dispatchEvent(new Event('input',{bubbles:true}));}
  function render(){
   area.replaceChildren();entries.forEach((set,index)=>{
    const group=document.createElement('div');group.className='actual-set';
    const number=document.createElement('span');number.textContent='Set '+(index+1);group.append(number);
    for(const [key,title] of [['reps','Reps / seconds'],['weight','Weight kg / BW'],['reason','Optional note']]){
     const field=document.createElement('label');field.textContent=title;const input=document.createElement('input');input.value=set[key]??'';input.oninput=()=>{set[key]=input.value;mark();};field.append(input);group.append(field);
    }
    const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>{entries.splice(index,1);mark();render();};group.append(remove);area.append(group);
   });sync();
  }
  const add=document.createElement('button');add.type='button';add.textContent='+ Add set';add.onclick=()=>{entries.push({reps:match?match[2]:target,weight,reason:''});mark();render();};
  const reset=document.createElement('button');reset.type='button';reset.textContent='Use PDF defaults';reset.onclick=()=>{entries=defaults();mark();render();};
  details.append(summary,area,add,reset);row.append(label,details);done.onchange=sync;render();
 });
};
$('date').onchange=load;

