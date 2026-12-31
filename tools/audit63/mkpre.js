const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const {CL}=DF;const pre=[];
runGame(DF,{scenario:'Campaign',seed:18101,mode:'normal',maxSteps:2600,twin:false,monitors:[{before(g,a){if(a.t==='decide'&&a.d&&a.d.primary&&a.d.target&&pre.length<400)pre.push({ser:CL.serialize(g),a:JSON.parse(JSON.stringify(a))});}}]});
require('fs').writeFileSync('out/pre63.json',JSON.stringify(pre));console.log(pre.length);
