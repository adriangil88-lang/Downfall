// audit65 — lista de mutantes (find literal o regex con espacios flexibles). Cada uno debe coincidir exactamente 1 vez en engine_pretty.js.
const raw=require('./mutants65.json');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
module.exports=raw.map(m=>({id:m.id,desc:m.desc,rx:m.rx,find:m.rx?new RegExp(esc(m.find).replace(/(\\n|\n)/g,' ').replace(/\s+/g,'\\s+').replace(/\\\\n/g,'\\s+')):m.find,repl:m.repl.replace(/\\\\x/g,'\\x')}));
