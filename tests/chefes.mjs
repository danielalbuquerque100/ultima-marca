import { newGame, step, TIPOS } from "../src/sim/game.js";
let falhas=0; const ok=(c,m)=>{console.log((c?"OK   ":"FALHA")+" "+m); if(!c) falhas++;};
const g=newGame(1337); g.semCrit=true; g.soldados=[]; g.ents=[]; const k=g.king; k.x=g.world.regioes[0].x+2; k.y=g.world.regioes[0].y; k.hp=k.hpMax=99999;
const tp=TIPOS.ulfgar; const e={id:9001,tipo:"ulfgar",x:k.x+4,y:k.y,hp:tp.hp*1.6,hpMax:tp.hp*1.6,dm:1.15,kb:0,kx:0,ky:0,wind:0,cd:0,flash:0,face:0}; g.ents.push(e);
let viuTele=false, dano=0; const hp0=k.hp;
for(let i=0;i<60*14;i++){ step(g,{mx:0,my:0},1/60); if(e.tele) viuTele=true; }
ok(viuTele,"chefe avisa o golpe no chão (telégrafo) antes de bater");
ok(k.hp<hp0,"o golpe machuca quem fica parado");
// esquivando na hora, não toma o golpe do chão
e.hp=e.hpMax*0.6; e.invoc=0; const n0=g.ents.length; for(let i=0;i<10;i++) step(g,{mx:0,my:0},1/60);
ok(e.invoc>=1 && g.ents.length>n0,"chamou reforços ao cair da vida (ents "+g.ents.length+")");
e.hp=e.hpMax*0.4; for(let i=0;i<10;i++) step(g,{mx:0,my:0},1/60);
ok(e.raiva===true,"entra em fúria abaixo de 50%");
console.log(falhas?`\n${falhas} FALHA(S)`:"\nTodos os testes de chefes passaram"); process.exit(falhas?1:0);
