import { newGame, step, toSave, fromSave } from "../src/sim/game.js"; import * as Hb from "../src/sim/habilidades.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(3); Hb.hab(g); ok(Hb.pontosLivres(g)===0,"nível 1: sem pontos");
g.king.nivel=4; ok(Hb.pontosLivres(g)===3,"nível 4: 3 pontos");
const d0=g.king.dano, h0=g.king.hpMax; ok(Hb.gastar(g,"forca")===null && g.king.dano===d0+3,"força dá +3 de dano"); ok(Hb.gastar(g,"vigor")===null && g.king.hpMax===h0+15,"vigor dá +15 de vida");
Hb.gastar(g,"sorte"); ok(Hb.gastar(g,"lider")==="Sem pontos. Suba de nível para ganhar mais.","sem pontos não gasta");
ok(Math.abs(Hb.bonusSorte(g)-1.12)<1e-9,"sorte +12%");
const h=fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(h.king.hab.forca===1 && Hb.pontosLivres(h)===0,"habilidades sobrevivem ao save");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de habilidades passaram"); process.exit(falhas?1:0);
