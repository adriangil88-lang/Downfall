process.env.ENGINE='/home/claude/work/audit65/engine_dbg.js';
globalThis.__SUPLOG=f=>{console.log('SUPLOG',JSON.stringify(f).slice(0,600));};
process.env.K0='10';process.env.DBG='';
process.argv[2]='1';process.argv[3]='65100';
require('./aph65.js');
