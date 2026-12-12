import { newGame, step, TIPOS } from "../src/sim/game.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(21); g.semCrit=true; g.soldados=[]; g.king.hp=g.king.hpMax=1e9; g.cercoN=4; g.proxRaid=1;
// salta para dia 12, 21h
g.t=(12-1)*240+21.2*10; g.t=(12-1)*240+(21/24)*240+1; g.ents=[];
for(let i=0;i<30;i++) step(g,{mx:0,my:0},0.1);
const cap=g.ents.find(e=>e.tipo==="capitao"); ok(!!cap,"o 5º ataque é um Grande Cerco com Capitão");
ok(g.ents.length>=8,"cerco traz mais invasores ("+g.ents.length+")");
ok(TIPOS.capitao.capitao===true,"capitão é tratado como chefe (golpe avisado e fúria)");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de cerco passaram"); process.exit(falhas?1:0);
