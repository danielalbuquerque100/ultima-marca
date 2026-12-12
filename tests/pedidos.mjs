import { newGame, step, toSave, fromSave, HKV } from "../src/sim/game.js"; import * as Pe from "../src/sim/pedidos.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(11); g.semBarao=true; g.semCrit=true; const k=g.king;
const v=g.vilas.find(x=>x.estado==="neutra"); v.estado="aliada"; const vi=g.vilas.indexOf(v); k.x=v.x; k.y=v.y;
const of=Pe.ofertasPerto(g); ok(of.length>=1,"vila aliada oferece pedido ("+of.map(o=>o.tipo).join(",")+")");
ok(Pe.aceitar(g,of[0],()=>{})===null && g.pedidos.ativos.length===1,"aceita pedido");
ok(Pe.oferta(g,vi)===null,"o mesmo pedido não é oferecido duas vezes no dia");
const p=g.pedidos.ativos[0]; const ouro0=g.estoque.ouro, xp0=k.xp+k.nivel*1000;
if(p.tipo==="abate"){ for(let i=0;i<p.meta;i++) Pe.aoAbate(g,HKV); }
else if(p.tipo==="bau"){ Pe.aoBau(g,HKV); }
else { g.estoque[p.rec]=p.meta; ok(Pe.entregar(g,p.id,HKV)===null,"entrega do estoque"); }
ok(g.pedidos.ativos.length===0 && g.pedidos.feitos===1,"pedido concluído");
ok(g.estoque.ouro>ouro0,"paga ouro de prêmio");
ok(Pe.oferta(g,vi)===null,"não repete o pedido no mesmo dia depois de cumprir");
for(let i=0;i<3;i++){ const o={vila:0,dia:99+i,tipo:"bau",meta:1,titulo:"x",texto:"y",premio:{ouro:1,xp:1,fama:0}}; Pe.aceitar(g,o,()=>{}); }
ok(Pe.aceitar(g,{vila:0,dia:200,tipo:"bau",meta:1,titulo:"x",texto:"y",premio:{ouro:1,xp:1,fama:0}},()=>{})!==null,"máximo de 3 pedidos ativos");
const h=fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(h.pedidos.ativos.length===3 && h.pedidos.feitos===1,"pedidos sobrevivem ao save");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de pedidos passaram"); process.exit(falhas?1:0);
