nutritionPanel.classList.add('food-clean');
nutritionPanel.querySelector('h3').textContent='Add food';
nutritionPanel.querySelector('p').textContent='Search → choose food → check quantity → Add.';
$('foodQuery').placeholder='e.g. 200 g guava or milk 100 ml';
const searchRow=document.createElement('div');searchRow.className='food-search-row';$('foodQuery').before(searchRow);searchRow.append($('foodQuery'),$('foodSearch'));$('foodSearch').textContent='Search';
const aiOptions=document.createElement('details');const aiSummary=document.createElement('summary');aiSummary.textContent='Optional AI search';aiOptions.append(aiSummary,$('foodAI'));nutritionPanel.append(aiOptions);
const choiceLabel=$('foodChoice').closest('label'),gramsLabel=$('foodGrams').closest('label');
choiceLabel.firstChild.textContent='Food';gramsLabel.firstChild.textContent='Quantity (g)';
const portionRow=document.createElement('div');portionRow.className='food-portion-row';choiceLabel.before(portionRow);portionRow.append(choiceLabel,gramsLabel);
$('confirmFood').textContent='+ Add food';
function cleanFoodState(){const hasResults=choices.length>0;portionRow.hidden=!hasResults;const selected=hasResults&&$('foodChoice').value!=='';gramsLabel.hidden=!selected;$('foodMacros').hidden=!selected;$('confirmFood').hidden=!selected;}
new MutationObserver(cleanFoodState).observe($('foodChoice'),{childList:true});$('foodChoice').addEventListener('change',cleanFoodState);$('foodQuery').addEventListener('input',cleanFoodState);cleanFoodState();
const milkFold=document.createElement('details'),milkSummary=document.createElement('summary');milkSummary.textContent='Use millilitres (ml)';milkTools.before(milkFold);milkFold.append(milkSummary,milkTools);milkFold.hidden=milkTools.hidden;
new MutationObserver(()=>{milkFold.hidden=milkTools.hidden;if(milkTools.hidden)milkFold.open=false;}).observe(milkTools,{attributes:true,attributeFilter:['hidden']});
// Notes stay in the same form and remain part of the normal Save day operation.
const diaryFold=document.createElement('details');diaryFold.className='food-diary-fold';const diarySummary=document.createElement('summary');diarySummary.textContent='Meal diary & other notes';diarySection.before(diaryFold);diaryFold.append(diarySummary,diarySection);diarySection.hidden=false;
groups.Food=groups.Food.map(el=>el===diarySection?diaryFold:el);all.splice(all.indexOf(diarySection),1,diaryFold);diaryFold.hidden=true;
const foodLog=document.createElement('div');foodLog.className='food-log';const logTitle=document.createElement('h4');logTitle.textContent='Added food · selected day';const logItems=document.createElement('ul');const logHint=document.createElement('p');logHint.textContent='Click Save day to keep changes.';foodLog.append(logTitle,logItems,logHint);nutritionPanel.append(foodLog);
function renderFoodLog(){logItems.replaceChildren();const lines=$('notes').value.split('\n').filter(s=>s.startsWith('Confirmed food estimate')||s.startsWith('Recipe estimate:'));for(const line of lines){const li=document.createElement('li');li.textContent=line.replace(/^Confirmed food estimate \(TempoLife database\): /,'');logItems.append(li);}if(!lines.length){const li=document.createElement('li');li.textContent='No food estimates added for this day.';logItems.append(li);}}
$('notes').addEventListener('input',renderFoodLog);const foodLoad=load;load=async function(){await foodLoad();renderFoodLog();};renderFoodLog();
const addFoodHandler=$('confirmFood').onclick;$('confirmFood').onclick=()=>{addFoodHandler();$('foodMessage').textContent='Added below. Save day when finished.';renderFoodLog();};
recipeSummary.textContent='Homemade recipe calculator';

