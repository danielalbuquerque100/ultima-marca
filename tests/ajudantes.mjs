import { newGame, step, toSave, fromSave } from "../src/sim/game.js"; import * as R from "../src/sim/refugio.js"; import * as Es from "../src/sim/escudeiro.js"; import * as An from "../src/sim/animais.js"; import * as Fe from "../src/sim/ferramentas.js"; import { T } from "../src/sim/world.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const run=(g,s)=>{ for(let i=0;i<s*10;i++) step(g,{mx:0,my:0},0.1); };
let g=newGame(1337,{magro:true}); g.semBarao=true;
ok(g.estoque.madeira===0 && g.estoque.pedra===0,"começo magro: sem madeira nem pedra");
ok(g.escudeiro && g.soldados.length===0,"começa só com o escudeiro");
ok(Fe.fazer(g,"machado")!==null,"não faz machado sem madeira");
g.estoque.madeira=20; ok(Fe.fazer(g,"machado")===null && g.ferram.machado===1 && g.estoque.madeira===12,"faz machado de madeira (8 madeira)");
ok(Fe.fazer(g,"picareta")!==null,"picareta exige pedra");
ok(R.cargaMax(g)===30,"mochila base 30");
g.estoque.ouro=100; const msgs=[]; ok(An.comprarBoi(g,(gg,t)=>msgs.push(t),true)===null && g.animais.length===1,"compra boi em casa");
g.king.x=g.animais[0].x+1; g.king.y=g.animais[0].y; ok(R.cargaMax(g)===60,"boi por perto: mochila 60");
g.king.x+=40; ok(R.cargaMax(g)===30,"boi longe não ajuda");
// escudeiro corta madeira
g=newGame(1337,{magro:true}); g.semBarao=true; g.ents=[]; Es.dar(g,"madeira"); run(g,150);
ok(g.estoque.madeira>=3,"escudeiro cortou madeira sozinho (estoque "+g.estoque.madeira+")");
// paliçada
g.estoque.madeira=80; g.estoque.ferro=4; Es.dar(g,"palicada"); run(g,200);
const pal=g.constr.filter(b=>b.tipo==="palicada"||b.tipo==="portao").length;
ok(pal>=8,"escudeiro levantou paliçada ("+pal+" peças)");
// camponeses seguem
const ald=g.aldeoes.length; ok(ald>0,"há camponeses no jogo ("+ald+")");
for(let i=0;i<30;i++) step(g,{mx:0,my:0},0.1); ok(An.chamarSeguidor(g,()=>{})===null && An.seguidores(g).length===1,"chama camponês");
for(let i=0;i<200;i++){ g.king.x+=0.03; step(g,{mx:0,my:0},0.1);} const sg=An.seguidores(g)[0]; ok(Math.hypot(sg.x-g.king.x,sg.y-g.king.y)<6,"camponês acompanha o rei");
ok(R.cargaMax(g)>=42,"seguidor aumenta a mochila ("+R.cargaMax(g)+")");
// cavalos
import("../src/sim/vida.js").then((Vi)=>{ const c=Vi.cavalo(g); c.tem=true; c.montado=true; g.estoque.ouro=500; ok(Vi.trocaCavalo(g,"carga",()=>{})===null && R.cargaMax(g)>=70,"cavalo de carga aumenta a mochila ("+R.cargaMax(g)+")"); Vi.trocaCavalo(g,"guerra",()=>{}); ok(Vi.velCavalo(g)===2.0 && Vi.danoCavalo(g)===1.3,"cavalo de guerra: mais veloz e +30% dano"); console.log(falhas?`\n${falhas} FALHA(S)`:`\nTodos os testes de ajudantes passaram`); process.exit(falhas?1:0); });
// save
const h=fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(h.escudeiro && h.ferram && Array.isArray(h.animais),"save guarda escudeiro, ferramentas e bois");
// jogo normal (testes antigos) mantém ferramentas liberadas
const n=newGame(5); ok(n.ferram.machado===1 && !n.escudeiro,"modo normal: ferramentas liberadas, sem escudeiro");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de ajudantes passaram"); process.exit(falhas?1:0);
