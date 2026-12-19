const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function parseLines(lines){
 const plan={};let day=null;
 for(const line of lines){
  const heading=line.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b\s*[-–—:]?\s*(.*)/i);
  if(heading){day=DAYS.find(d=>d.toLowerCase()===heading[1].toLowerCase());plan[day]={title:heading[2]||day,morning:'',exercises:[]};continue;}
  if(!day)continue;
  if(/^(Training rules|Warm-up|Equipment)/i.test(line)||/^Exercise\s+Reps\s*\/\s*duration/i.test(line)){day=null;continue;}
  if(/^Morning:/i.test(line)){plan[day].morning=line.replace(/^Morning:\s*/i,'');continue;}
  const row=line.match(/^(.+?)\s+(\d+\s*[x×]\s*\d+.*?)(?:\s{2,}(.*))?$/i);
  if(row)plan[day].exercises.push([row[1].trim(),row[2].trim(),(row[3]||'').trim()]);
  else if(/^(Optional|Stretching|No hard training)/i.test(line))plan[day].morning+=(plan[day].morning?' · ':'')+line;
 }
 return plan;
}
async function extract(buffer){
 if(buffer.length>10*1024*1024||buffer.subarray(0,5).toString()!=='%PDF-')throw Error('Choose a PDF smaller than 10 MB.');
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const task=pdfjs.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,useSystemFonts:true});
 try{const pdf=await task.promise;if(pdf.numPages>50)throw Error('Maximum 50 pages.');const lines=[];
 for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i),content=await page.getTextContent();const rows=[];
  // Preserve drawing order: edited PDFs can contain several overlaid versions.
  // Globally sorting by Y interleaves old and new tables into corrupt rows.
  for(const item of content.items){if(!item.str?.trim())continue;const y=item.transform[5];let row=rows.at(-1);if(!row||Math.abs(row.y-y)>=3||item.transform[4]<row.items.at(-1).transform[4]){row={y,items:[]};rows.push(row);}row.items.push(item);}
  for(const row of rows){let text='',end=0;for(const item of row.items){text+=(text?(item.transform[4]-end>12?'  ':' '):'')+item.str;end=item.transform[4]+item.width;}lines.push(text);}
 }
 if(!lines.length)throw Error('This PDF has no readable text. Scanned/image PDFs need OCR before upload.');
 return {plan:parseLines(lines),text:lines.join('\n'),missing:DAYS.filter(d=>!parseLines(lines)[d])};
 }finally{await task.destroy();}
}
module.exports={extract,parseLines,DAYS};

