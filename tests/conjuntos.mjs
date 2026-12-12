import { newGame } from "../src/sim/game.js"; import * as Lt from "../src/sim/loot.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(2); const h={msg(){},fx(){},som(){}};
const mk=(slot,conj)=>({id:g.loot.prox++,slot,raridade:"epico",nome:"x",afs:[],conj});
g.loot.eq.arma=mk("arma","guardiao"); const b1=Lt.bonus(g).vida;
g.loot.eq.armadura=mk("armadura","guardiao"); const b2=Lt.bonus(g).vida; ok(b2===b1+30,"2 peças do conjunto dão bônus (+30 de vida)");
g.loot.eq.amuleto=mk("amuleto","guardiao"); const b3=Lt.bonus(g); ok(b3.dano===6 && b3.vida>=b2+40,"3 peças dão o bônus maior");
g.loot.eq.amuleto=mk("amuleto","sombra"); ok(Lt.bonus(g).vida===b2,"peças de conjuntos diferentes não somam");
let achou=false; for(let i=0;i<60;i++){ const it=Lt.gerar(g,"lendario"); if(it.conj){ achou=true; break; } } ok(achou,"itens épicos e lendários podem vir de um conjunto");
const lg=Lt.gerar(g,"lendario"); for(let i=0;i<80&&!lg.conj;i++){} let nomeOk=true; for(let i=0;i<80;i++){ const it=Lt.gerar(g,"lendario"); if(it.conj && !/\S+ \S+.*\[/.test(it.nome)) nomeOk=false; } ok(nomeOk,"itens de conjunto têm nome completo");`nconsole.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de conjuntos passaram"); process.exit(falhas?1:0);

