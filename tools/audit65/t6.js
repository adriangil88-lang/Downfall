const {loadDF}=require('./lib');const DF=loadDF();const I=DF.I;
const g=DF.createGame('Campaign',1);
console.log(I.SIZE,JSON.stringify(g.init));
let i=DF.I.makeInit?DF.I.makeInit('Campaign'):null;console.log(JSON.stringify(i));
console.log(I.periodOf(1),I.periodOf(30),I.periodOf(31),I.periodOf(60),I.periodOf(61),I.periodOf(91));
console.log(I.updateWeather.toString().slice(0,1500));
