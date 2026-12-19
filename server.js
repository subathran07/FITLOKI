const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const optionalNumber=v=>v===''||v==null?null:Number(v);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const dataDir = process.env.FITLOKI_DATA_DIR || path.join(process.env.LOCALAPPDATA || ROOT, 'FITLOKI');
fs.mkdirSync(dataDir, {recursive:true});
const dbPath = path.join(dataDir, 'fitloki.db');
const legacyPath = path.join(ROOT, 'fitloki.db');
if (!fs.existsSync(dbPath) && fs.existsSync(legacyPath) && dbPath !== legacyPath) {
  const legacy = new DatabaseSync(legacyPath);
  legacy.exec("VACUUM INTO '" + dbPath.replace(/'/g,"''") + "'");
  legacy.close();
}
const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS daily_logs (date TEXT PRIMARY KEY, weight REAL, water REAL, sleep REAL, energy INTEGER, pain TEXT, meals TEXT, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS exercise_logs (id INTEGER PRIMARY KEY, date TEXT, exercise TEXT, sets INTEGER, reps TEXT, weight TEXT, done INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS ai_notes (id INTEGER PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP, prompt TEXT, response TEXT);`);

const plan = {
  Monday:{title:'Back + Abs + Forearms',morning:'10 km cycling', exercises:[['Pull-ups','4 x 5-10','BW'],['One-arm DB row','4 x 12','10 kg'],['DB pullover','3 x 15','10 kg'],['Reverse fly','3 x 15','5 kg'],['Wrist curl','3 x 20','10 kg'],['Superman hold','3 x 30 sec','BW'],['Hanging knee raise','3 x 12','BW'],['Side plank','3 x 30 sec/side','BW']]},
  Tuesday:{title:'Chest + Triceps',morning:'10 km cycling',exercises:[['Push-ups','3 x 10-15','BW'],['DB floor press','4 x 12','10 kg each'],['Incline push-ups','3 x 15','BW'],['Bench dips','3 x 12','BW'],['Overhead triceps extension','3 x 12','10 kg'],['Close-grip push-ups','2 x 10-15','BW']]},
  Wednesday:{title:'Legs',morning:'Rest',exercises:[['Goblet squat','4 x 15','20 kg'],['Bulgarian split squat','3 x 12/leg','10 kg each'],['Romanian deadlift','4 x 12','25-30 kg'],['Calf raise','4 x 20','25-30 kg'],['Wall sit','3 x 50 sec','BW']]},
  Thursday:{title:'Obliques + Core + Grip',morning:'10 km cycling',exercises:[['On-spot jog','3 x 2 min','BW'],['High knees','3 x 30 sec','BW'],['Bicycle crunch','3 x 20','BW'],['DB woodchopper','3 x 12/side','2.5-5 kg'],['Hollow hold','3 x 30 sec','BW'],['Dead hang','3 x 30-60 sec','BW']]},
  Friday:{title:'Shoulders + Biceps + Forearms',morning:'10 km cycling',exercises:[['Lateral raise','4 x 15','5 kg'],['Rear delt raise','3 x 15','5 kg'],['Arnold press','3 x 12','10 kg'],['Incline curl','3 x 12','10 kg'],['Hammer curl','3 x 12','10 kg'],['Reverse curl','3 x 15','10 kg'],['Farmer hold','3 x 35 sec','15 kg']]},
  Saturday:{title:'Full Body + Legs + Abs',morning:'Rest',exercises:[['Chin-ups','3 x 5-10','BW'],['Reverse lunges','4 x 12/leg','10 kg each'],['Hip bridge','4 x 15','25-30 kg'],['One-arm row','3 x 12','10 kg'],['Push-ups','3 x 10-15','BW'],['Reverse crunch','3 x 15','BW'],['Weighted crunch','3 x 12','2.5-5 kg']]},
  Sunday:{title:'Recovery',morning:'Optional light walk: 25 minutes',exercises:[['Stretching','10 min','No hard training']]}
};
function json(res, code, body){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(body));}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>(req.url==='/api/upgrade/complete-restore'?100000000:15000000)){reject(Error('Request too large'));req.destroy();}});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'))}catch(e){reject(e)}})})}
function report(){const since=new Date(Date.now()-6*864e5).toISOString().slice(0,10);const logs=db.prepare('SELECT * FROM daily_logs WHERE date >= ? ORDER BY date').all(since); const sessions=db.prepare('SELECT COUNT(DISTINCT date) n FROM exercise_logs WHERE date >= ? AND done=1').get(since).n; const avg=db.prepare('SELECT ROUND(AVG(sleep),1) v FROM daily_logs WHERE date >= ?').get(since).v; const weights=logs.filter(x=>x.weight).map(x=>x.weight); return {since,daysLogged:logs.length,sessions,averageSleep:avg,latestWeight:weights.at(-1)||null,weightChange:weights.length>1?+(weights.at(-1)-weights[0]).toFixed(1):null, message: logs.length?'Report uses only your saved entries.':'No entries saved this week yet.'};}
const upgrade=require('./upgrades')(db,plan,json,body,dataDir);
function ensureBackup(){
 try{require('./weekly-backup')(db,dataDir);}catch(e){console.error('Weekly backup failed',e.message);}
}
ensureBackup();
setInterval(ensureBackup,3600000).unref();
const port=Number(process.env.FITLOKI_PORT||8787);
const server=http.createServer(async(req,res)=>{try {const url=new URL(req.url,'http://localhost'); if(req.headers.origin&&!['http://127.0.0.1:'+port,'http://localhost:'+port].includes(req.headers.origin))return json(res,403,{error:'Untrusted origin'}); if(await upgrade(req,res,url))return; if(req.method==='GET'&&url.pathname==='/api/today'){const d=url.searchParams.get('date')||new Date().toLocaleDateString('en-CA');if(!validDate(d))return json(res,400,{error:'Invalid date'});const name=new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long'});return json(res,200,{date:d,day:name,plan:JSON.parse(db.prepare('SELECT value FROM overrides WHERE date=?').get(d)?.value||JSON.stringify(plan[name])),log:db.prepare('SELECT * FROM daily_logs WHERE date=?').get(d)||{},exercises:db.prepare('SELECT * FROM exercise_logs WHERE date=?').all(d)});} if(req.method==='GET'&&url.pathname==='/api/report')return json(res,200,report()); if(req.method==='POST'&&url.pathname==='/api/log'){const x=await body(req);if(!validDate(x.date)||!Array.isArray(x.exercises))return json(res,400,{error:'Invalid log'}); for(const [key,max] of [['weight',500],['water',30],['sleep',24],['energy',10]]){if(x[key]!==''&&x[key]!=null&&(!Number.isFinite(Number(x[key]))||Number(x[key])<0||Number(x[key])>max))return json(res,400,{error:'Invalid '+key});}db.exec('BEGIN IMMEDIATE');try{
 if(x.previous){
  const previous={log:db.prepare('SELECT * FROM daily_logs WHERE date=?').get(x.date)||{},exercises:db.prepare('SELECT * FROM exercise_logs WHERE date=? ORDER BY id').all(x.date)};
  if(JSON.stringify(previous)!==JSON.stringify(x.previous)){db.exec('ROLLBACK');return json(res,409,{error:'This day changed elsewhere. Reload before editing.'});}
 }
 db.prepare('INSERT INTO daily_logs(date,weight,water,sleep,energy,pain,meals,notes) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(date) DO UPDATE SET weight=excluded.weight,water=excluded.water,sleep=excluded.sleep,energy=excluded.energy,pain=excluded.pain,meals=excluded.meals,notes=excluded.notes').run(x.date,optionalNumber(x.weight),optionalNumber(x.water),optionalNumber(x.sleep),optionalNumber(x.energy),x.pain||'',x.meals||'',x.notes||'');db.prepare('DELETE FROM exercise_logs WHERE date=?').run(x.date);const add=db.prepare('INSERT INTO exercise_logs(date,exercise,sets,reps,weight,done) VALUES(?,?,?,?,?,?)');for(const e of x.exercises||[])add.run(x.date,e.exercise,e.sets||null,e.reps||'',e.weight||'',e.done?1:0);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}return json(res,200,{ok:true,log:db.prepare('SELECT * FROM daily_logs WHERE date=?').get(x.date),exercises:db.prepare('SELECT * FROM exercise_logs WHERE date=? ORDER BY id').all(x.date)});} if(req.method==='POST'&&url.pathname==='/api/ai'){const x=await body(req);const response='AI is optional and no local Ollama model was found. Your tracker and reports work without it. This app does not diagnose medical issues.';db.prepare('INSERT INTO ai_notes(prompt,response) VALUES(?,?)').run(x.prompt||'',response);return json(res,200,{response});} const file=url.pathname==='/'?'index.html':url.pathname.slice(1);const safe=path.normalize(path.join(ROOT,'public',file));if(!safe.startsWith(path.join(ROOT,'public')+path.sep)){res.writeHead(404);return res.end('Not found');}fs.readFile(safe,(e,data)=>{if(e){res.writeHead(404);res.end('Not found')}else{res.writeHead(200,{'Content-Type':file.endsWith('.png')?'image/png':file.endsWith('.ico')?'image/x-icon':file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html'});res.end(data)}})}catch(e){if(!res.headersSent)json(res,400,{error:'Request could not be processed'});else res.end();}});
server.listen(port,'127.0.0.1',()=>console.log('FITLOKI running at http://127.0.0.1:'+port));

