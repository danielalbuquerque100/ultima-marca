import { newGame, step } from "../src/sim/game.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(9); g.semCrit=true; g.king.hp=g.king.hpMax=1e9; g.soldados=[];
const b=g.baus.find(x=>x.raridade==="epico" && x.id%2===0); ok(!!b,"existe baú épico par (covil)"); b.guarda=true; b.guardaNasceu=false;
g.ents=[]; g.king.x=b.x-3; g.king.y=b.y; step(g,{mx:0,my:0},0.1);
const cap=g.ents.find(e=>e.tipo==="capitao"&&e.covil===b.id); ok(!!cap,"covil tem Capitão guardando o baú");
const abertoAntes=b.aberto; for(let i=0;i<20;i++){ g.king.x=b.x; g.king.y=b.y; step(g,{mx:0,my:0},0.1);} ok(b.aberto===abertoAntes&&!b.aberto,"baú só abre depois de vencer os guardas");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de covil passaram"); process.exit(falhas?1:0);
