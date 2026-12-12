import { newGame, step } from "../src/sim/game.js"; import * as Es from "../src/sim/escudeiro.js"; import * as R from "../src/sim/refugio.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(1337,{magro:true}); g.semBarao=true; g.ents=[]; g.estoque.madeira=50;
const f=R.forte(g); const r=R.construir(g,"palicada",Math.floor(f.x)+3,Math.floor(f.y)+5); g.estoque.madeira=50;
const b=g.constr.find(x=>x.tipo==="palicada"); b.hp=10; g.escudeiro.x=b.x+1; g.escudeiro.y=b.y+2; Es.dar(g,"guardar");
for(let i=0;i<300;i++) step(g,{mx:0,my:0},0.1);
ok(b.hp>10,"escudeiro de guarda conserta a paliçada ferida (hp "+Math.round(b.hp)+")");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de reparo passaram"); process.exit(falhas?1:0);
