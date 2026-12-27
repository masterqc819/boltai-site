/* CoreClips LiveChat widget: no on-page section.
   Mobile opens fullscreen from the bottom dock; PC uses a small
   floating side window. Same Worker room/auth as before. */
(() => {
  if (window.BoltLiveChat) return;
  const esc = s => String(s ?? "").replace(/[&<>\"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const BAD_WORDS=["fuck","shit","bitch","asshole","bastard","dick","pussy","nigger","faggot","cunt","merde","putain","salope","connard","enculé","encule","tabarnak","crisse","ostie","calisse","nique"];
  const cleanChat=s=>{let out=String(s??"");for(const w of BAD_WORDS){out=out.replace(new RegExp("\\b"+w+"\\b","gi"),"•••")}return out};
  const fmtDate=v=>{const d=new Date(v);return isNaN(d)?"—":d.toLocaleString([],{dateStyle:"medium",timeStyle:"short"})};

  const launcher=document.createElement("button");
  launcher.type="button"; launcher.className="livechat-launcher"; launcher.id="livechatLauncher";
  launcher.setAttribute("aria-haspopup","dialog"); launcher.setAttribute("aria-expanded","false");
  launcher.innerHTML='<span class="gam-dot" aria-hidden="true"></span><span>LiveChat</span>';
  document.body.appendChild(launcher);

  const widget=document.createElement("aside");
  widget.className="livechat-widget"; widget.id="livechat"; widget.hidden=true;
  widget.setAttribute("role","dialog"); widget.setAttribute("aria-modal","false"); widget.setAttribute("aria-label","LiveChat");
  widget.innerHTML=`
    <div class="gam-chat" id="gamChat">
      <div class="gam-chat-head">
        <label class="gam-lang"><span class="gam-flag fr" id="chatFlag" aria-hidden="true"><i></i><i></i><i></i></span>
          <select id="chatLang" aria-label="Chat language"><option value="fr" selected>French</option><option value="en">English</option></select><span class="gam-chev" aria-hidden="true">⌄</span></label>
        <span id="chatIdentity" class="gam-identity">Guest · sign in to post</span>
        <button class="gam-close" id="chatClose" type="button" aria-label="Close chat">✕</button>
      </div>
      <div class="gam-chat-body">
        <div id="chatMessages" class="chat-messages gam-messages" role="log" aria-label="LiveChat messages"></div>
        <button class="gam-paused hidden" id="chatPaused" type="button"><span class="gam-pause-ico" aria-hidden="true">❚❚</span><span id="chatPausedText">Chat en pause — défilement</span></button>
        <div class="gam-emoji-pop hidden" id="chatEmojiPop" role="menu" aria-label="Emoji"></div>
      </div>
      <form id="chatForm" class="gam-composer">
        <div class="gam-input-wrap">
          <input id="chatInput" maxlength="500" placeholder="Connecte-toi pour écrire…" autocomplete="off" enterkeyhint="send" disabled>
          <button class="gam-emoji-btn" id="chatEmojiBtn" type="button" aria-label="Emoji" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/><path d="M7.5 14.5c1.2 1.8 2.8 2.7 4.5 2.7s3.3-.9 4.5-2.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <button class="gam-send" type="submit" id="chatSend" disabled aria-label="Send">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z" fill="currentColor"/></svg>
        </button>
      </form>
      <div class="gam-chat-foot">
        <span class="gam-online"><span class="gam-dot" aria-hidden="true"></span><strong id="chatOnlineCount">—</strong>&nbsp;<span id="chatOnlineLabel">expéditeurs récents</span></span>
        <span class="gam-count" id="chatCount">0 / 500</span>
      </div>
      <p class="gam-status" id="chatStatus">Connecting to Worker…</p>
      <div id="recentSenders" class="hidden" aria-hidden="true"></div>
    </div>`;
  document.body.appendChild(widget);

  const $=id=>document.getElementById(id);
  let token=window.BoltAuth?.token||"", user=window.BoltAuth?.user||null;
  let chatLang=localStorage.getItem("boltai-chat-lang")||"fr";
  let chatPaused=false, chatFirstLoad=true, timer=null, isOpen=false, lastServerCount=0, loading=false, prevHash="";
  let outbox=[]; try{outbox=JSON.parse(localStorage.getItem("boltai-chat-outbox-v1")||"[]")}catch{}
  outbox=outbox.filter(m=>m&&m.text&&m.name).map(m=>({...m,status:"failed",_inflight:false}));
  const saveOutbox=()=>{try{localStorage.setItem("boltai-chat-outbox-v1",JSON.stringify(outbox.slice(-20).map(({_inflight,...m})=>m)))}catch{}};
  const chatT=()=>chatLang==="en"
    ? {typing:"Start typing...",signin:"Sign in to message…",paused:"Chat paused due to scroll",online:"recent senders",empty:"No messages yet. Start the room.",copy:"Copy message",mention:"Mention",copied:"Copied",sending:"Sending…",failed:"Not sent",retry:"Retry",discard:"Delete"}
    : {typing:"Commence à écrire...",signin:"Connecte-toi pour écrire…",paused:"Chat en pause — défilement",online:"expéditeurs récents",empty:"Aucun message. Lance la room.",copy:"Copier le message",mention:"Mentionner",copied:"Copié",sending:"Envoi…",failed:"Non envoyé",retry:"Réessayer",discard:"Supprimer"};

  function renderIdentity(){
    const signed=!!(token&&user);
    $("chatIdentity").textContent=signed?"Posting as "+user.username:"Guest · sign in to post";
    $("chatInput").disabled=!signed; $("chatSend").disabled=!signed; $("chatEmojiBtn").disabled=!signed;
    $("chatInput").placeholder=signed?chatT().typing:chatT().signin;
  }
  const badgeColors=["#8b93a7","#f5a623","#c0c7d6","#20ddf5","#9875ff","#34d399","#f472b6"];
  function badgeFor(m){
    if(String(m.role||"").toLowerCase()==="admin") return `<span class="gam-badge admin" title="Admin"><svg viewBox="0 0 24 24"><path d="M12 2l7 3v6c0 5-3.2 8.7-7 11-3.8-2.3-7-6-7-11V5z" fill="#f5a623" stroke="#7a4d00" stroke-width="1.4"/><path d="M8.5 12.2l2.4 2.4 4.6-5" fill="none" stroke="#231600" stroke-width="2.2" stroke-linecap="round"/></svg></span><span class="gam-badge mod" title="Mod"><svg viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#ffd21f"/><path d="M13.8 4.6l5.6 5.6-2.5 2.5-5.6-5.6zM11 9.6l3.4 3.4-6.8 6.8H4.2v-3.4z" fill="#171204"/></svg></span>`;
    let h=0; for(const c of String(m.name||"?")) h=(h*31+c.charCodeAt(0))>>>0;
    return `<span class="gam-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.4 20 7v10l-8 4.6L4 17V7z" fill="${badgeColors[h%badgeColors.length]}" opacity=".9" stroke="rgba(0,0,0,.55)" stroke-width="1.2"/><path d="M12 6.2 16.4 8.8v5.4L12 16.8l-4.4-2.6V8.8z" fill="rgba(0,0,0,.28)"/></svg></span>`;
  }
  const nearBottom=el=>el.scrollHeight-el.scrollTop-el.clientHeight<90;
  function setPaused(v){chatPaused=v;$("chatPaused").classList.toggle("hidden",!v);$("chatPausedText").textContent=chatT().paused}
  $("chatMessages").addEventListener("scroll",()=>{const el=$("chatMessages");if(!nearBottom(el))setPaused(true);else if(chatPaused)setPaused(false)},{passive:true});
  $("chatPaused").onclick=()=>{const el=$("chatMessages");el.scrollTo({top:el.scrollHeight,behavior:"smooth"});setPaused(false)};
  $("chatMessages").addEventListener("click",e=>{
    const retry=e.target.closest(".gam-retry"), discard=e.target.closest(".gam-discard");
    if(retry){sendOptimistic(outbox.find(m=>m.clientId===retry.dataset.id));return}
    if(discard){outbox=outbox.filter(m=>m.clientId!==discard.dataset.id);saveOutbox();renderOutbox();return}
    const btn=e.target.closest(".gam-dots");
    document.querySelectorAll(".gam-menu").forEach(m=>m.remove());
    if(!btn)return;
    const row=btn.closest(".gam-msg"), menu=document.createElement("div");
    menu.className="gam-menu";
    menu.innerHTML=`<button type="button" data-act="copy">${esc(chatT().copy)}</button><button type="button" data-act="mention">${esc(chatT().mention)} @${esc(row.dataset.name)}</button><span>${esc(row.dataset.time)}</span>`;
    row.appendChild(menu);
    menu.onclick=async ev=>{
      const act=ev.target.dataset?.act;
      if(act==="copy"){try{await navigator.clipboard.writeText(row.dataset.text);ev.target.textContent=chatT().copied}catch{}}
      if(act==="mention"&&!$("chatInput").disabled){$("chatInput").value=("@"+row.dataset.name+" "+$("chatInput").value).slice(0,500);$("chatInput").focus();updateCount()}
      if(act)setTimeout(()=>menu.remove(),act==="copy"?700:0);
    };
  });
  function updateCount(){$("chatCount").textContent=$("chatInput").value.length+" / 500"}
  $("chatInput").addEventListener("input",updateCount);
  const EMOJIS=["😀","😂","🤣","😎","🔥","⚡","❤️","👍","👀","🎮","🏆","💎","🚀","🤖","🐯","🍜","🧋","🎲","🃏","👑","💯","🙏","😴","🤔"];
  $("chatEmojiPop").innerHTML=EMOJIS.map(e=>`<button type="button" aria-label="Insert ${e}">${e}</button>`).join("");
  $("chatEmojiBtn").onclick=()=>$("chatEmojiPop").classList.toggle("hidden");
  $("chatEmojiPop").addEventListener("click",e=>{if(e.target.tagName!=="BUTTON")return;const inp=$("chatInput");inp.value=(inp.value+e.target.textContent).slice(0,500);updateCount();inp.focus()});
  document.addEventListener("click",e=>{
    if(!e.target.closest(".gam-composer")&&!e.target.closest("#chatEmojiPop"))$("chatEmojiPop")?.classList.add("hidden");
    if(!e.target.closest(".gam-msg"))document.querySelectorAll(".gam-menu").forEach(m=>m.remove());
  });
  function applyLang(){$("chatLang").value=chatLang;$("chatFlag").className="gam-flag "+chatLang;$("chatOnlineLabel").textContent=chatT().online;$("chatPausedText").textContent=chatT().paused;renderIdentity()}
  $("chatLang").onchange=()=>{chatLang=$("chatLang").value;localStorage.setItem("boltai-chat-lang",chatLang);applyLang()};


  function messageHtml(m,opt){
    const admin=String(m.role||"").toLowerCase()==="admin";
    const st=m.status==="failed"?"failed":"sending";
    const state=opt?`<span class="gam-send-state ${st}">${st==="sending"?"◷ "+esc(chatT().sending):"! "+esc(chatT().failed)}</span>${st==="failed"?`<span class="gam-send-actions"><button class="gam-retry" type="button" data-id="${esc(m.clientId)}">${esc(chatT().retry)}</button><button class="gam-discard" type="button" data-id="${esc(m.clientId)}" aria-label="${esc(chatT().discard)}">✕</button></span>`:""}`:"";
    return `<div class="gam-msg${admin?" is-admin":""}${opt?" is-optimistic is-"+st:""}" data-name="${esc(m.name||"guest")}" data-text="${esc(cleanChat(m.text||""))}" data-time="${esc(fmtDate(m.createdAt))}"${opt?` data-client-id="${esc(m.clientId)}"`:""}>${badgeFor(m)}<p><span class="gam-name">${esc(cleanChat(m.name||"guest"))}:</span> <span class="gam-text">${esc(cleanChat(m.text||""))}</span> ${state}</p>${opt?"":'<button class="gam-dots" type="button" aria-label="Message options">···</button>'}</div>`;
  }
  function renderOutbox(){
    document.querySelectorAll(".gam-msg.is-optimistic").forEach(el=>el.remove());
    const box=$("chatMessages"); box.querySelector(".gam-empty")?.remove();
    box.insertAdjacentHTML("beforeend",outbox.map(m=>messageHtml(m,true)).join(""));
  }
  function reconcile(messages){
    const now=Date.now();
    outbox=outbox.filter(o=>!messages.some(m=>
      (m.clientId&&m.clientId===o.clientId)||
      (String(m.name||"").toLowerCase()===String(o.name||"").toLowerCase()&&String(m.text||"")===o.text&&Math.abs(now-(Date.parse(m.createdAt)||now))<180000)
    ));
    saveOutbox();
  }
  async function sendOptimistic(item){
    if(!item||item._inflight)return;
    item._inflight=true; item.status="sending"; saveOutbox(); renderOutbox();
    const box=$("chatMessages"); box.scrollTop=box.scrollHeight; setPaused(false);
    try{
      await Promise.race([BoltAuth.api("/api/livechat",{method:"POST",body:JSON.stringify({text:item.text,name:item.name,username:item.name,clientId:item.clientId})}),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),15000))]);
      await loadChat(); // reconcile removes the optimistic copy when the Worker echo is present
      if(outbox.some(m=>m.clientId===item.clientId)){
        // POST succeeded but echo not in the latest page yet: don't show a duplicate/false failure.
        outbox=outbox.filter(m=>m.clientId!==item.clientId); saveOutbox(); renderOutbox();
      }
    }catch(err){
      item.status="failed"; saveOutbox(); renderOutbox();
      $("chatStatus").textContent=chatT().failed+" · "+err.message;
    }finally{item._inflight=false}
  }
  async function loadChat(){
    if(!window.BoltAuth||loading)return;
    loading=true;
    try{
      const data=await BoltAuth.api("/api/livechat?limit=100");
      const messages=Array.isArray(data.messages)?data.messages:[];
      const box=$("chatMessages"), wasPaused=chatPaused&&!chatFirstLoad, prevTop=box.scrollTop;
      reconcile(messages);
      box.innerHTML=(messages.length?messages.map(m=>messageHtml(m,false)).join(""):(outbox.length?"":`<p class="gam-empty">${esc(chatT().empty)}</p>`))+outbox.map(m=>messageHtml(m,true)).join("");
      if(wasPaused&&messages.length>lastServerCount)$("chatPausedText").textContent=chatT().paused+" · +"+(messages.length-lastServerCount);
      lastServerCount=messages.length;
      if(wasPaused){box.scrollTop=prevTop;setPaused(true)}else{box.scrollTop=box.scrollHeight;setPaused(false)}
      chatFirstLoad=false;
      const recent=[...new Map(messages.slice(-40).reverse().map(m=>[m.name,m])).values()].slice(0,8);
      $("recentSenders").innerHTML=recent.map(m=>`<span class="chip">${esc(m.name||"guest")}</span>`).join("");
      $("chatOnlineCount").textContent=recent.length;
      $("chatStatus").textContent="Connected to Worker · "+messages.length+" messages · refreshes every 8 seconds";
    }catch(e){
      $("chatStatus").textContent=String(e.message).includes("KV list() limit")
        ?"LiveChat paused: free Worker KV daily list limit hit. Messages are not faked — it resumes when the limit resets."
        :"LiveChat unavailable: "+e.message;
    }finally{loading=false}
  }
  $("chatForm").onsubmit=e=>{
    e.preventDefault(); const text=$("chatInput").value.trim(); if(!text||!user)return;
    const item={clientId:(crypto.randomUUID?crypto.randomUUID():"c"+Date.now()+Math.random().toString(16).slice(2)),text,name:user.username,role:user.role,createdAt:new Date().toISOString(),status:"sending"};
    outbox.push(item); saveOutbox();
    $("chatInput").value=""; updateCount(); try{localStorage.removeItem("boltai-chat-draft")}catch{}
    renderOutbox(); const box=$("chatMessages"); box.scrollTop=box.scrollHeight; setPaused(false);
    $("chatInput").focus({preventScroll:true});
    sendOptimistic(item);
  };
  $("chatInput").addEventListener("input",()=>{try{localStorage.setItem("boltai-chat-draft",$("chatInput").value)}catch{}});
  try{$("chatInput").value=localStorage.getItem("boltai-chat-draft")||"";updateCount()}catch{}
  addEventListener("online",()=>{if(isOpen){loadChat();outbox.filter(m=>m.status==="failed").forEach(sendOptimistic)}});
  addEventListener("offline",()=>{$("chatStatus").textContent="Offline · messages stay here and can be retried"});

  function syncViewport(){
    const vv=window.visualViewport; if(!vv)return;
    const keyboard=Math.max(0,innerHeight-vv.height-vv.offsetTop);
    const dock=keyboard>80?0:(document.querySelector(".mobile-dock")?.getBoundingClientRect().height||64);
    widget.style.setProperty("--chat-vv-top",Math.round(vv.offsetTop)+"px");
    widget.style.setProperty("--chat-panel-height",Math.max(280,Math.round(vv.height-dock))+"px");
    if(isOpen&&nearBottom($("chatMessages")))$("chatMessages").scrollTop=$("chatMessages").scrollHeight;
  }
  if(window.visualViewport){visualViewport.addEventListener("resize",syncViewport);visualViewport.addEventListener("scroll",syncViewport)} addEventListener("resize",syncViewport);
  function open(){
    isOpen=true; widget.hidden=false; document.body.classList.add("chat-open");
    launcher.setAttribute("aria-expanded","true"); launcher.classList.add("is-open"); syncViewport(); requestAnimationFrame(syncViewport); setTimeout(syncViewport,300);
    if(location.hash!=="#livechat"){prevHash=location.hash;history.replaceState(null,"","#livechat")}
    loadChat(); clearInterval(timer); timer=setInterval(()=>{if(!document.hidden)loadChat()},8000);
    const input=$("chatInput"); if(input&&!input.disabled)setTimeout(()=>input.focus({preventScroll:true}),80);
  }
  function close(){
    isOpen=false; widget.hidden=true; document.body.classList.remove("chat-open");
    launcher.setAttribute("aria-expanded","false"); launcher.classList.remove("is-open");
    clearInterval(timer); timer=null;
    if(location.hash==="#livechat")history.replaceState(null,"",location.pathname+location.search+prevHash);
    prevHash="";
    if(document.activeElement===$("chatClose")||document.activeElement===$("chatInput"))launcher.focus({preventScroll:true});
    document.querySelectorAll(".mobile-dock a.dock-live").forEach(a=>a.classList.remove("active"));
  }
  function toggle(){isOpen?close():open()}
  launcher.onclick=toggle;
  $("chatClose").onclick=close;
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&isOpen)close()});
  document.addEventListener("click",e=>{
    const a=e.target.closest('a[href$="#livechat"],[data-livechat-open]');
    if(!a||a.classList.contains("dock-live"))return;
    e.preventDefault(); open();
  });
  if(window.BoltAuth)BoltAuth.onChange(st=>{token=st.token;user=st.user;renderIdentity();if(isOpen)loadChat()});
  applyLang();
  window.BoltLiveChat={open,close,toggle,loadChat,get isOpen(){return isOpen}};
  if(location.hash==="#livechat")open();
})();
