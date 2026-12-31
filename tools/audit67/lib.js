// audit64 — carga del bundle. ENGINE manda; por defecto v070 (rel3). Imprime el motor usado si DEBUG_ENGINE.
const fs=require('fs'),vm=require('vm');
const DEFAULT='/home/claude/work/rel6/Downfall_digital/engine.js';
function enginePath(p){return p||process.env.ENGINE||DEFAULT;}
function loadSrc(s){
 const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;vm.createContext(ctx);
 const h=s.replace(/\.exports\s*=\s*\{\s*strengths:/,'.exports=globalThis.__IT={strengths:').replace(/\.exports\s*=\s*\{\s*navalStrength:/,'.exports=globalThis.__NAV={navalStrength:').replace(/\.exports\s*=\s*\{\s*OBJ:/,'.exports=globalThis.__VP={OBJ:')  .replace(/\.exports\s*=\s*\{\s*airdropEnd:/,'.exports=globalThis.__SIT={airdropEnd:')
  .replace(/\.exports\s*=\s*\{\s*interrupt:/,'.exports=globalThis.__REB={interrupt:')
 .replace(/forcePoolInfantry:\s*(\w+),\s*apply:\s*(\w+)/,'forcePoolInfantry:$1,apply:globalThis.__REINF=$2')
 .replace(/controlMap:\s*(\w+),/,'controlMap:globalThis.__CM=$1,')
 .replace(/playable:\s*(\w+),\s*apply:\s*(\w+),/,'playable:globalThis.__PLAYABLE=$1,apply:$2,')
 .replace(/airPlacementHexes:\s*(\w+),/,'airPlacementHexes:globalThis.__APH=$1,');
 vm.runInContext(h+'\n;globalThis.__DF=DF;',ctx);const D=ctx.__DF;D.__IT=ctx.__IT;D.__NAV=ctx.__NAV;D.__VP=ctx.__VP;D.__REINF=ctx.__REINF;D.__SIT=ctx.__SIT;D.__REB=ctx.__REB;D.__APH=ctx.__APH;D.__CM=ctx.__CM;D.__PLAYABLE=ctx.__PLAYABLE;D.__ctx=ctx;return D;}
function loadDF(path){const p=enginePath(path);if(process.env.DEBUG_ENGINE)console.error('ENGINE='+p);return loadSrc(fs.readFileSync(p,'utf8'));}
function mkrng(seed){let a=seed>>>0;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.int=n=>Math.floor(f()*n);f.pick=a=>a[Math.floor(f()*a.length)];return f;}
module.exports={loadDF,loadSrc,mkrng,enginePath,DEFAULT};
