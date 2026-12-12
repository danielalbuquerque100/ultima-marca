import { newGame } from "../src/sim/game.js"; import * as E from "../src/sim/economia.js"; import * as R from "../src/sim/refugio.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(4); g.estoque={madeira:200,pedra:200,comida:100,ferro:0,ouro:200};
ok(E.festa(g,5,()=>{})!==null,"sem taverna não dá festa");
const f=R.forte(g); const r=R.construir(g,"taverna",Math.floor(f.x)+4,Math.floor(f.y)+5); ok(r.ok,"constrói taverna ("+(r.motivo||"")+")");
g.moral=50; ok(E.festa(g,5,()=>{})===null && g.moral===65,"festa dá +15 de moral");
ok(E.festa(g,6,()=>{})!==null,"não dá outra festa no dia seguinte");
ok(E.festa(g,10,()=>{})===null,"dá de novo depois de 5 dias");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de taverna passaram"); process.exit(falhas?1:0);
