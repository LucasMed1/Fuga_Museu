// ---------- Mapa (linha, coluna). # = parede ----------
const MAP=[
"###############",
"#.............#",
"#.###.###.###.#",
"#.#....#....#.#",
"#.#.##...##.#.#",
"#....#.R.#....#",
"#.#.##...##.#.#",
"#.#....#....#.#",
"#P###.###.###.#",
"#............E#",
"###############"];
const H=MAP.length,W=MAP[0].length,T=44;
const START=[8,1],RELIC=[5,7],EXIT=[9,13];
// Circuito de patrulha pelo corredor externo, passando pela linha da saída.
const PATROL=[];
for(let c=13;c>=1;c--)PATROL.push([1,c]);
for(let r=2;r<=9;r++)PATROL.push([r,1]);
for(let c=2;c<=13;c++)PATROL.push([9,c]);
for(let r=8;r>=2;r--)PATROL.push([r,13]);
// Circuito interno ao redor das galerias centrais.
const INNER_PATROL=[[4,6],[4,7],[4,8],[5,8],[6,8],[6,7],[6,6],[5,6]];
const GUARD_PATROLS=[PATROL,INNER_PATROL];
const D=[[-1,0],[1,0],[0,-1],[0,1]],FF='Newsreader,Georgia,serif';
const $=id=>document.getElementById(id),cv=$('cv'),x=cv.getContext('2d');
cv.width=W*T*2;cv.height=H*T*2;x.scale(2,2);x.textAlign='center';x.textBaseline='middle';
const wall=(r,c)=>r<0||r>=H||c<0||c>=W||MAP[r][c]=='#',eq=(a,b)=>a[0]==b[0]&&a[1]==b[1];
let S;

// A*: encontra uma rota curta pelas casas livres do mapa.
function astar(start,target){
 const key=(p)=>p[0]*W+p[1],h=(p)=>Math.abs(p[0]-target[0])+Math.abs(p[1]-target[1]);
 const open=[{p:start,g:0,f:h(start),prev:null}],best=new Map([[key(start),0]]),closed=new Set();
 while(open.length){
  open.sort((a,b)=>a.f-b.f);const n=open.shift(),k=key(n.p);
  if(closed.has(k))continue;closed.add(k);
  if(eq(n.p,target)){const path=[];for(let q=n;q;q=q.prev)path.unshift(q.p);return path}
  for(const [dr,dc] of D){const p=[n.p[0]+dr,n.p[1]+dc],pk=key(p),g=n.g+1;
   if(wall(...p)||closed.has(pk)||g>=(best.get(pk)??Infinity))continue;
   best.set(pk,g);open.push({p,g,f:g+h(p),prev:n});
  }
 }
 return [start];
}

function seesPlayer(from,to){
 if(eq(from,to))return true;
 if(from[0]===to[0]){const dc=Math.sign(to[1]-from[1]);for(let c=from[1]+dc;c!==to[1];c+=dc)if(wall(from[0],c))return false;return true}
 if(from[1]===to[1]){const dr=Math.sign(to[0]-from[0]);for(let r=from[0]+dr;r!==to[0];r+=dr)if(wall(r,from[1]))return false;return true}
 return false;
}

function moveGuard(g){
 if(seesPlayer(g.p,S.p)){g.state='perseguindo';g.lastSeen=[...S.p]}
 else if(g.state==='perseguindo')g.state='investigando';
 else if(g.state==='investigando'&&eq(g.p,g.lastSeen)){g.state='patrulhando';g.lastSeen=null}

 if(g.state==='patrulhando'){
  const next=(g.patrolIndex+1)%g.route.length;
  if(eq(g.p,g.route[next]))g.patrolIndex=next;
  const path=astar(g.p,g.route[(g.patrolIndex+1)%g.route.length]);
  if(path.length>1)g.p=[...path[1]];
 }else{
  const target=g.state==='perseguindo'?S.p:g.lastSeen,path=astar(g.p,target);
  if(path.length>1)g.p=[...path[1]];
 }
 if(eq(g.p,S.p))S.over=-1;
}

// ---------- Turnos ----------
function step(){
 if(S.over)return;
 S.turn++;
 if(S.guards.some(g=>eq(S.p,g.p))){S.over=-1;return draw()}
 if(eq(S.p,EXIT)){if(S.has){S.over=1;return draw()}S.msg='A saída só abre com a relíquia.'}
 for(const g of S.guards){moveGuard(g);if(S.over)return draw()}
 draw();
}
function go(m){
 if(S.over)return;
 const r=S.p[0]+D[m][0],c=S.p[1]+D[m][1];
 if(r<0||r>=H||c<0||c>=W||wall(r,c))return;
 S.msg='';S.p=[r,c];
 if(!S.has&&eq(S.p,RELIC)){S.has=true;S.msg='Relíquia roubada! Corra para a saída 🚪.'}
 step();
}
function act(k){if(k=='r')init();else{S.msg='';step()}}
function init(){
 S={p:[...START],guards:GUARD_PATROLS.map(route=>({p:[...route[0]],route,state:'patrulhando',patrolIndex:0,lastSeen:null})),has:false,turn:0,over:0,msg:''};
 draw();
}

// ---------- Desenho ----------
const cell=(r,c,f)=>{x.fillStyle=f;x.fillRect(c*T,r*T,T,T)};
const em=(ch,r,c,s=30,dx=0,dy=0)=>{x.font=s+'px serif';x.fillText(ch,c*T+T/2+dx,r*T+T/2+dy)};
function draw(){
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){
  if(wall(r,c)){cell(r,c,'#2b2940');x.fillStyle='#383554';x.fillRect(c*T+3,r*T+3,T-6,T-6)}
  else cell(r,c,(r+c)%2?'#cdd3da':'#c4cbd3');
 }
 cell(EXIT[0],EXIT[1],'#a9d8bd');

 em('🚪',EXIT[0],EXIT[1]);
 if(!S.has)em('🏺',RELIC[0],RELIC[1]);
 for(const g of S.guards)em('💂',g.p[0],g.p[1]);
 em('🦹',S.p[0],S.p[1]);
 if(S.has)em('🏺',S.p[0],S.p[1],16,13,-13);
 if(S.over){
  const w=W*T,h=H*T;x.fillStyle='rgba(8,8,16,.68)';x.fillRect(0,0,w,h);
  x.fillStyle='#fff';x.font='600 44px '+FF;x.fillText(S.over>0?'🏆 Você escapou!':'🚨 O guarda pegou você!',w/2,h/2-16);
  x.font='22px '+FF;x.fillText('Turnos: '+S.turn+'. Pressione R para jogar de novo.',w/2,h/2+32);
 }
 const stateName={patrulhando:'Patrulha',perseguindo:'Perseguição',investigando:'Investigação'};
 $('hud').innerHTML=`Turno <b>${S.turn}</b><br>Guarda externo: <b>${stateName[S.guards[0].state]}</b><br>Guarda interno: <b>${stateName[S.guards[1].state]}</b><br>Relíquia: <b>${S.has?'na mochila':'ainda no museu'}</b><br>${S.msg||(S.has?'Leve a relíquia até a saída 🚪.':'Passe por cima da relíquia 🏺 para pegá-la.')}<small>Setas ou WASD movem o supervilão 🦹. Cada guarda 💂 anda uma casa por turno. <kbd>Espaço</kbd> espera um turno. <kbd>R</kbd> reinicia.</small>`;
}

addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase(),m={arrowup:0,w:0,arrowdown:1,s:1,arrowleft:2,a:2,arrowright:3,d:3}[k];
 if(m!==undefined){e.preventDefault();go(m)}
 else if(k==' '||k=='r'){e.preventDefault();act(k)}
});
document.querySelector('.pad').onclick=e=>{const b=e.target.closest('button');if(b){b.hasAttribute('data-m')?go(Number(b.dataset.m)):act(b.dataset.k);b.blur()}};
init();
