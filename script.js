const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const wrap = document.getElementById('game-wrap');
const scoreEl = document.getElementById('score-val');
const pigEl = document.getElementById('pig-val');
const msgEl = document.getElementById('msg');
const restartBtn = document.getElementById('restart-btn');
const birdsLeftEl = document.getElementById('birds-left');

const W = 680, H = 320;
canvas.width = W; canvas.height = H;
canvas.style.height = H + 'px';

const GND = H - 48;
const SLING_X = 90, SLING_Y = GND - 40;
const GRAVITY = 0.35;
const BIRD_R = 16;
const PIG_R = 18;
const BLOCK_W = 20, BLOCK_H = 60;

let score, birds, activeBird, pigs, blocks, projectiles, dragging, dragX, dragY, gameOver, won;
let animId;

function rand(a,b){ return a + Math.random()*(b-a); }

function initGame(){
  cancelAnimationFrame(animId);
  score = 0; dragging = false; gameOver = false; won = false;
  msgEl.style.display = 'none';
  restartBtn.style.display = 'none';
  scoreEl.textContent = '0';

  birds = ['red','red','yellow','blue','red'];
  activeBird = null;
  projectiles = [];

  pigs = [
    {x:520, y:GND-PIG_R, r:PIG_R, hp:2, alive:true},
    {x:590, y:GND-PIG_R, r:PIG_R, hp:2, alive:true},
    {x:555, y:GND-PIG_R*2-BLOCK_H+PIG_R, r:PIG_R, hp:3, alive:true},
    {x:460, y:GND-PIG_R, r:PIG_R, hp:1, alive:true},
  ];

  blocks = [
    {x:500,y:GND-BLOCK_H,w:BLOCK_W,h:BLOCK_H,hp:3,alive:true},
    {x:570,y:GND-BLOCK_H,w:BLOCK_W,h:BLOCK_H,hp:3,alive:true},
    {x:500,y:GND-BLOCK_H*2,w:90,h:BLOCK_W,hp:2,alive:true},
    {x:440,y:GND-BLOCK_H,w:BLOCK_W,h:BLOCK_H,hp:2,alive:true},
  ];

  spawnNextBird();
  updateHUD();
  birdsLeftEl.innerHTML = '';
  loop();
}

function spawnNextBird(){
  if(birds.length === 0){ activeBird = null; return; }
  const type = birds[0];
  activeBird = {x: SLING_X, y: SLING_Y, vx:0, vy:0, r: BIRD_R, type, launched:false, trail:[]};
}

function updateHUD(){
  scoreEl.textContent = score;
  const alive = pigs.filter(p=>p.alive).length;
  pigEl.textContent = alive;
  birdsLeftEl.innerHTML = '';
  birds.slice(1).forEach(t => {
    const c = document.createElement('canvas');
    c.width=28; c.height=28;
    const cx2 = c.getContext('2d');
    drawBird(cx2, 14, 14, BIRD_R*0.75, t, 0);
    birdsLeftEl.appendChild(c);
  });
}

function getPos(e){
  const rect = canvas.getBoundingClientRect();
  const scl = W / rect.width;
  const src = e.touches ? e.touches[0] : e;
  return { x:(src.clientX - rect.left)*scl, y:(src.clientY - rect.top)*scl };
}

canvas.addEventListener('mousedown', e=>{ if(!activeBird||activeBird.launched||gameOver) return; const p=getPos(e); const dx=p.x-activeBird.x,dy=p.y-activeBird.y; if(dx*dx+dy*dy<(BIRD_R+10)**2){dragging=true; dragX=p.x; dragY=p.y;}});
canvas.addEventListener('mousemove', e=>{ if(!dragging) return; const p=getPos(e); dragX=p.x; dragY=p.y;});
canvas.addEventListener('mouseup', e=>{ if(!dragging) return; dragging=false; launch(); });
canvas.addEventListener('touchstart', e=>{e.preventDefault(); if(!activeBird||activeBird.launched||gameOver) return; const p=getPos(e); const dx=p.x-activeBird.x,dy=p.y-activeBird.y; if(dx*dx+dy*dy<(BIRD_R+20)**2){dragging=true; dragX=p.x; dragY=p.y;}},{passive:false});
canvas.addEventListener('touchmove', e=>{e.preventDefault(); if(!dragging) return; const p=getPos(e); dragX=p.x; dragY=p.y;},{passive:false});
canvas.addEventListener('touchend', e=>{e.preventDefault(); if(!dragging) return; dragging=false; launch();},{passive:false});

function clampDrag(){
  const maxR = 55;
  let dx = dragX - SLING_X, dy = dragY - SLING_Y;
  const dist = Math.sqrt(dx*dx+dy*dy);
  if(dist > maxR){ dx=dx/dist*maxR; dy=dy/dist*maxR; }
  return {x: SLING_X+dx, y: SLING_Y+dy};
}

function launch(){
  if(!activeBird||activeBird.launched) return;
  const cd = clampDrag();
  const power = 0.22;
  activeBird.vx = (SLING_X - cd.x) * power;
  activeBird.vy = (SLING_Y - cd.y) * power;
  activeBird.launched = true;
  const bird = activeBird;
  birds.shift();
  projectiles.push(bird);
  setTimeout(()=>{ spawnNextBird(); updateHUD(); }, 1200);
}

function drawBird(cx2, x, y, r, type, angle){
  cx2.save();
  cx2.translate(x, y);
  cx2.rotate(angle);
  if(type==='red'){
    cx2.beginPath(); cx2.arc(0,0,r,0,Math.PI*2); cx2.fillStyle='#e53030'; cx2.fill();
    cx2.beginPath(); cx2.arc(0,0,r,0,Math.PI*2); cx2.strokeStyle='#991515'; cx2.lineWidth=1.5; cx2.stroke();
    cx2.fillStyle='#fff'; cx2.beginPath(); cx2.ellipse(-r*0.3,-r*0.25,r*0.22,r*0.18,0,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#fff'; cx2.beginPath(); cx2.ellipse(r*0.15,-r*0.2,r*0.18,r*0.15,0,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(-r*0.28,-r*0.22,r*0.09,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(r*0.17,-r*0.17,r*0.09,0,Math.PI*2); cx2.fill();
    cx2.strokeStyle='#c8a000'; cx2.lineWidth=2; cx2.beginPath(); cx2.moveTo(-r*0.15,r*0.05); cx2.lineTo(0,r*0.2); cx2.lineTo(r*0.15,r*0.05); cx2.stroke();
    cx2.fillStyle='#e8b800'; cx2.beginPath(); cx2.moveTo(-r*0.4,r*0.05); cx2.lineTo(-r*0.15,r*0.05); cx2.lineTo(-r*0.25,r*0.25); cx2.closePath(); cx2.fill();
    ctx.fillStyle='#e53030'; cx2.beginPath(); cx2.moveTo(-r*0.2,-r); cx2.lineTo(0,-r*0.6); cx2.lineTo(r*0.15,-r*0.95); cx2.closePath(); cx2.fill();
  } else if(type==='yellow'){
    cx2.beginPath();
    cx2.moveTo(0,-r*1.1); cx2.lineTo(r*0.95,r*0.4); cx2.lineTo(0,r*0.25); cx2.lineTo(-r*0.95,r*0.4); cx2.closePath();
    cx2.fillStyle='#f5c800'; cx2.fill(); cx2.strokeStyle='#b08800'; cx2.lineWidth=1.5; cx2.stroke();
    cx2.fillStyle='#fff'; cx2.beginPath(); cx2.ellipse(-r*0.2,-r*0.2,r*0.2,r*0.15,0,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#fff'; cx2.beginPath(); cx2.ellipse(r*0.2,-r*0.15,r*0.16,r*0.13,0,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(-r*0.19,-r*0.18,r*0.08,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(r*0.2,-r*0.13,r*0.07,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#e8a000'; cx2.beginPath(); cx2.moveTo(-r*0.15,r*0.1); cx2.lineTo(0,r*0.3); cx2.lineTo(r*0.15,r*0.1); cx2.closePath(); cx2.fill();
  } else {
    cx2.beginPath(); cx2.arc(0,0,r,0,Math.PI*2); cx2.fillStyle='#4090e0'; cx2.fill();
    cx2.strokeStyle='#2060c0'; cx2.lineWidth=1.5; cx2.stroke();
    cx2.fillStyle='#fff'; cx2.beginPath(); cx2.arc(-r*0.25,-r*0.2,r*0.18,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(-r*0.24,-r*0.19,r*0.09,0,Math.PI*2); cx2.fill();
    cx2.fillStyle='#e8b800'; cx2.beginPath(); cx2.moveTo(-r*0.2,r*0.05); cx2.lineTo(0,r*0.2); cx2.lineTo(r*0.2,r*0.05); cx2.closePath(); cx2.fill();
  }
  cx2.restore();
}

function drawPig(cx2, x, y, r, hp){
  cx2.save(); cx2.translate(x,y);
  cx2.beginPath(); cx2.arc(0,0,r,0,Math.PI*2); cx2.fillStyle='#5cb85c'; cx2.fill();
  cx2.strokeStyle='#3a7f3a'; cx2.lineWidth=1.5; cx2.stroke();
  if(hp<2){ cx2.strokeStyle='#c00'; cx2.lineWidth=1; cx2.beginPath(); cx2.moveTo(-r*0.5,-r*0.1); cx2.lineTo(r*0.5,r*0.1); cx2.stroke();}
  cx2.fillStyle='#7dd87d'; cx2.beginPath(); cx2.arc(-r*0.25,-r*0.2,r*0.22,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#3a7f3a'; cx2.beginPath(); cx2.arc(-r*0.25,-r*0.2,r*0.12,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#3a7f3a'; cx2.beginPath(); cx2.arc(r*0.25,-r*0.2,r*0.12,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#7dd87d'; cx2.beginPath(); cx2.arc(r*0.25,-r*0.2,r*0.22,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#3a7f3a'; cx2.beginPath(); cx2.arc(r*0.25,-r*0.2,r*0.12,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#fff'; cx2.beginPath(); cx2.arc(-r*0.28,-r*0.22,r*0.14,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#fff'; cx2.beginPath(); cx2.arc(r*0.28,-r*0.22,r*0.14,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(-r*0.27,-r*0.21,r*0.07,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#111'; cx2.beginPath(); cx2.arc(r*0.28,-r*0.21,r*0.07,0,Math.PI*2); cx2.fill();
  cx2.fillStyle='#5cb85c'; cx2.strokeStyle='#3a7f3a'; cx2.lineWidth=1;
  cx2.beginPath(); cx2.ellipse(0,r*0.1,r*0.28,r*0.2,0,0,Math.PI*2); cx2.fill(); cx2.stroke();
  cx2.fillStyle='#3a7f3a'; cx2.beginPath(); cx2.arc(-r*0.1,r*0.1,r*0.06,0,Math.PI*2); cx2.fill();
  cx2.beginPath(); cx2.arc(r*0.1,r*0.1,r*0.06,0,Math.PI*2); cx2.fill();
  cx2.restore();
}

function drawBlock(cx2, b){
  const grad = ctx.createLinearGradient(b.x, b.y, b.x+b.w, b.y+b.h);
  grad.addColorStop(0,'#d2a679'); grad.addColorStop(1,'#a8784a');
  cx2.fillStyle = grad;
  cx2.fillRect(b.x, b.y, b.w, b.h);
  cx2.strokeStyle = '#7a5230'; cx2.lineWidth = 1.5;
  cx2.strokeRect(b.x, b.y, b.w, b.h);
  if(b.hp<3){
    cx2.strokeStyle='rgba(0,0,0,0.4)'; cx2.lineWidth=1;
    cx2.beginPath(); cx2.moveTo(b.x+4,b.y+8); cx2.lineTo(b.x+b.w-4,b.y+b.h-8); cx2.stroke();
    cx2.beginPath(); cx2.moveTo(b.x+b.w-4,b.y+8); cx2.lineTo(b.x+4,b.y+b.h-8); cx2.stroke();
  }
}

function drawSling(){
  ctx.strokeStyle='#7a4a20'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(SLING_X, GND); ctx.lineTo(SLING_X-8, SLING_Y-15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SLING_X, GND); ctx.lineTo(SLING_X+8, SLING_Y-15); ctx.stroke();
  ctx.lineWidth=2; ctx.strokeStyle='#5a3010';
  ctx.beginPath(); ctx.moveTo(SLING_X-8, SLING_Y-15); ctx.lineTo(SLING_X+8, SLING_Y-15); ctx.stroke();
}

function drawGround(){
  ctx.fillStyle='#5a9e3a';
  ctx.fillRect(0, GND, W, H-GND);
  ctx.strokeStyle='#3a7f1a'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0, GND); ctx.lineTo(W, GND); ctx.stroke();
}

function drawCloud(x,y,s){
  ctx.fillStyle='rgba(255,255,255,0.85)';
  [[-s*0.5,0,s*0.7],[0,-s*0.3,s*0.9],[s*0.5,0,s*0.7],[0,s*0.15,s*0.5]].forEach(([dx,dy,r])=>{
    ctx.beginPath(); ctx.arc(x+dx,y+dy,r,0,Math.PI*2); ctx.fill();
  });
}

function drawTrajectoryDots(cd){
  const power = 0.22;
  let vx = (SLING_X - cd.x)*power, vy = (SLING_Y - cd.y)*power;
  let px = SLING_X, py = SLING_Y;
  ctx.fillStyle='rgba(255,255,255,0.5)';
  for(let i=0;i<18;i++){
    vx*=0.99; vy+=GRAVITY; px+=vx; py+=vy;
    if(py>GND) break;
    ctx.beginPath(); ctx.arc(px,py,2.5,0,Math.PI*2); ctx.fill();
  }
}

function checkCollisions(){
  for(const proj of projectiles){
    if(!proj.launched) continue;
    for(const pig of pigs){
      if(!pig.alive) continue;
      const dx=proj.x-pig.x, dy=proj.y-pig.y;
      if(dx*dx+dy*dy<(proj.r+pig.r)**2){
        pig.hp -= 2;
        if(pig.hp<=0){ pig.alive=false; score+=500; }
        else { score+=100; }
        proj.vx*=-0.3; proj.vy*=-0.5;
        updateHUD();
      }
    }
    for(const blk of blocks){
      if(!blk.alive) continue;
      if(proj.x>blk.x-proj.r && proj.x<blk.x+blk.w+proj.r && proj.y>blk.y-proj.r && proj.y<blk.y+blk.h+proj.r){
        blk.hp--;
        if(blk.hp<=0) blk.alive=false;
        const fromLeft = Math.abs(proj.x - blk.x);
        const fromRight = Math.abs(proj.x - (blk.x+blk.w));
        if(fromLeft<fromRight) proj.vx = -Math.abs(proj.vx)*0.4;
        else proj.vx = Math.abs(proj.vx)*0.4;
        proj.vy *= -0.4;
        score += 50; updateHUD();
      }
    }
  }
}

function checkEnd(){
  const pigsAlive = pigs.filter(p=>p.alive).length;
  if(pigsAlive===0){
    gameOver=true; won=true;
    score += birds.length * 300;
    msgEl.textContent = '🎉 You Win! Score: ' + score;
    msgEl.style.display='block';
    restartBtn.style.display='block';
    updateHUD();
    return true;
  }
  if(birds.length===0 && !activeBird && projectiles.every(p=>Math.abs(p.vx)<0.2 && Math.abs(p.vy)<0.2)){
    gameOver=true; won=false;
    msgEl.textContent = '😢 Out of birds! Score: ' + score;
    msgEl.style.display='block';
    restartBtn.style.display='block';
    return true;
  }
  return false;
}

function loop(){
  ctx.clearRect(0,0,W,H);

  drawCloud(120,55,35); drawCloud(310,40,42); drawCloud(530,65,30);
  drawGround();
  drawSling();

  const cd = dragging ? clampDrag() : {x: SLING_X, y: SLING_Y};

  if(activeBird && !activeBird.launched){
    if(dragging){
      ctx.strokeStyle='#8b4513'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(SLING_X-8,SLING_Y-15); ctx.lineTo(cd.x,cd.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(SLING_X+8,SLING_Y-15); ctx.lineTo(cd.x,cd.y); ctx.stroke();
      drawTrajectoryDots(cd);
    } else {
      ctx.strokeStyle='#8b4513'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(SLING_X-8,SLING_Y-15); ctx.lineTo(SLING_X,SLING_Y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(SLING_X+8,SLING_Y-15); ctx.lineTo(SLING_X,SLING_Y); ctx.stroke();
    }
    const bx = dragging ? cd.x : SLING_X;
    const by = dragging ? cd.y : SLING_Y;
    const angle = dragging ? Math.atan2(cd.y-SLING_Y, cd.x-SLING_X)*0.3 : 0;
    drawBird(ctx, bx, by, BIRD_R, activeBird.type, angle);
  } else {
    ctx.strokeStyle='#8b4513'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(SLING_X-8,SLING_Y-15); ctx.lineTo(SLING_X+8,SLING_Y-15); ctx.stroke();
  }

  for(const blk of blocks){ if(blk.alive) drawBlock(ctx, blk); }
  for(const pig of pigs){ if(pig.alive) drawPig(ctx, pig.x, pig.y, pig.r, pig.hp); }

  for(const proj of projectiles){
    if(!proj.launched) continue;
    proj.vx *= 0.995; proj.vy += GRAVITY;
    proj.x += proj.vx; proj.y += proj.vy;
    proj.trail.push({x:proj.x, y:proj.y});
    if(proj.trail.length>12) proj.trail.shift();

    proj.trail.forEach((pt,i)=>{
      ctx.globalAlpha = (i/proj.trail.length)*0.35;
      ctx.beginPath(); ctx.arc(pt.x,pt.y,proj.r*(i/proj.trail.length)*0.6,0,Math.PI*2);
      ctx.fillStyle='#fff'; ctx.fill();
    });
    ctx.globalAlpha=1;

    if(proj.y>GND-proj.r){ proj.y=GND-proj.r; proj.vy*=-0.4; proj.vx*=0.8; if(Math.abs(proj.vy)<1) proj.vy=0; }
    if(proj.x<-50 || proj.x>W+50) { proj.vx=0; proj.vy=0; }
    const angle = Math.atan2(proj.vy, proj.vx)*0.5;
    drawBird(ctx, proj.x, proj.y, proj.r, proj.type, angle);
  }

  checkCollisions();
  if(!gameOver) checkEnd();
  if(!gameOver) animId = requestAnimationFrame(loop);
}

initGame();