const {foods}=require('tempo-food-db');
const aliases={'sadam':'rice cooked','saadam':'rice cooked','சாதம்':'rice cooked','arisi':'rice raw','அரிசி':'rice raw','koyya':'guava','koyyapazham':'guava','கொய்யா':'guava','கொய்யாப்பழம்':'guava','vazhaipazham':'banana','வாழைப்பழம்':'banana','muttai':'egg','முட்டை':'egg','paal':'milk','பால்':'milk','thayir':'yogurt','தயிர்':'yogurt','kozhi':'chicken','கோழி':'chicken','thakkali':'tomato','தக்காளி':'tomato','vengayam':'onion','வெங்காயம்':'onion','urulai':'potato','உருளைக்கிழங்கு':'potato','ennai':'oil','எண்ணெய்':'oil','paruppu':'lentils','பருப்பு':'lentils','verkadalai':'peanuts','வேர்க்கடலை':'peanuts','maampazham':'mango','மாம்பழம்':'mango'};
function search(text){
 text=text.normalize('NFC').toLowerCase().split(/\s+/).map(t=>aliases[t]||t).join(' ');
 const match=text.match(/(\d+(?:\.\d+)?)\s*(kg|grams?|g)\b/i);
 const grams=match?Number(match[1])*(match[2].toLowerCase()==='kg'?1000:1):null;
 const query=text.toLowerCase().replace(/\d+(?:\.\d+)?\s*(kg|grams?|g)\b/g,'').trim();
 const tokens=query.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 // Keep exact/simple foods ahead of sauces, pastries and branded mixtures,
 // unless the user explicitly asks for those variants.
 function score(f){const n=f.name.toLowerCase();let s=n===query?-1000:0;
  if(/\b(raw|fresh)\b/.test(n))s-=40;
  if(query==='milk'&&require('./public/food-units').plainMilk(n))s-=200;
  if(tokens.some(t=>!n.split(/[^\p{L}\p{N}]+/u).some(w=>w===t||w===t+'s'||w===t+'es')))s+=150;
  for(const word of ['sauce','nectar','pastry','pastries','salad','beverage','candy','syrup','dessert','juice'])if(n.includes(word)&&!query.includes(word))s+=100;
  return s+n.length;
 }
 return {grams,results:tokens.length?foods.map((f,id)=>({...f,id})).filter(f=>tokens.every(t=>f.name.toLowerCase().includes(t))).sort((a,b)=>score(a)-score(b)).slice(0,30):[]};
}
async function recognize(text){
 const result=await require('./local-ai').parse(text);
 if(result.items.length!==1)throw Error('Use Describe a meal for multiple foods.');
 const item=result.items[0];return {results:item.results,grams:item.unit==='g'?item.amount:null,recognized:item.food};
}
module.exports={search,recognize};

