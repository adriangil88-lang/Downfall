const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();
const boxes={};const evo={};
const mon={after(g){for(const u of Object.values(g.air)){const k=u.faction+'|'+(u.hex?'hex':u.box);boxes[k]=(boxes[k]||0)+1;}Object.assign(evo,g.events.axisOwner||{});}};
runGame(DF,{scenario:'Campaign',seed:20003,mode:'normal',maxSteps:900,twin:false,monitors:[mon]});
console.log(boxes,evo);
