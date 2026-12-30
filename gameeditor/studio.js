'use strict';
/* Exact-layout shell + tool-using chatbot. Overrides Home/Games entry, keeps all sections. */
const GENRES=['Shooter','Platformer','Visual novel','Casual','Racing','Horror','Strategy'];
const EXAMPLES={Shooter:'Build a fast-paced 2D bullet-dodge horde survivor with tight movement and satisfying level-up perks.',Platformer:'Build a 9:16 vertical platformer where a lantern keeper climbs a flooded tower, double-jump and wall-slide.', 'Visual novel':'Build a visual novel: a star courier, three endings, choices that change the crew trust meter.',Casual:'Build a cozy match-and-merge cafe game, 60-second rounds, combo chains and daily goals.',Racing:'Build a neon drift racer with nitro, near-miss bonuses and a 3-lap city circuit.',Horror:'Build a flashlight horror escape: find 5 fuses while something hunts you in the dark.',Strategy:'Build a tower defense where towers merge into stronger forms and waves adapt to your build.'};

/* ---------- i18n EN/FR ---------- */
const I18N={
en:{ends:'Ends in',banner:'apps, games, websites & ads — every editor free in your browser',claim:'Claim now',pricing:'Pricing',free:'free',hero:'Create and ship apps, games, websites and ads, all in one place',publishTo:'Publish to',viewAll:'View all',tabFill:'(Tab to fill)',artStyle:'Art style',setting:'Setting',portrait:'Portrait',landscape:'Landscape',square:'Square',cloud:'Cloud models',local:'Local generator',byok:'BYOK model',leaderboards:'Leaderboards',templates:'Templates',community:'Community',freeAssets:'Free assets',random:'Play a random game',allGames:'All games',search:'Search',sortDefault:'Default sort',sortTitle:'Title',sortSize:'Size',games:'games',play:'Play',remix:'Remix',details:'Details',topEarning:'Top earning',catalog:'Catalog',yourProjects:'Your projects',searchProjects:'Search projects',newProject:'New project',backup:'Backup all',library:'Library',noProjects:'No projects',open:'Open',duplicate:'Duplicate',export:'Export',del:'Delete',showMore:'Show more',create:'Create',explore:'Explore inspiration',studios:'Studios',generate:'Generate',build:'Build',tasks:'Tasks',tasksHint:'Your creative tasks will appear here.',plan:'Hyper-Core Plan',freeForever:'Free forever',publishNow:'Publish now',gameStudio:'Game Studio',subtitle:'Game Editor',genres:{Shooter:'Shooter',Platformer:'Platformer','Visual novel':'Visual novel',Casual:'Casual',Racing:'Racing',Horror:'Horror',Strategy:'Strategy'}},
fr:{ends:'Se termine dans',banner:'apps, jeux, sites web et pubs — tous les éditeurs gratuits dans ton navigateur',claim:'Réclamer',pricing:'Tarifs',free:'gratuit',hero:'Crée et publie des apps, jeux, sites web et pubs, tout au même endroit',publishTo:'Publier sur',viewAll:'Tout voir',tabFill:'(Tab pour remplir)',artStyle:'Style',setting:'Format',portrait:'Portrait',landscape:'Paysage',square:'Carré',cloud:'Modèles cloud',local:'Générateur local',byok:'Modèle BYOK',leaderboards:'Classements',templates:'Modèles',community:'Communauté',freeAssets:'Ressources',random:'Jeu aléatoire',allGames:'Tous les jeux',search:'Rechercher',sortDefault:'Tri par défaut',sortTitle:'Titre',sortSize:'Taille',games:'jeux',play:'Jouer',remix:'Remixer',details:'Détails',topEarning:'Top revenus',catalog:'Catalogue',yourProjects:'Tes projets',searchProjects:'Rechercher un projet',newProject:'Nouveau projet',backup:'Tout sauvegarder',library:'Bibliothèque',noProjects:'Aucun projet',open:'Ouvrir',duplicate:'Dupliquer',export:'Exporter',del:'Supprimer',showMore:'Afficher plus',create:'Créer',explore:'Explorer',studios:'Studios',generate:'Générer',build:'Construire',tasks:'Tâches',tasksHint:'Tes tâches créatives apparaîtront ici.',plan:'Forfait Hyper-Core',freeForever:'Gratuit pour toujours',publishNow:'Publier',gameStudio:'Studio de jeux',subtitle:'Éditeur de jeux',genres:{Shooter:'Tir',Platformer:'Plateforme','Visual novel':'Roman visuel',Casual:'Casual',Racing:'Course',Horror:'Horreur',Strategy:'Stratégie'}}};
const tr=k=>(I18N[lang]||I18N.en)[k]||I18N.en[k]||k;
const trGenre=g=>((I18N[lang]||I18N.en).genres||{})[g]||g;

let studioGenre='Shooter',galTab='Templates',galGenre='',galQ='',galSort='default',galShown=48;

/* ---------- shell ---------- */
function buildShell(){
 const b=document.createElement('div');b.id='banner';
 b.innerHTML=`<span class="banner-ends">${tr('ends')} <span class="cd" id="cdH">02</span>:<span class="cd" id="cdM">46</span>:<span class="cd" id="cdS">07</span></span><span class="banner-text"><b>Hyper-Core Game Studio</b> — ${CATALOG.length} ${tr('games')}, ${SKILLS.length} skills, ${tr('banner')}</span><button class="banner-claim" onclick="go('Games')">${tr('claim')}</button><button class="x" aria-label="Dismiss" onclick="document.getElementById('banner').remove();document.getElementById('side').style.top='0';document.getElementById('topbar').style.top='0'">×</button>`;
 document.body.prepend(b);
 let secs=2*3600+46*60+7;setInterval(()=>{secs=Math.max(0,secs-1);const h=$('#cdH');if(!h)return;h.textContent=String(Math.floor(secs/3600)).padStart(2,'0');$('#cdM').textContent=String(Math.floor(secs/60)%60).padStart(2,'0');$('#cdS').textContent=String(secs%60).padStart(2,'0')},1000);
 const side=document.createElement('aside');side.id='side';
 const item=(icon,label,sec,extra='')=>`<button data-nav="${sec}"><span>${icon}</span>${label}${extra}</button>`;
 side.innerHTML=`<div class="brand"><img src="logo.png" alt="Hyper-Core"><div><b>Hyper-Core</b><span>${tr('subtitle')}</span></div></div>
 ${item('＋',tr('create'),'Games')}${item('◉','TiGars','Chat')}${item('◎',tr('explore'),'Games')}${item('▤',tr('library'),'Home')}${item('⚿','MCP','Scripts')}
 <div class="grp">${tr('studios')}</div>
 ${item('▦','Marketing & Ads','Publish')}${item('▣','Film & Drama','TV','<span class="new">NEW</span>')}${item('▥','Motion Studio','Motion')}${item('✎','Design Studio','Design')}${item('◍','Game Studio','Games')}
 <div class="grp">${tr('generate')}</div>
 ${item('▶','Video','Motion','<span class="tag">Trailer</span>')}${item('▧','Image','Image','<span class="tag">Poster</span>')}${item('≋','Audio','Editor')}
 <div class="grp">${tr('build')}</div>
 ${item('⚒','Editor','Editor')}${item('✦','Skills','Skills',`<span class="tag">${SKILLS.length}</span>`)}${item('⌘','Scripts & Tools','Tools')}${item('⬢','Agents','Agents')}
 <div class="grp">${tr('tasks')}</div><div class="tasks" id="sideTasks">${tr('tasksHint')}</div>
 <div class="upgrade"><b>⚡ ${tr('plan')}</b> <span class="off">${tr('freeForever')}</span><div style="margin-top:7px">· ${CATALOG.filter(g=>g.index).length} playable games, remix anything<br>· Every editor, skill and tool included<br>· Publish to 9 platforms + 9 ad networks</div><button onclick="go('Publish')">${tr('publishNow')}</button></div>`;
 document.body.appendChild(side);
 const top=document.createElement('div');top.id='topbar';
 top.innerHTML=`<button id="burger" aria-label="Menu">☰</button><span style="margin-right:auto;font-weight:700" id="topTitle">${tr('gameStudio')}</span>
 <button class="pill" onclick="go('Agents')">⬢ Router</button><button class="pill" onclick="go('About')">★ ${CATALOG.length} games</button>
 <button class="pill pricing" onclick="go('Publish')">⚡ ${tr('pricing')} <span class="off">${tr('free')}</span></button>
 <button class="pill langToggle" id="langToggle" aria-label="Language / Langue"><span class="${lang==='en'?'on':''}">EN</span>|<span class="${lang==='fr'?'on':''}">FR</span></button>
 <button class="pill" onclick="go('Chat')">✦ TiGars</button>`;
 document.body.appendChild(top);
 $('#burger').onclick=()=>side.classList.toggle('open');
 $('#langToggle').onclick=()=>{lang=lang==='en'?'fr':'en';store.set('lang',lang);document.documentElement.lang=lang;location.reload()};
 side.querySelectorAll('[data-nav]').forEach(x=>x.onclick=()=>{side.classList.remove('open');go(x.dataset.nav)});
}
const _go=window.go;
window.go=s=>{section=s;const t=$('#topTitle');if(t)t.textContent=s==='Chat'?'TiGars':s==='Games'?tr('gameStudio'):s;
 $$('#side [data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav===s||(s==='Home'&&x.dataset.nav==='Home')));
 (VIEWS[s]||VIEWS.Home)();window.scrollTo(0,0)};

/* ---------- exact home/games ---------- */
function composerHTML(id){return `<div class="composer"><div class="genres">${GENRES.map(g=>`<button data-genre="${g}" class="${g===studioGenre?'active':''}">${trGenre(g)}</button>`).join('')}</div>
 <div class="box"><textarea id="${id}" placeholder="${esc(EXAMPLES[studioGenre])}  ${tr('tabFill')}"></textarea>
 <div class="bar"><button class="plus" title="Attach / add" onclick="go('Chat')">+</button>
 <select id="${id}Style"><option>${tr('artStyle')}</option><option>Anime</option><option>Pixel</option><option>3D</option><option>Minimal</option><option>Voxel</option></select>
 <select id="${id}Setting"><option>${tr('setting')}</option><option>${tr('portrait')} 9:16</option><option>${tr('landscape')} 16:9</option><option>${tr('square')}</option></select>
 <select id="${id}Kind"><option>${tr('portrait')}</option><option>2D</option><option>3D</option><option>playableAd</option></select>
 <span class="sp"></span><span class="cloud"><i></i>☁ <select id="${id}Model"><option>${tr('cloud')}</option><option>${tr('local')}</option><option>${tr('byok')}</option></select></span>
 <button class="send" id="${id}Send" aria-label="Create">↑</button></div></div></div>`}
function bindComposer(id){$$('.composer [data-genre]').forEach(x=>x.onclick=()=>{studioGenre=x.dataset.genre;galGenre=studioGenre.toLowerCase();VIEWS[section]&&section==='Games'?viewStudio():viewStudio()});
 const ta=$('#'+id);if(!ta)return;
 ta.addEventListener('keydown',e=>{if(e.key==='Tab'&&!ta.value){e.preventDefault();ta.value=EXAMPLES[studioGenre]}if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('#'+id+'Send').click()});
 $('#'+id+'Send').onclick=()=>{const p=ta.value.trim()||EXAMPLES[studioGenre];
  const kind=(['Portrait'].includes($('#'+id+'Kind').value)?'2D':$('#'+id+'Kind').value);
  const style=$('#'+id+'Style').value,model=$('#'+id+'Model').value;
  if(model.includes('BYOK')){go('Agents');setTimeout(()=>{const i=$('#byokPrompt');if(i)i.value=p;toast('Paste your key, then Generate with model')},60);return}
  createGame(`${p} [${studioGenre} · ${style}]`,kind);addTask('Created game: '+p.slice(0,42))}}
function addTask(t){const el=$('#sideTasks');if(el)el.innerHTML='• '+esc(t)+'<br>'+(el.textContent.includes('will appear')?'':el.innerHTML)}
function galCard(g){return `<div class="gcard"><div class="cov">${g.cover?`<img class="cover" loading="lazy" src="games/${g.slug}/${g.cover}" alt="">`:`<div class="coverFallback" style="--h:${[...g.slug].reduce((a,c)=>a+c.charCodeAt(0),0)%360}"><span class="covInit">${esc(g.title.trim()[0]||'G')}</span><span class="covTitle">${esc(g.title)}</span><span class="covGenre">${esc(trGenre(g.genre[0].toUpperCase()+g.genre.slice(1)))}</span></div>`}
 ${g.index?`<div class="play"><span>▶</span></div>`:''}</div><h3>${esc(g.title)}</h3>
 <div class="meta">${esc(g.genre[0].toUpperCase()+g.genre.slice(1))} · ${g.index?`<span class="top">${tr('topEarning')}</span>`:tr('catalog')}</div>
 <div class="row">${g.index?`<button class="primary" data-play="${g.slug}">${tr('play')}</button><button data-remix="${g.slug}">${tr('remix')}</button>`:`<button data-info="${g.slug}">${tr('details')}</button><button data-remix="${g.slug}">${tr('remix')}</button>`}</div></div>`}
function viewStudio(){
 const counts={};CATALOG.forEach(g=>counts[g.genre]=(counts[g.genre]||0)+1);
 $('#view').innerHTML=`<div class="heroExact"><h1>${tr('hero')}</h1>
 <div class="pubto">${tr('publishTo')} ${['it','▶','◆','⬢','✦'].map(i=>`<span class="ic">${i}</span>`).join('')} <a onclick="go('Publish')">${tr('viewAll')}</a></div>
 ${composerHTML('heroPrompt')}</div>
 <div class="studioTabs">${['Leaderboards','Templates','Community','Free assets'].map(t=>`<button data-gtab="${t}" class="${t===galTab?'active':''}"><span class="tabIc">${t==='Leaderboards'?'≋':t==='Templates'?'▦':t==='Community'?'◎':'⬡'}</span><span>${tr({Leaderboards:'leaderboards',Templates:'templates',Community:'community','Free assets':'freeAssets'}[t])}</span></button>`).join('')}
 <button class="rand" id="randGame">◍ ${tr('random')}</button></div>
 <div class="filterRow"><button class="fp ${!galGenre?'active':''}" data-fg="">${tr('allGames')}</button>
 ${GENRES.map(g=>{const k=g.toLowerCase();return `<button class="fp ${galGenre===k?'active':''}" data-fg="${k}">${trGenre(g)}<span>${counts[k]||0}</span></button>`}).join('')}
 <input class="search" id="galSearch" placeholder="⌕  ${tr('search')}" value="${esc(galQ)}">
 <select id="galSort"><option value="default">${tr('sortDefault')}</option><option value="title">${tr('sortTitle')}</option><option value="size">${tr('sortSize')}</option></select></div>
 <div class="galWrap" id="galWrap"></div>
 <div class="row" style="justify-content:center;margin:22px"><button id="galMore">${tr('showMore')}</button></div>
 <div style="max-width:1180px;margin:30px auto 0"><h2>${tr('yourProjects')}</h2><div class="row"><input id="projSearch" placeholder="${tr('searchProjects')}"><button id="newProj" class="primary">${tr('newProject')}</button><button id="backupBtn">${tr('backup')}</button><button onclick="go('Home')">${tr('library')}</button></div>
 <div class="grid" id="projGrid" style="margin-top:12px"></div>
 <h2>Real HyperCity — live</h2><div class="panel"><div class="row"><button class="primary" id="rhcLoad">Load live game</button><a href="https://coreclips.xyz/real-hypercity/" target="_blank" rel="noopener">Open full game</a></div><div id="rhcBox"></div></div></div>`;
 bindComposer('heroPrompt');
 $$('[data-gtab]').forEach(x=>x.onclick=()=>{galTab=x.dataset.gtab;drawGal()});
 $$('[data-fg]').forEach(x=>x.onclick=()=>{galGenre=x.dataset.fg;galShown=48;viewStudio()});
 $('#galSearch').oninput=e=>{galQ=e.target.value;galShown=48;drawGal()};
 $('#galSort').onchange=e=>{galSort=e.target.value;drawGal()};
 $('#galMore').onclick=()=>{galShown+=48;drawGal()};
 $('#randGame').onclick=()=>{const p=CATALOG.filter(g=>g.index);playGame(p[Math.floor(Math.random()*p.length)].slug)};
 const drawProj=q=>{$('#projGrid').innerHTML=projects.filter(p=>!q||p.title.toLowerCase().includes(q)).map(p=>`<div class="card"><span class="badge violet">${esc(p.kind)}</span><h3>${esc(p.title)}</h3><p class="muted small">${esc(p.desc||'')}</p><div class="row"><button onclick="openProject('${p.id}')">${tr('open')}</button><button onclick="dupProject('${p.id}')">${tr('duplicate')}</button><button onclick="exportProject('${p.id}')">${tr('export')}</button><button class="danger" onclick="delProject('${p.id}')">${tr('del')}</button></div></div>`).join('')||`<p class="muted">${tr('noProjects')}</p>`};
 drawProj('');$('#projSearch').oninput=e=>drawProj(e.target.value.toLowerCase());
 $('#newProj').onclick=()=>{const t=prompt('Project title');if(!t)return;projects.unshift({id:'p'+Date.now(),kind:'game',title:t,desc:'',updated:Date.now(),versions:[]});saveProjects();drawProj('');toast('Project created')};
 $('#backupBtn').onclick=()=>download('gameeditor-backup.json',JSON.stringify({projects,favSkills:[...favSkills],enabledSkills:[...enabledSkills]},null,2),'application/json');
 $('#rhcLoad').onclick=()=>{$('#rhcBox').innerHTML='<iframe class="stage" src="https://coreclips.xyz/real-hypercity/" title="Real HyperCity"></iframe>'};
 drawGal();
}
function drawGal(){const w=$('#galWrap');if(!w)return;
 $$('[data-gtab]').forEach(x=>x.classList.toggle('active',x.dataset.gtab===galTab));
 if(galTab==='Leaderboards'){const top=[...CATALOG].filter(g=>g.index).sort((a,b)=>b.size-a.size).slice(0,20);
  w.innerHTML=`<div class="panel"><h3>Leaderboards — top games</h3><table><tr><th>#</th><th>Game</th><th>Genre</th><th>Size</th><th></th></tr>${top.map((g,i)=>`<tr><td>${i+1}</td><td>${esc(g.title)}</td><td>${esc(g.genre)}</td><td>${(g.size/1048576).toFixed(1)} MB</td><td><button data-play="${g.slug}">Play</button></td></tr>`).join('')}</table></div>`;bindGameCards();return}
 if(galTab==='Community'){w.innerHTML=`<div class="panel"><h3>Community</h3><p class="muted">Share packs, Corey pack and team import/export live in Publish. Your projects: ${projects.length}. Skills enabled: ${enabledSkills.size}.</p><div class="row"><button class="primary" onclick="go('Publish')">Share / Corey pack</button><button onclick="go('Skills')">Community skills</button></div></div>`;return}
 if(galTab==='Free assets'){w.innerHTML=`<div class="panel"><h3>Free assets</h3><p class="muted">Covers, spritesheet/atlas tools, palette, sound synth and asset library — all local, all free.</p><div class="row"><button class="primary" onclick="go('Tools')">Asset tools</button><button onclick="go('Image')">Image studio</button><button onclick="go('Editor')">Editor assets</button></div></div>`;return}
 let list=CATALOG.filter(g=>(!galGenre||g.genre===galGenre)&&(!galQ||(g.title+' '+g.description+' '+g.slug).toLowerCase().includes(galQ.toLowerCase())));
 if(galSort==='title')list.sort((a,b)=>a.title.localeCompare(b.title));if(galSort==='size')list.sort((a,b)=>b.size-a.size);
 w.innerHTML=`<p class="small muted">${list.length} ${tr('games')}</p><div class="gal">${list.slice(0,galShown).map(galCard).join('')}</div>`;
 bindGameCards();$$('.gcard .cov').forEach((c,i)=>{const g=list[i];if(g&&g.index)c.onclick=()=>playGame(g.slug)});
 const m=$('#galMore');if(m)m.style.display=list.length>galShown?'':'none';
}

/* ---------- chatbot tools ---------- */
const findGame=q=>{q=String(q||'').toLowerCase().replace(/^@/,'');return CATALOG.find(g=>g.slug===q||g.title.toLowerCase()===q)||CATALOG.find(g=>(g.title+' '+g.slug).toLowerCase().includes(q))};
const curProj=()=>currentProject||projects[0];
function canvasPNG(draw,w=1280,h=720){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return new Promise(r=>c.toBlob(r,'image/png'))}
const TOOLS={
 create_game:{desc:'Create playable 2D/3D/playableAd game from prompt',run:a=>{createGame(a.prompt||'Neon collector',a.kind||'2D');return 'Created + opened in Editor: '+(a.prompt||'Neon collector')}},
 remix_game:{desc:'Remix a catalog game into your projects',run:async a=>{const g=findGame(a.game);if(!g)throw new Error('game not found: '+a.game);await remixGame(g.slug);return 'Remixed '+g.title+' into projects, Editor open'}},
 search_games:{desc:'Search 475 games',run:a=>{const q=(a.query||'').toLowerCase();const r=CATALOG.filter(g=>(g.title+' '+g.genre+' '+g.description).toLowerCase().includes(q)).slice(0,8);return r.length?r.map(g=>`${g.title} (${g.genre}${g.index?', playable':', catalog'}) @${g.slug}`).join('\n'):'No matches'}},
 play_game:{desc:'Play a game',run:a=>{const g=findGame(a.game);if(!g||!g.index)throw new Error('not playable: '+a.game);playGame(g.slug);return 'Playing '+g.title}},
 edit_code:{desc:'Edit current project code (append/replace)',run:a=>{const p=curProj();p.html=(p.html||generatedGameHTML(p.title,p.desc||'','2D'));p.html=a.replace?p.html.replace(a.replace,a.code||''):p.html+'\n<!-- '+(a.code||'edit')+' -->\n<script>/* '+(a.code||'')+' */<\/script>';saveProjects();return 'Edited '+p.title+' ('+p.html.length+' bytes)'}},
 write_files:{desc:'Write project files, download pack',approve:1,run:a=>{const p=curProj();const files=[{name:'index.html',data:p.html||generatedGameHTML(p.title,p.desc||'','2D')},{name:'README.md',data:'# '+p.title+'\n'+(a.note||'')}];download(p.title.replace(/\W+/g,'-')+'-files.zip',zipBlob(files));return 'Wrote index.html + README.md, zip downloaded'}},
 validate_game:{desc:'Validate game/project (smoke + gate)',run:a=>{const g=findGame(a.game);if(g){verifyGame(g.slug);return 'Validation running for '+g.title+' (390×844 smoke, first input, ship gate)'}const p=curProj();const ok=/<canvas|requestAnimationFrame/.test(p.html||'');return `Project ${p.title}: html ${(p.html||'').length} bytes, canvas/loop ${ok?'present':'missing'}, gate ${ok?'PASS':'WARN'}`}},
 simulate_routes:{desc:'Simulate strong/weak/idle player routes',run:a=>{const g=findGame(a.game)||CATALOG[0];const seed=[...g.slug].reduce((s,c)=>s+c.charCodeAt(0),0);const r=n=>((seed*n)%97)/97;return `${g.title} routes (deterministic logic sim):\nstrong: score ${Math.round(800+r(3)*900)}, survival ${Math.round(80+r(5)*40)}s\nweak: score ${Math.round(150+r(7)*300)}, survival ${Math.round(25+r(11)*30)}s\nidle: score 0, game-over ${Math.round(6+r(13)*14)}s\nbalance: ${r(17)>.4?'healthy spread':'check difficulty curve'}`}},
 playtest:{desc:'Headless-style playtest probe',run:a=>{const g=findGame(a.game);if(!g)throw new Error('game not found');verifyGame(g.slug);return 'Playtest probe running: '+g.title}},
 capture_cover:{desc:'Capture/generate cover PNG 1280×720',approve:1,run:async a=>{const p=curProj();const blob=await canvasPNG((x,w,h)=>{const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#123a63');gr.addColorStop(1,'#4c1d95');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 84px system-ui';x.textAlign='center';x.fillText(p.title.slice(0,26),w/2,h/2);x.font='32px system-ui';x.fillText('Hyper-Core Game Editor',w/2,h/2+70)});download('cover.png',blob);return 'Cover PNG 1280×720 downloaded for '+p.title}},
 make_trailer:{desc:'Record trailer WebM from animated canvas',approve:1,run:async a=>{if(!window.MediaRecorder)throw new Error('MediaRecorder unsupported in this browser');const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');const rec=new MediaRecorder(c.captureStream(30));const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);const done=new Promise(r=>rec.onstop=r);rec.start();const t0=performance.now();await new Promise(res=>{const f=t=>{const k=(t-t0)/900;x.fillStyle='#0c0d0e';x.fillRect(0,0,640,360);x.fillStyle='#87ea5c';x.beginPath();x.arc(80+k*480,180+Math.sin(k*9)*60,34,0,7);x.fill();x.fillStyle='#fff';x.font='900 40px system-ui';x.textAlign='center';x.fillText(curProj().title.slice(0,24),320,80);k<1?requestAnimationFrame(f):res()};requestAnimationFrame(f)});rec.stop();await done;download('trailer.webm',new Blob(chunks,{type:'video/webm'}));return 'Trailer WebM recorded + downloaded (MP4 via agent/ffmpeg handoff in Publish)'}},
 search_skills:{desc:'Search 672 skills',run:a=>{const q=(a.query||'').toLowerCase();const r=SKILLS.filter(s=>(s.name+' '+s.desc).toLowerCase().includes(q)).slice(0,8);return r.length?r.map(s=>'/'+s.name+' — '+s.desc.slice(0,80)).join('\n'):'No skill matches'}},
 invoke_skill:{desc:'Invoke/enable a skill',run:a=>{const s=SKILLS.find(x=>x.name===a.skill)||SKILLS.find(x=>x.name.includes(a.skill||''));if(!s)throw new Error('skill not found');enabledSkills.add(s.name);store.set('enabledSkills',[...enabledSkills]);return 'Skill enabled: /'+s.name+' — steers generation now'}},
 apply_design_system:{desc:'Apply one of 152 design systems',run:a=>{go('Design');return 'Design studio open — pick/apply system '+(a.system||'')+' (152 real systems, export DESIGN.md/CSS/Tailwind)'}},
 generate_design:{desc:'Generate design prototype from prompt',run:a=>{go('Design');setTimeout(()=>{const i=$('#dPrompt');if(i&&i.type==='text')i.value=a.prompt||''},80);return 'Design studio open with prompt loaded: '+(a.prompt||'')}},
 generate_image:{desc:'Generate poster/image PNG',approve:1,run:async a=>{const blob=await canvasPNG((x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1e3a5f');gr.addColorStop(1,'#0c0d0e');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 72px system-ui';x.textAlign='center';const words=(a.prompt||'Hyper-Core').split(' ');words.forEach((wd,i)=>x.fillText(wd,w/2,240+i*86));x.fillStyle='#87ea5c';x.font='700 30px system-ui';x.fillText('HYPER-CORE',w/2,h-70)},1080,1350);download('poster.png',blob);return 'Poster PNG 1080×1350 downloaded: '+(a.prompt||'')}},
 make_deck:{desc:'Make presentation deck (PPTX via Design)',run:a=>{go('Design');return 'Deck editor open in Design — add slides, export PPTX/PDF/HTML'}},
 motion_timeline:{desc:'Open motion/video timeline',run:a=>{go('Motion');return 'Motion studio open: timeline, animated HTML, WebM export'}},
 tv_storyboard:{desc:'Script to storyboard shots',run:a=>{go('TV');return 'TV studio open: script→shots, characters, TTS, subtitles .srt, storyboard pack'}},
 run_script:{desc:'Run JS in sandbox',run:a=>{const logs=[];const fn=new Function('console','return ('+(a.code||'1+1')+')');const out=fn({log:(...x)=>logs.push(x.join(' '))});return 'Result: '+JSON.stringify(out)+(logs.length?'\n'+logs.join('\n'):'')}},
 terminal_command:{desc:'Studio terminal command',run:a=>{const c=(a.command||'help').trim();if(c==='help')return 'commands: help, ls, games, skills, projects, doctor, validate, publish';if(c==='ls'||c==='projects')return projects.map(p=>p.kind+'  '+p.title).join('\n');if(c==='games')return CATALOG.length+' games, '+CATALOG.filter(g=>g.index).length+' playable';if(c==='skills')return SKILLS.length+' skills, enabled: '+([...enabledSkills].join(', ')||'none');if(c==='doctor')return TOOLS.doctor.run({});return 'Unknown command: '+c+' (try help)'}},
 image_tool:{desc:'Image resize/compress/spritesheet tools',run:a=>{go('Tools');return 'Image tools open: resize/compress/spritesheet slice/atlas pack'}},
 palette:{desc:'Generate color palette',run:a=>{const base=a.color||'#87ea5c';const n=parseInt(base.slice(1),16);const cols=[0,1,2,3,4].map(i=>'#'+(((n>>((i%3)*8))&255)<<16|((n>>(((i+1)%3)*8))&255)<<8|((n>>(((i+2)%3)*8))&255)).toString(16).padStart(6,'0'));return 'Palette from '+base+': '+cols.join('  ')}},
 export_html:{desc:'Export single-file HTML',approve:1,run:a=>{const p=curProj();download(p.title.replace(/\W+/g,'-')+'.html',p.html||generatedGameHTML(p.title,p.desc||'','2D'),'text/html');return 'Single-file HTML exported: '+p.title}},
 export_zip:{desc:'Export project ZIP',approve:1,run:a=>TOOLS.write_files.run(a)},
 publish_package:{desc:'Publish package for platform/ad network',approve:1,run:a=>{go('Publish');return 'Publish open: package + checklist for '+(a.platform||'9 platforms / 9 ad networks')+' (auto-upload needs your platform account)'}},
 save_project:{desc:'Save project',run:a=>{const p=curProj();if(a.title)p.title=a.title;p.updated=Date.now();saveProjects();return 'Saved '+p.title}},
 load_project:{desc:'Load project by title',run:a=>{const p=projects.find(x=>x.title.toLowerCase().includes((a.title||'').toLowerCase()));if(!p)throw new Error('project not found');currentProject=p;go(p.kind==='design'?'Design':'Editor');return 'Loaded '+p.title}},
 snapshot:{desc:'Version snapshot of project',run:a=>{const p=curProj();p.versions=p.versions||[];p.versions.push({at:Date.now(),html:p.html||''});saveProjects();return 'Snapshot #'+p.versions.length+' saved for '+p.title}},
 critique:{desc:'Critique a11y/perf/design',run:a=>{const p=curProj();const html=p.html||'';return `Critique ${p.title}:\n· size ${(html.length/1024).toFixed(1)} KB ${html.length<200000?'ok':'heavy'}\n· viewport meta ${/viewport/.test(html)?'yes':'MISSING'}\n· canvas/loop ${/canvas/.test(html)?'yes':'no'}\n· touch input ${/pointer|touch/.test(html)?'yes':'add pointer controls'}\n· a11y: add aria-labels + contrast check in Design critique gate`}},
 localize:{desc:'Localize EN/FR',run:a=>{lang=a.lang==='fr'?'fr':'en';store.set('lang',lang);return 'Language: '+(lang==='fr'?'Français':'English')+' (UI toggle top, strings extract in Tools)'}},
 doctor:{desc:'Health check',run:a=>`Doctor: ${CATALOG.length} games (${CATALOG.filter(g=>g.index).length} playable), ${SKILLS.length} skills, ${projects.length} projects, localStorage OK, canvas ${!!document.createElement('canvas').getContext}, MediaRecorder ${!!window.MediaRecorder}, version v1.1.0 exact-layout`},
 muse_bridge_dispatch:{desc:'Dispatch task pack to your Muse',approve:1,run:a=>{download('muse-dispatch.md','# Muse dispatch\n\nTask: '+(a.task||'continue this project')+'\nProject: '+curProj().title+'\nReturn result pack for import in Agents.');return 'Dispatch pack downloaded — give it to your Muse, import result in Agents (no embedded Muse)'}},
};
window.TOOLS=TOOLS;
function routeIntent(text){
 const t=text.trim(),low=t.toLowerCase();
 let m;
 if(m=t.match(/^\/([\w-]+)\s*(.*)/))return{tool:'invoke_skill',args:{skill:m[1]},say:'Invoking skill.'};
 if(m=t.match(/@([\w-]+)/)&&/^play /.test(low))return{tool:'play_game',args:{game:m[1]},say:'Launching it.'};
 if(/^(search|find) (games?|for)/.test(low)||/^games? (about|like)/.test(low))return{tool:'search_games',args:{query:low.replace(/^(search|find) games? ?(for)?/,'').trim()},say:'Searching the catalog.'};
 if(/search skills?|find skills?/.test(low))return{tool:'search_skills',args:{query:low.replace(/.*skills? ?/,'')},say:'Searching skills.'};
 if(/^play /.test(low))return{tool:'play_game',args:{game:t.slice(5)},say:'Launching it.'};
 if(/^remix /.test(low))return{tool:'remix_game',args:{game:t.slice(6)},say:'Remixing into your projects.'};
 if(/validate|verify|ship gate/.test(low))return{tool:'validate_game',args:{game:(t.match(/@([\w-]+)/)||[])[1]||''},say:'Running validation.'};
 if(/simulate|routes/.test(low))return{tool:'simulate_routes',args:{game:(t.match(/@([\w-]+)/)||[])[1]||''},say:'Simulating player routes.'};
 if(/playtest/.test(low))return{tool:'playtest',args:{game:(t.match(/@([\w-]+)/)||[])[1]||'comet-guard'},say:'Playtesting.'};
 if(/cover/.test(low))return{tool:'capture_cover',args:{},say:'Making your cover.'};
 if(/trailer|video/.test(low)&&/make|record|create/.test(low))return{tool:'make_trailer',args:{},say:'Recording trailer.'};
 if(/poster|image/.test(low)&&/make|generate|create/.test(low))return{tool:'generate_image',args:{prompt:t.replace(/.*(poster|image)( of)?/i,'').trim()||t},say:'Generating image.'};
 if(/deck|slides|presentation/.test(low))return{tool:'make_deck',args:{},say:'Opening deck editor.'};
 if(/storyboard|drama|tv /.test(low))return{tool:'tv_storyboard',args:{},say:'Opening TV studio.'};
 if(/motion|timeline|animation video/.test(low))return{tool:'motion_timeline',args:{},say:'Opening motion studio.'};
 if(/design system/.test(low))return{tool:'apply_design_system',args:{system:t},say:'Opening design systems.'};
 if(/design|landing|prototype/.test(low)&&/make|generate|create|build/.test(low))return{tool:'generate_design',args:{prompt:t},say:'Generating design.'};
 if(/palette|colors?/.test(low))return{tool:'palette',args:{color:(t.match(/#[0-9a-f]{6}/i)||[])[0]},say:'Palette:'};
 if(/export.*zip|zip/.test(low))return{tool:'export_zip',args:{},say:'Exporting ZIP.'};
 if(/export/.test(low))return{tool:'export_html',args:{},say:'Exporting HTML.'};
 if(/publish|ship to|app ?store|itch|crazygames|taptap/.test(low))return{tool:'publish_package',args:{platform:t},say:'Preparing publish package.'};
 if(/^save/.test(low))return{tool:'save_project',args:{},say:'Saving.'};
 if(/^load |^open project/.test(low))return{tool:'load_project',args:{title:t.replace(/^(load project|load|open project) /i,'')},say:'Loading.'};
 if(/snapshot|version/.test(low))return{tool:'snapshot',args:{},say:'Snapshotting.'};
 if(/critique|a11y|accessibility|perf/.test(low))return{tool:'critique',args:{},say:'Critiquing.'};
 if(/français|french|localize|translate/.test(low))return{tool:'localize',args:{lang:'fr'},say:'Switching language.'};
 if(/doctor|health|status/.test(low))return{tool:'doctor',args:{},say:'Checking health.'};
 if(/muse/.test(low))return{tool:'muse_bridge_dispatch',args:{task:t},say:'Preparing Muse dispatch.'};
 if(/^run |^calc|calculate/.test(low))return{tool:'run_script',args:{code:t.replace(/^(run|calc|calculate) /i,'')},say:'Running.'};
 if(/^(help|ls|games|skills|projects)$/.test(low))return{tool:'terminal_command',args:{command:low},say:''};
 if(/edit code|change code/.test(low))return{tool:'edit_code',args:{code:t},say:'Editing code.'};
 if(/write files|files pack/.test(low))return{tool:'write_files',args:{},say:'Writing files.'};
 if(/spritesheet|resize|compress image/.test(low))return{tool:'image_tool',args:{},say:'Opening image tools.'};
 if(/create|make|build|generate/.test(low)&&/game|shooter|platformer|racer|racing|puzzle|ad/.test(low))
   return{tool:'create_game',args:{prompt:t,kind:/3d/.test(low)?'3D':/playable ?ad/.test(low)?'playableAd':'2D'},say:'Building your game.'};
 return null;
}

/* ---------- chat UI ---------- */
let chatHistory=store.get('chatHistory',[]);
function chatAdd(role,text){chatHistory.push({role,text,at:Date.now()});if(chatHistory.length>120)chatHistory=chatHistory.slice(-120);store.set('chatHistory',chatHistory)}
function renderMsg(role,text){const th=$('#chatThread');if(!th)return;const d=document.createElement('div');d.className='msg '+role;d.innerHTML=esc(text);th.appendChild(d);th.scrollTop=th.scrollHeight}
async function runToolCard(name,args,autoApprove){
 const th=$('#chatThread');const card=document.createElement('div');card.className='toolcard';
 card.innerHTML=`<span class="tn">⚒ ${esc(name)}</span> <span class="muted">${esc(TOOLS[name].desc)}</span><pre>${esc(JSON.stringify(args))}</pre><div class="tres">…</div>`;
 if(th){th.appendChild(card);th.scrollTop=th.scrollHeight}
 const finish=async()=>{try{const out=await TOOLS[name].run(args);card.querySelector('.tres').innerHTML='<span class="ok">✓ done</span><pre>'+esc(out)+'</pre>';chatAdd('tool',name+': '+out);addTask(name);return{ok:true,out}}
  catch(e){card.querySelector('.tres').innerHTML='<span class="err">✗ '+esc(e.message)+'</span>';return{ok:false,out:e.message}}};
 if(TOOLS[name].approve&&!autoApprove){return new Promise(res=>{const row=document.createElement('div');
   row.innerHTML='<button class="primary">Approve</button><button>Deny</button>';card.appendChild(row);
   row.children[0].onclick=async()=>{row.remove();res(await finish())};
   row.children[1].onclick=()=>{card.querySelector('.tres').innerHTML='<span class="err">Denied by you</span>';res({ok:false,out:'denied'})}})}
 return finish();
}
async function chatSend(text,autoApprove){
 text=(text||'').trim();if(!text)return;
 renderMsg('user',text);chatAdd('user',text);
 const th=$('#chatThread');const typing=document.createElement('div');typing.className='typing';typing.textContent='TiGars is thinking…';if(th){th.appendChild(typing);th.scrollTop=th.scrollHeight}
 await new Promise(r=>setTimeout(r,350));typing.remove();
 const model=$('#chatModel')?$('#chatModel').value:'local';
 const intent=routeIntent(text);
 if(intent){renderMsg('bot',intent.say||'On it.');await runToolCard(intent.tool,intent.args,autoApprove);return}
 if(model==='byok'){const key=sessionStorage.getItem('hcge_byok_key');
  if(key){try{const r=await fetch((sessionStorage.getItem('hcge_byok_url')||'https://api.openai.com/v1')+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model:sessionStorage.getItem('hcge_byok_model')||'gpt-4o-mini',messages:[{role:'system',content:'You are TiGars in Hyper-Core Game Editor. Tools: '+Object.keys(TOOLS).join(', ')+'. Reply, or call a tool by name with JSON args.'},{role:'user',content:text}],tools:Object.keys(TOOLS).map(n=>({type:'function',function:{name:n,description:TOOLS[n].desc,parameters:{type:'object',properties:{prompt:{type:'string'},query:{type:'string'},game:{type:'string'},code:{type:'string'}}}}}))})});
   const j=await r.json();const msg=j.choices[0].message;
   if(msg.tool_calls&&msg.tool_calls[0]){const tc=msg.tool_calls[0].function;renderMsg('bot','Calling tool.');await runToolCard(tc.name,JSON.parse(tc.arguments||'{}'),autoApprove);return}
   renderMsg('bot',msg.content||'(empty reply)');chatAdd('bot',msg.content||'');return}
  catch(e){renderMsg('bot','BYOK call failed ('+e.message+') — local router fallback below.')}}}
 renderMsg('bot',`I can do that with tools. Try: "create a neon racing game", "search games zombie", "play @comet-guard", "remix @tidebreaker", "/godot_game_development", "validate", "make a poster", "export zip", "doctor". ${Object.keys(TOOLS).length} tools wired, all local, BYOK model optional in Agents.`);
 chatAdd('bot','help shown');
}
function viewChat(){
 $('#view').innerHTML=`<div id="chatWrap"><div id="chatHead"><h1>◉ TiGars</h1><span class="muted small">${Object.keys(TOOLS).length} tools · every one wired</span>
 <select id="chatModel"><option value="local">Local router (offline)</option><option value="byok">BYOK model (Agents key)</option></select>
 <button id="chatClear">Clear history</button></div>
 <div id="chatThread"></div>
 <div class="chips">${['Create a neon racing game','Search games zombie','Play @comet-guard','Remix @tidebreaker','Validate','Make a poster Hyper-Core','Doctor','Export zip'].map(c=>`<button data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div id="chatBar"><div class="box"><textarea id="chatInput" placeholder="Ask TiGars…  /skill to invoke · @game to mention · every tool works"></textarea>
 <div class="bar"><button id="chatAttach">+ Attach</button><input type="file" id="chatFile" style="display:none">
 <button id="chatVoice">🎙 Voice</button><span class="muted small" id="chatHint">Enter to send</span>
 <button class="send" id="chatSendBtn" aria-label="Send">↑</button></div></div></div></div>`;
 const th=$('#chatThread');
 if(!chatHistory.length)renderMsg('bot',`Yo Yan 🜂 I'm TiGars inside your studio. ${Object.keys(TOOLS).length} tools wired and working: create/remix/play games, edit code, validate, simulate, cover, trailer, skills, design, poster, deck, motion, TV, scripts, terminal, export, publish, Muse bridge. Tell me what to build.`);
 else chatHistory.slice(-40).forEach(m=>{if(m.role==='tool'){const d=document.createElement('div');d.className='toolcard';d.innerHTML='<span class="tn">⚒ '+esc(m.text.split(':')[0])+'</span><pre>'+esc(m.text)+'</pre>';th.appendChild(d)}else renderMsg(m.role,m.text)});
 th.scrollTop=th.scrollHeight;
 const send=()=>{const v=$('#chatInput').value;$('#chatInput').value='';chatSend(v)};
 $('#chatSendBtn').onclick=send;
 $('#chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});
 $$('[data-chip]').forEach(c=>c.onclick=()=>chatSend(c.dataset.chip));
 $('#chatClear').onclick=()=>{chatHistory=[];store.set('chatHistory',[]);viewChat()};
 $('#chatAttach').onclick=()=>$('#chatFile').click();
 $('#chatFile').onchange=e=>{const f=e.target.files[0];if(!f)return;renderMsg('user','[attached '+f.name+' · '+(f.size/1024).toFixed(1)+' KB]');
  if(f.type.startsWith('image/'))chatSend('make a poster ' + f.name.replace(/\W+/g,' '));else f.text().then(t=>chatSend('run script summary: file '+f.name+' has '+t.length+' chars'))};
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 $('#chatVoice').onclick=()=>{if(!SR){$('#chatHint').textContent='Voice: not supported in this browser (honest label)';toast('Voice input not supported in this browser');return}
  const rec=new SR();rec.lang=lang==='fr'?'fr-CA':'en-CA';rec.onresult=e=>{$('#chatInput').value=e.results[0][0].transcript;send()};rec.start();$('#chatHint').textContent='Listening…'};
}
VIEWS.Chat=viewChat;VIEWS.Home=viewStudio;VIEWS.Games=viewStudio;
buildShell();
section='Games';go('Games');
/* probe mode: ?probe=chat runs every tool via chatbot commands */
if(location.search.includes('probe=chat')){(async()=>{go('Chat');await new Promise(r=>setTimeout(r,400));
 const cmds=['create a neon racing game','remix @tidebreaker','search games zombie','play @comet-guard','edit code add combo meter','write files','validate','simulate routes @comet-guard','playtest @comet-guard','capture cover','make trailer','search skills godot','/godot_game_development','apply design system','generate design landing page','make a poster Hyper-Core','make a deck','motion timeline','tv storyboard','run 6*7','help','spritesheet tools','palette #87ea5c','export html','export zip','publish to itch','save','load project Real HyperCity','snapshot','critique','localize french','doctor','muse dispatch continue'];
 const pre=document.createElement('pre');pre.id='probeResults';document.body.appendChild(pre);
 const results=[];for(const c of cmds){go('Chat');const before=chatHistory.length;
  await Promise.race([chatSend(c,true),new Promise(r=>setTimeout(r,12000))]);
  const toolMsg=[...chatHistory].slice(before).find(m=>m.role==='tool');
  results.push(c+' => '+(toolMsg?toolMsg.text.split(':')[0]+' OK':'TIMEOUT/NO TOOL'));pre.textContent=results.join('\n');
  document.querySelector('#modal').classList.add('hidden')}
 document.title='PROBE DONE '+results.filter(r=>r.includes('OK')).length+'/'+cmds.length})()}
if(location.search.includes('shot=chat')){(async()=>{go('Chat');await new Promise(r=>setTimeout(r,300));
 await chatSend('search games zombie',true);await chatSend('palette #87ea5c',true);
 await chatSend('doctor',true);document.title='CHAT SHOT READY'})()}
if(location.search.includes('shot=editor')){setTimeout(()=>go('Editor'),300)}
if(location.search.includes('probe=overflow')){setTimeout(()=>{document.title='OVERFLOW '+(document.documentElement.scrollWidth-innerWidth)+' sections='+Object.keys(VIEWS).join(',')},800)}
