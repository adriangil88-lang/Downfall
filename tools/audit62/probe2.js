const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF();let log=[];let n=0;
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:1500,onStep:(g,a)=>{
 const p=g.pending;if(!p)return;if(['attack_menu','combat_cards','combat_confirm','react_offer','apply_hits','combat_fw','retreat','advance','fate_offer','roll_fate','a11_flip','sit_airdrop_roll'].includes(p.type)||/ret|adv|combat/.test(p.type)){log.push(p.type+(p.role?':'+p.role:'')+(p.cardType?':'+p.cardType:'')+' by '+p.faction+' <- '+JSON.stringify(a).slice(0,70));}
}});
console.log(log.slice(0,60).join('\n'));
const s=new Set(log.map(x=>x.split(' ')[0]));console.log([...s]);
