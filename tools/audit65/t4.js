const {loadDF}=require('./lib');const DF=loadDF();
for(const e of DF.geo.cards.events)console.log(e.id,e.title,'| air',JSON.stringify(e.air_units),'| draws',JSON.stringify(e.action_draws),'|',e.text.replace(/\n/g,' ').slice(0,700));
