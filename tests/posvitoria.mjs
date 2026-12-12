import { newGame, step } from "../src/sim/game.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(31); g.semCrit=true; g.king.hp=g.king.hpMax=1e9; g.soldados=[]; g.proxRaid=1e9;
g.t=(20-1)*240+(18.5/24)*240; g.ents=[]; for(let i=0;i<5;i++) step(g,{mx:0,my:0},0.1);
ok(!g.ents.some(e=>e.tipo==="arauto"),"antes da vitória não há Arauto");
g.vitoriaVista=true; g.proxArauto=0; g.ents=[]; for(let i=0;i<5;i++) step(g,{mx:0,my:0},0.1);
ok(g.ents.some(e=>e.tipo==="arauto"),"depois da vitória o Arauto da Névoa chega");
const n=g.ents.length; for(let i=0;i<5;i++) step(g,{mx:0,my:0},0.1); ok(g.araN===1,"só um Arauto por vez (a cada 6 dias)");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes pós-vitória passaram"); process.exit(falhas?1:0);
