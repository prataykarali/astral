const ELEMENTS = [
 {name:'Air', emoji:'💨', cancels:'Earth', side:'player'},
 {name:'Fire',emoji:'🔥',cancels:'Water',side:'player'},
 {name:'Water',emoji:'💧',cancels:'Fire',side:'player'},
 {name:'Earth',emoji:'🌱',cancels:'Air',side:'player'},
];
const VIRGO_ELEMENT = {name:'Virgo', emoji:'🟣', cancels:'Fire', side:'enemy'};
const gridCols=7,gridRows=6,chargeMax=12,maxLvl=3,barParts=[1,5,9];
const PLAYER_MAXHP=140, VIRGO_MAXHP=70;
let grid=[],selected=null,elCharge={},elLevel={},projectiles=[],enemyTimers={},wizHP=PLAYER_MAXHP,maidenHP=VIRGO_MAXHP,gameActive=false;

const leftSlots = document.querySelector("#player-area .sidebar-slots");
const rightSlots = document.querySelector("#enemy-area .sidebar-slots");
const wizHPbar = document.getElementById("wiz-hp"), wizHPlabel=document.getElementById("wiz-hp-label");
const maidenHPbar=document.getElementById("maiden-hp"), maidenHPlabel=document.getElementById("maiden-hp-label");
const centerGrid = document.getElementById("centerGrid");
const banner=document.getElementById("turn-banner");

function showBanner(txt){
  banner.textContent=txt; banner.hidden=false;
  setTimeout(()=>banner.hidden=true,1250);
}

function createBar(elem){
  let bar=document.createElement("div");
  bar.className="slug-bar "+elem.name;
  bar.dataset.elem=elem.name;
  let ring=document.createElement("div");
  ring.className="charge-ring";
  for(let i=1;i<=3;i++){
    let part=document.createElement("div");
    part.className="charge-segment s"+i;
    ring.appendChild(part);
  }
  let icon=document.createElement("div");
  icon.className="slug-icon-center"; icon.textContent=elem.emoji;
  bar.appendChild(ring); bar.appendChild(icon);
  if(elem.side==="player"){
    bar.onclick=()=>{
      if(!gameActive) return;
      if(elCharge[elem.name]>=barParts[elLevel[elem.name]-1]){
        shootProjectile(elem.name,true,elLevel[elem.name]);
        elCharge[elem.name]=0; elLevel[elem.name]=1; updateBarFill(elem.name);
        showBanner("WIZ shoots "+elem.name+"!");
      }
    }
  }
  return bar;
}
function createVirgoBar(){
  let bar=createBar(VIRGO_ELEMENT); bar.classList.add("virgo-bar"); return bar;
}
function setupBars(){
  leftSlots.innerHTML=""; rightSlots.innerHTML="";
  ELEMENTS.forEach(e=>{
    leftSlots.appendChild(createBar(e)); elCharge[e.name]=0; elLevel[e.name]=1;
  });
  // Virgo bars for symmetry
  for(let i=0;i<4;i++){
    rightSlots.appendChild(createVirgoBar());
    elCharge["Virgo"+i]=0; elLevel["Virgo"+i]=1;
  }
}
function updateBarFill(elName){
  let bar=document.querySelector('.slug-bar.'+(elName.startsWith("Virgo")?"Virgo":elName));
  let charge=elCharge[elName],lvl=elLevel[elName];
  let segs=bar.querySelectorAll(".charge-segment");
  segs[0].classList.toggle("glow",charge>=barParts[0]||lvl>1);
  segs[1].classList.toggle("glow",charge>=barParts[1]||lvl>2);
  segs[2].classList.toggle("glow",charge>=barParts[2]||lvl>2);
  bar.classList.toggle("full",lvl===maxLvl);
}
function updateHPBars(){
  wizHPbar.style.width=(wizHP/PLAYER_MAXHP*100)+"%";
  wizHPlabel.textContent=wizHP+" / "+PLAYER_MAXHP;
  maidenHPbar.style.width=(maidenHP/VIRGO_MAXHP*100)+"%";
  maidenHPlabel.textContent=maidenHP+" / "+VIRGO_MAXHP;
}
function showDamage(isPlayer,amt){
  let dmg=document.createElement("div");
  dmg.className="hp-damage"; dmg.textContent="-"+amt;
  let base=isPlayer?140:60; dmg.style.top=base+"px"; dmg.style.left=(isPlayer?"47vw":"59vw");
  dmg.style.filter="drop-shadow(0 0 7px #b98515)";
  document.body.appendChild(dmg); setTimeout(()=>{if(dmg.parentNode)dmg.parentNode.removeChild(dmg)},700);
}
function initGrid(){
  grid=[]; centerGrid.innerHTML="";
  for(let r=0;r<gridRows;r++){
    grid[r]=[];
    for(let c=0;c<gridCols;c++){
      let e=ELEMENTS[Math.floor(Math.random()*ELEMENTS.length)];
      grid[r][c]=e;
      let t=document.createElement("div");
      t.className="tile "+e.name;t.textContent=e.emoji;
      t.dataset.r=r;t.dataset.c=c;
      t.onclick=()=>tileClick(r,c); centerGrid.appendChild(t);
    }
  }
}
function renderGrid(){
  centerGrid.querySelectorAll(".tile").forEach(tile=>{
    let r=+tile.dataset.r,c=+tile.dataset.c;
    tile.className="tile "+grid[r][c].name;
    tile.textContent=grid[r][c].emoji;
  });
}
function tileClick(r,c){
  if(!gameActive)return;
  if(selected){
    let s=selected;
    if(s[0]===r&&s[1]===c){selected=null;updateSelection();return;}
    swapTiles(s,[r,c]);
    let found=scanAllMatches();
    if(!found){swapTiles(s,[r,c]);}
    selected=null;updateSelection();renderGrid();
    setTimeout(()=>{cascadeBoard();},140);
  }else{
    selected=[r,c];updateSelection();
  }
}
function updateSelection(){
  centerGrid.querySelectorAll(".tile").forEach(tile=>{
    let r=+tile.dataset.r,c=+tile.dataset.c;
    tile.classList.toggle("selected",selected&&selected[0]===r&&selected[1]===c);
  });
}
function swapTiles(a,b){
  [grid[a[0]][a[1]],grid[b[0]][b[1]]] = [grid[b[0]][b[1]],grid[a[0]][a[1]]];
}
function scanAllMatches(){
  let matched = new Set();
  // Vertical and horizontal 3
  for(let r=0;r<gridRows;r++)
    for(let c=0;c<gridCols-2;c++)
      if(grid[r][c].name===grid[r][c+1].name&&grid[r][c].name===grid[r][c+2].name)
        for(let x=0;x<3;x++) matched.add(`${r},${c+x}`);
  for(let c=0;c<gridCols;c++)
    for(let r=0;r<gridRows-2;r++)
      if(grid[r][c].name===grid[r+1][c].name&&grid[r][c].name===grid[r+2][c].name)
        for(let x=0;x<3;x++) matched.add(`${r+x},${c}`);
  // T, L, +
  for(let r=0;r<gridRows-2;r++)
    for(let c=0;c<gridCols-2;c++){
      let n=grid[r][c].name;
      // L └ shape
      if(n===grid[r][c+1].name&&n===grid[r][c+2].name&&n===grid[r+1][c].name&&n===grid[r+2][c].name)
        ["0,0","0,1","0,2","1,0","2,0"].forEach(dxdy=>{let[x,y]=dxdy.split(',').map(Number);matched.add(`${r+x},${c+y}`);});
      // T
      if(n===grid[r][c+1].name&&n===grid[r+1][c].name&&n===grid[r+1][c+1].name&&n===grid[r+2][c+1].name)
        ["0,0","0,1","1,0","1,1","2,1"].forEach(dxdy=>{let[x,y]=dxdy.split(',').map(Number);matched.add(`${r+x},${c+y}`);});
      // +
      if(n===grid[r][c+1].name&&n===grid[r+1][c+1].name&&n===grid[r+2][c+1].name&&n===grid[r+1][c].name)
        ["0,1","1,0","1,1","2,1","1,2"].forEach(dxdy=>{let[x,y]=dxdy.split(',').map(Number);matched.add(`${r+x},${c+y}`);});
    }
  if(matched.size===0)return false;
  matched.forEach(idx=>{
    let [r,c]=idx.split(',').map(Number);
    let el=grid[r][c].name; elCharge[el]++; 
    let fillLevels = barParts.filter(b => elCharge[el] >= b);
    elLevel[el] = fillLevels.length||1;
    updateBarFill(el);
    grid[r][c]=ELEMENTS[Math.floor(Math.random()*ELEMENTS.length)];
  });
  renderGrid();
  return true;
}
function cascadeBoard(){
  let moved=false;
  for(let c=0;c<gridCols;c++){
    for(let r=gridRows-1;r>=0;r--){
      if(!grid[r][c]){
        moved=true;
        let rr=r-1;
        while(rr>=0&&!grid[rr][c])rr--;
        if(rr>=0){
          grid[r][c]=grid[rr][c]; grid[rr][c]=null;
        }else{
          grid[r][c]=ELEMENTS[Math.floor(Math.random()*ELEMENTS.length)];
        }
      }
    }
  }
  renderGrid();
  if(moved) setTimeout(cascadeBoard,110);
}
function shootProjectile(el,fromPlayer,level){
  let wand=document.getElementById(fromPlayer?"wiz-wand":"maiden-wand");
  let targetFace=document.querySelector(fromPlayer?"#virgo-face":"#wiz-face");
  let wandRect=wand.getBoundingClientRect(),tRect=targetFace.getBoundingClientRect();
  let startX=wandRect.left+wandRect.width/2, startY=wandRect.top+wandRect.height/2;
  let endX=tRect.left+tRect.width/2,endY=startY;
  let proj=document.createElement("div");
  proj.className="projectile";
  proj.textContent=fromPlayer?ELEMENTS.find(e=>e.name===el).emoji:VIRGO_ELEMENT.emoji;
  let sz=50+level*19;
  proj.style.fontSize=sz+"px"; proj.style.width=sz+"px"; proj.style.height=sz+"px";
  proj.style.left=startX+"px";proj.style.top=startY+"px";
  document.body.appendChild(proj);
  projectiles.push({
    el:proj,x:startX,y:startY,targetX:endX,targetY:endY,
    speed:160,element:el,fromPlayer,level:level,hit:false
  });
}
function animateProjectiles(ts){
  if(!animateProjectiles.lastTime) animateProjectiles.lastTime=ts;
  let dt=(ts-animateProjectiles.lastTime)/1000; animateProjectiles.lastTime=ts;
  projectiles.forEach(p=>{
    if(p.hit)return;
    let dx=p.targetX-p.x, dy=p.targetY-p.y, dist=Math.sqrt(dx*dx+dy*dy);
    if(dist<p.speed*dt){
      hitTarget(p); p.x=p.targetX;p.y=p.targetY;p.el.style.left=p.x+"px";p.el.style.top=p.y+"px";p.hit=true;
    }
    else{
      let vx=dx/dist*p.speed*dt,vy=dy/dist*p.speed*dt;
      p.x+=vx;p.y+=vy;p.el.style.left=p.x+"px";p.el.style.top=p.y+"px";
    }
  });
  // clash same level, bigger projectile wins, both disappear otherwise
  for(let i=0;i<projectiles.length;i++){
    for(let j=i+1;j<projectiles.length;j++){
      let p1=projectiles[i],p2=projectiles[j];
      if(p1.hit||p2.hit)continue;
      if(p1.fromPlayer!==p2.fromPlayer && p1.level===p2.level){
        let dx=p1.x-p2.x,dy=p1.y-p2.y;
        let dist=Math.sqrt(dx*dx + dy*dy);
        if(dist<42){
          let size1=parseFloat(p1.el.style.fontSize);
          let size2=parseFloat(p2.el.style.fontSize);
          if(size1>size2){
            projectileCancel(p2);
            hitTarget(p1);
          }else if(size2>size1){
            projectileCancel(p1);
            hitTarget(p2);
          }else{
            projectileCancel(p1); projectileCancel(p2);
          }
        }
      }
    }
  }
  projectiles=projectiles.filter(p=>p.el.parentNode);
  if(!gameActive)return;
  requestAnimationFrame(animateProjectiles);
}
function hitTarget(p){
  let face=document.querySelector(p.fromPlayer?"#virgo-face":"#wiz-face");
  face.classList.add("hit-flash");
  let dmg=calcDamage(p.element,p.fromPlayer,p.level);
  if(p.fromPlayer){maidenHP=Math.max(0,maidenHP-dmg);showDamage(false,dmg);}
  else{wizHP=Math.max(0,wizHP-dmg);showDamage(true,dmg);}
  updateHPBars();
  setTimeout(()=>face.classList.remove("hit-flash"),600);
  if(p.el.parentNode)p.el.parentNode.removeChild(p.el);
}
function projectileCancel(p){
  p.el.style.transition='opacity 0.3s ease, transform 0.3s ease';
  p.el.style.opacity=0;
  p.el.style.transform+=' scale(1.7)';
  setTimeout(()=>{if(p.el.parentNode)p.el.parentNode.removeChild(p.el)},320);
  p.hit=true;
}
function calcDamage(elem,fromPlayer,level){
  if(fromPlayer){
    if(elem==='Earth')return 19+6*level;
    if(elem==='Fire'||elem==='Water')return 3*level;
    if(elem==='Air')return 6+3*level;
  }else{
    if(elem==='Virgo')return 13+5*level;
  }return 7+level*2;
}
function enemyAutoFillShoot(ts){
  if(!enemyAutoFillShoot.lastTime)enemyAutoFillShoot.lastTime=ts;
  let dt=ts-enemyAutoFillShoot.lastTime;enemyAutoFillShoot.lastTime=ts;
  if(!gameActive)return;
  for(let i=0;i<4;i++){
    let key="Virgo"+i;
    if(elCharge[key]<barParts[maxLvl-1]){
      elCharge[key]+=dt/3300;
      let fillLevels=barParts.filter(b=>elCharge[key]>=b);
      elLevel[key]=fillLevels.length||1;
      updateBarFill(key);
    }
    if(elCharge[key]>=barParts[elLevel[key]-1]){
      shootProjectile("Virgo",false,elLevel[key]);
      elCharge[key]=0;elLevel[key]=1;updateBarFill(key);
      showBanner("Virgo ruler fires!");
    }
  }
  requestAnimationFrame(enemyAutoFillShoot);
}
function showDamage(isPlayer, dmg){
  let dmgTag=document.createElement("div");
  dmgTag.className="hp-damage";
  dmgTag.textContent="-"+dmg;
  dmgTag.style.color=isPlayer?"#ff3535":"#ff3713";
  dmgTag.style.top=(isPlayer?142:67)+"px";
  dmgTag.style.left=isPlayer?"47vw":"59vw";
  dmgTag.style.filter="drop-shadow(0 0 5px #b98515)";
  document.body.appendChild(dmgTag);
  setTimeout(()=>{if(dmgTag.parentNode)dmgTag.parentNode.removeChild(dmgTag)},800);
}
function updateHPBars(){
  wizHPbar.style.width=(wizHP/PLAYER_MAXHP*100)+"%";
  wizHPlabel.textContent=wizHP+" / "+PLAYER_MAXHP;
  maidenHPbar.style.width=(maidenHP/VIRGO_MAXHP*100)+"%";
  maidenHPlabel.textContent=maidenHP+" / "+VIRGO_MAXHP;
}
function gameStart(){
  selected=null;grid=[];projectiles=[];enemyTimers=[];gameActive=false;
  wizHP=PLAYER_MAXHP;maidenHP=VIRGO_MAXHP;
  elCharge={};elLevel={};
  ELEMENTS.forEach(e=>{elCharge[e.name]=0;elLevel[e.name]=1;});
  for(let i=0;i<4;i++){elCharge["Virgo"+i]=0;elLevel["Virgo"+i]=1;}
  setupBars();initGrid();renderGrid();updateHPBars();
  gameActive=true;
}
document.getElementById("start-btn").onclick=()=>{
  document.getElementById("notes-overlay").style.display='none';
  gameStart();
  requestAnimationFrame(animateProjectiles);
  requestAnimationFrame(enemyAutoFillShoot);
};

setupBars();
initGrid();
renderGrid();
updateHPBars();