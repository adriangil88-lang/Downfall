// audit61 — carga del bundle (copia o original) en vm
const fs=require('fs'),vm=require('vm');
function loadDF(path){const s=fs.readFileSync(path||process.env.ENGINE||'/home/claude/work/rel/Downfall_digital/engine.js','utf8');
 const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;vm.createContext(ctx);
 const h=s.replace(/\.exports\s*=\s*\{\s*strengths:/,'.exports=globalThis.__IT={strengths:').replace(/\.exports\s*=\s*\{\s*navalStrength:/,'.exports=globalThis.__NAV={navalStrength:').replace(/\.exports\s*=\s*\{\s*OBJ:/,'.exports=globalThis.__VP={OBJ:').replace(/forcePoolInfantry:\s*(\w+),\s*apply:\s*(\w+)/,'forcePoolInfantry:$1,apply:globalThis.__REINF=$2');
 vm.runInContext(h+'\n;globalThis.__DF=DF;',ctx);const DFo=ctx.__DF;DFo.__IT=ctx.__IT;DFo.__NAV=ctx.__NAV;DFo.__VP=ctx.__VP;DFo.__REINF=ctx.__REINF;return DFo;}
// rng propio (mulberry32) — nunca usa el del juego
function mkrng(seed){let a=seed>>>0;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.int=n=>Math.floor(f()*n);f.pick=a=>a[Math.floor(f()*a.length)];return f;}
module.exports={loadDF,mkrng};
