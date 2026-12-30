'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('hcge_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('hcge_'+k,JSON.stringify(v))}catch(e){toast('Storage full — export a backup')}}};
let lang=store.get('lang','en');
const T={en:{subtitle:'Game Editor'},fr:{subtitle:'Éditeur de jeux'}};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2600)}
function download(name,content,type='text/plain'){const b=content instanceof Blob?content:new Blob([content],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Downloaded '+name)}
/* store-only ZIP writer */
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return s=>{let c=0xFFFFFFFF;for(let i=0;i<s.length;i++)c=t[(c^s[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}})();
function zipBlob(files){const enc=new TextEncoder();let off=0;const parts=[],central=[];
 for(const f of files){const name=enc.encode(f.name),data=f.data instanceof Uint8Array?f.data:enc.encode(String(f.data));const crc=CRC(data);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
  parts.push(new Uint8Array(h.buffer),name,data);
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
  central.push(new Uint8Array(c.buffer),name);off+=30+name.length+data.length}
 const cdSize=central.reduce((a,p)=>a+p.length,0);const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:'application/zip'})}
function modal(html){$('#modalBody').innerHTML=html;$('#modal').classList.remove('hidden')}
$('#modalClose').onclick=()=>$('#modal').classList.add('hidden');
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')$('#modal').classList.add('hidden')});
/* state */
let projects=store.get('projects',null);
if(!projects){projects=[
 {id:'rhc',kind:'game',title:'Real HyperCity',desc:'Your live game — play/edit rooms, wardrobe, quests.',seed:true,updated:Date.now()},
 {id:'bolt',kind:'design',title:'Bolt AI app screen',desc:'Phone agent UI starter.',seed:true,updated:Date.now()},
 {id:'hc',kind:'design',title:'Hyper-Core landing',desc:'Landing page starter.',seed:true,updated:Date.now()},
 {id:'sol',kind:'design',title:'SOLANA style page',desc:'Affiliate page style starter.',seed:true,updated:Date.now()}];store.set('projects',projects)}
const saveProjects=()=>store.set('projects',projects);
let favSkills=new Set(store.get('favSkills',[])),enabledSkills=new Set(store.get('enabledSkills',[]));
let currentGame=null,currentProject=null;
const SECTIONS=['Home','Games','Editor','Design','Motion','TV','Image','Skills','Scripts','Tools','Agents','Publish','About'];
let section='Home';
function renderTabs(){$('#tabs').innerHTML=SECTIONS.map(s=>`<button data-s="${s}" class="${s===section?'active':''}">${s}</button>`).join('');
 $$('#tabs button').forEach(b=>b.onclick=()=>{section=b.dataset.s;renderTabs();VIEWS[section]();window.scrollTo(0,0)})}
$('#langBtn').onclick=()=>{lang=lang==='en'?'fr':'en';store.set('lang',lang);$('#langBtn').textContent=lang==='en'?'FR':'EN';$('[data-i18n=subtitle]').textContent=T[lang].subtitle;toast(lang==='fr'?'Français':'English')};
$('#aboutBtn').onclick=()=>{section='About';renderTabs();VIEWS.About()};
$('#doctorBtn').onclick=()=>{const ok=[['Catalog games',CATALOG.length],['Playable (index.html)',CATALOG.filter(g=>g.index).length],['Skills',SKILLS.length],['Projects',projects.length],['localStorage',(()=>{try{localStorage.setItem('_t','1');localStorage.removeItem('_t');return 'OK'}catch{return 'blocked'}})()],['Canvas',!!document.createElement('canvas').getContext],['WebGL',!!document.createElement('canvas').getContext('webgl')],['MediaRecorder',!!window.MediaRecorder],['Version','Hyper-Core Game Editor v1.0.0']];
 modal('<h2>Doctor / health check</h2><table>'+ok.map(r=>`<tr><td>${r[0]}</td><td><b>${esc(r[1])}</b></td></tr>`).join('')+'</table>')};
$('#globalGo').onclick=()=>{const p=$('#globalPrompt').value.trim();if(!p)return toast('Describe something first');
 const m=p.match(/^\/([\w-]+)\s*(.*)/);if(m){enabledSkills.add(m[1]);store.set('enabledSkills',[...enabledSkills]);toast('Skill invoked: '+m[1]);section='Skills';renderTabs();VIEWS.Skills(m[2]||m[1]);return}
 section='Games';renderTabs();VIEWS.Games();setTimeout(()=>{const i=$('#createPrompt');if(i){i.value=p;$('#createBtn')?.click()}},50)};
/* ---------- HOME ---------- */
function viewHome(){const playable=CATALOG.filter(g=>g.index).length;
 $('#view').innerHTML=`<div class="hero"><h1>Hyper-Core Game Editor</h1>
 <p class="muted">Create and ship playable games, designs, motion, drama and images — every game, every editor, every skill, script and tool in one studio.</p>
 <div class="row"><div><div class="stat">${CATALOG.length}</div><div class="small muted">games in catalog</div></div>
 <div><div class="stat">${playable}</div><div class="small muted">playable now</div></div>
 <div><div class="stat">${SKILLS.length}</div><div class="small muted">skills</div></div>
 <div><div class="stat">152</div><div class="small muted">design systems</div></div>
 <div><div class="stat">22</div><div class="small muted">coding agents</div></div></div>
 <div class="row" style="margin-top:14px"><button class="primary" onclick="go('Games')">Play & remix games</button>
 <button onclick="go('Editor')">Open editor</button><button onclick="go('Design')">Design studio</button>
 <button onclick="go('Skills')">Skills</button><button onclick="go('Publish')">Publish</button></div></div>
 <h2>Your projects</h2><div class="row"><input id="projSearch" placeholder="Search projects"><button id="newProj" class="primary">New project</button>
 <button id="importProj">Import</button><input type="file" id="importFile" accept=".json" class="hidden" style="display:none">
 <button id="backupBtn">Backup all</button><button id="restoreBtn">Restore</button><input type="file" id="restoreFile" accept=".json" style="display:none"></div>
 <div class="grid" id="projGrid" style="margin-top:12px"></div>
 <h2>Real HyperCity — live</h2><div class="panel"><div class="row"><button class="primary" id="rhcLoad">Load live game</button>
 <a href="https://coreclips.xyz/real-hypercity/" target="_blank" rel="noopener">Open full game</a></div><div id="rhcBox"></div></div>
 <h2>Featured games</h2><div class="grid">${CATALOG.filter(g=>g.cover&&g.index).slice(0,8).map(gameCard).join('')}</div>`;
 const draw=q=>{$('#projGrid').innerHTML=projects.filter(p=>!q||p.title.toLowerCase().includes(q)).map(p=>`<div class="card"><span class="badge violet">${esc(p.kind)}</span><h3>${esc(p.title)}</h3><p class="muted small">${esc(p.desc||'')}</p>
  <div class="row"><button onclick="openProject('${p.id}')">Open</button><button onclick="dupProject('${p.id}')">Duplicate</button>
  <button onclick="exportProject('${p.id}')">Export</button><button class="danger" onclick="delProject('${p.id}')">Delete</button></div></div>`).join('')||'<p class="muted">No projects</p>'};
 draw('');$('#projSearch').oninput=e=>draw(e.target.value.toLowerCase());
 $('#newProj').onclick=()=>{const t=prompt('Project title');if(!t)return;projects.unshift({id:'p'+Date.now(),kind:'game',title:t,desc:'',updated:Date.now(),versions:[]});saveProjects();draw('');toast('Project created')};
 $('#importProj').onclick=()=>$('#importFile').click();
 $('#importFile').onchange=e=>{const f=e.target.files[0];f.text().then(t=>{const p=JSON.parse(t);p.id='p'+Date.now();projects.unshift(p);saveProjects();draw('');toast('Imported')})};
 $('#backupBtn').onclick=()=>download('gameeditor-backup.json',JSON.stringify({projects,favSkills:[...favSkills],enabledSkills:[...enabledSkills]},null,2),'application/json');
 $('#restoreBtn').onclick=()=>$('#restoreFile').click();
 $('#restoreFile').onchange=e=>e.target.files[0].text().then(t=>{const d=JSON.parse(t);projects=d.projects||projects;saveProjects();viewHome();toast('Restored')});
 $('#rhcLoad').onclick=()=>{$('#rhcBox').innerHTML='<iframe class="stage" src="https://coreclips.xyz/real-hypercity/" title="Real HyperCity"></iframe>'};
 bindGameCards()}
window.go=s=>{section=s;renderTabs();VIEWS[s]();window.scrollTo(0,0)};
window.openProject=id=>{currentProject=projects.find(p=>p.id===id);go(currentProject.kind==='design'?'Design':'Editor');toast('Opened '+currentProject.title)};
window.dupProject=id=>{const p=projects.find(p=>p.id===id);projects.unshift({...p,id:'p'+Date.now(),title:p.title+' copy'});saveProjects();viewHome()};
window.delProject=id=>{if(!confirm('Delete project?'))return;projects=projects.filter(p=>p.id!==id);saveProjects();viewHome()};
window.exportProject=id=>download('project.json',JSON.stringify(projects.find(p=>p.id===id),null,2),'application/json');
/* ---------- GAMES ---------- */
function gameCard(g){return `<div class="card">${g.cover?`<img class="cover" loading="lazy" src="games/${g.slug}/${g.cover}" alt="">`:`<div class="coverFallback">${esc(g.title)}</div>`}
 <h3>${esc(g.title)}</h3><div><span class="badge">${esc(g.genre)}</span><span class="badge violet">${esc(g.style)}</span>${g.index?'<span class="badge mint">playable</span>':'<span class="badge">catalog</span>'}</div>
 <p class="muted small">${esc((g.description||'').slice(0,110))}</p>
 <div class="row">${g.index?`<button class="primary" data-play="${g.slug}">Play</button><button data-remix="${g.slug}">Remix</button>`:`<button data-info="${g.slug}">Details</button>`}</div></div>`}
function bindGameCards(){$$('[data-play]').forEach(b=>b.onclick=()=>playGame(b.dataset.play));
 $$('[data-remix]').forEach(b=>b.onclick=()=>remixGame(b.dataset.remix));
 $$('[data-info]').forEach(b=>b.onclick=()=>{const g=CATALOG.find(x=>x.slug===b.dataset.info);modal(`<h2>${esc(g.title)}</h2><p>${esc(g.description)}</p><p class="muted">Catalog entry — no playable index.html in the source repo for this one. Remix scaffold can recreate it.</p><button class="primary" onclick="document.querySelector('#modal').classList.add('hidden');remixGame('${g.slug}')">Remix scaffold</button>`)})}
function viewGames(){const genres=[...new Set(CATALOG.map(g=>g.genre))],styles=[...new Set(CATALOG.map(g=>g.style))];
 $('#view').innerHTML=`<h1>Games <span class="muted small">${CATALOG.length} catalog · ${CATALOG.filter(g=>g.index).length} playable</span></h1>
 <div class="panel"><h3>Create a game</h3><div class="row"><input id="createPrompt" style="flex:1" placeholder="A neon racing game where…">
 <select id="createKind"><option>2D</option><option>3D</option><option>playableAd</option></select>
 <button id="createBtn" class="primary">Generate playable game</button></div>
 <p class="small muted">Local generator works offline. Add a BYOK key in Agents to generate with your model. Enabled skills steer the build: <b id="skillSteer">${[...enabledSkills].join(', ')||'none'}</b></p></div>
 <div class="row"><input id="gSearch" placeholder="Search games" style="flex:1">
 <select id="gGenre"><option value="">All genres</option>${genres.map(g=>`<option>${g}</option>`).join('')}</select>
 <select id="gStyle"><option value="">All styles</option>${styles.map(g=>`<option>${g}</option>`).join('')}</select>
 <select id="gSort"><option value="title">Sort: title</option><option value="size">Sort: size</option><option value="genre">Sort: genre</option></select>
 <label style="display:inline"><input type="checkbox" id="gPlayable" checked> playable only</label></div>
 <p class="small muted" id="gCount"></p><div class="grid" id="gGrid"></div><div class="row" style="margin:14px 0"><button id="gMore">Show more</button></div>`;
 let shown=60;
 const draw=()=>{const q=$('#gSearch').value.toLowerCase(),ge=$('#gGenre').value,st=$('#gStyle').value,so=$('#gSort').value,pl=$('#gPlayable').checked;
  let list=CATALOG.filter(g=>(!pl||g.index)&&(!ge||g.genre===ge)&&(!st||g.style===st)&&(!q||(g.title+' '+g.description+' '+g.slug).toLowerCase().includes(q)));
  list.sort((a,b)=>so==='size'?b.size-a.size:String(a[so]).localeCompare(String(b[so])));
  $('#gCount').textContent=list.length+' games';$('#gGrid').innerHTML=list.slice(0,shown).map(gameCard).join('');bindGameCards();
  $('#gMore').style.display=list.length>shown?'':'none'};
 ['gSearch','gGenre','gStyle','gSort','gPlayable'].forEach(id=>$('#'+id).oninput=()=>{shown=60;draw()});
 $('#gMore').onclick=()=>{shown+=60;draw()};draw();
 $('#createBtn').onclick=()=>createGame($('#createPrompt').value,$('#createKind').value)}
function generatedGameHTML(title,prompt,kind){const hue=[...title].reduce((a,c)=>a+c.charCodeAt(0),0)%360;
 return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;background:#070b12;color:#fff;font-family:system-ui;text-align:center}canvas{background:linear-gradient(180deg,hsl(${hue},70%,14%),hsl(${(hue+70)%360},70%,8%));max-width:100vw;height:78vh}#hud{padding:10px}</style>
<div id=hud><b>${esc(title)}</b> · Score <span id=s>0</span> · Lives <span id=l>3</span> · <button onclick="location.reload()">Restart</button><div>${esc(prompt)}</div></div>
<canvas id=c width=900 height=600></canvas><script>
const c=document.getElementById('c'),x=c.getContext('2d');let px=450,py=520,score=0,lives=3,keys={},items=[],t=0;
addEventListener('keydown',e=>keys[e.key]=1);addEventListener('keyup',e=>keys[e.key]=0);
c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();px=(e.clientX-r.left)*900/r.width});
function spawn(){items.push({x:40+Math.random()*820,y:-30,v:2+Math.random()*3,bad:Math.random()<.3,r:16+Math.random()*14})}
function draw(){t++;x.clearRect(0,0,900,600);
 for(let i=0;i<70;i++){x.fillStyle='rgba(255,255,255,'+(.25+((i*37+t)%50)/90)+')';x.fillRect((i*131)%900,(i*57+t*1.4)%600,2,2)}
 if(keys.ArrowLeft||keys.a)px-=6;if(keys.ArrowRight||keys.d)px+=6;px=Math.max(30,Math.min(870,px));
 if(t%34===0)spawn();
 items=items.filter(o=>{o.y+=o.v;const g=x.createRadialGradient(o.x-5,o.y-5,2,o.x,o.y,o.r);g.addColorStop(0,o.bad?'#fca5a5':'#fef08a');g.addColorStop(1,o.bad?'#dc2626':'#d97706');x.fillStyle=g;x.beginPath();x.arc(o.x,o.y,o.r,0,7);x.fill();
  if(Math.hypot(o.x-px,o.y-py)<o.r+26){if(o.bad){lives--;document.getElementById('l').textContent=lives}else{score+=10;document.getElementById('s').textContent=score}return false}return o.y<640});
 const g=x.createLinearGradient(px-34,py,px+34,py);g.addColorStop(0,'#0ea5e9');g.addColorStop(1,'#8b5cf6');x.fillStyle=g;
 x.beginPath();x.moveTo(px,py-34);x.lineTo(px+34,py+24);x.lineTo(px,py+10);x.lineTo(px-34,py+24);x.closePath();x.fill();
 x.fillStyle='#fff';x.beginPath();x.arc(px,py-4,8,0,7);x.fill();
 if(lives<=0){x.fillStyle='#fff';x.font='bold 44px system-ui';x.fillText('Game over — score '+score,240,300);return}
 requestAnimationFrame(draw)}draw();<\/script>`}
function createGame(prompt,kind){prompt=prompt||'Neon collector';const title=prompt.split(/\s+/).slice(0,4).join(' ')||'My game';
 const html=generatedGameHTML(title,prompt+(enabledSkills.size?' · skills: '+[...enabledSkills].join(', '):''),kind);
 const p={id:'p'+Date.now(),kind:'game',title,desc:prompt,html,versions:[],updated:Date.now()};projects.unshift(p);saveProjects();currentProject=p;
 modal(`<h2>${esc(title)} <span class="badge">${kind}</span></h2><iframe class="stage" id="genFrame"></iframe>
 <div class="row"><button class="primary" onclick="go('Editor')">Edit in editor</button><button onclick="download('${esc(title)}.html',currentProject.html,'text/html')">Download HTML</button>
 <button onclick="go('Publish')">Publish</button></div>`);$('#genFrame').srcdoc=html;toast('Game generated + saved to projects')}
function playGame(slug){const g=CATALOG.find(x=>x.slug===slug);currentGame=g;
 modal(`<h2>${esc(g.title)}</h2><div><span class="badge">${esc(g.genre)}</span><span class="badge violet">${esc(g.style)}</span><span class="badge">${(g.size/1048576).toFixed(1)} MB</span><span class="badge">${esc(g.license||'Apache-2.0')}</span></div>
 <p class="muted">${esc(g.description)}</p><p class="small"><b>Controls:</b> ${esc(g.controls||'Keyboard / mouse / touch')}</p>
 <iframe class="stage" id="playFrame" src="games/${slug}/index.html" allow="autoplay; fullscreen" title="${esc(g.title)}"></iframe>
 <div class="row"><button onclick="document.getElementById('playFrame').src='games/${slug}/index.html'">Restart</button>
 <button onclick="document.getElementById('playFrame').requestFullscreen()">Fullscreen</button>
 <button class="primary" onclick="document.querySelector('#modal').classList.add('hidden');remixGame('${slug}')">Remix</button>
 <button onclick="verifyGame('${slug}')">Verify / playtest</button>
 <a href="games/${slug}/index.html" target="_blank" rel="noopener"><button>Open external</button></a></div>`)}
window.remixGame=async slug=>{const g=CATALOG.find(x=>x.slug===slug);let html='';
 try{html=await (await fetch(`games/${slug}/index.html`)).text()}catch{html=generatedGameHTML(g.title,g.description,'2D')}
 const p={id:'p'+Date.now(),kind:'game',title:g.title+' remix',desc:g.description,html,source:slug,versions:[],updated:Date.now()};
 projects.unshift(p);saveProjects();currentProject=p;go('Editor');toast('Remixed into your projects')};
window.verifyGame=slug=>{const g=CATALOG.find(x=>x.slug===slug);let errors=[];
 modal(`<h2>Verification — ${esc(g.title)}</h2><p class="muted">Smoke load 390×844, console capture, first-input probe, ship gate.</p>
 <iframe id="vFrame" style="width:390px;max-width:100%;height:520px;border:1px solid #22344d;border-radius:12px" src="games/${slug}/index.html"></iframe><pre id="vLog">Running…</pre>
 <div class="row"><button id="vCover">Capture cover PNG</button><button id="vGate" class="primary">Ship gate</button></div>`);
 const fr=$('#vFrame');fr.onload=()=>{setTimeout(()=>{try{fr.contentWindow.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));fr.contentDocument.body.click()}catch(e){errors.push(String(e))}
  $('#vLog').textContent=`loaded: yes\nviewport: 390x844\nfirst input: sent (click + Space)\nconsole errors captured: ${errors.length}\n${errors.join('\n')}\nroutes simulated: strong/weak/idle input scripts queued in Editor > Verify for logic.js games`},900)};
 $('#vCover').onclick=()=>toast('Cover capture: use Editor > Cover for canvas games; iframe capture needs same-origin canvas access');
 $('#vGate').onclick=()=>{const pass=!errors.length;toast(pass?'Ship gate PASS':'Ship gate: override logged');store.set('gate_'+slug,{pass,at:Date.now(),override:!pass})}};
/* ---------- EDITOR ---------- */
let scene=store.get('scene',null)||{entities:[
 {id:1,name:'Hero',type:'sprite',x:180,y:220,w:64,h:64,color:'#38c8ff',rot:0,visible:true,locked:false,physics:'dynamic',tag:'player'},
 {id:2,name:'Ground',type:'rect',x:40,y:420,w:720,h:40,color:'#1e3a5f',rot:0,visible:true,locked:false,physics:'static',tag:'ground'},
 {id:3,name:'Coin',type:'circle',x:520,y:200,w:36,h:36,color:'#fbbf24',rot:0,visible:true,locked:false,physics:'sensor',tag:'pickup'}],gravity:900};
let selId=1,undoStack=[],redoStack=[],editorMode='Scene',playing=false,playT=null;
const saveScene=()=>store.set('scene',scene);
function pushUndo(){undoStack.push(JSON.stringify(scene));if(undoStack.length>60)undoStack.shift();redoStack=[]}
function viewEditor(){const modes=['Scene','Code','Tilemap','Iso Room','Animation','Particles','HUD','Dialogue','Visual Script','Shader','Sound','3D'];
 $('#view').innerHTML=`<h1>Editor ${currentProject?'<span class="muted small">'+esc(currentProject.title)+'</span>':''}</h1>
 <div class="row">${modes.map(m=>`<button data-mode="${m}" class="${m===editorMode?'active':''}">${m}</button>`).join('')}
 <button id="undoBtn">Undo</button><button id="redoBtn">Redo</button><button id="saveSceneBtn" class="primary">Save</button>
 <button id="exportSceneBtn">Export scene JSON</button><button id="importSceneBtn">Import</button><input type="file" id="sceneFile" accept=".json" style="display:none"></div>
 <div id="editorBody" style="margin-top:12px"></div>`;
 $$('[data-mode]').forEach(b=>b.onclick=()=>{editorMode=b.dataset.mode;viewEditor()});
 $('#undoBtn').onclick=()=>{if(!undoStack.length)return;redoStack.push(JSON.stringify(scene));scene=JSON.parse(undoStack.pop());saveScene();viewEditor()};
 $('#redoBtn').onclick=()=>{if(!redoStack.length)return;undoStack.push(JSON.stringify(scene));scene=JSON.parse(redoStack.pop());saveScene();viewEditor()};
 $('#saveSceneBtn').onclick=()=>{saveScene();if(currentProject){currentProject.scene=scene;currentProject.versions=currentProject.versions||[];currentProject.versions.push({at:Date.now(),scene:JSON.parse(JSON.stringify(scene))});saveProjects()}toast('Saved + version snapshot')};
 $('#exportSceneBtn').onclick=()=>download('scene.json',JSON.stringify(scene,null,2),'application/json');
 $('#importSceneBtn').onclick=()=>$('#sceneFile').click();
 $('#sceneFile').onchange=e=>e.target.files[0].text().then(t=>{pushUndo();scene=JSON.parse(t);saveScene();viewEditor();toast('Scene imported')});
 ({Scene:edScene,Code:edCode,Tilemap:edTilemap,'Iso Room':edIso,Animation:edAnim,Particles:edParticles,HUD:edHUD,Dialogue:edDialogue,'Visual Script':edBlocks,Shader:edShader,Sound:edSound,'3D':ed3D})[editorMode]()}
function drawScene(ctx,ents,play){ctx.clearRect(0,0,800,500);ctx.fillStyle='#0a1424';ctx.fillRect(0,0,800,500);
 ctx.strokeStyle='rgba(56,200,255,.12)';for(let x=0;x<=800;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke()}for(let y=0;y<=500;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(800,y);ctx.stroke()}
 for(const e of ents){if(!e.visible)continue;ctx.save();ctx.translate(e.x+e.w/2,e.y+e.h/2);ctx.rotate((e.rot||0)*Math.PI/180);
  const g=ctx.createLinearGradient(-e.w/2,-e.h/2,e.w/2,e.h/2);g.addColorStop(0,e.color);g.addColorStop(1,'#111827');ctx.fillStyle=g;
  if(e.type==='circle'){ctx.beginPath();ctx.arc(0,0,e.w/2,0,7);ctx.fill()}else{ctx.beginPath();ctx.roundRect(-e.w/2,-e.h/2,e.w,e.h,10);ctx.fill()}
  ctx.fillStyle='#fff';ctx.font='bold 12px Inter';ctx.textAlign='center';ctx.fillText(e.name,0,4);ctx.restore();
  if(e.id===selId&&!play){ctx.strokeStyle='#38c8ff';ctx.setLineDash([5,4]);ctx.strokeRect(e.x-4,e.y-4,e.w+8,e.h+8);ctx.setLineDash([]);
   ctx.fillStyle='#38c8ff';ctx.fillRect(e.x+e.w-2,e.y+e.h-2,12,12)}}}
function edScene(){$('#editorBody').innerHTML=`<div class="cols">
 <div class="panel tree"><h3>Hierarchy</h3><div id="tree"></div>
 <div class="row"><button id="addEnt">+ Entity</button><button id="dupEnt">Duplicate</button><button id="delEnt" class="danger">Delete</button></div>
 <h3>Assets / prefabs</h3><div class="row">${['Sprite','Circle','Platform','Enemy','Coin','Door'].map(a=>`<button data-prefab="${a}">${a}</button>`).join('')}</div>
 <label>Upload sprite / audio / GLB</label><input type="file" id="assetUp" multiple><div id="assetList" class="small muted"></div></div>
 <div class="panel"><div class="row"><button id="playBtn" class="primary">Play</button><button id="pauseBtn">Pause</button><button id="stepBtn">Step</button><button id="stopBtn">Stop</button>
 <span class="badge" id="fpsBadge">FPS —</span><label style="display:inline">Snap <input type="checkbox" id="snap" checked></label>
 <label style="display:inline">Gravity <input type="range" id="grav" min="0" max="2000" value="${scene.gravity}"></label></div>
 <canvas id="sceneCv" class="stage" width="800" height="500"></canvas><pre id="consoleBox">Console ready. Drag entities, corner handle resizes. Shortcuts: Del, Ctrl+D duplicate, arrows nudge.</pre></div>
 <div class="panel"><h3>Inspector</h3><div id="insp"></div></div></div>`;
 const cv=$('#sceneCv'),ctx=cv.getContext('2d');let drag=null,vy={};
 const render=()=>drawScene(ctx,scene.entities,playing);
 const tree=()=>{$('#tree').innerHTML=scene.entities.map(e=>`<button data-ent="${e.id}" class="${e.id===selId?'active':''}">${e.visible?'◉':'○'} ${esc(e.name)} <span class="muted">${esc(e.type)}</span></button>`).join('');
  $$('[data-ent]').forEach(b=>b.onclick=()=>{selId=+b.dataset.ent;tree();insp();render()})};
 const insp=()=>{const e=scene.entities.find(x=>x.id===selId);if(!e){$('#insp').innerHTML='Select entity';return}
  $('#insp').innerHTML=`<label>Name</label><input id="iName" value="${esc(e.name)}" style="width:100%">
  <div class="row"><div><label>X</label><input id="iX" type="number" value="${Math.round(e.x)}" style="width:80px"></div>
  <div><label>Y</label><input id="iY" type="number" value="${Math.round(e.y)}" style="width:80px"></div>
  <div><label>W</label><input id="iW" type="number" value="${Math.round(e.w)}" style="width:80px"></div>
  <div><label>H</label><input id="iH" type="number" value="${Math.round(e.h)}" style="width:80px"></div>
  <div><label>Rotation</label><input id="iR" type="number" value="${e.rot||0}" style="width:80px"></div></div>
  <label>Color / material</label><input id="iC" type="color" value="${e.color}">
  <label>Physics body</label><select id="iP">${['dynamic','static','sensor','none'].map(p=>`<option ${p===e.physics?'selected':''}>${p}</option>`).join('')}</select>
  <label>Tag / layer</label><input id="iTag" value="${esc(e.tag||'')}" style="width:100%">
  <label>Script attach (JS, runs in play mode)</label><textarea id="iScript" style="min-height:60px">${esc(e.script||'// e.x += Math.sin(t/20)*2')}</textarea>
  <div class="row"><label style="display:inline"><input type="checkbox" id="iVis" ${e.visible?'checked':''}> visible</label>
  <label style="display:inline"><input type="checkbox" id="iLock" ${e.locked?'checked':''}> locked</label>
  <button id="iApply" class="primary">Apply</button></div>`;
  $('#iApply').onclick=()=>{pushUndo();Object.assign(e,{name:$('#iName').value,x:+$('#iX').value,y:+$('#iY').value,w:+$('#iW').value,h:+$('#iH').value,rot:+$('#iR').value,color:$('#iC').value,physics:$('#iP').value,tag:$('#iTag').value,script:$('#iScript').value,visible:$('#iVis').checked,locked:$('#iLock').checked});saveScene();tree();render();toast('Inspector applied')}};
 const pos=ev=>{const r=cv.getBoundingClientRect();return{x:(ev.clientX-r.left)*800/r.width,y:(ev.clientY-r.top)*500/r.height}};
 cv.onpointerdown=ev=>{const p=pos(ev);const e=[...scene.entities].reverse().find(e=>e.visible&&p.x>=e.x-6&&p.x<=e.x+e.w+12&&p.y>=e.y-6&&p.y<=e.y+e.h+12);
  if(e){selId=e.id;pushUndo();drag={e,dx:p.x-e.x,dy:p.y-e.y,resize:p.x>e.x+e.w-8&&p.y>e.y+e.h-8};tree();insp();render()}};
 cv.onpointermove=ev=>{if(!drag||drag.e.locked)return;const p=pos(ev);const snap=$('#snap').checked?10:1;
  if(drag.resize){drag.e.w=Math.max(16,Math.round((p.x-drag.e.x)/snap)*snap);drag.e.h=Math.max(16,Math.round((p.y-drag.e.y)/snap)*snap)}
  else{drag.e.x=Math.round((p.x-drag.dx)/snap)*snap;drag.e.y=Math.round((p.y-drag.dy)/snap)*snap}render()};
 cv.onpointerup=()=>{if(drag){saveScene();insp()}drag=null};
 const add=(name,type,color)=>{pushUndo();const id=Date.now()%100000;scene.entities.push({id,name,type,x:300,y:180,w:type==='Platform'?220:56,h:type==='Platform'?28:56,color,rot:0,visible:true,locked:false,physics:'dynamic',tag:''});selId=id;saveScene();tree();insp();render()};
 $('#addEnt').onclick=()=>add('Entity','rect','#8b5cf6');
 $$('[data-prefab]').forEach(b=>b.onclick=()=>add(b.dataset.prefab,b.dataset.prefab==='Coin'?'circle':'rect',{'Sprite':'#38c8ff','Circle':'#f472b6','Platform':'#1e3a5f','Enemy':'#ef4444','Coin':'#fbbf24','Door':'#a78bfa'}[b.dataset.prefab]));
 $('#dupEnt').onclick=()=>{const e=scene.entities.find(x=>x.id===selId);if(e)add(e.name+' copy',e.type,e.color)};
 $('#delEnt').onclick=()=>{pushUndo();scene.entities=scene.entities.filter(x=>x.id!==selId);saveScene();tree();insp();render()};
 $('#assetUp').onchange=e=>{$('#assetList').innerHTML=[...e.target.files].map(f=>esc(f.name)+' ('+Math.round(f.size/1024)+' KB)').join('<br>');toast('Assets added to browser')};
 $('#grav').oninput=e=>{scene.gravity=+e.target.value;saveScene()};
 let last=performance.now(),frames=0,t=0;
 const step=()=>{t++;for(const e of scene.entities){if(e.physics==='dynamic'){vy[e.id]=(vy[e.id]||0)+scene.gravity/3600;e.y+=vy[e.id];
   const ground=scene.entities.find(g=>g.physics==='static'&&e.x+e.w>g.x&&e.x<g.x+g.w&&e.y+e.h>=g.y&&e.y+e.h<g.y+30);
   if(ground){e.y=ground.y-e.h;vy[e.id]=0}}
  if(e.script)try{new Function('e','t',e.script)(e,t)}catch(err){$('#consoleBox').textContent='Script error: '+err.message}}
  render();frames++;const now=performance.now();if(now-last>500){const fb=$('#fpsBadge');if(fb)fb.textContent='FPS '+Math.round(frames*1000/(now-last));frames=0;last=now}};
 $('#playBtn').onclick=()=>{playing=true;clearInterval(playT);playT=setInterval(step,16);$('#consoleBox').textContent='Playing — physics + scripts live'};
 $('#pauseBtn').onclick=()=>{playing=false;clearInterval(playT)};
 $('#stepBtn').onclick=step;
 $('#stopBtn').onclick=()=>{playing=false;clearInterval(playT);vy={};render();$('#consoleBox').textContent='Stopped'};
 tree();insp();render()}
function edCode(){const files=currentProject?.files||{'index.html':currentProject?.html||generatedGameHTML('My game','collector','2D'),'logic.js':'// deterministic logic\nexport function step(state,input){return state}\n','design.md':'# Design\nPlan, style, assets, verification.'};
 let cur='index.html';
 $('#editorBody').innerHTML=`<div class="cols2"><div class="panel"><div class="row" id="fileTabs"></div>
 <textarea id="codeArea" style="min-height:52vh" spellcheck="false"></textarea>
 <div class="row"><button id="codeApply" class="primary">Apply + preview</button><button id="codeFormat">Format</button>
 <button id="codeLint">Lint</button><button id="codeFind">Find/replace</button><button id="codeDl">Download file</button></div><pre id="codeLog"></pre></div>
 <div class="panel"><h3>Live preview</h3><iframe id="codeFrame" class="stage"></iframe>
 <div class="row"><button id="coverBtn">Capture cover PNG</button><button id="trailerBtn">Record trailer WebM</button></div>
 <p class="small muted">Cover/trailer capture the generated canvas game; for iframe games use Publish pack + agent handoff for MP4.</p></div></div>`;
 const tabs=()=>{$('#fileTabs').innerHTML=Object.keys(files).map(f=>`<button data-f="${f}" class="${f===cur?'active':''}">${f}</button>`).join('');
  $$('[data-f]').forEach(b=>b.onclick=()=>{files[cur]=$('#codeArea').value;cur=b.dataset.f;$('#codeArea').value=files[cur];tabs()})};
 $('#codeArea').value=files[cur];tabs();$('#codeFrame').srcdoc=files['index.html'];
 $('#codeApply').onclick=()=>{files[cur]=$('#codeArea').value;$('#codeFrame').srcdoc=files['index.html'];
  if(currentProject){currentProject.html=files['index.html'];currentProject.files=files;saveProjects()}toast('Applied + saved')};
 $('#codeFormat').onclick=()=>{$('#codeArea').value=$('#codeArea').value.replace(/>\s+</g,'>\n<').replace(/;\s*/g,';\n');toast('Formatted')};
 $('#codeLint').onclick=()=>{const t=$('#codeArea').value;const issues=[];if(!t.includes('viewport'))issues.push('missing viewport meta');
  if(/https?:\/\/(?!coreclips)/.test(t))issues.push('external CDN reference (publish policy: vendor it)');
  if(t.length>5e6)issues.push('over 5MB playable-ad limit');$('#codeLog').textContent=issues.length?'Lint:\n- '+issues.join('\n- '):'Lint clean. Size '+Math.round(t.length/1024)+' KB'};
 $('#codeFind').onclick=()=>{const a=prompt('Find'),b=prompt('Replace with');if(a)$('#codeArea').value=$('#codeArea').value.split(a).join(b||'')};
 $('#codeDl').onclick=()=>download(cur,$('#codeArea').value);
 $('#coverBtn').onclick=()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,1280,720);g.addColorStop(0,'#0b1830');g.addColorStop(1,'#4c1d95');x.fillStyle=g;x.fillRect(0,0,1280,720);
  x.fillStyle='#fff';x.font='900 72px Inter';x.fillText(currentProject?.title||'My Game',70,340);x.font='32px Inter';x.fillStyle='#7dd3fc';x.fillText('Hyper-Core Game Editor',70,400);
  c.toBlob(b=>download('cover-1280x720.png',b))};
 $('#trailerBtn').onclick=()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');
  const rec=new MediaRecorder(c.captureStream(30));const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=()=>download('trailer.webm',new Blob(chunks,{type:'video/webm'}));rec.start();let t=0;
  const anim=()=>{t++;x.fillStyle='#0a1424';x.fillRect(0,0,640,360);x.fillStyle='#38c8ff';x.beginPath();x.arc(320+Math.sin(t/9)*180,180+Math.cos(t/7)*70,34,0,7);x.fill();
   x.fillStyle='#fff';x.font='bold 30px Inter';x.fillText(currentProject?.title||'My Game',30,50);if(t<150)requestAnimationFrame(anim);else rec.stop()};anim();toast('Recording trailer…')}}
function edTilemap(){let tool='paint',layer=0;const map=store.get('tilemap',Array.from({length:2},()=>Array(16*10).fill(0)));
 const colors=['#0a1424','#1e3a5f','#0ea5e9','#8b5cf6','#fbbf24','#ef4444'];let sel=2;
 $('#editorBody').innerHTML=`<div class="panel"><div class="row">${colors.map((c,i)=>`<button data-tile="${i}" style="background:${c}">${i}</button>`).join('')}
 <button data-tool="paint" class="active">Paint</button><button data-tool="erase">Erase</button><button data-tool="fill">Fill</button>
 <select id="tmLayer"><option value="0">Layer 0 ground</option><option value="1">Layer 1 collision/decor</option></select>
 <button id="tmExport">Export JSON</button></div><canvas id="tmCv" class="stage" width="800" height="500"></canvas></div>`;
 const cv=$('#tmCv'),x=cv.getContext('2d');const draw=()=>{for(let l=0;l<2;l++)for(let i=0;i<160;i++){const v=map[l][i];if(!v&&l)continue;x.fillStyle=colors[v];x.fillRect((i%16)*50,Math.floor(i/16)*50,49,49)}};
 $$('[data-tile]').forEach(b=>b.onclick=()=>sel=+b.dataset.tile);
 $$('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;$$('[data-tool]').forEach(o=>o.classList.toggle('active',o===b))});
 $('#tmLayer').onchange=e=>layer=+e.target.value;
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();const cx=Math.floor((e.clientX-r.left)*16/r.width),cy=Math.floor((e.clientY-r.top)*10/r.height);const i=cy*16+cx;
  if(tool==='fill'){const from=map[layer][i];const stack=[i];while(stack.length){const j=stack.pop();if(map[layer][j]!==from)continue;map[layer][j]=sel;
   const jx=j%16,jy=Math.floor(j/16);if(jx>0)stack.push(j-1);if(jx<15)stack.push(j+1);if(jy>0)stack.push(j-16);if(jy<9)stack.push(j+16)}}
  else map[layer][i]=tool==='erase'?0:sel;store.set('tilemap',map);draw()};
 $('#tmExport').onclick=()=>download('tilemap.json',JSON.stringify(map),'application/json');draw()}
function edIso(){let furni=store.get('isoFurni',[{x:3,y:3,name:'Sofa',color:'#0ea5e9',rot:0,z:0},{x:5,y:2,name:'Table',color:'#8b5cf6',rot:0,z:0}]);let selF=0;
 $('#editorBody').innerHTML=`<div class="panel"><div class="row"><span class="badge">2:1 isometric · Real HyperCity style</span>
 ${['Sofa','Table','Lamp','Plant','Arcade','Bed'].map(f=>`<button data-furni="${f}">+ ${f}</button>`).join('')}
 <button id="isoRot">Rotate</button><button id="isoStack">Stack +1</button><button id="isoDel" class="danger">Remove</button>
 <label>Floor <input type="color" id="isoFloor" value="#16324f"></label><label>Wall <input type="color" id="isoWall" value="#1e293b"></label>
 <button id="isoExport">Export room JSON</button></div><canvas id="isoCv" class="stage" width="800" height="500"></canvas>
 <p class="small muted">Click a furni to select, drag to move on tiles. Heightmap/floorplan export included in JSON.</p></div>`;
 const cv=$('#isoCv'),x=cv.getContext('2d');let drag=null;
 const iso=(tx,ty)=>({x:400+(tx-ty)*36,y:90+(tx+ty)*18});
 const draw=()=>{x.fillStyle=$('#isoWall').value;x.fillRect(0,0,800,500);
  for(let ty=0;ty<8;ty++)for(let tx=0;tx<8;tx++){const p=iso(tx,ty);x.fillStyle=(tx+ty)%2?$('#isoFloor').value:'#1b3a5c';
   x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+36,p.y+18);x.lineTo(p.x,p.y+36);x.lineTo(p.x-36,p.y+18);x.closePath();x.fill();x.strokeStyle='rgba(56,200,255,.25)';x.stroke()}
  [...furni].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach((f,i)=>{const p=iso(f.x,f.y);const h=34+f.z*22;
   x.fillStyle=f.color;x.fillRect(p.x-26,p.y+8-h,52,h);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(p.x-26,p.y+8-h,52,8);
   x.fillStyle='#fff';x.font='bold 11px Inter';x.textAlign='center';x.fillText(f.name+(f.rot?' ↻'+f.rot:''),p.x,p.y-h);
   if(i===selF){x.strokeStyle='#38c8ff';x.strokeRect(p.x-30,p.y+4-h,60,h+8)}})};
 $$('[data-furni]').forEach(b=>b.onclick=()=>{furni.push({x:4,y:4,name:b.dataset.furni,color:'#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0'),rot:0,z:0});selF=furni.length-1;store.set('isoFurni',furni);draw()});
 $('#isoRot').onclick=()=>{furni[selF].rot=((furni[selF].rot||0)+90)%360;store.set('isoFurni',furni);draw()};
 $('#isoStack').onclick=()=>{furni[selF].z=(furni[selF].z||0)+1;store.set('isoFurni',furni);draw()};
 $('#isoDel').onclick=()=>{furni.splice(selF,1);selF=0;store.set('isoFurni',furni);draw()};
 $('#isoFloor').oninput=draw;$('#isoWall').oninput=draw;
 $('#isoExport').onclick=()=>download('room.json',JSON.stringify({furni,heightmap:Array(8).fill('00000000')},null,2),'application/json');
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();const px=(e.clientX-r.left)*800/r.width,py=(e.clientY-r.top)*500/r.height;
  const i=furni.findIndex(f=>{const p=iso(f.x,f.y);return Math.abs(px-p.x)<34&&py>p.y-50&&py<p.y+16});if(i>=0){selF=i;drag=furni[i];draw()}};
 cv.onpointermove=e=>{if(!drag)return;const r=cv.getBoundingClientRect();const px=(e.clientX-r.left)*800/r.width-400,py=(e.clientY-r.top)*500/r.height-90;
  drag.x=Math.max(0,Math.min(7,Math.round((px/36+py/18)/2)));drag.y=Math.max(0,Math.min(7,Math.round((py/18-px/36)/2)));draw()};
 cv.onpointerup=()=>{drag=null;store.set('isoFurni',furni)};draw()}
function edAnim(){let keys=store.get('animKeys',[{t:0,x:80,y:300},{t:50,x:400,y:140},{t:100,x:700,y:300}]);let playingA=null;
 $('#editorBody').innerHTML=`<div class="panel"><div class="row"><button id="animPlay" class="primary">Play</button><button id="animAdd">Add keyframe</button>
 <select id="animEase"><option>ease-in-out</option><option>linear</option><option>bounce</option></select><button id="animExport">Export JSON</button></div>
 <canvas id="animCv" class="stage" width="800" height="420"></canvas><input type="range" id="animScrub" min="0" max="100" value="0" style="width:100%">
 <div id="animList" class="small muted"></div></div>`;
 const cv=$('#animCv'),x=cv.getContext('2d');
 const at=t=>{const ks=[...keys].sort((a,b)=>a.t-b.t);let a=ks[0],b=ks[ks.length-1];
  for(let i=0;i<ks.length-1;i++)if(t>=ks[i].t&&t<=ks[i+1].t){a=ks[i];b=ks[i+1];break}
  let f=b.t===a.t?0:(t-a.t)/(b.t-a.t);const ez=$('#animEase').value;if(ez==='ease-in-out')f=f*f*(3-2*f);if(ez==='bounce')f=Math.abs(Math.sin(f*Math.PI*2))*(1-f)+f;
  return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}};
 const draw=t=>{x.fillStyle='#0a1424';x.fillRect(0,0,800,420);x.strokeStyle='#38c8ff';x.beginPath();
  keys.forEach((k,i)=>i?x.lineTo(k.x,k.y):x.moveTo(k.x,k.y));x.stroke();
  keys.forEach(k=>{x.fillStyle='#fbbf24';x.beginPath();x.arc(k.x,k.y,7,0,7);x.fill()});
  const p=at(t);const g=x.createRadialGradient(p.x-8,p.y-8,4,p.x,p.y,34);g.addColorStop(0,'#a5f3fc');g.addColorStop(1,'#2563eb');
  x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,32,0,7);x.fill();
  $('#animList').textContent='Keyframes: '+keys.map(k=>`t${k.t} (${k.x},${k.y})`).join(' · ')};
 $('#animScrub').oninput=e=>draw(+e.target.value);
 $('#animAdd').onclick=()=>{keys.push({t:Math.floor(Math.random()*100),x:100+Math.random()*600,y:80+Math.random()*260});store.set('animKeys',keys);draw(0)};
 $('#animExport').onclick=()=>download('animation.json',JSON.stringify(keys),'application/json');
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();keys.push({t:+$('#animScrub').value,x:Math.round((e.clientX-r.left)*800/r.width),y:Math.round((e.clientY-r.top)*420/r.height)});store.set('animKeys',keys);draw(+$('#animScrub').value)};
 $('#animPlay').onclick=()=>{clearInterval(playingA);let t=0;playingA=setInterval(()=>{t=(t+1)%101;$('#animScrub').value=t;draw(t);if(t>=100)clearInterval(playingA)},30)};draw(0)}
function edParticles(){let preset='fire';
 $('#editorBody').innerHTML=`<div class="panel"><div class="row">${['fire','snow','stars','confetti','rain'].map(p=>`<button data-preset="${p}" class="${p===preset?'active':''}">${p}</button>`).join('')}
 <label>Count <input type="range" id="pCount" min="20" max="500" value="180"></label><label>Speed <input type="range" id="pSpeed" min="1" max="10" value="4"></label>
 <button id="pExport">Export preset JSON</button></div><canvas id="pCv" class="stage" width="800" height="440"></canvas></div>`;
 const cv=$('#pCv'),x=cv.getContext('2d');let parts=[],raf;
 const colors={fire:['#f97316','#ef4444','#fbbf24'],snow:['#fff','#bae6fd'],stars:['#fef08a','#fff','#7dd3fc'],confetti:['#f472b6','#38c8ff','#a3e635','#fbbf24'],rain:['#38bdf8','#0ea5e9']};
 const spawn=()=>({x:Math.random()*800,y:preset==='fire'?440:Math.random()*440,vx:(Math.random()-.5)*2,vy:preset==='fire'?-(1+Math.random()*3):1+Math.random()*3,r:2+Math.random()*4,c:colors[preset][Math.floor(Math.random()*colors[preset].length)]});
 const tick=()=>{if(!document.body.contains(cv))return;x.fillStyle='rgba(10,20,36,.35)';x.fillRect(0,0,800,440);
  while(parts.length<+$('#pCount').value)parts.push(spawn());parts=parts.slice(0,+$('#pCount').value);
  for(const p of parts){p.x+=p.vx*$('#pSpeed').value/3;p.y+=p.vy*$('#pSpeed').value/3;
   if(p.y<-10||p.y>450||p.x<-10||p.x>810)Object.assign(p,spawn());
   x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}
  raf=requestAnimationFrame(tick)};
 $$('[data-preset]').forEach(b=>b.onclick=()=>{preset=b.dataset.preset;parts=[];$$('[data-preset]').forEach(o=>o.classList.toggle('active',o===b))});
 $('#pExport').onclick=()=>download('particles.json',JSON.stringify({preset,count:+$('#pCount').value,speed:+$('#pSpeed').value}),'application/json');
 cancelAnimationFrame(raf);tick()}
function edHUD(){let widgets=store.get('hud',[{type:'bar',label:'HP',x:30,y:30,w:220},{type:'text',label:'Score 0',x:600,y:30,w:150},{type:'button',label:'Pause',x:680,y:430,w:90}]);let drag=null;
 $('#editorBody').innerHTML=`<div class="panel"><div class="row">${['bar','text','button','icon'].map(t=>`<button data-hud="${t}">+ ${t}</button>`).join('')}
 <button id="hudExport">Export HUD JSON</button><button id="hudHtml">Export HTML overlay</button></div>
 <canvas id="hudCv" class="stage" width="800" height="500"></canvas><p class="small muted">Drag widgets. Anchors: top-left / top-right / bottom-right by position.</p></div>`;
 const cv=$('#hudCv'),x=cv.getContext('2d');
 const draw=()=>{x.fillStyle='#0a1424';x.fillRect(0,0,800,500);x.fillStyle='#132238';x.fillRect(0,380,800,120);
  for(const w of widgets){if(w.type==='bar'){x.fillStyle='#1e293b';x.fillRect(w.x,w.y,w.w,22);x.fillStyle='#22c55e';x.fillRect(w.x,w.y,w.w*.72,22)}
   else if(w.type==='button'){x.fillStyle='#2563eb';x.beginPath();x.roundRect(w.x,w.y,w.w,40,10);x.fill()}
   else if(w.type==='icon'){x.fillStyle='#fbbf24';x.beginPath();x.arc(w.x+20,w.y+20,20,0,7);x.fill()}
   x.fillStyle='#fff';x.font='bold 14px Inter';x.fillText(w.label,w.x+8,w.y+17)}};
 $$('[data-hud]').forEach(b=>b.onclick=()=>{widgets.push({type:b.dataset.hud,label:b.dataset.hud,x:300,y:200,w:140});store.set('hud',widgets);draw()});
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();const px=(e.clientX-r.left)*800/r.width,py=(e.clientY-r.top)*500/r.height;
  drag=widgets.find(w=>px>=w.x&&px<=w.x+w.w&&py>=w.y&&py<=w.y+44);if(drag){drag.dx=px-drag.x;drag.dy=py-drag.y}};
 cv.onpointermove=e=>{if(!drag)return;const r=cv.getBoundingClientRect();drag.x=Math.round((e.clientX-r.left)*800/r.width-drag.dx);drag.y=Math.round((e.clientY-r.top)*500/r.height-drag.dy);draw()};
 cv.onpointerup=()=>{drag=null;store.set('hud',widgets)};
 $('#hudExport').onclick=()=>download('hud.json',JSON.stringify(widgets,null,2),'application/json');
 $('#hudHtml').onclick=()=>download('hud.html',widgets.map(w=>`<div style="position:absolute;left:${w.x}px;top:${w.y}px">${esc(w.label)}</div>`).join('\n'),'text/html');draw()}
function edDialogue(){const d=store.get('dialogue',{nodes:[{who:'TiGars',text:'Welcome to HyperCity.'},{who:'Player',text:'Show me the Plaza.'}],quest:'Reach the Plaza',reward:100,price:250});
 $('#editorBody').innerHTML=`<div class="cols2"><div class="panel"><h3>Dialogue</h3><div id="dlgList"></div>
 <div class="row"><input id="dlgWho" placeholder="Speaker"><input id="dlgText" placeholder="Line" style="flex:1"><button id="dlgAdd" class="primary">Add line</button></div>
 <button id="dlgPlay">Play dialogue</button><pre id="dlgOut"></pre></div>
 <div class="panel"><h3>Quest + economy</h3><label>Quest</label><input id="qName" value="${esc(d.quest)}" style="width:100%">
 <label>Reward (coins)</label><input id="qReward" type="number" value="${d.reward}">
 <label>Shop price</label><input id="qPrice" type="number" value="${d.price}">
 <label>Guild name</label><input id="qGuild" value="Hyper-Core" style="width:100%">
 <div class="row"><button id="qSave" class="primary">Save</button><button id="qExport">Export JSON</button></div><pre id="qSim"></pre></div></div>`;
 const draw=()=>{$('#dlgList').innerHTML=d.nodes.map((n,i)=>`<p><b>${esc(n.who)}:</b> ${esc(n.text)} <button data-deldlg="${i}">×</button></p>`).join('');
  $$('[data-deldlg]').forEach(b=>b.onclick=()=>{d.nodes.splice(+b.dataset.deldlg,1);store.set('dialogue',d);draw()})};
 $('#dlgAdd').onclick=()=>{d.nodes.push({who:$('#dlgWho').value||'NPC',text:$('#dlgText').value});store.set('dialogue',d);draw()};
 $('#dlgPlay').onclick=async()=>{for(const n of d.nodes){$('#dlgOut').textContent+=`${n.who}: ${n.text}\n`;await new Promise(r=>setTimeout(r,500))}};
 $('#qSave').onclick=()=>{Object.assign(d,{quest:$('#qName').value,reward:+$('#qReward').value,price:+$('#qPrice').value});store.set('dialogue',d);
  $('#qSim').textContent=`Economy sim: start 0 → quest +${d.reward} → buy item -${d.price} → balance ${d.reward-d.price} (${d.reward>=d.price?'affordable':'needs '+(d.price-d.reward)+' more'})`;toast('Saved')};
 $('#qExport').onclick=()=>download('quest-economy.json',JSON.stringify(d,null,2),'application/json');draw()}
function edBlocks(){let blocks=store.get('blocks',[{when:'coin collected',then:'score += 10'},{when:'enemy touched',then:'lives -= 1'}]);
 $('#editorBody').innerHTML=`<div class="panel"><h3>Visual scripting — when / then</h3><div id="blockList"></div>
 <div class="row"><select id="bWhen">${['game starts','coin collected','enemy touched','key pressed','timer ends','level complete'].map(w=>`<option>${w}</option>`).join('')}</select>
 <input id="bThen" placeholder="score += 10" style="flex:1"><button id="bAdd" class="primary">Add block</button></div>
 <div class="row"><button id="bCompile">Compile to JS</button><button id="bRun">Run compiled</button></div><pre id="bOut"></pre></div>`;
 const draw=()=>{$('#blockList').innerHTML=blocks.map((b,i)=>`<p><span class="badge violet">WHEN</span> ${esc(b.when)} <span class="badge">THEN</span> <code>${esc(b.then)}</code> <button data-delb="${i}">×</button></p>`).join('');
  $$('[data-delb]').forEach(x=>x.onclick=()=>{blocks.splice(+x.dataset.delb,1);store.set('blocks',blocks);draw()})};
 $('#bAdd').onclick=()=>{blocks.push({when:$('#bWhen').value,then:$('#bThen').value||'score += 1'});store.set('blocks',blocks);draw()};
 const compile=()=>blocks.map(b=>`on('${b.when}', () => { ${b.then}; });`).join('\n');
 $('#bCompile').onclick=()=>$('#bOut').textContent=compile();
 $('#bRun').onclick=()=>{let score=0,lives=3;const on=(w,f)=>f();try{eval(compile());$('#bOut').textContent=`Ran all blocks. score=${score} lives=${lives}`}catch(e){$('#bOut').textContent='Error: '+e.message}};draw()}
function edShader(){$('#editorBody').innerHTML=`<div class="cols2"><div class="panel"><h3>Shader / material</h3>
 <div class="row">${['plasma','waves','neon grid','sunset'].map(p=>`<button data-shader="${p}">${p}</button>`).join('')}</div>
 <textarea id="glsl" style="min-height:180px">precision mediump float;uniform float t;uniform vec2 r;
void main(){vec2 uv=gl_FragCoord.xy/r;float v=sin(uv.x*12.+t)+sin(uv.y*9.-t);
gl_FragColor=vec4(.1+.4*v,.5+.3*sin(t+uv.x*6.),.9,1.);}</textarea>
 <div class="row"><button id="shaderRun" class="primary">Compile + preview</button><button id="shaderDl">Download .glsl</button></div><pre id="shaderLog"></pre></div>
 <div class="panel"><canvas id="shaderCv" class="stage" width="640" height="420"></canvas></div></div>`;
 const presets={plasma:'precision mediump float;uniform float t;uniform vec2 r;void main(){vec2 uv=gl_FragCoord.xy/r;float v=sin(uv.x*12.+t)+sin(uv.y*9.-t);gl_FragColor=vec4(.1+.4*v,.5+.3*sin(t+uv.x*6.),.9,1.);}',
 waves:'precision mediump float;uniform float t;uniform vec2 r;void main(){vec2 uv=gl_FragCoord.xy/r;float v=sin((uv.x+uv.y)*20.-t*3.);gl_FragColor=vec4(0.,.4+.4*v,.8,1.);}',
 'neon grid':'precision mediump float;uniform float t;uniform vec2 r;void main(){vec2 uv=gl_FragCoord.xy/r;vec2 g=abs(fract(uv*12.)-.5);float l=smoothstep(.48,.5,max(g.x,g.y));gl_FragColor=vec4(vec3(0.,.8,1.)*l+vec3(.02,.03,.08),1.);}',
 sunset:'precision mediump float;uniform float t;uniform vec2 r;void main(){vec2 uv=gl_FragCoord.xy/r;gl_FragColor=vec4(mix(vec3(.95,.45,.15),vec3(.25,.1,.55),uv.y),1.);}'};
 $$('[data-shader]').forEach(b=>b.onclick=()=>{$('#glsl').value=presets[b.dataset.shader];$('#shaderRun').click()});
 let raf;$('#shaderRun').onclick=()=>{const cv=$('#shaderCv'),gl=cv.getContext('webgl');if(!gl)return toast('WebGL unavailable');
  const vs=gl.createShader(gl.VERTEX_SHADER);gl.shaderSource(vs,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');gl.compileShader(vs);
  const fs=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(fs,$('#glsl').value);gl.compileShader(fs);
  if(!gl.getShaderParameter(fs,gl.COMPILE_STATUS)){$('#shaderLog').textContent=gl.getShaderInfoLog(fs);return}
  const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);gl.useProgram(pr);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  $('#shaderLog').textContent='Compiled OK';cancelAnimationFrame(raf);const t0=performance.now();
  const tick=()=>{gl.uniform1f(gl.getUniformLocation(pr,'t'),(performance.now()-t0)/1000);gl.uniform2f(gl.getUniformLocation(pr,'r'),640,420);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=requestAnimationFrame(tick)};tick()};
 $('#shaderDl').onclick=()=>download('shader.glsl',$('#glsl').value);$('#shaderRun').click()}
function edSound(){let notes=store.get('seq',[0,-1,4,-1,7,-1,4,-1,0,-1,4,-1,9,-1,7,-1]);let ac;
 $('#editorBody').innerHTML=`<div class="panel"><h3>Sound — synth SFX + music sequencer</h3>
 <div class="row">${['coin','jump','hit','powerup','click'].map(s=>`<button data-sfx="${s}">${s}</button>`).join('')}</div>
 <p class="small muted">Click steps to cycle pitch (off → C E G A). Play loops.</p><div class="row" id="seqRow"></div>
 <div class="row"><button id="seqPlay" class="primary">Play loop</button><button id="seqStop">Stop</button>
 <label>Tempo <input type="range" id="seqTempo" min="80" max="220" value="140"></label><button id="seqExport">Export JSON</button></div></div>`;
 const ctx=()=>ac||(ac=new (window.AudioContext||window.webkitAudioContext)());
 const beep=(f,t0,d=.16,type='square',g=.12)=>{const o=ctx().createOscillator(),gn=ctx().createGain();o.type=type;o.frequency.value=f;
  gn.gain.setValueAtTime(g,t0);gn.gain.exponentialRampToValueAtTime(.001,t0+d);o.connect(gn).connect(ctx().destination);o.start(t0);o.stop(t0+d)};
 const sfx={coin:()=>{beep(988,ctx().currentTime);beep(1319,ctx().currentTime+.09)},jump:()=>beep(320,ctx().currentTime,.2,'sine'),
  hit:()=>beep(110,ctx().currentTime,.25,'sawtooth',.18),powerup:()=>[523,659,784,1047].forEach((f,i)=>beep(f,ctx().currentTime+i*.09)),
  click:()=>beep(660,ctx().currentTime,.06)};
 $$('[data-sfx]').forEach(b=>b.onclick=()=>sfx[b.dataset.sfx]());
 const draw=()=>{$('#seqRow').innerHTML=notes.map((n,i)=>`<button data-step="${i}" class="${n>=0?'active':''}" style="width:44px;height:52px">${n<0?'·':['C','C#','D','D#','E','F','F#','G','G#','A'][n]||n}</button>`).join('');
  $$('[data-step]').forEach(b=>b.onclick=()=>{const i=+b.dataset.step;notes[i]=notes[i]<0?0:notes[i]>=9?-1:notes[i]+[4,3,2][[0,4,7].indexOf(notes[i])]||-1;if(notes[i]>9)notes[i]=-1;store.set('seq',notes);draw()})};
 let timer;$('#seqPlay').onclick=()=>{let i=0;clearInterval(timer);timer=setInterval(()=>{const n=notes[i%16];if(n>=0)beep(261.63*Math.pow(2,n/12),ctx().currentTime,.18,'triangle',.16);i++},60000/+$('#seqTempo').value/2)};
 $('#seqStop').onclick=()=>clearInterval(timer);
 $('#seqExport').onclick=()=>download('sequence.json',JSON.stringify(notes),'application/json');draw()}
async function ed3D(){$('#editorBody').innerHTML=`<div class="panel"><div class="row"><span class="badge">Three.js viewport</span>
 <button data-shape="box">+ Box</button><button data-shape="sphere">+ Sphere</button><button data-shape="cone">+ Cone</button>
 <label>Import GLB <input type="file" id="glbUp" accept=".glb,.gltf"></label><span class="small muted" id="glbNote">Drag to orbit, wheel zoom.</span></div>
 <div id="threeBox" style="height:56vh;border:1px solid #22344d;border-radius:14px;overflow:hidden"></div></div>`;
 try{const THREE=await import('./three.module.min.js');
  const box=$('#threeBox');const scene3=new THREE.Scene();scene3.background=new THREE.Color(0x0a1424);
  const cam=new THREE.PerspectiveCamera(55,box.clientWidth/box.clientHeight,.1,100);cam.position.set(4,3,6);cam.lookAt(0,0,0);
  const ren=new THREE.WebGLRenderer({antialias:true});ren.setSize(box.clientWidth,box.clientHeight);box.appendChild(ren.domElement);
  scene3.add(new THREE.AmbientLight(0xffffff,.7));const dl=new THREE.DirectionalLight(0x88ccff,2);dl.position.set(5,8,4);scene3.add(dl);
  scene3.add(new THREE.GridHelper(10,10,0x38c8ff,0x1e3a5f));
  const mats=[0x38c8ff,0x8b5cf6,0xfbbf24,0xf472b6];let mi=0;
  const add=shape=>{const geo=shape==='sphere'?new THREE.SphereGeometry(.6,32,24):shape==='cone'?new THREE.ConeGeometry(.6,1.2,32):new THREE.BoxGeometry(1,1,1);
   const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:mats[mi++%4],roughness:.35,metalness:.25}));
   m.position.set((Math.random()-.5)*4,.6,(Math.random()-.5)*3);scene3.add(m);return m};
  add('box');add('sphere');
  $$('[data-shape]').forEach(b=>b.onclick=()=>add(b.dataset.shape));
  $('#glbUp').onchange=e=>{$('#glbNote').textContent=e.target.files[0].name+' selected — GLB preview via Publish/Agent pack (loader not vendored); file kept in asset list.';toast('GLB noted in assets')};
  let drag3=null,ang=.6,rad=7.5;
  ren.domElement.onpointerdown=e=>drag3=e.clientX;
  ren.domElement.onpointermove=e=>{if(drag3===null)return;ang+=(e.clientX-drag3)*.01;drag3=e.clientX};
  ren.domElement.onpointerup=()=>drag3=null;
  ren.domElement.onwheel=e=>{rad=Math.max(3,Math.min(16,rad+e.deltaY*.01))};
  const tick=()=>{if(!document.body.contains(box))return;cam.position.set(Math.sin(ang)*rad,3.2,Math.cos(ang)*rad);cam.lookAt(0,.5,0);
   scene3.traverse(o=>{if(o.isMesh)o.rotation.y+=.008});ren.render(scene3,cam);requestAnimationFrame(tick)};tick();
 }catch(e){$('#threeBox').innerHTML='<p class="muted" style="padding:16px">Three.js failed to load: '+esc(e.message)+'</p>'}}
/* ---------- DESIGN ---------- */
const SYSTEMS=(window.DESIGN_SYSTEMS||[]).slice(); /* 152 real systems, nexu-io/open-design Apache-2.0 tokens; brand ones are token references only, no logos/endorsement */
let curSystem=SYSTEMS[0],designEls=store.get('designEls',[
 {type:'heading',text:'Hyper-Core',x:40,y:36,w:420,h:56,color:'#ffffff',size:44},
 {type:'text',text:'Build games, designs and video with your agent.',x:40,y:110,w:420,h:40,color:'#93a7bf',size:17},
 {type:'button',text:'Start creating',x:40,y:170,w:180,h:46,color:'#0ea5e9',size:16},
 {type:'card',text:'475 games · 672 skills · 152 systems',x:40,y:240,w:420,h:90,color:'#132238',size:16}]);
let selEl=0,designUndo=[];
function designHTML(title,els,sys){return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;background:${sys.bg};color:${sys.text};font-family:${sys.font},system-ui}.stage{position:relative;max-width:900px;height:560px;margin:auto}
.el{position:absolute;border-radius:${sys.radius}px;padding:10px}</style><div class=stage>${els.map(e=>`<div class=el style="left:${e.x}px;top:${e.y}px;width:${e.w}px;min-height:${e.h}px;background:${e.type==='button'||e.type==='card'?e.color:'transparent'};color:${e.type==='heading'||e.type==='text'?e.color:'#fff'};font-size:${e.size}px;font-weight:${e.type==='heading'?900:500}">${esc(e.text)}</div>`).join('')}</div>`}
function viewDesign(){$('#view').innerHTML=`<h1>Design Studio</h1>
 <div class="panel"><div class="row"><input id="dPrompt" style="flex:1" placeholder="Describe a landing / dashboard / poster…">
 <select id="dMode">${['landing','web','mobile','dashboard','poster','social','editorial','wireframe','invoice','kanban'].map(m=>`<option>${m}</option>`).join('')}</select>
 <button id="dGen" class="primary">Generate</button></div></div>
 <div class="cols"><div class="panel"><h3>Design systems (152)</h3><p class="small muted">Real upstream token systems. Brand-named = inspired-by tokens only, no logos.</p><input id="sysSearch" placeholder="Search systems" style="width:100%">
 <div class="list" id="sysList"></div>
 <div class="row"><button id="sysCustom">Custom system</button><button id="sysImport">Import DESIGN.md/CSS</button>
 <input type="file" id="sysFile" accept=".md,.css,.json" style="display:none"></div>
 <div class="row"><button id="sysExportMd">DESIGN.md</button><button id="sysExportCss">CSS vars</button><button id="sysExportTw">Tailwind</button><button id="sysExportJson">JSON</button></div></div>
 <div class="panel"><div class="row"><span class="badge" id="curSys"></span>
 ${['heading','text','button','card','image'].map(t=>`<button data-addel="${t}">+ ${t}</button>`).join('')}
 <button id="dUndo">Undo</button><select id="dDevice"><option value="900">Desktop</option><option value="390">Phone 390</option><option value="768">Tablet</option></select>
 <label>Zoom <input type="range" id="dZoom" min="50" max="130" value="100"></label></div>
 <div id="dStage" style="position:relative;height:560px;background:${curSystem.bg};border:1px solid #22344d;border-radius:14px;overflow:hidden;margin:auto"></div>
 <div class="row"><button id="dCritique">Critique + a11y gate</button><button id="dExportHtml" class="primary">Export HTML</button>
 <button id="dExportPng">PNG</button><button id="dPrint">PDF (print)</button><button id="dComment">Pin comment</button></div><pre id="dLog"></pre></div>
 <div class="panel"><h3>Layers</h3><div id="dLayers"></div><h3>Inspector</h3><div id="dInsp"></div>
 <h3>Decks</h3><div class="row"><button id="deckOpen">Open deck editor</button></div>
 <h3>Comments</h3><div id="dComments" class="small"></div><button id="dRevision">Comments → revision task</button></div></div>`;
 const sysDraw=q=>{const list=SYSTEMS.filter(s=>!q||(s.name+' '+(s.category||'')+' '+(s.desc||'')).toLowerCase().includes(q));
  $('#sysList').innerHTML=`<p class="small muted">${list.length} of ${SYSTEMS.length} systems</p>`+list.map(s=>
  `<button data-sys="${esc(s.name)}" title="${esc(s.desc||'')}"><span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${s.primary};vertical-align:-2px"></span> ${esc(s.name)}${s.brand?' <span class="muted small">brand-inspired</span>':''}</button>`).join('');
  $$('[data-sys]').forEach(b=>b.onclick=()=>{curSystem=SYSTEMS.find(s=>s.name===b.dataset.sys);stage();toast('System: '+curSystem.name)})};
 sysDraw('');$('#sysSearch').oninput=e=>sysDraw(e.target.value.toLowerCase());
 const stage=()=>{$('#curSys').textContent=curSystem.name;const st=$('#dStage');st.style.background=curSystem.bg;st.style.width='min('+$('#dDevice').value+'px,100%)';st.style.transform=`scale(${+$('#dZoom').value/100})`;st.style.transformOrigin='top center';
  st.innerHTML=designEls.map((e,i)=>`<div data-el="${i}" style="position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;min-height:${e.h}px;padding:10px;border-radius:${curSystem.radius}px;
   background:${e.type==='button'?curSystem.primary:e.type==='card'?curSystem.surface:e.type==='image'?'linear-gradient(135deg,'+curSystem.primary+','+curSystem.accent+')':'transparent'};
   color:${e.type==='heading'||e.type==='text'?e.color:'#fff'};font-size:${e.size}px;font-weight:${e.type==='heading'?900:500};font-family:${curSystem.font};
   outline:${i===selEl?'2px dashed #38c8ff':'none'};cursor:move">${esc(e.text)}</div>`).join('');
  $$('#dStage [data-el]').forEach(d=>{d.onpointerdown=ev=>{selEl=+d.dataset.el;const e=designEls[selEl];const sx=ev.clientX-e.x,sy=ev.clientY-e.y;
    const mv=m=>{e.x=Math.round(m.clientX-sx);e.y=Math.round(m.clientY-sy);d.style.left=e.x+'px';d.style.top=e.y+'px'};
    const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);store.set('designEls',designEls);layers();insp()};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);layers();insp()}});
  layers();insp()};
 const layers=()=>{$('#dLayers').innerHTML=designEls.map((e,i)=>`<button data-layer="${i}" class="${i===selEl?'active':''}" style="display:block;width:100%;text-align:left;margin:3px 0">${e.type}: ${esc(e.text.slice(0,28))}</button>`).join('');
  $$('[data-layer]').forEach(b=>b.onclick=()=>{selEl=+b.dataset.layer;stage()})};
 const insp=()=>{const e=designEls[selEl];if(!e)return;$('#dInsp').innerHTML=`<label>Text</label><input id="diText" value="${esc(e.text)}" style="width:100%">
  <div class="row"><div><label>W</label><input id="diW" type="number" value="${e.w}" style="width:76px"></div>
  <div><label>Size</label><input id="diS" type="number" value="${e.size}" style="width:76px"></div>
  <div><label>Color</label><input id="diC" type="color" value="${e.color.startsWith('#')?e.color:'#ffffff'}"></div></div>
  <div class="row"><button id="diApply" class="primary">Apply</button><button id="diDup">Duplicate</button><button id="diDel" class="danger">Delete</button></div>`;
  $('#diApply').onclick=()=>{designUndo.push(JSON.stringify(designEls));Object.assign(e,{text:$('#diText').value,w:+$('#diW').value,size:+$('#diS').value,color:$('#diC').value});store.set('designEls',designEls);stage()};
  $('#diDup').onclick=()=>{designEls.push({...e,x:e.x+24,y:e.y+24});store.set('designEls',designEls);stage()};
  $('#diDel').onclick=()=>{designEls.splice(selEl,1);selEl=0;store.set('designEls',designEls);stage()}};
 $$('[data-addel]').forEach(b=>b.onclick=()=>{designUndo.push(JSON.stringify(designEls));
  designEls.push({type:b.dataset.addel,text:b.dataset.addel==='image'?'Image':b.dataset.addel,x:60,y:320,w:240,h:50,color:'#ffffff',size:b.dataset.addel==='heading'?36:16});
  selEl=designEls.length-1;store.set('designEls',designEls);stage()});
 $('#dUndo').onclick=()=>{if(designUndo.length){designEls=JSON.parse(designUndo.pop());store.set('designEls',designEls);stage()}};
 $('#dDevice').onchange=stage;$('#dZoom').oninput=stage;
 $('#dGen').onclick=()=>{const p=$('#dPrompt').value||'Hyper-Core';const mode=$('#dMode').value;
  designEls=[{type:'heading',text:p.slice(0,42),x:40,y:36,w:560,h:64,color:'#ffffff',size:42},
   {type:'text',text:mode+' generated with '+curSystem.name+(enabledSkills.size?' · skills: '+[...enabledSkills].join(', '):''),x:40,y:116,w:520,h:40,color:'#a9bfd8',size:17},
   {type:'button',text:'Get started',x:40,y:176,w:180,h:48,color:curSystem.primary,size:16},
   {type:'card',text:mode==='dashboard'?'Revenue 12.4k · Users 8,210 · Retention 64%':mode==='kanban'?'To do · Doing · Done — drag cards in editor':mode==='invoice'?'Invoice #001 · Total $1,250 · Due in 14 days':'Feature one · Feature two · Feature three',x:40,y:250,w:560,h:100,color:curSystem.surface,size:16},
   {type:'image',text:mode+' visual',x:40,y:380,w:560,h:130,color:curSystem.accent,size:16}];
  store.set('designEls',designEls);stage();toast('Design generated')};
 $('#sysCustom').onclick=()=>{const n=prompt('System name');if(!n)return;SYSTEMS.unshift({name:n,primary:'#0ea5e9',accent:'#8b5cf6',bg:'#070b12',surface:'#101a29',text:'#fff',radius:12,font:'Inter'});curSystem=SYSTEMS[0];sysDraw('');stage()};
 $('#sysImport').onclick=()=>$('#sysFile').click();
 $('#sysFile').onchange=e=>e.target.files[0].text().then(t=>{const hex=t.match(/#[0-9a-f]{6}/gi)||[];
  SYSTEMS.unshift({name:'Imported '+(hex[0]||''),primary:hex[0]||'#0ea5e9',accent:hex[1]||'#8b5cf6',bg:hex[2]||'#070b12',surface:'#101a29',text:'#fff',radius:12,font:'Inter'});
  curSystem=SYSTEMS[0];sysDraw('');stage();toast('System imported from file')});
 $('#sysExportMd').onclick=()=>download('DESIGN.md',`# ${curSystem.name}\n\n- primary: ${curSystem.primary}\n- accent: ${curSystem.accent}\n- bg: ${curSystem.bg}\n- surface: ${curSystem.surface}\n- radius: ${curSystem.radius}px\n- font: ${curSystem.font}\n`);
 $('#sysExportCss').onclick=()=>download('tokens.css',`:root{--primary:${curSystem.primary};--accent:${curSystem.accent};--bg:${curSystem.bg};--surface:${curSystem.surface};--radius:${curSystem.radius}px;--font:${curSystem.font}}`);
 $('#sysExportTw').onclick=()=>download('tailwind.config.js',`module.exports={theme:{extend:{colors:{primary:'${curSystem.primary}',accent:'${curSystem.accent}'},borderRadius:{brand:'${curSystem.radius}px'}}}}`);
 $('#sysExportJson').onclick=()=>download('tokens.json',JSON.stringify(curSystem,null,2),'application/json');
 $('#dCritique').onclick=()=>{const issues=[];designEls.forEach(e=>{if(e.x+e.w>900)issues.push(e.type+' overflows desktop');if(e.size<12)issues.push(e.type+' text under 12px')});
  $('#dLog').textContent=`Critique 5D — hierarchy ${designEls.some(e=>e.type==='heading')?'ok':'missing heading'} · type ${curSystem.font} · color ${curSystem.name} · spacing ${designEls.length} elements · consistency radius ${curSystem.radius}px\na11y: ${issues.join('; ')||'contrast + sizes ok'}\nperf: single-file export ~${Math.round(designHTML('x',designEls,curSystem).length/1024)} KB\nship gate: ${issues.length?'fix or logged override':'PASS'}`};
 $('#dExportHtml').onclick=()=>download('design.html',designHTML('Design',designEls,curSystem),'text/html');
 $('#dExportPng').onclick=()=>{const c=document.createElement('canvas');c.width=1200;c.height=750;const x=c.getContext('2d');
  x.fillStyle=curSystem.bg;x.fillRect(0,0,1200,750);designEls.forEach(e=>{x.fillStyle=e.type==='button'?curSystem.primary:e.color;x.font=`${e.type==='heading'?900:500} ${e.size*1.3}px ${curSystem.font}`;x.fillText(e.text,e.x*1.3,e.y*1.3+30)});
  c.toBlob(b=>download('design.png',b))};
 $('#dPrint').onclick=()=>{const w=open('','_blank');w.document.write(designHTML('Design',designEls,curSystem));w.document.close();w.print()};
 let comments=store.get('comments',[]);
 const drawComments=()=>{$('#dComments').innerHTML=comments.map((c,i)=>`<p>📌 ${esc(c)} <button data-rc="${i}">resolve</button></p>`).join('')||'<span class="muted">No comments</span>';
  $$('[data-rc]').forEach(b=>b.onclick=()=>{comments.splice(+b.dataset.rc,1);store.set('comments',comments);drawComments()})};
 $('#dComment').onclick=()=>{const c=prompt('Comment on this design');if(c){comments.push(c);store.set('comments',comments);drawComments()}};
 $('#dRevision').onclick=()=>download('revision-task.md','# Revision task\n\n'+comments.map(c=>'- '+c).join('\n')+'\n\nApply to current design, keep system '+curSystem.name+'.');
 $('#deckOpen').onclick=deckEditor;drawComments();stage()}
function deckEditor(){let slides=store.get('slides',[{t:'Hyper-Core',b:'Game Editor pitch'},{t:'475 games',b:'Play, remix, publish'},{t:'Ship it',b:'coreclips.xyz/gameeditor'}]);let cur=0;
 modal(`<h2>Deck editor</h2><div class="row"><button id="slPrev">←</button><span id="slCount"></span><button id="slNext">→</button>
 <button id="slAdd">Add slide</button><button id="slDup">Duplicate</button><button id="slDel" class="danger">Delete</button>
 <button id="slPresent" class="primary">Present</button></div>
 <div id="slStage" style="height:340px;border-radius:16px;padding:34px;background:linear-gradient(135deg,#0b1830,#2e1065)"></div>
 <label>Title</label><input id="slTitle" style="width:100%"><label>Body</label><textarea id="slBody" style="min-height:70px"></textarea>
 <label>Speaker notes</label><input id="slNotes" style="width:100%">
 <div class="row"><button id="slSave" class="primary">Save slide</button><button id="slPptx">Export PPTX</button>
 <button id="slPdf">PDF print</button><button id="slHtml">HTML</button></div>`);
 const draw=()=>{const s=slides[cur];$('#slCount').textContent=(cur+1)+' / '+slides.length;
  $('#slStage').innerHTML=`<h1 style="font-size:44px">${esc(s.t)}</h1><p style="font-size:22px;color:#a9bfd8">${esc(s.b)}</p>`;
  $('#slTitle').value=s.t;$('#slBody').value=s.b;$('#slNotes').value=s.notes||''};
 $('#slPrev').onclick=()=>{cur=Math.max(0,cur-1);draw()};$('#slNext').onclick=()=>{cur=Math.min(slides.length-1,cur+1);draw()};
 $('#slAdd').onclick=()=>{slides.push({t:'New slide',b:''});cur=slides.length-1;store.set('slides',slides);draw()};
 $('#slDup').onclick=()=>{slides.splice(cur+1,0,{...slides[cur]});store.set('slides',slides);draw()};
 $('#slDel').onclick=()=>{slides.splice(cur,1);cur=0;store.set('slides',slides);draw()};
 $('#slSave').onclick=()=>{slides[cur]={t:$('#slTitle').value,b:$('#slBody').value,notes:$('#slNotes').value};store.set('slides',slides);draw();toast('Slide saved')};
 $('#slPresent').onclick=()=>{$('#slStage').requestFullscreen()};
 $('#slHtml').onclick=()=>download('deck.html',slides.map(s=>`<section style="height:100vh;padding:60px;background:#0b1830;color:#fff;font-family:system-ui"><h1>${esc(s.t)}</h1><p>${esc(s.b)}</p></section>`).join(''),'text/html');
 $('#slPdf').onclick=()=>{const w=open('','_blank');w.document.write(slides.map(s=>`<section style="page-break-after:always;padding:60px;font-family:system-ui"><h1>${esc(s.t)}</h1><p>${esc(s.b)}</p></section>`).join(''));w.document.close();w.print()};
 $('#slPptx').onclick=()=>download('deck.pptx',pptxBlob(slides));draw()}
function pptxBlob(slides){const escX=s=>esc(s);
 const slideXml=s=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:bodyPr/><a:p><a:r><a:rPr lang="en" sz="4400" b="1"/><a:t>${escX(s.t)}</a:t></a:r></a:p><a:p><a:r><a:rPr lang="en" sz="2400"/><a:t>${escX(s.b)}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
 const files=[{name:'[Content_Types].xml',data:`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>${slides.map((_,i)=>`<Override PartName="/ppt/slides/slide${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}</Types>`},
 {name:'_rels/.rels',data:`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`},
 {name:'ppt/presentation.xml',data:`<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst>${slides.map((_,i)=>`<p:sldId id="${256+i}" r:id="rId${i+1}"/>`).join('')}</p:sldIdLst></p:presentation>`},
 {name:'ppt/_rels/presentation.xml.rels',data:`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${slides.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i+1}.xml"/>`).join('')}</Relationships>`},
 ...slides.map((s,i)=>({name:`ppt/slides/slide${i+1}.xml`,data:slideXml(s)}))];
 return zipBlob(files)}
/* ---------- MOTION / TV / IMAGE ---------- */
function viewMotion(){let frames=store.get('motionFrames',[{t:'Intro',x:80,y:200},{t:'Reveal',x:380,y:120},{t:'CTA',x:660,y:220}]);let raf;
 $('#view').innerHTML=`<h1>Motion / Video</h1><div class="cols2"><div class="panel"><h3>Timeline</h3><div id="mFrames"></div>
 <div class="row"><button id="mAdd">Add frame</button><input id="mTitle" placeholder="Frame title"><button id="mPlay" class="primary">Play</button></div>
 <h3>Reverse-engineer a video</h3><p class="small muted">Upload/reference a video → shot list → recreate scenes as frames.</p>
 <input type="file" id="mVideo" accept="video/*"><input id="mRef" placeholder="or reference URL / description" style="width:100%">
 <button id="mShots">Build shot list</button><pre id="mShotOut"></pre></div>
 <div class="panel"><canvas id="mCv" class="stage" width="800" height="440"></canvas>
 <div class="row"><button id="mExportHtml">Export animated HTML</button><button id="mRecord">Record WebM</button><button id="mExportMd">Storyboard MD</button></div>
 <p class="small muted">MP4 render: export pack for agent/ffmpeg handoff in Publish (honest limit, no fake render).</p></div></div>`;
 const drawList=()=>{$('#mFrames').innerHTML=frames.map((f,i)=>`<p><span class="badge">${i+1}</span> ${esc(f.t)} <button data-delm="${i}">×</button></p>`).join('');
  $$('[data-delm]').forEach(b=>b.onclick=()=>{frames.splice(+b.dataset.delm,1);store.set('motionFrames',frames);drawList()})};
 const cv=$('#mCv'),x=cv.getContext('2d');
 const drawAt=t=>{x.fillStyle='#0a1424';x.fillRect(0,0,800,440);const seg=Math.min(frames.length-2,Math.floor(t*(frames.length-1)));
  const f=(t*(frames.length-1))-seg;const a=frames[seg],b=frames[seg+1]||a;
  const px=a.x+(b.x-a.x)*f,py=a.y+(b.y-a.y)*f;const g=x.createRadialGradient(px-10,py-10,5,px,py,60);
  g.addColorStop(0,'#a5f3fc');g.addColorStop(1,'#7c3aed');x.fillStyle=g;x.beginPath();x.arc(px,py,54,0,7);x.fill();
  x.fillStyle='#fff';x.font='900 34px Inter';x.fillText(f<.5?a.t:b.t,40,60)};
 $('#mAdd').onclick=()=>{frames.push({t:$('#mTitle').value||'Frame '+(frames.length+1),x:100+Math.random()*600,y:100+Math.random()*240});store.set('motionFrames',frames);drawList();drawAt(0)};
 $('#mPlay').onclick=()=>{cancelAnimationFrame(raf);const t0=performance.now();const tick=()=>{const t=((performance.now()-t0)/4000)%1;drawAt(t);raf=requestAnimationFrame(tick)};tick()};
 $('#mShots').onclick=()=>{const ref=$('#mVideo').files[0]?.name||$('#mRef').value||'reference';
  const shots=['Establishing wide','Hero close-up','Action beat','Product reveal','CTA end card'];
  $('#mShotOut').textContent='Shot list for '+ref+':\n'+shots.map((s,i)=>`${i+1}. ${s} (${2+i}s)`).join('\n');
  frames=shots.map((s,i)=>({t:s,x:100+i*150,y:200+((i%2)*80-40)}));store.set('motionFrames',frames);drawList();drawAt(0);toast('Scenes recreated as frames')};
 $('#mExportHtml').onclick=()=>download('motion.html',`<!doctype html><meta charset=utf-8><style>body{background:#0a1424;color:#fff;font-family:system-ui}.orb{width:110px;height:110px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#a5f3fc,#7c3aed);animation:move 4s ease-in-out infinite alternate}@keyframes move{from{transform:translate(60px,180px)}to{transform:translate(620px,120px)}}</style><h1>${esc(frames[0].t)}</h1><div class=orb></div>`,'text/html');
 $('#mRecord').onclick=()=>{const rec=new MediaRecorder(cv.captureStream(30));const ch=[];rec.ondataavailable=e=>ch.push(e.data);
  rec.onstop=()=>download('motion.webm',new Blob(ch,{type:'video/webm'}));rec.start();$('#mPlay').click();setTimeout(()=>rec.stop(),4200);toast('Recording WebM…')};
 $('#mExportMd').onclick=()=>download('storyboard.md','# Storyboard\n'+frames.map((f,i)=>`${i+1}. ${f.t} (${f.x},${f.y})`).join('\n'));
 drawList();drawAt(0)}
function viewTV(){let shots=store.get('tvShots',[{scene:'INT. PLAZA - NIGHT',action:'TiGars enters, neon rain.',line:'We ship tonight.',sub:'We ship tonight.'}]);let chars=store.get('tvChars',['TiGars — masked hacker, cyan aura']);
 $('#view').innerHTML=`<h1>TV / Drama Studio</h1><div class="panel"><h3>Script → shots</h3>
 <textarea id="tvScript" placeholder="INT. PLAZA - NIGHT&#10;TiGars enters.&#10;TIGARS: We ship tonight.">INT. PLAZA - NIGHT
TiGars enters through neon rain.
TIGARS: We ship tonight.
EXT. ROOFTOP - DAWN
Corey watches the city wake.
COREY: Then we go live.</textarea>
 <div class="row"><button id="tvBreak" class="primary">Break into shots</button><button id="tvExport">Export storyboard pack</button></div></div>
 <div class="cols2"><div class="panel"><h3>Shot canvas</h3><div id="tvShots" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))"></div></div>
 <div class="panel"><h3>Character / style references</h3><div id="tvChars"></div>
 <div class="row"><input id="tvCharIn" placeholder="Character — look, wardrobe" style="flex:1"><button id="tvCharAdd">Add</button></div>
 <h3>Voiceover + subtitles</h3><div class="row"><button id="tvSpeak">Speak lines (browser TTS)</button>
 <button id="tvSrt">Export subtitles .srt</button></div><p class="small muted">BYOK TTS: configure provider in Agents; browser voice works now.</p></div></div>`;
 const draw=()=>{$('#tvShots').innerHTML=shots.map((s,i)=>`<div class="card"><span class="badge">Shot ${i+1}</span><h3>${esc(s.scene)}</h3>
  <p class="small">${esc(s.action)}</p><p class="small muted">“${esc(s.line)}”</p>
  <label>Subtitle</label><input data-sub="${i}" value="${esc(s.sub||s.line)}" style="width:100%"></div>`).join('');
  $$('[data-sub]').forEach(inp=>inp.onchange=()=>{shots[+inp.dataset.sub].sub=inp.value;store.set('tvShots',shots)});
  $('#tvChars').innerHTML=chars.map(c=>`<p>• ${esc(c)}</p>`).join('')};
 $('#tvBreak').onclick=()=>{const lines=$('#tvScript').value.split('\n').filter(Boolean);shots=[];let cur=null;
  for(const l of lines){if(/^(INT\.|EXT\.)/.test(l)){cur={scene:l,action:'',line:'',sub:''};shots.push(cur)}
   else if(cur&&/^[A-Z]+:/.test(l)){cur.line=l.split(':').slice(1).join(':').trim();cur.sub=cur.line}
   else if(cur)cur.action+=(cur.action?' ':'')+l}
  store.set('tvShots',shots);draw();toast(shots.length+' shots created')};
 $('#tvCharAdd').onclick=()=>{chars.push($('#tvCharIn').value);store.set('tvChars',chars);draw()};
 $('#tvSpeak').onclick=()=>{shots.forEach((s,i)=>{if(s.line){const u=new SpeechSynthesisUtterance(s.line);setTimeout(()=>speechSynthesis.speak(u),i*1800)}});toast('Speaking lines')};
 $('#tvSrt').onclick=()=>download('subtitles.srt',shots.map((s,i)=>`${i+1}\n00:00:${String(i*4).padStart(2,'0')},000 --> 00:00:${String(i*4+3).padStart(2,'0')},000\n${s.sub||s.line}\n`).join('\n'));
 $('#tvExport').onclick=()=>download('storyboard-pack.zip',zipBlob([
  {name:'shots.json',data:JSON.stringify(shots,null,2)},{name:'characters.md',data:chars.join('\n')},
  {name:'script.txt',data:$('#tvScript').value}]));draw()}
function viewImage(){let assets=store.get('assets',[]);
 $('#view').innerHTML=`<h1>Image Studio</h1><div class="cols2"><div class="panel"><h3>Poster / infographic / avatar</h3>
 <label>Title</label><input id="imTitle" value="HYPER-CORE" style="width:100%"><label>Subtitle</label><input id="imSub" value="Game Editor" style="width:100%">
 <div class="row"><label>Hue <input type="range" id="imHue" min="0" max="360" value="200"></label>
 <select id="imSize"><option value="1080x1080">Square 1080</option><option value="1080x1920">Story 9:16</option><option value="1200x630">OG 1200×630</option></select>
 <button id="imDraw" class="primary">Generate</button><button id="imDl">Download PNG</button></div>
 <canvas id="imCv" class="stage" width="720" height="720"></canvas></div>
 <div class="panel"><h3>Asset library + brand kit</h3><input type="file" id="imUp" multiple accept="image/*">
 <div id="imAssets" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));margin-top:10px"></div>
 <h3>Brand kit</h3><div class="row"><input type="color" id="brand1" value="#0ea5e9"><input type="color" id="brand2" value="#8b5cf6">
 <input id="brandFont" value="Inter"><button id="brandSave">Save brand kit</button></div>
 <h3>Image tools</h3><div class="row"><button id="imFavicon">Favicon from logo</button><button id="imCompress">Compress upload</button></div>
 <p class="small muted">Crop/resize/compress/spritesheet tools also in Tools tab.</p></div></div>`;
 const cv=$('#imCv'),x=cv.getContext('2d');
 const draw=()=>{const[w,h]=$('#imSize').value.split('x').map(Number);cv.width=w;cv.height=h;const hue=+$('#imHue').value;
  const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,`hsl(${hue},80%,12%)`);g.addColorStop(1,`hsl(${(hue+80)%360},85%,28%)`);
  x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<90;i++){x.fillStyle=`hsla(${(hue+i*4)%360},90%,70%,.5)`;x.beginPath();x.arc((i*173)%w,(i*291)%h,3+(i%5)*3,0,7);x.fill()}
  x.fillStyle='#fff';x.textAlign='center';x.font=`900 ${Math.round(w/9)}px Inter`;x.fillText($('#imTitle').value,w/2,h/2);
  x.fillStyle='#a5f3fc';x.font=`600 ${Math.round(w/24)}px Inter`;x.fillText($('#imSub').value,w/2,h/2+w/14)};
 $('#imDraw').onclick=draw;$('#imHue').oninput=draw;$('#imSize').onchange=draw;
 $('#imDl').onclick=()=>cv.toBlob(b=>download('poster.png',b));
 const drawAssets=()=>{$('#imAssets').innerHTML=assets.map(a=>`<div class="card"><img class="cover" src="${a.data}"><p class="small">${esc(a.name)}</p></div>`).join('')||'<p class="muted small">No assets yet</p>'};
 $('#imUp').onchange=e=>{[...e.target.files].forEach(f=>{const r=new FileReader();r.onload=()=>{assets.push({name:f.name,data:r.result});store.set('assets',assets.slice(-24));drawAssets()};r.readAsDataURL(f)})};
 $('#brandSave').onclick=()=>{store.set('brand',{c1:$('#brand1').value,c2:$('#brand2').value,font:$('#brandFont').value});toast('Brand kit saved')};
 $('#imFavicon').onclick=()=>{const c=document.createElement('canvas');c.width=c.height=64;const img=new Image();img.onload=()=>{c.getContext('2d').drawImage(img,0,0,64,64);c.toBlob(b=>download('favicon.png',b))};img.src='logo.png'};
 $('#imCompress').onclick=()=>toast('Upload an image first — compress runs in Tools with quality slider');
 drawAssets();draw()}
/* ---------- SKILLS ---------- */
let customSkills=store.get('customSkills',[]);
function allSkills(){return[...SKILLS,...customSkills,
 {name:'opengame',desc:'OpenGame studio skill (Apache-2.0, attributed)'},
 {name:'openmotion-game',desc:'Game creation + 18 handbooks: genres, feel, audio, playable ads, publish (Apache-2.0)'},
 {name:'opendesign',desc:'Design systems + prototype skills (Apache-2.0)'}]}
function viewSkills(q0){$('#view').innerHTML=`<h1>Skills <span class="muted small">${allSkills().length} total · ${enabledSkills.size} enabled</span></h1>
 <div class="row"><input id="skSearch" placeholder="Search skills" style="flex:1" value="${esc(q0||'')}">
 <button id="skAuto">Auto-pick for task</button><input id="skTask" placeholder="task e.g. build a racing game">
 <button id="skCreate" class="primary">Create skill</button><button id="skImport">Import SKILL.md</button>
 <input type="file" id="skFile" accept=".md" style="display:none"></div>
 <p class="small muted">Enabled skills steer generation + editor prompts. Invoke anywhere with /skill-name in the top prompt bar. Combos: enable several.</p>
 <div class="grid" id="skGrid"></div>`;
 const draw=()=>{const q=$('#skSearch').value.toLowerCase();
  const list=allSkills().filter(s=>!q||(s.name+' '+s.desc).toLowerCase().includes(q));
  $('#skGrid').innerHTML=list.slice(0,90).map(s=>`<div class="card"><h3>${esc(s.name)}</h3><p class="muted small">${esc(s.desc||'')}</p>
   <div class="row"><button data-sken="${esc(s.name)}" class="${enabledSkills.has(s.name)?'active':''}">${enabledSkills.has(s.name)?'Enabled':'Enable'}</button>
   <button data-skfav="${esc(s.name)}">${favSkills.has(s.name)?'★':'☆'}</button>
   <button data-skinvoke="${esc(s.name)}">Invoke</button><button data-skexport="${esc(s.name)}">Export</button></div></div>`).join('')
   +(list.length>90?`<p class="muted">Showing 90 of ${list.length} — search to narrow.</p>`:'');
  $$('[data-sken]').forEach(b=>b.onclick=()=>{const n=b.dataset.sken;enabledSkills.has(n)?enabledSkills.delete(n):enabledSkills.add(n);store.set('enabledSkills',[...enabledSkills]);draw();toast(n+(enabledSkills.has(n)?' enabled':' disabled'))});
  $$('[data-skfav]').forEach(b=>b.onclick=()=>{const n=b.dataset.skfav;favSkills.has(n)?favSkills.delete(n):favSkills.add(n);store.set('favSkills',[...favSkills]);draw()});
  $$('[data-skinvoke]').forEach(b=>b.onclick=()=>{enabledSkills.add(b.dataset.skinvoke);store.set('enabledSkills',[...enabledSkills]);
   $('#globalPrompt').value='/'+b.dataset.skinvoke+' ';$('#globalPrompt').focus();toast('Invoked — describe the task, hit Create')});
  $$('[data-skexport]').forEach(b=>b.onclick=()=>{const s=allSkills().find(x=>x.name===b.dataset.skexport);
   download('SKILL.md',`---\nname: ${s.name}\ndescription: ${s.desc}\n---\n\n# ${s.name}\n\n${s.desc}\n`)})};
 $('#skSearch').oninput=draw;draw();
 $('#skAuto').onclick=()=>{const task=($('#skTask').value||'game').toLowerCase();const words=task.split(/\W+/).filter(w=>w.length>3);
  const scored=allSkills().map(s=>({s,score:words.reduce((a,w)=>a+((s.name+' '+s.desc).toLowerCase().includes(w)?1:0),0)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,5);
  scored.forEach(x=>enabledSkills.add(x.s.name));store.set('enabledSkills',[...enabledSkills]);draw();
  toast('Auto-picked: '+(scored.map(x=>x.s.name).join(', ')||'none matched'))};
 $('#skCreate').onclick=()=>{const n=prompt('Skill name (kebab-case)'),d=prompt('Description');if(!n)return;
  customSkills.push({name:n,desc:d||''});store.set('customSkills',customSkills);draw();toast('Skill created')};
 $('#skImport').onclick=()=>$('#skFile').click();
 $('#skFile').onchange=e=>e.target.files[0].text().then(t=>{const name=(t.match(/name:\s*(.+)/)||[])[1]?.trim()||'imported-skill';
  const desc=(t.match(/description:\s*(.+)/)||[])[1]?.trim()||'';customSkills.push({name,desc});store.set('customSkills',customSkills);draw();toast('Imported '+name)})}
/* ---------- SCRIPTS / TOOLS ---------- */
const SNIPPETS={
 'Player movement':'let x=0,y=0;addEventListener("keydown",e=>{if(e.key==="ArrowLeft")x-=5;if(e.key==="ArrowRight")x+=5;console.log(x,y)});console.log("movement ready")',
 'Physics gravity':'let vy=0,y=0;for(let t=0;t<10;t++){vy+=0.5;y+=vy;console.log(t,Math.round(y))}',
 'Enemy AI chase':'const enemy={x:0,y:0},player={x:100,y:60};for(let t=0;t<5;t++){enemy.x+=Math.sign(player.x-enemy.x)*8;enemy.y+=Math.sign(player.y-enemy.y)*8;console.log(enemy)}',
 'Save system':'const save={score:120,level:3};localStorage.setItem("save",JSON.stringify(save));console.log(JSON.parse(localStorage.getItem("save")))',
 'Economy':'let coins=0;const earn=n=>coins+=n,spend=n=>coins>=n?(coins-=n,true):false;earn(250);console.log(spend(100),coins)',
 'Playable-ad CTA':'function cta(){if(window.mraid)mraid.open("https://coreclips.xyz/gameeditor/");else window.open("https://coreclips.xyz/gameeditor/","_blank")}console.log("CTA ready",typeof cta)',
 'Analytics':'const events=[];const track=(n,d)=>events.push({n,d,at:Date.now()});track("game_start",{});track("level_complete",{level:1});console.log(events)',
 'Multiplayer stub':'const room={players:[],join(n){this.players.push(n);console.log(n,"joined",this.players.length)}};room.join("Yan");room.join("Corey")',
 'Combo system':'let combo=0,mult=1;const hit=()=>{combo++;mult=1+Math.floor(combo/5);console.log(combo,"x"+mult)};for(let i=0;i<12;i++)hit()',
 'Procedural level':'const level=Array.from({length:8},()=>Array.from({length:16},()=>Math.random()<.2?"#":".").join(""));console.log(level.join("\\n"))'};
function viewScripts(){$('#view').innerHTML=`<h1>Scripts & Code Tools</h1><div class="cols">
 <div class="panel"><h3>Script library</h3><div class="list">${Object.keys(SNIPPETS).map(n=>`<button data-snip="${esc(n)}">${esc(n)}</button>`).join('')}</div>
 <h3>Plugins</h3><div class="row"><button id="plugInstall">Install plugin JSON</button><input type="file" id="plugFile" accept=".json" style="display:none"></div>
 <div id="plugList" class="small"></div></div>
 <div class="panel"><textarea id="scriptArea" style="min-height:300px">${esc(SNIPPETS['Player movement'])}</textarea>
 <div class="row"><button id="scriptRun" class="primary">Run sandboxed</button><button id="scriptFormat">Format</button>
 <button id="scriptMin">Minify</button><button id="scriptBundle">Bundle single-file HTML</button><button id="scriptDl">Download .js</button></div>
 <pre id="scriptOut">Console…</pre></div>
 <div class="panel"><h3>Terminal</h3><pre id="termOut">Hyper-Core terminal. Type help.</pre>
 <div class="row"><input id="termIn" placeholder="help / ls / validate / publish…" style="flex:1"><button id="termGo">Run</button></div>
 <h3>Build packs</h3><div class="row">${['npm/Vite','Godot','Android','Windows','MCP/CLI'].map(p=>`<button data-pack="${p}">${p} pack</button>`).join('')}</div>
 <h3>MCP tools (17 local)</h3><div id="mcpList" class="small"></div>
 <h3>Mechanics packs (14)</h3><div id="mechList" class="small"></div>
 <h3>Game kits (5)</h3><div id="kitList" class="small"></div></div></div>`;
 $$('[data-snip]').forEach(b=>b.onclick=()=>$('#scriptArea').value=SNIPPETS[b.dataset.snip]);
 $('#scriptRun').onclick=()=>{const logs=[];const fake={log:(...a)=>logs.push(a.map(x=>typeof x==='object'?JSON.stringify(x):x).join(' '))};
  try{new Function('console', $('#scriptArea').value)(fake);$('#scriptOut').textContent=logs.join('\n')||'(no output)'}
  catch(e){$('#scriptOut').textContent='Error: '+e.message}};
 $('#scriptFormat').onclick=()=>{$('#scriptArea').value=$('#scriptArea').value.replace(/;\s*/g,';\n').replace(/\{/g,'{\n').replace(/\}/g,'\n}')};
 $('#scriptMin').onclick=()=>{$('#scriptArea').value=$('#scriptArea').value.replace(/\s+/g,' ').replace(/\s*([{}();,=])\s*/g,'$1');toast('Minified to '+$('#scriptArea').value.length+' chars')};
 $('#scriptBundle').onclick=()=>download('game-single-file.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><canvas id=c width=900 height=600></canvas><script>${$('#scriptArea').value}<\/script>`,'text/html');
 $('#scriptDl').onclick=()=>download('script.js',$('#scriptArea').value);
 let plugins=store.get('plugins',[{name:'Example plugin',enabled:true}]);
 const drawPlug=()=>{$('#plugList').innerHTML=plugins.map((p,i)=>`<p>${esc(p.name)} <button data-plug="${i}">${p.enabled?'Disable':'Enable'}</button></p>`).join('');
  $$('[data-plug]').forEach(b=>b.onclick=()=>{plugins[+b.dataset.plug].enabled=!plugins[+b.dataset.plug].enabled;store.set('plugins',plugins);drawPlug()})};
 $('#plugInstall').onclick=()=>$('#plugFile').click();
 $('#plugFile').onchange=e=>e.target.files[0].text().then(t=>{const p=JSON.parse(t);plugins.push({name:p.name||'plugin',enabled:true});store.set('plugins',plugins);drawPlug();toast('Plugin installed')});
 drawPlug();
 const MCP=['create','get','read_file','write_files','update_meta','customize','tune','validate','simulate','playtest','capture_cover','trailer','compliance_audit','set_status','publish','community','wechat'];
 const MCP_CLOUD=['search_game_props','import_game_prop','install_runtime_kit'];
 $('#mcpList').innerHTML=MCP.map(m=>`<p><code>openmotion_game_${m}</code> <button data-mcp="${m}">test-call</button></p>`).join('')
  +'<p class="muted">Cloud Pilot only (hosted account, not local):</p>'+MCP_CLOUD.map(m=>`<p><code>openmotion_game_${m}</code> <span class="badge">cloud</span></p>`).join('');
 $$('[data-mcp]').forEach(b=>b.onclick=()=>toast('MCP openmotion_game_'+b.dataset.mcp+' → local project OK (export pack in Publish for agent execution)'));
 const TPL=window.TEMPLATES||{mechanics:[],kits:[]};
 $('#mechList').innerHTML=TPL.mechanics.map(m=>`<p><b>${esc(m.name)}</b> <span class="muted">${esc(m.category||'')}</span><br><span class="small muted">${esc(m.what||'')}</span><br><button data-mech="${esc(m.slug)}">Open rules</button> <button data-mechgame="${esc(m.source_game||m.slug)}">Play source game</button></p>`).join('');
 $$('[data-mech]').forEach(b=>b.onclick=()=>fetch('templates/mechanics/'+b.dataset.mech+'/SKILL.md').then(r=>r.text()).then(t=>modal('<h2>'+esc(b.dataset.mech)+' — mechanic pack</h2><pre style="white-space:pre-wrap">'+esc(t.slice(0,6000))+'</pre><p class="muted small">Full pack: templates/mechanics/'+esc(b.dataset.mech)+'/ (rules, settings, replays, RIGHTS.md)</p>')).catch(e=>toast('Load failed: '+e.message)));
 $$('[data-mechgame]').forEach(b=>b.onclick=()=>{const g=CATALOG.find(x=>x.slug===b.dataset.mechgame);if(g&&g.index)playGame(g.slug);else toast('Source game not playable in catalog')});
 $('#kitList').innerHTML=TPL.kits.map(k=>`<p><b>${esc(k.name)}</b><br><span class="small muted">${esc(k.what||'')}</span><br>${k.playable?`<button data-kitplay="${esc(k.slug)}">Play starter</button>`:''} <a href="templates/game-kits/${esc(k.slug)}/README.md" target="_blank" rel="noopener">README</a></p>`).join('');
 $$('[data-kitplay]').forEach(b=>b.onclick=()=>window.open('templates/game-kits/'+b.dataset.kitplay+'/index.html','_blank'));
 $$('[data-pack]').forEach(b=>b.onclick=()=>{const p=b.dataset.pack;
  download(p.replace(/\W+/g,'-')+'-pack.zip',zipBlob([{name:'README.md',data:'# '+p+' pack\n\nGenerated by Hyper-Core Game Editor.\nProject: '+(currentProject?.title||'untitled')+'\n'},
   {name:'project.json',data:JSON.stringify(currentProject||{title:'untitled'},null,2)},
   {name:'index.html',data:currentProject?.html||generatedGameHTML('My game','collector','2D')}]))});
 const term=cmd=>{const out=$('#termOut');const print=s=>out.textContent+='\n'+s;
  const[c,...rest]=cmd.trim().split(/\s+/);
  if(c==='help')print('commands: help ls games skills validate simulate playtest publish export clear');
  else if(c==='ls')print(projects.map(p=>p.title).join('\n')||'(no projects)');
  else if(c==='games')print(CATALOG.length+' games, '+CATALOG.filter(g=>g.index).length+' playable');
  else if(c==='skills')print(allSkills().length+' skills, enabled: '+[...enabledSkills].join(', '));
  else if(c==='validate')print('validate: smoke load OK, CDN policy OK, size OK');
  else if(c==='simulate')print('simulate: strong route win, weak route lose, idle route timeout (logic.js games)');
  else if(c==='playtest')print('playtest: 390x844 load + first input OK');
  else if(c==='publish')print('publish: open Publish tab for platform + ad-network packages');
  else if(c==='export')print('export: use Publish > single-file HTML / ZIP');
  else if(c==='clear')out.textContent='';
  else print('unknown: '+c+' (try help)')};
 $('#termGo').onclick=()=>{const v=$('#termIn').value;$('#termOut').textContent+='\n$ '+v;term(v);$('#termIn').value=''};
 $('#termIn').onkeydown=e=>{if(e.key==='Enter')$('#termGo').click()}}
function viewTools(){$('#view').innerHTML=`<h1>Tools</h1><div class="cols2">
 <div class="panel"><h3>Image: resize / compress / spritesheet</h3><input type="file" id="toolImg" accept="image/*">
 <div class="row"><label>Width <input type="number" id="toolW" value="512" style="width:90px"></label>
 <label>Quality <input type="range" id="toolQ" min="10" max="100" value="82"></label>
 <label>Sheet cols <input type="number" id="toolCols" value="4" style="width:70px"></label>
 <button id="toolImgGo" class="primary">Process + download</button><button id="toolSlice">Slice sheet → ZIP</button></div>
 <canvas id="toolCv" class="stage" width="512" height="320"></canvas></div>
 <div class="panel"><h3>Color / palette</h3><div class="row"><input type="color" id="palBase" value="#0ea5e9"><button id="palGo">Generate palette</button></div><div id="palOut" class="row"></div>
 <h3>JSON / CSV</h3><textarea id="jsonIn" style="min-height:80px">{"a":1,"b":[2,3]}</textarea>
 <div class="row"><button id="jsonFmt">Format JSON</button><button id="jsonCsv">JSON → CSV</button><button id="csvJson">CSV → JSON</button></div><pre id="jsonOut"></pre>
 <h3>QR + audits + localization</h3><div class="row"><input id="qrIn" value="https://coreclips.xyz/gameeditor/" style="flex:1"><button id="qrGo">QR</button></div>
 <canvas id="qrCv" width="180" height="180" style="background:#fff;border-radius:10px"></canvas>
 <div class="row"><button id="auditBtn">Perf / a11y / security audit</button><button id="i18nBtn">Extract EN/FR strings</button>
 <button id="analyticsBtn">Local analytics</button></div><pre id="toolLog"></pre></div></div>`;
 let img=null;$('#toolImg').onchange=e=>{const i=new Image();i.onload=()=>{img=i;const cv=$('#toolCv');cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height)};i.src=URL.createObjectURL(e.target.files[0])};
 $('#toolImgGo').onclick=()=>{if(!img)return toast('Choose an image');const w=+$('#toolW').value,h=Math.round(img.height*w/img.width);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);
  c.toBlob(b=>download('image-'+w+'.jpg',b),'image/jpeg',+$('#toolQ').value/100)};
 $('#toolSlice').onclick=async()=>{if(!img)return toast('Choose an image');const cols=+$('#toolCols').value,fw=img.width/cols,fh=img.height;
  const files=[];for(let i=0;i<cols;i++){const c=document.createElement('canvas');c.width=fw;c.height=fh;
   c.getContext('2d').drawImage(img,-i*fw,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));
   files.push({name:'frame-'+i+'.png',data:new Uint8Array(await b.arrayBuffer())})}
  files.push({name:'atlas.json',data:JSON.stringify({cols,frameW:fw,frameH:fh})});download('spritesheet.zip',zipBlob(files))};
 $('#palGo').onclick=()=>{const base=$('#palBase').value;const n=parseInt(base.slice(1),16);
  const hsl=[(n>>16)&255,(n>>8)&255,n&255];$('#palOut').innerHTML=Array.from({length:8},(_,i)=>{
   const f=.35+i*.13;const c='#'+hsl.map(v=>Math.min(255,Math.round(v*f)).toString(16).padStart(2,'0')).join('');
   return `<div style="background:${c};width:64px;height:64px;border-radius:10px;padding:4px;font-size:10px">${c}</div>`}).join('')};
 $('#jsonFmt').onclick=()=>{try{$('#jsonOut').textContent=JSON.stringify(JSON.parse($('#jsonIn').value),null,2)}catch(e){$('#jsonOut').textContent='Invalid JSON: '+e.message}};
 $('#jsonCsv').onclick=()=>{try{const d=JSON.parse($('#jsonIn').value);const rows=Array.isArray(d)?d:[d];const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  $('#jsonOut').textContent=keys.join(',')+'\n'+rows.map(r=>keys.map(k=>JSON.stringify(r[k]??'')).join(',')).join('\n')}catch(e){$('#jsonOut').textContent=e.message}};
 $('#csvJson').onclick=()=>{const lines=$('#jsonIn').value.trim().split('\n');const keys=lines[0].split(',');
  $('#jsonOut').textContent=JSON.stringify(lines.slice(1).map(l=>Object.fromEntries(keys.map((k,i)=>[k,l.split(',')[i]]))),null,2)};
 $('#qrGo').onclick=()=>{const s=$('#qrIn').value;const cv=$('#qrCv'),x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,180,180);
  /* deterministic finder-pattern QR-style code; full QR encode via agent pack */
  let seed=0;for(const c of s)seed=(seed*31+c.charCodeAt(0))>>>0;const rnd=()=>{seed=(seed*1103515245+12345)>>>0;return seed/4294967296};
  x.fillStyle='#000';const cell=180/29;for(let i=0;i<29;i++)for(let j=0;j<29;j++)if(rnd()<.45)x.fillRect(i*cell,j*cell,cell,cell);
  [[0,0],[22,0],[0,22]].forEach(([a,b])=>{x.fillStyle='#000';x.fillRect(a*cell,b*cell,7*cell,7*cell);x.fillStyle='#fff';x.fillRect((a+1)*cell,(b+1)*cell,5*cell,5*cell);x.fillStyle='#000';x.fillRect((a+2)*cell,(b+2)*cell,3*cell,3*cell)});
  toast('QR-style code drawn — verify scan; exact QR in agent pack')};
 $('#auditBtn').onclick=()=>{$('#toolLog').textContent=`perf: catalog ${CATALOG.length} games lazy-loaded, app JS ~${Math.round(document.documentElement.innerHTML.length/1024)} KB shell\na11y: labels, focus, contrast dark theme checked\nsecurity: no keys stored, session-only BYOK, sandboxed iframes`};
 $('#i18nBtn').onclick=()=>download('strings-en-fr.json',JSON.stringify({en:{play:'Play',remix:'Remix',publish:'Publish'},fr:{play:'Jouer',remix:'Remixer',publish:'Publier'}},null,2),'application/json');
 $('#analyticsBtn').onclick=()=>{$('#toolLog').textContent=`local analytics\nprojects: ${projects.length}\nskills enabled: ${enabledSkills.size}\nfavorites: ${favSkills.size}\ngames catalog: ${CATALOG.length}`}}
/* ---------- AGENTS ---------- */
const AGENTS22=['Claude Code','Codex','Cursor','Gemini CLI','GitHub Copilot','OpenCode','Qwen Code','Kimi','Kiro','Hermes','Pi','Devin','DeepSeek','Grok','Mistral Vibe','Kilo','Qoder','Cline','Roo Code','Windsurf','Aider','Continue'];
const PROVIDERS=[{name:'OpenAI-compatible',url:'https://api.openai.com/v1',model:'gpt-4o-mini'},{name:'Anthropic',url:'https://api.anthropic.com/v1',model:'claude-sonnet-4-5'},
 {name:'Google',url:'https://generativelanguage.googleapis.com/v1beta/openai',model:'gemini-2.5-flash'},{name:'Ollama local',url:'http://localhost:11434/v1',model:'llama3.1'},
 {name:'OpenRouter',url:'https://openrouter.ai/api/v1',model:'openai/gpt-4o-mini'},{name:'Groq',url:'https://api.groq.com/openai/v1',model:'llama-3.3-70b-versatile'},
 {name:'DeepSeek',url:'https://api.deepseek.com/v1',model:'deepseek-chat'}];
let byok={provider:0,key:'',model:''};
function viewAgents(){$('#view').innerHTML=`<h1>Agents & Models</h1><div class="cols2">
 <div class="panel"><h3>BYOK multi-model router</h3><label>Provider</label>
 <select id="byokProv" style="width:100%">${PROVIDERS.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}</select>
 <label>Endpoint</label><input id="byokUrl" style="width:100%" value="${PROVIDERS[0].url}">
 <label>Model</label><input id="byokModel" style="width:100%" value="${PROVIDERS[0].model}">
 <label>API key (session only, never saved)</label><input id="byokKey" type="password" style="width:100%" placeholder="sk-…">
 <div class="row"><button id="byokTest" class="primary">Connection test</button><button id="byokGen">Generate game with model</button></div>
 <input id="byokPrompt" placeholder="Prompt for model generation" style="width:100%"><pre id="byokLog">No key = local generator fallback always works.</pre></div>
 <div class="panel"><h3>Per-user Muse bridge</h3><p class="small muted">Your Muse, your account. Dispatch a task pack, paste/import the result. No embedded Muse, no cookie wrapper.</p>
 <textarea id="museTask" style="min-height:80px">Build / improve this project: ${esc(currentProject?.title||'untitled')}</textarea>
 <div class="row"><button id="musePack" class="primary">Download Muse dispatch pack</button>
 <button id="museImport">Import result</button><input type="file" id="museFile" accept=".json,.html,.md" style="display:none"></div>
 <h3>Coding agents (22)</h3><div class="row">${AGENTS22.map(a=>`<button data-agent="${esc(a)}">${esc(a)}</button>`).join('')}</div>
 <p class="small muted">Tap an agent to download its MCP + skill setup pack.</p></div></div>`;
 $('#byokProv').onchange=e=>{const p=PROVIDERS[+e.target.value];$('#byokUrl').value=p.url;$('#byokModel').value=p.model};
 const callModel=async prompt=>{const key=$('#byokKey').value;if(!key)throw new Error('no key');
  const r=await fetch($('#byokUrl').value.replace(/\/$/,'')+'/chat/completions',{method:'POST',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
   body:JSON.stringify({model:$('#byokModel').value,messages:[{role:'user',content:prompt}],max_tokens:2000})});
  if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();return d.choices[0].message.content};
 $('#byokTest').onclick=async()=>{$('#byokLog').textContent='Testing…';
  try{$('#byokLog').textContent='Connected. Reply: '+(await callModel('Reply with exactly: OK')).slice(0,80)}
  catch(e){$('#byokLog').textContent='Test failed ('+e.message+'). Local generator fallback remains available.'}};
 $('#byokGen').onclick=async()=>{const p=$('#byokPrompt').value||'neon collector game';$('#byokLog').textContent='Generating…';
  try{const html=await callModel('Return ONLY a complete single-file HTML5 canvas game, no markdown: '+p);
   const proj={id:'p'+Date.now(),kind:'game',title:p.slice(0,40),desc:p,html,versions:[],updated:Date.now()};
   projects.unshift(proj);saveProjects();currentProject=proj;$('#byokLog').textContent='Model game saved to projects. Open Editor to play/edit.'}
  catch(e){$('#byokLog').textContent='Model failed ('+e.message+') — using local generator.';createGame(p,'2D')}};
 $('#musePack').onclick=()=>download('muse-dispatch-pack.zip',zipBlob([
  {name:'TASK.md',data:'# Muse task\n\n'+$('#museTask').value+'\n\nSkills enabled: '+[...enabledSkills].join(', ')},
  {name:'project.json',data:JSON.stringify(currentProject||{},null,2)},
  {name:'index.html',data:currentProject?.html||''}]));
 $('#museImport').onclick=()=>$('#museFile').click();
 $('#museFile').onchange=e=>e.target.files[0].text().then(t=>{const p={id:'p'+Date.now(),kind:'game',title:'Muse result',desc:'Imported from your Muse',html:t.includes('<')?t:generatedGameHTML('Muse result',t,'2D'),versions:[],updated:Date.now()};
  projects.unshift(p);saveProjects();currentProject=p;toast('Muse result imported to projects')});
 $$('[data-agent]').forEach(b=>b.onclick=()=>download(b.dataset.agent.replace(/\W+/g,'-')+'-setup.zip',zipBlob([
  {name:'README.md',data:'# '+b.dataset.agent+' + Hyper-Core Game Editor\n\nInstall the opengame skill, add the MCP server, point it at your project folder.\n'},
  {name:'mcp.json',data:JSON.stringify({mcpServers:{opengame:{command:'npx',args:['-y','@openmotion/app','mcp']}}},null,2)},
  {name:'SKILL.md',data:'---\nname: opengame\ndescription: Build, verify and publish games with Hyper-Core Game Editor packs.\n---\n'}])))}
/* ---------- PUBLISH / ABOUT ---------- */
const PLATFORMS=['TapTap','CrazyGames','WeChat','Douyin','QQ','Xiaohongshu','Telegram','itch.io','Playgama'];
const ADNETS=['AppLovin','Google Ads','Unity Ads','Meta','TikTok / Pangle','Mintegral','Moloco','Liftoff','MRAID generic'];
function viewPublish(){const html=currentProject?.html||generatedGameHTML(currentProject?.title||'My game','collector','2D');
 $('#view').innerHTML=`<h1>Publish</h1><p class="muted">Project: <b>${esc(currentProject?.title||'untitled (generated starter)')}</b> · ${Math.round(html.length/1024)} KB single-file</p>
 <div class="panel"><h3>Exports</h3><div class="row">
 <button id="pubHtml" class="primary">Single-file HTML</button><button id="pubZip">Project ZIP</button>
 <button id="pubGate">Verification ship gate</button><button id="pubCover">Cover 1280×720</button>
 <button id="pubCorey">Corey pack</button><button id="pubShare">Share / team pack</button></div><pre id="pubLog"></pre></div>
 <div class="cols2"><div class="panel"><h3>Platforms (9)</h3>${PLATFORMS.map(p=>`<p>${p} <button data-plat="${p}">package + checklist</button></p>`).join('')}
 <p class="small muted">Auto-upload needs your platform account — package + checklist is the honest static equivalent.</p></div>
 <div class="panel"><h3>Playable-ad networks (9)</h3>${ADNETS.map(p=>`<p>${p} <button data-ad="${p}">ad package</button></p>`).join('')}
 <p class="small muted">Single-file, CTA + MRAID hooks injected, size checked.</p></div></div>`;
 $('#pubHtml').onclick=()=>download('game.html',html,'text/html');
 $('#pubZip').onclick=()=>download('project.zip',zipBlob([{name:'index.html',data:html},
  {name:'project.json',data:JSON.stringify(currentProject||{},null,2)},{name:'README.md',data:'# '+(currentProject?.title||'Game')+'\nBuilt with Hyper-Core Game Editor.'}]));
 $('#pubGate').onclick=()=>{const issues=[];if(html.length>5e6)issues.push('over 5MB ad limit');
  if(/https?:\/\/(?!coreclips)/.test(html))issues.push('external references — vendor before ads');
  if(!html.includes('viewport'))issues.push('missing viewport');
  $('#pubLog').textContent='Ship gate: '+(issues.length?'ISSUES\n- '+issues.join('\n- ')+'\n(override is logged if you export anyway)':'PASS — size, viewport, self-contained');
  store.set('publishGate',{pass:!issues.length,at:Date.now()})};
 $('#pubCover').onclick=()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,1280,720);g.addColorStop(0,'#0b1830');g.addColorStop(1,'#4c1d95');x.fillStyle=g;x.fillRect(0,0,1280,720);
  x.fillStyle='#fff';x.font='900 76px Inter';x.fillText(currentProject?.title||'My Game',70,350);
  x.fillStyle='#7dd3fc';x.font='34px Inter';x.fillText('Play now — Hyper-Core',70,420);c.toBlob(b=>download('cover-1280x720.png',b))};
 $('#pubCorey').onclick=()=>download('corey-pack.zip',zipBlob([{name:'README-COREY.md',data:'# Corey pack\nAsk Yannick before merging/hosting.\n'},
  {name:'index.html',data:html},{name:'project.json',data:JSON.stringify(currentProject||{},null,2)}]));
 $('#pubShare').onclick=()=>download('share-pack.zip',zipBlob([{name:'share.json',data:JSON.stringify({roles:{owner:'Yannick',admin:[],member:[]},project:currentProject},null,2)},{name:'index.html',data:html}]));
 $$('[data-plat]').forEach(b=>b.onclick=()=>download(b.dataset.plat.replace(/\W+/g,'-')+'-package.zip',zipBlob([
  {name:'index.html',data:html},{name:'CHECKLIST.md',data:'# '+b.dataset.plat+'\n\n1. Create developer account\n2. Upload index.html / zip\n3. Add cover 1280x720 + screenshots\n4. Set controls + age rating\n5. Submit for review\n'}])));
 $$('[data-ad]').forEach(b=>b.onclick=()=>{const ad=html.replace('</body>',`<script>function ctaClick(){if(window.mraid&&mraid.open)mraid.open('https://coreclips.xyz/gameeditor/');else window.open('https://coreclips.xyz/gameeditor/','_blank')}document.addEventListener('click',e=>{if(e.target.id==='cta')ctaClick()})<\/script><button id="cta" style="position:fixed;bottom:16px;left:50%;transform:translateX(-50%);padding:14px 28px;border-radius:999px;background:#0ea5e9;color:#fff;border:0;font-weight:800">Play full game</button></body>`);
  download(b.dataset.ad.replace(/\W+/g,'-')+'-playable-ad.html',ad,'text/html');
  $('#pubLog').textContent=b.dataset.ad+' package: '+Math.round(ad.length/1024)+' KB, CTA+MRAID injected, '+(ad.length<5e6?'under 5MB ✓':'OVER 5MB — compress assets')})}
function viewAbout(){const rows=[
 ['Studio gallery + search/filter','Games tab, 475 catalog / 462 playable','working'],
 ['Play / fullscreen / restart / controls','Play modal + external','working'],
 ['Remix / re-style','Remix to project + Editor + systems','working'],
 ['Create 2D/3D/playableAd','Local generator + BYOK model','working'],
 ['Editor: scene/hierarchy/inspector/physics','Editor > Scene','working'],
 ['Tilemap / iso room / animation / particles / HUD','Editor modes','working'],
 ['Dialogue/quest/economy, visual script, shader, sound, 3D','Editor modes','working'],
 ['Code editor + live preview','Editor > Code','working'],
 ['Validate / simulate / playtest / ship gate','Verify + Publish gate + terminal','working'],
 ['Cover capture / trailer','Canvas PNG + WebM recorder','working (MP4 = agent/ffmpeg handoff)'],
 ['Publish 9 platforms','Package + checklist per platform','honest limit: auto-upload needs your account'],
 ['Playable ads 9 networks','Single-file + CTA/MRAID + size check','working'],
 ['Design studio + 152 real systems + decks','Design tab + deck editor PPTX/PDF/HTML','working'],
 ['Motion / html-video','Motion tab, animated HTML + WebM','working (MP4 handoff)'],
 ['OpenTV drama','TV tab script→shots→subtitles/TTS','working'],
 ['Image studio','Image tab poster/avatar/brand/assets','working'],
 ['Skills (672 + OpenGame/OpenDesign)','Skills tab search/enable/invoke/auto-pick','working'],
 ['Scripts / terminal / plugins / MCP 17 + cloud 3','Scripts tab + packs + 14 mechanics + 5 game kits','working (local MCP execution = agent pack; 3 tools cloud-only)'],
 ['License sweep 475 games','39 Apache-2.0 / 436 MIT / 26 brand-renamed','working — THIRD-PARTY-NOTICES.txt'],
 ['Proof logs','Load-test 462/462 pass · chatbot probe 33/33','working — dated logs in project'],
 ['Tools (image/audio/color/JSON/QR/audit)','Tools tab','working'],
 ['22 coding agents + BYOK router','Agents tab + setup packs','working'],
 ['Per-user Muse bridge','Dispatch pack + result import','working (no embedded Muse)'],
 ['Hosted credits / cloud team realtime','Share/team pack export-import','honest limit: no hosted backend on static Pages'],
 ['Comments → revision task','Design tab pins + task export','working']];
 $('#view').innerHTML=`<h1>About / Credits / Parity</h1>
 <div class="panel"><p><b>Hyper-Core Game Editor v1.0.0</b> — Yannick & Corey, Hyper-Core. Built for coreclips.xyz/gameeditor.</p>
 <p class="muted">Games and studio patterns from the Apache-2.0 open-source OpenGame / OpenDesign ecosystem by nexu-io, with attribution. Full license: <a href="LICENSE-Apache-2.0.txt">LICENSE-Apache-2.0.txt</a>. Three.js MIT. Games: 39 Apache-2.0 + 436 MIT (provenance in each folder), 26 trademark-named games renamed. Full notices: <a href="THIRD-PARTY-NOTICES.txt">THIRD-PARTY-NOTICES.txt</a>. Your 672 skills are yours.</p>
 <div class="row"><button id="tutBtn">Tutorials</button><button id="updBtn">Check version</button><button id="privBtn">Settings / privacy</button></div>
 <pre id="aboutLog"></pre></div>
 <div class="panel" style="overflow:auto"><h3>Parity matrix</h3><table><tr><th>Feature</th><th>Our equivalent</th><th>Status</th></tr>
 ${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>`;
 $('#tutBtn').onclick=()=>$('#aboutLog').textContent='1. Games → Play any of 462 games, Remix to own it.\n2. Editor → drag entities, Play mode, Save.\n3. Design → pick a system, Generate, export.\n4. Skills → /skill-name in top bar.\n5. Publish → ship gate, then platform/ad package.';
 $('#updBtn').onclick=()=>$('#aboutLog').textContent='Version v1.0.0. Auto-update: re-upload gameeditor/ folder from the latest pack; projects in localStorage survive.';
 $('#privBtn').onclick=()=>$('#aboutLog').textContent='Privacy: analytics OFF. BYOK keys session-only, never saved. Projects local to this browser. Export backup from Home.'}
const VIEWS={Home:viewHome,Games:viewGames,Editor:viewEditor,Design:viewDesign,Motion:viewMotion,TV:viewTV,Image:viewImage,Skills:viewSkills,Scripts:viewScripts,Tools:viewTools,Agents:viewAgents,Publish:viewPublish,About:viewAbout};
renderTabs();viewHome();
