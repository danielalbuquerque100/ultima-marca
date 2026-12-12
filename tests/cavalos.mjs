import { newGame } from "../src/sim/game.js"; import * as R from "../src/sim/refugio.js"; import * as Vi from "../src/sim/vida.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(5); const c=Vi.cavalo(g); c.tem=true; c.montado=true; g.estoque.ouro=500;
ok(Vi.velCavalo(g)===1.75,"cavalo comum 1.75x");
ok(Vi.trocaCavalo(g,"carga",()=>{})===null && R.cargaMax(g)===70,"cavalo de carga: mochila 70 (30+40)");
ok(Vi.trocaCavalo(g,"guerra",()=>{})===null && Vi.velCavalo(g)===2.0 && Vi.danoCavalo(g)===1.3,"cavalo de guerra: 2x veloz e +30% dano");
ok(g.estoque.ouro===500-120-150,"cobra o ouro das trocas");
c.montado=false; ok(Vi.danoCavalo(g)===1 && R.cargaMax(g)===30,"desmontado não dá bônus");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de cavalos passaram"); process.exit(falhas?1:0);
