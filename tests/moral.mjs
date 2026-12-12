import { newGame, step } from "../src/sim/game.js"; import * as R from "../src/sim/refugio.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(5); g.semBarao=true; g.ents=[]; g.moral=60; g.estoque.madeira=50;
const f=R.forte(g); R.construir(g,"palicada",Math.floor(f.x)+3,Math.floor(f.y)+5); const b=g.constr.find(x=>x.tipo==="palicada");
R.danificar(g,b,9999); ok(g.moral===57,"base destruída derruba o moral (-3)");
g.ents.push({id:1,tipo:"bandido",x:10,y:10,hp:5,hpMax:5,dm:1,kb:0,kx:0,ky:0,wind:0,cd:9,flash:0,face:0,raid:true}); step(g,{mx:0,my:0},0.1);
g.ents.length=0; step(g,{mx:0,my:0},0.1); ok(g.moral===62,"repelir a invasão levanta o moral (+5)");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de moral passaram"); process.exit(falhas?1:0);
