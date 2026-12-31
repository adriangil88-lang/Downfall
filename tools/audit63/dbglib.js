const fs=require('fs');const {loadSrc,enginePath}=require('./lib');
function loadDbg(){let s=fs.readFileSync(enginePath(),'utf8');
 const rep=(re,b)=>{if(!re.test(s))throw new Error('patrón no encontrado '+re);s=s.replace(re,b);};
 rep(/inSupply:\s*cb,/,'inSupply:globalThis.__INS=cb,');
 rep(/run:\s*xu,\s*decide:\s*mu,\s*cond:\s*Er,\s*Z:\s*I,/,'run:globalThis.__EVRUN=xu,decide:globalThis.__EVDEC=mu,cond:Er,Z:globalThis.__EVOPS=I,');
 return loadSrc(s);}
module.exports={loadDbg};
