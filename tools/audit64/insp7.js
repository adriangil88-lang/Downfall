const fs=require('fs');const pre=JSON.parse(fs.readFileSync('/home/claude/work/audit63/out/pre63.json'));
console.log(pre.length,Object.keys(pre[0]),JSON.stringify(pre[0].a).slice(0,300));
