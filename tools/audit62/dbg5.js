process.env.N='0';
const fs=require('fs');const src=fs.readFileSync('cardtest.js','utf8').replace("let n=0;","module.exports={run,snaps,CARD,mkrng};let n=0;").replace(/for\(let i=0;i<N;i\+\+\)\{[\s\S]*$/,'');
fs.writeFileSync('/tmp/ct_lib.js',src.replace(/require\('\.\//g,"require('/home/claude/work/audit62/"));
