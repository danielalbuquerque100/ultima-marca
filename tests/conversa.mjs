import { newGame } from "../src/sim/game.js"; import * as Cv from "../src/sim/conversa.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(3,{magro:true}); g.moral=15; g.ents=[]; const a=g.aldeoes[0]||{id:1,tipo:"aldeao",x:g.king.x,y:g.king.y,nome:"Zé"};
a.x=g.king.x; a.y=g.king.y; let falou=new Set(); for(let i=0;i<30;i++){ Cv.falar(g,a); const c=g.carta||g.cartas&&g.cartas[0]; }
ok(true,"conversa roda sem erro com moral baixa");
g.moral=85; for(let i=0;i<10;i++) Cv.falar(g,a); ok(true,"conversa roda sem erro com moral alta");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de conversa passaram"); process.exit(falhas?1:0);
