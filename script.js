if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x,y,w,h,r) {
    const rad = Array.isArray(r) ? r[0] : (r||0);
    this.moveTo(x+rad,y);
    this.lineTo(x+w-rad,y); this.quadraticCurveTo(x+w,y,x+w,y+rad);
    this.lineTo(x+w,y+h-rad); this.quadraticCurveTo(x+w,y+h,x+w-rad,y+h);
    this.lineTo(x+rad,y+h); this.quadraticCurveTo(x,y+h,x,y+h-rad);
    this.lineTo(x,y+rad); this.quadraticCurveTo(x,y,x+rad,y);
    return this;
  };
}

const canvas = document.getElementById('c');
const ctx    = canvas.getContext('2d');
const COLS=20, ROWS=20, CELL=canvas.width/COLS; // 30px

// ── State ─────────────────────────────────────────────────────────────────────
let phase='start'; // start | play | pause | dead
let snake, dir, nextDir, food, bonus;
let score, level, speed;
let best = parseInt(localStorage.getItem("snakeBest")) || 0;
let difficulty = "medium";
let particles=[];
let flashAlpha=0, foodPulse=0;
let bonusLife=0, bonusMaxLife=0, bonusCountdown=0;
let moveAccum=0, prev=0;

function ri(n){ return Math.floor(Math.random()*n); }

function reset() {
  snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
  dir = {x:1,y:0};
  nextDir = {x:1,y:0};
  score = 0;
  level = 1;

  if(difficulty === "easy") speed = 200;
  else if(difficulty === "hard") speed = 90;
  else speed = 155;

  particles = [];
  flashAlpha = 0;
  bonus = null;
  bonusCountdown = ri(6)+5;
  moveAccum = 0;

  placeFood();
  hud();
}

function placeFood() {
  let p;
  do { p={x:ri(COLS),y:ri(ROWS)}; }
  while(snake.some(s=>s.x===p.x&&s.y===p.y));
  food=p;
}

function placeBonus() {
  let p;
  do { p={x:ri(COLS),y:ri(ROWS)}; }
  while(snake.some(s=>s.x===p.x&&s.y===p.y)||(food.x===p.x&&food.y===p.y));
  bonusMaxLife=bonusLife=6800;
  bonus=p;
}

function hud() {
  document.getElementById('scoreEl').textContent=score;
  document.getElementById('levelEl').textContent=level;
  document.getElementById('bestEl').textContent=best;
}

// ── Particles ─────────────────────────────────────────────────────────────────
function burst(gx,gy,color,n=12) {
  const cx=gx*CELL+CELL/2, cy=gy*CELL+CELL/2;
  for(let i=0;i<n;i++){
    const a=Math.PI*2*i/n+Math.random()*.7;
    const sp=1.8+Math.random()*3.5;
    particles.push({
      x:cx, y:cy, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
      life:1, decay:.022+Math.random()*.022,
      size:1.8+Math.random()*2.5, color
    });
  }
}

function tickParticles(dt) {
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];
    p.x+=p.vx*(dt/16); p.y+=p.vy*(dt/16);
    p.vy+=0.09*(dt/16);
    p.life-=p.decay*(dt/16);
    if(p.life<=0) particles.splice(i,1);
  }
}

// ── Game Logic ────────────────────────────────────────────────────────────────
function tick() {
  dir={...nextDir};
  const h={x:snake[0].x+dir.x, y:snake[0].y+dir.y};

  // Wall
  if(h.x<0||h.x>=COLS||h.y<0||h.y>=ROWS){ die(); return; }
  // Self
  if(snake.some(s=>s.x===h.x&&s.y===h.y)){ die(); return; }

  snake.unshift(h);
  let grew=false;

  if(h.x===food.x&&h.y===food.y){
    score+=10*level; grew=true;
    burst(food.x,food.y,'#ff2255',14);
    sfx('eat'); placeFood();
    bonusCountdown--;
    if(bonusCountdown<=0&&!bonus){ placeBonus(); bonusCountdown=ri(6)+4; }
    lvlCheck(); hud();
  }
  if(bonus&&h.x===bonus.x&&h.y===bonus.y){
    score+=50*level; grew=true;
    burst(bonus.x,bonus.y,'#ffd700',22);
    sfx('bonus'); bonus=null;
    lvlCheck(); hud();
  }

  if(!grew) snake.pop();
}

function die(){
  flashAlpha=1; 
  sfx('die');

  if(score > best){
    best = score;
    localStorage.setItem("snakeBest", best);
  }

  hud(); 
  phase='dead';
}

function lvlCheck(){
  const nl=Math.floor(score/150)+1;
  if(nl>level){
    level=nl; speed=Math.max(50,155-(level-1)*18);
    burst(snake[0].x,snake[0].y,'#00ff96',8);
  }
}

// ── Sound ─────────────────────────────────────────────────────────────────────
let ac;
function sfx(type){
  try{
    if(!ac) ac=new(window.AudioContext||window.webkitAudioContext)();
    const o=ac.createOscillator(), g=ac.createGain();
    o.connect(g); g.connect(ac.destination);
    const t=ac.currentTime;
    if(type==='eat'){
      o.type='square';
      o.frequency.setValueAtTime(440,t);
      o.frequency.exponentialRampToValueAtTime(880,t+.09);
      g.gain.setValueAtTime(.07,t);
      g.gain.exponentialRampToValueAtTime(.001,t+.13);
      o.start(); o.stop(t+.13);
    } else if(type==='bonus'){
      o.type='sine';
      o.frequency.setValueAtTime(660,t);
      o.frequency.exponentialRampToValueAtTime(1320,t+.28);
      g.gain.setValueAtTime(.11,t);
      g.gain.exponentialRampToValueAtTime(.001,t+.38);
      o.start(); o.stop(t+.38);
    } else if(type==='die'){
      o.type='sawtooth';
      o.frequency.setValueAtTime(260,t);
      o.frequency.exponentialRampToValueAtTime(38,t+.55);
      g.gain.setValueAtTime(.14,t);
      g.gain.exponentialRampToValueAtTime(.001,t+.65);
      o.start(); o.stop(t+.65);
    }
  }catch(e){}
}

// ── Render ────────────────────────────────────────────────────────────────────
function drawBg(){
  ctx.fillStyle='#060612';
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // Grid
  ctx.save();
  ctx.strokeStyle='rgba(0,255,150,.042)';
  ctx.lineWidth=.5;
  for(let c=0;c<=COLS;c++){
    ctx.beginPath(); ctx.moveTo(c*CELL,0); ctx.lineTo(c*CELL,canvas.height); ctx.stroke();
  }
  for(let r=0;r<=ROWS;r++){
    ctx.beginPath(); ctx.moveTo(0,r*CELL); ctx.lineTo(canvas.width,r*CELL); ctx.stroke();
  }
  ctx.restore();

  // Vignette
  const vg=ctx.createRadialGradient(300,300,80,300,300,420);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(0,0,15,.55)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,canvas.width,canvas.height);

  // Death flash
  if(flashAlpha>0){
    ctx.fillStyle=`rgba(255,35,35,${flashAlpha*.38})`;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }
}

function drawSnake(){
  const n=snake.length;
  for(let i=n-1;i>=0;i--){
    const seg=snake[i];
    const t=1-i/n;
    const x=seg.x*CELL, y=seg.y*CELL, p=2.5;
    const g=Math.floor(185+70*t), b=Math.floor(190-85*t);
    ctx.save();
    if(i<7){ ctx.shadowBlur=10+10*t; ctx.shadowColor=`rgba(0,255,200,${.45*t})`; }
    ctx.fillStyle=`rgb(0,${g},${b})`;
    ctx.beginPath();
    ctx.roundRect(x+p,y+p,CELL-p*2,CELL-p*2,[5]);
    ctx.fill();
    // Highlight
    const hl=ctx.createLinearGradient(x+p,y+p,x+p,y+CELL-p);
    hl.addColorStop(0,`rgba(255,255,255,${.17*t})`);
    hl.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=hl;
    ctx.beginPath(); ctx.roundRect(x+p,y+p,CELL-p*2,CELL-p*2,[5]); ctx.fill();
    ctx.restore();
  }
  // Eyes on head
  if(!snake.length) return;
  const h=snake[0], hx=h.x*CELL, hy=h.y*CELL;
  let e1,e2;
  if     (dir.x===1) { e1={x:hx+CELL*.72,y:hy+CELL*.28}; e2={x:hx+CELL*.72,y:hy+CELL*.72}; }
  else if(dir.x===-1){ e1={x:hx+CELL*.28,y:hy+CELL*.28}; e2={x:hx+CELL*.28,y:hy+CELL*.72}; }
  else if(dir.y===-1){ e1={x:hx+CELL*.28,y:hy+CELL*.28}; e2={x:hx+CELL*.72,y:hy+CELL*.28}; }
  else               { e1={x:hx+CELL*.28,y:hy+CELL*.72}; e2={x:hx+CELL*.72,y:hy+CELL*.72}; }
  ctx.save();
  ctx.shadowBlur=8; ctx.shadowColor='#fff'; ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.arc(e1.x,e1.y,2.8,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(e2.x,e2.y,2.8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#111'; ctx.shadowBlur=0;
  ctx.beginPath(); ctx.arc(e1.x+dir.x*1.2,e1.y+dir.y*1.2,1.5,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(e2.x+dir.x*1.2,e2.y+dir.y*1.2,1.5,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawFood(){
  const pulse=Math.sin(foodPulse)*.22+.78;
  const x=food.x*CELL+CELL/2, y=food.y*CELL+CELL/2;
  const r=(CELL/2-4)*pulse;
  ctx.save();
  // Outer halo
  const halo=ctx.createRadialGradient(x,y,0,x,y,CELL*.95);
  halo.addColorStop(0,'rgba(255,25,75,.22)');
  halo.addColorStop(1,'rgba(255,0,50,0)');
  ctx.fillStyle=halo;
  ctx.beginPath(); ctx.arc(x,y,CELL*.95,0,Math.PI*2); ctx.fill();
  // Ball
  ctx.shadowBlur=20; ctx.shadowColor='#ff1a55';
  const ball=ctx.createRadialGradient(x-r*.32,y-r*.32,0,x,y,r);
  ball.addColorStop(0,'#ffaaaa');
  ball.addColorStop(.5,'#ff1a55');
  ball.addColorStop(1,'#880022');
  ctx.fillStyle=ball;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  // Shine
  ctx.shadowBlur=0;
  ctx.fillStyle='rgba(255,255,255,.42)';
  ctx.beginPath(); ctx.ellipse(x-r*.32,y-r*.33,r*.28,r*.18,-.55,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawBonus(){
  if(!bonus) return;
  const fade=bonusLife/bonusMaxLife;
  const pulse=Math.sin(foodPulse*2.8)*.15+.85;
  const x=bonus.x*CELL+CELL/2, y=bonus.y*CELL+CELL/2;
  const r=(CELL/2-2)*pulse;
  ctx.save();
  ctx.globalAlpha=Math.min(1,fade*4);
  // Star glow
  ctx.shadowBlur=26; ctx.shadowColor='#ffd700';
  ctx.fillStyle='#ffd700';
  star(x,y,5,r,r*.42); ctx.fill();
  // Inner bright star
  ctx.shadowBlur=8; ctx.fillStyle='#fff9cc';
  star(x,y,5,r*.45,r*.18); ctx.fill();
  // Countdown arc
  ctx.strokeStyle=`rgba(255,215,0,${.38*fade})`;
  ctx.lineWidth=2; ctx.shadowBlur=0;
  ctx.beginPath();
  ctx.arc(x,y,r+7,-Math.PI/2,-Math.PI/2+Math.PI*2*fade);
  ctx.stroke();
  ctx.restore();
}

function star(cx,cy,pts,r1,r2){
  ctx.beginPath();
  for(let i=0;i<pts*2;i++){
    const a=Math.PI*i/pts-Math.PI/2;
    const r=i%2===0?r1:r2;
    i===0 ? ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)
           : ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
  }
  ctx.closePath();
}

function drawParticles(){
  for(const p of particles){
    ctx.save();
    ctx.globalAlpha=p.life;
    ctx.shadowBlur=5; ctx.shadowColor=p.color; ctx.fillStyle=p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size*p.life,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

function drawOverlay(){
  if(phase==='play') return;
  const cx=canvas.width/2, cy=canvas.height/2;
  let title,lines,col;
  if(phase==='start'){
    title='NEON SNAKE';
    lines=['Eat • Grow • Survive','','Press Space or Enter to Play','Arrow Keys / WASD to Steer','','★  Collect bonus stars for +50pts'];
    col='#00ff96';
  } else if(phase==='pause'){
    title='PAUSED';
    lines=['Press Space to Continue'];
    col='#44aaff';
  } else {
    title='GAME OVER';
    lines=[`Score: ${score}`,score>=best&&score>0?'✦  NEW HIGH SCORE  ✦':`Best: ${best}`,'','Press Space or Enter to Retry'];
    col='#ff3366';
  }
  // Panel backdrop
  const ph=Math.max(180,lines.length*24+110);
  ctx.save();
  ctx.fillStyle='rgba(4,4,20,.9)';
  ctx.beginPath(); ctx.roundRect(cx-170,cy-ph/2,340,ph,[12]); ctx.fill();
  ctx.strokeStyle=col; ctx.lineWidth=1.5;
  ctx.shadowBlur=20; ctx.shadowColor=col;
  ctx.beginPath(); ctx.roundRect(cx-170,cy-ph/2,340,ph,[12]); ctx.stroke();
  // Title
  ctx.shadowBlur=22; ctx.shadowColor=col; ctx.fillStyle=col;
  ctx.font='bold 26px "Courier New"'; ctx.textAlign='center';
  ctx.fillText(title,cx,cy-ph/2+42);
  // Divider
  ctx.strokeStyle=`${col}44`; ctx.lineWidth=1; ctx.shadowBlur=0;
  ctx.beginPath(); ctx.moveTo(cx-130,cy-ph/2+56); ctx.lineTo(cx+130,cy-ph/2+56); ctx.stroke();
  // Lines
  ctx.font='12px "Courier New"';
  lines.forEach((ln,i)=>{
    const isStar=ln.startsWith('✦');
    ctx.shadowBlur=isStar?14:4;
    ctx.fillStyle=isStar?'#ffd700':'rgba(210,215,240,.75)';
    ctx.shadowColor=isStar?'#ffd700':col;
    ctx.fillText(ln,cx,cy-ph/2+82+i*24);
  });
  ctx.restore();
}

// ── Main Loop ─────────────────────────────────────────────────────────────────
function frame(ts){
  const dt=Math.min(ts-prev,100); prev=ts;

  foodPulse+=dt*.005;
  if(flashAlpha>0) flashAlpha=Math.max(0,flashAlpha-dt*.0045);

  if(phase==='play'){
    moveAccum+=dt;
    if(bonus){ bonusLife-=dt; if(bonusLife<=0) bonus=null; }
    if(moveAccum>=speed){ moveAccum-=speed; tick(); }
  }

  tickParticles(dt);
  drawBg();
  if(phase!=='start'){ drawFood(); drawBonus(); drawSnake(); }
  drawParticles();
  drawOverlay();

  requestAnimationFrame(frame);
}

// ── Input ─────────────────────────────────────────────────────────────────────
const DK={
  ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},
  w:{x:0,y:-1},s:{x:0,y:1},a:{x:-1,y:0},d:{x:1,y:0},
  W:{x:0,y:-1},S:{x:0,y:1},A:{x:-1,y:0},D:{x:1,y:0},
};

document.addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter'){
    e.preventDefault();
    if(phase==='start'||phase==='dead'){ reset(); phase='play'; }
    else if(phase==='play') phase='pause';
    else if(phase==='pause') phase='play';
    return;
  }
  if(phase!=='play') return;
  const nd=DK[e.key];
  if(!nd) return;
  e.preventDefault();
  if(nd.x===-dir.x&&nd.y===-dir.y) return;
  nextDir=nd;
});

// Touch swipe
let tx0,ty0;
canvas.addEventListener('touchstart',e=>{
  e.preventDefault();
  tx0=e.touches[0].clientX; ty0=e.touches[0].clientY;
  if(phase==='start'||phase==='dead'){ reset(); phase='play'; }
  else if(phase==='pause') phase='play';
},{passive:false});
canvas.addEventListener('touchend',e=>{
  e.preventDefault();
  const dx=e.changedTouches[0].clientX-tx0, dy=e.changedTouches[0].clientY-ty0;
  if(Math.abs(dx)<12&&Math.abs(dy)<12){ if(phase==='play') phase='pause'; return; }
  let nd;
  if(Math.abs(dx)>Math.abs(dy)) nd=dx>0?{x:1,y:0}:{x:-1,y:0};
  else nd=dy>0?{x:0,y:1}:{x:0,y:-1};
  if(phase==='play'&&!(nd.x===-dir.x&&nd.y===-dir.y)) nextDir=nd;
},{passive:false});

// ── Start ─────────────────────────────────────────────────────────────────────
reset();
requestAnimationFrame(ts=>{ prev=ts; frame(ts); });

document.getElementById("difficulty").addEventListener("change", (e) => {
  difficulty = e.target.value;
});