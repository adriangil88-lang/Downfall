const {loadDF}=require('./lib');const fs=require('fs');const {makePlayer}=require('./players61');const {runCase}=require('./advlib');
const DF=loadDF();const PL=makePlayer(DF,{seed:7,mode:'normal'});
const pre=[];for(const f of process.argv.slice(2))try{pre.push(...JSON.parse(fs.readFileSync(f)));}catch(e){}
const variants=[[6,6],[5,6],[4,6],[6,3],[1,1],[3,3],[5,5],[2,6],[4,4],[6,1]];
const stat={cases:0,adv:0,dec:0};const diffs=[];
for(const sn of pre)for(const vr of variants.slice(0,+process.env.NV||6)){runCase(DF,DF.CL.deserialize(sn.ser),sn.a,vr,PL,diffs,stat);}
console.log('ADV',JSON.stringify(stat),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
