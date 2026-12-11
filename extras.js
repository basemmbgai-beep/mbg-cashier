/* ===== MBG extras: دخول المستخدمين (رقم سري / كرت باركود / NFC) ===== */
const normTok=t=>String(t||'').trim().toUpperCase().replace(/[^0-9A-Z]/g,'');
let _loginFail=0,_loginLock=0,_pinUser=null,_pinBuf='';
function userObj(x){ return {id:x.id,name:x.name,role:x.role,wh:x.wh||mainWh(),lang:x.lang||''}; }
function loginOk(u){ cu=u; session=true; view='cashier'; _loginFail=0; if(u.lang&&window.setLangQuiet) setLangQuiet(u.lang); boot(); }
function loginBad(){ _loginFail++; if(_loginFail>=5){ _loginLock=Date.now()+30000; _loginFail=0; } beep(false); const e=document.getElementById('l_err'); if(e) e.textContent=_loginLock>Date.now()?'محاولات كثيرة، انتظر 30 ثانية':'بيانات الدخول غير صحيحة'; }
const loginLocked=()=>{ if(_loginLock>Date.now()){ const e=document.getElementById('l_err'); if(e) e.textContent='محاولات كثيرة، انتظر 30 ثانية'; return true; } return false; };
function vLogin(){
  _pinUser=null; _pinBuf='';
  const st=db.settings, us=db.users;
  gate(`<h2 class="center">${esc(st.company)}</h2>${st.logo?`<div class="center"><img src="${st.logo}" style="max-height:80px"></div>`:''}
   <div class="bar" style="justify-content:center"><input id="l_scan" autocomplete="off" placeholder="📇 امسح كرت المستخدم أو قرّب مفتاح NFC" style="width:100%;text-align:center;font-size:16px"></div>
   <div id="l_body"></div><div id="l_err" style="color:#900;min-height:20px;text-align:center"></div>
   <div class="center"><button onclick="loginPwd()">🔑 البريد / اسم الدخول + كلمة السر</button></div><div class="center" style="margin-top:10px"><button onclick="appExit()" style="background:linear-gradient(#f6b0a8,#e0675a)!important;color:#5a0d06">⏻ خروج من البرنامج</button></div>`);
  const sc=$('#l_scan'); sc.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const v=sc.value; sc.value=''; scanLogin(v); } }); sc.focus();
  loginTiles();
}
function loginTiles(){
  const ac=db.account, all=[{id:'owner',name:ac.company.name,role:'manager',owner:1},...db.users];
  $('#l_body').innerHTML=`<div class="ltiles">${all.map(u=>`<button class="ltile" onclick="pinOpen('${u.id}')"><b>${esc(u.name)}</b><small>${{manager:'مدير',accountant:'محاسب',cashier:'كاشير'}[u.role]||''}</small></button>`).join('')}</div>`;
}
function pinOpen(id){
  _pinUser=id; _pinBuf=''; const all=[{id:'owner',name:db.account.company.name},...db.users], u=all.find(x=>x.id===id);
  $('#l_body').innerHTML=`<div class="center"><b style="font-size:18px">${esc(u.name)}</b><div id="l_dots" class="ldots"></div><div class="lpad">${[1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k=>`<button onclick="pinKey('${k}')">${k}</button>`).join('')}</div><button onclick="loginTiles()">↩</button></div>`;
  pinDots();
}
function pinDots(){ const e=document.getElementById('l_dots'); if(e) e.textContent='●'.repeat(_pinBuf.length)||'—'; }
function pinKey(k){ if(k==='⌫') _pinBuf=_pinBuf.slice(0,-1); else if(k==='✓') return pinSubmit(); else if(_pinBuf.length<10) _pinBuf+=k; pinDots(); }
async function pinSubmit(){
  if(loginLocked()||!_pinBuf) return; const a=db.account; let ok=false, u=null;
  if(_pinUser==='owner'){ if(a.pinHash&&await hashPass(_pinBuf,a.pinSalt)===a.pinHash){ ok=true; u={id:'owner',name:a.company.name,role:'manager',wh:mainWh(),lang:a.lang||''}; } else if(!a.pinHash){ document.getElementById('l_err').textContent='لم يُحدَّد رقم سري للمدير — ادخل بكلمة السر وحدّده من الإعدادات'; _pinBuf=''; pinDots(); return; } }
  else { const x=db.users.find(x=>x.id===_pinUser); if(x&&x.pinHash&&await hashPass(_pinBuf,x.pinSalt)===x.pinHash){ ok=true; u=userObj(x); } }
  _pinBuf=''; pinDots(); if(ok) loginOk(u); else loginBad();
}
document.addEventListener('keydown',e=>{ if(_pinUser&&!session&&document.getElementById('l_dots')&&document.activeElement.id!=='l_scan'){ if(/^\d$/.test(e.key)) pinKey(e.key); else if(e.key==='Backspace') pinKey('⌫'); else if(e.key==='Enter') pinKey('✓'); } });
function scanLogin(v){
  if(loginLocked()) return; const t=normTok(v); if(!t) return; const a=db.account;
  if(a.card&&normTok(a.card)===t) return loginOk({id:'owner',name:a.company.name,role:'manager',wh:mainWh(),lang:a.lang||''});
  const x=db.users.find(x=>(x.card&&normTok(x.card)===t)||(x.nfc&&normTok(x.nfc)===t));
  if(x) return loginOk(userObj(x)); loginBad();
}
function loginPwd(){
  $('#l_body').innerHTML=`<label class="f"><span>البريد الإلكتروني / اسم المستخدم</span><input id="l_em" dir="ltr" value="${esc(db.account.email)}"></label><label class="f"><span>كلمة السر</span><input id="l_pw" type="password"></label><button class="big" onclick="doLogin()">دخول</button> <button onclick="loginTiles()">↩</button>`;
  $('#l_pw').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()}); $('#l_pw').focus();
}
async function doLogin(){
  if(loginLocked()) return; const id=val('l_em').trim().toLowerCase(), a=db.account, pw=val('l_pw'); let u=null;
  if(id===a.email){ if(await hashPass(pw,a.salt)===a.hash) u={id:'owner',name:a.company.name,role:'manager',wh:mainWh(),lang:a.lang||''}; }
  else { const x=db.users.find(x=>x.username===id); if(x&&await hashPass(pw,x.salt)===x.hash) u=userObj(x); }
  if(!u) return loginBad(); loginOk(u);
}
/* ----- نموذج المستخدم: رقم سري + كرت + NFC + لغة ----- */
function genCard(){ return 'U'+String(Math.floor(Math.random()*1e8)).padStart(8,'0'); }
function userForm(id){
  const u=id?db.users.find(x=>x.id===id):{name:'',username:'',role:'cashier',wh:mainWh(),card:genCard(),nfc:'',lang:''};
  modal(id?'تعديل مستخدم':'مستخدم جديد',`<label class="f"><span>الاسم</span><input id="u_n" value="${esc(u.name)}"></label><label class="f"><span>صورة المستخدم</span><div class="bar" style="margin:0">${u.photo?`<img src="${u.photo}" style="height:50px;border-radius:8px">`:''}<input type="file" id="u_ph" accept="image/*"></div></label><label class="f"><span>اسم الدخول</span><input id="u_u" dir="ltr" value="${esc(u.username)}"></label>
   <label class="f"><span>كلمة السر ${id?'(اتركها فارغة بدون تغيير)':''}</span><input id="u_p" type="password"></label>
   <label class="f"><span>رقم سري (أرقام فقط، 4–8) ${id&&u.pinHash?'(اتركه فارغاً بدون تغيير)':''}</span><input id="u_pin" inputmode="numeric" dir="ltr" maxlength="8"></label>
   <label class="f"><span>كرت المستخدم (باركود — يُطبع ويُمسح بالسكانر)</span><div class="bar" style="margin:0"><input id="u_card" class="grow" dir="ltr" value="${esc(u.card||'')}"><button onclick="$('#u_card').value=genCard()">توليد</button>${id?`<button onclick="userCardPrint('${id}')">🖨 طباعة الكرت</button>`:''}</div></label>
   <label class="f"><span>مفتاح NFC (اضغط الحقل ثم قرّب المفتاح من القارئ)</span><input id="u_nfc" dir="ltr" value="${esc(u.nfc||'')}"></label>
   <div class="bar"><label class="f grow"><span>الصلاحية</span><select id="u_r"><option value="cashier" ${u.role==='cashier'?'selected':''}>كاشير</option><option value="accountant" ${u.role==='accountant'?'selected':''}>محاسب</option><option value="manager" ${u.role==='manager'?'selected':''}>مدير</option></select></label>
   <label class="f grow"><span>لغة الواجهة</span><select id="u_l"><option value="">— الافتراضي —</option>${LANGS.map(l=>`<option value="${l.c}" ${u.lang===l.c?'selected':''}>${l.n}</option>`).join('')}</select></label></div>
   <label class="f"><span>المستودع / الفرع</span><select id="u_w">${whOpts(u.wh)}</select></label>
   <label class="f" style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="u_sim" ${u.noSim?'':'checked'} style="width:auto"><span>يظهر له زر «🔎 مواد مشابهة» (مقارنة وتوحيد الأسعار)</span></label>`,
   [{t:'حفظ',big:1,fn:()=>{
     const n=val('u_n').trim(), un=val('u_u').trim().toLowerCase(), pw=val('u_p'), pin=val('u_pin').trim(), card=val('u_card').trim(), nfc=val('u_nfc').trim();
     const cpOn=document.getElementById('u_cpon'), cpSel=cpOn&&cpOn.checked?[...document.querySelectorAll('.u_cpv:checked')].map(x=>x.value):null;
     if(!n||!un){alert('أكمل الاسم واسم الدخول');return false;} if(un===db.account.email||db.users.some(x=>x.username===un&&x.id!==id)){alert('اسم الدخول مستخدم');return false;}
     if(!id&&pw.length<4&&!pin){alert('كلمة السر 4 أحرف على الأقل');return false;}
     if(pin&&!/^\d{4,8}$/.test(pin)){alert('الرقم السري أرقام فقط (4 إلى 8)');return false;}
     const tk=t=>normTok(t); const dup=db.users.find(x=>x.id!==id&&((card&&x.card&&tk(x.card)===tk(card))||(nfc&&x.nfc&&tk(x.nfc)===tk(nfc))));
     if(dup){alert('الكرت أو مفتاح NFC مستخدم لمستخدم آخر: '+dup.name);return false;}
     (async()=>{ const o=id?u:{id:uid()}; const pf=document.getElementById('u_ph')&&document.getElementById('u_ph').files[0]; if(pf) o.photo=await denImgFile(pf); Object.assign(o,{name:n,username:un,role:val('u_r'),wh:val('u_w'),card,nfc,lang:val('u_l'),noSim:!document.getElementById('u_sim').checked}); if(cpOn){ if(cpSel) o.perms=cpSel; else delete o.perms; }
       if(pw){o.salt=newSalt(); o.hash=await hashPass(pw,o.salt);} else if(!id){o.salt=newSalt(); o.hash=await hashPass(genCard(),o.salt);}
       if(pin){o.pinSalt=newSalt(); o.pinHash=await hashPass(pin,o.pinSalt);} if(!id) db.users.push(o); save(); vSettings(); })();
   }},{t:'إلغاء'}]); }
function userCardPrint(id){
  const u=db.users.find(x=>x.id===id); if(!u||!u.card) return; const st=db.settings, pa=$('#printarea'); pa.className='a4';
  pa.innerHTML=`<div style="width:86mm;height:54mm;border:1px solid #000;border-radius:3mm;padding:3mm;text-align:center">${st.logo?`<img src="${st.logo}" style="max-height:12mm"><br>`:''}<b>${esc(st.company)}</b><div style="font-size:15px;margin:2mm 0"><b>${esc(u.name)}</b></div>${code128svg(u.card)}<div>${esc(u.card)}</div></div>`;
  setTimeout(()=>window.print(),60);
}
function ownerSecurity(){
  const a=db.account; modal('رقمي السري وكرتي (المدير)',`<label class="f"><span>رقم سري (أرقام 4–8)</span><input id="o_pin" inputmode="numeric" dir="ltr" maxlength="8"></label><label class="f"><span>كرت المدير (باركود)</span><div class="bar" style="margin:0"><input id="o_card" class="grow" dir="ltr" value="${esc(a.card||genCard())}"><button onclick="$('#o_card').value=genCard()">توليد</button></div></label>`,
   [{t:'حفظ',big:1,fn:()=>{ const pin=val('o_pin').trim(); if(pin&&!/^\d{4,8}$/.test(pin)){alert('الرقم السري أرقام فقط (4 إلى 8)');return false;} (async()=>{ if(pin){a.pinSalt=newSalt(); a.pinHash=await hashPass(pin,a.pinSalt);} a.card=val('o_card').trim(); save(); alert('تم الحفظ'); })(); }},{t:'إلغاء'}]);
}

/* ===== أسماء المواد بلغات متعددة + شاشة الزبون (هولندي دائماً) ===== */
function dispName(it){ const n=it&&it.names; if(!n) return it.name; const l=curL(); return n[l]||n.ar||n.nl||n.en||it.name; }
function catName(c){ const n=c&&c.names; if(!n) return c.name; const l=curL(); return n[l]||n.ar||n.nl||n.en||c.name; }
function lnm(l,lang){ const n=l.nm; if(n){ const v=n[lang]||(lang==='ar'?n.ar:(n.nl||n.en||n.ar)); if(v) return v; } return l.name; }
function nlLine(l){ if(curL()==='nl'||!l.nm||!l.nm.nl||l.nm.nl===l.name) return ''; return `<div class="nl2 noi18n">NL: ${esc(l.nm.nl)}</div>`; }
let _cw=null;
function custOpen(){
  if(_cw&&!_cw.closed){ _cw.focus(); return; }
  _cw=window.open('about:blank','mbgcust','width=1000,height=640'); if(!_cw){ alert('تعذّر فتح شاشة الزبون'); return; }
  _cw.document.write(`<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Klantscherm</title><style>
   body{margin:0;font-family:'Segoe UI',Tahoma,Arial,sans-serif;background:#1d2127;color:#fff;display:flex;flex-direction:column;height:100vh}
   header{display:flex;align-items:center;gap:14px;padding:14px 24px;background:#2b2f36;font-size:26px;font-weight:bold}header img{height:46px}
   main{flex:1;display:flex;gap:18px;padding:18px;min-height:0}
   #big{flex:1.1;background:#2b2f36;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px}
   #bn{font-size:54px;font-weight:bold;line-height:1.15}#bq{font-size:30px;color:#9fb4cc;margin-top:10px}#bp{font-size:70px;font-weight:bold;color:#51cf66;margin-top:8px}
   #list{flex:1;background:#f4f5f7;color:#111;border-radius:24px;padding:12px;overflow:auto}
   .r{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid #d5d8dd;font-size:24px}.r span:first-child{flex:1}.r small{color:#667}
   #list .rcpt{background:#fff;color:#000;border:1px solid #bbb;padding:14px;font-size:17px;box-shadow:0 3px 10px rgba(0,0,0,.2)}.rcpt .rr{display:flex;justify-content:space-between;gap:8px}.rcpt .rs{font-size:14px;color:#333}.rcpt .center{text-align:center}.rcpt hr{border:0;border-top:1px dashed #666;margin:8px 0}.rcpt table{width:100%;border-collapse:collapse;font-size:14px}.rcpt img{max-width:100%}
   .paidstamp{position:absolute;top:55%;left:50%;transform:translate(-50%,-50%) rotate(-12deg);border:5px solid #0a7a2f;color:#0a7a2f;font-size:40px;font-weight:bold;padding:4px 18px;border-radius:12px;background:rgba(255,255,255,.35);opacity:.82;white-space:nowrap}.paidstamp.due{border-color:#b45309;color:#b45309;font-size:34px}
   footer{display:flex;justify-content:space-between;align-items:center;padding:14px 28px;background:#2b2f36;font-size:40px}#tot{font-size:76px;font-weight:bold;color:#ffd43b}
  </style></head><body><header id="hd"></header><main><div id="big"></div><div id="list"></div></main><footer><span id="fl">Totaal</span><span id="tot"></span></footer></body></html>`);
  _cw.document.close(); custUpdate();
}
function custUpdate(){
  if(!_cw||_cw.closed) return; const d=_cw.document, st=db.settings; if(!d.getElementById('hd')) return;
  d.getElementById('hd').innerHTML=(st.logo?`<img src="${st.logo}">`:'')+esc(st.company);
  const big=d.getElementById('big'), list=d.getElementById('list'), tot=d.getElementById('tot'), fl=d.getElementById('fl');
  if(doneSale){ big.innerHTML=`<div id="bn">Bedankt voor uw bezoek!</div><div id="bq">${doneChange>0?'Teruggave':'Betaald'}</div><div id="bp">${doneChange>0?fmt(doneChange):fmt(doneSale.total)}${cur()}</div>`;
    list.innerHTML=`<div style="position:relative;max-width:420px;margin:0 auto"><div class="rcpt" dir="ltr">${receiptHtml(doneSale,doneChange,'nl')}</div><div class="paidstamp ${r2(doneSale.total-doneSale.paid)>0.004?'due':''}">${paidStamp(doneSale,'nl')}</div></div>`; list.scrollTop=0; fl.textContent='Totaal'; tot.textContent=fmt(doneSale.total)+cur(); return; }
  const last=cart[sel>=0&&cart[sel]?sel:cart.length-1];
  big.innerHTML=last?`<div id="bn">${esc(lnm(last,'nl'))}</div><div id="bq">${last.qty}${last.weighed?' kg':' ×'} ${fmt(last.price)}</div><div id="bp">${fmt(lineTotal(last))}${cur()}</div>${(()=>{const o=lineOffer(last),h=offerHint(last,'nl'); return (o?`<div style="color:#7dffa0;font-size:24px;margin-top:6px">🏷 ${esc(o.txt.replace(/عرض (\d+)\+(\d+) مجاناً/,'Actie $1+$2 gratis').replace('عرض كمية','Actie'))} −${fmt(o.amt)}</div>`:'')+(h?`<div style="color:#ffd35c;font-size:26px;margin-top:8px;font-weight:bold">💡 ${esc(h)}</div>`:'');})()}`:`<div id="bn">Welkom!</div><div id="bq">${esc(st.company)}</div>`;
  list.innerHTML=cart.map(l=>`<div class="r"><span>${esc(lnm(l,'nl'))}<br><small>${l.qty}${l.weighed?' kg':' ×'} ${fmt(l.price)}</small>${(()=>{const o=lineOffer(l); return o?`<br><small style="color:#0a7a2f">🏷 ${esc(o.txt.replace(/عرض (\d+)\+(\d+) مجاناً/,'Actie $1+$2 gratis').replace('عرض كمية','Actie'))} −${fmt(o.amt)}</small>`:'';})()}</span><span>${fmt(lineTotal(l))}</span></div>`).join('');
  list.scrollTop=list.scrollHeight; fl.textContent='Totaal'; tot.textContent=cart.length?fmt(cartTotal())+cur():'';
}
const _cr=cartRender; cartRender=function(){ _cr(); try{ custUpdate(); }catch(e){} };

/* ===== شاشة الزبون: تشغيل/إيقاف من العامل ===== */
function custClose(){ if(_cw&&!_cw.closed) _cw.close(); _cw=null; }
function custToggle(){ const on=_cw&&!_cw.closed; if(on){ custClose(); db.settings.custOn=false; } else { custOpen(); db.settings.custOn=true; } save(); posToast(db.settings.custOn?'شاشة الزبون تعمل':'شاشة الزبون متوقفة'); }
const _vc=vCashier; vCashier=function(){ _vc(); if(db.settings.custOn&&!(_cw&&!_cw.closed)){ try{ custOpen(); }catch(e){} } };
window.addEventListener('beforeunload',custClose);

/* ===== بحث صور من الإنترنت ===== */
function imgBox(cur,mode){ window._img=cur||''; const logo=mode==='logo';
  return `<div class="bar"><img id="imgpv" src="${cur||''}" style="width:70px;height:70px;object-fit:${logo?'contain':'cover'};border:1px solid #000;border-radius:12px;${cur?'':'visibility:hidden'}"><input type="file" accept="image/*" onchange="imgLoad(this,'${mode||''}')">${logo?'':`<button type="button" title="بحث عن صورة في الإنترنت" onclick="imgSearch()" style="font-size:20px">🔍</button>`}<button onclick="window._img='';$('#imgpv').style.visibility='hidden'">إزالة</button></div>`; }
function imgLoad(inp,mode){
  const f=inp.files[0]; if(!f) return; const im=new Image(), u=URL.createObjectURL(f);
  im.onload=()=>{ const c=document.createElement('canvas'),x=c.getContext('2d');
    if(mode==='logo'){ const k=Math.min(1,400/Math.max(im.width,im.height)); c.width=im.width*k; c.height=im.height*k; x.drawImage(im,0,0,c.width,c.height); window._img=c.toDataURL('image/png'); }
    else { window._img=squareJpeg(im); }
    const pv=document.getElementById('imgpv'); if(pv){pv.src=window._img;pv.style.visibility='visible';} URL.revokeObjectURL(u); };
  im.src=u;
}
function squareJpeg(im,S=300){ const c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), w=im.width||im.naturalWidth, h=im.height||im.naturalHeight, m=Math.min(w,h); x.fillStyle='#fff'; x.fillRect(0,0,S,S); x.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,S,S); return c.toDataURL('image/jpeg',.78); }
const _jget=async(u)=>{ const r=await fetch(u); if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); };
async function imgFind(q){
  const enc=encodeURIComponent(q), out=[], seen=new Set(); const add=(u,src)=>{ if(u&&!seen.has(u)){ seen.add(u); out.push({u,src}); } };
  const wl=/[؀-ۿ]/.test(q)?['ar']:['en','nl'];
  const jobs=[
    ...wl.map(l=>_jget(`https://${l}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc}&gsrlimit=8&prop=pageimages&piprop=thumbnail&pithumbsize=320&format=json&origin=*`).then(j=>Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index).forEach(p=>p.thumbnail&&add(p.thumbnail.source,'Wikipedia')))),
    _jget(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${enc}&gsrlimit=16&prop=imageinfo&iiprop=url|mime&iiurlwidth=320&format=json&origin=*`).then(j=>Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index).forEach(p=>{ const ii=(p.imageinfo||[])[0]; if(ii&&/^image\/(jpeg|png)/.test(ii.mime||'')) add(ii.thumburl||ii.url,'Commons'); })),
    _jget(`https://api.openverse.org/v1/images/?q=${enc}&page_size=12&mature=false`).then(j=>(j.results||[]).forEach(r=>add(r.thumbnail||r.url,'Openverse')))];
  await Promise.allSettled(jobs); return out;
}
async function imgFetchSquare(u){
  try{ const r=await fetch(u); if(!r.ok) throw 0; const b=await createImageBitmap(await r.blob()); return squareJpeg(b); }
  catch(e){ return await new Promise((res,rej)=>{ const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>{ try{ res(squareJpeg(im)); }catch(x){ rej(x); } }; im.onerror=rej; im.src=u; }); }
}
function imgSearch(){
  const ov=document.createElement('div'); ov.id='imgsr'; ov.style.cssText='position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center';
  const nm=(id)=>{ const e=document.getElementById(id); return e?e.value.trim():''; };
  const q0=nm('f_nm_nl')||nm('f_nm_en')||nm('f_nm')||nm('cn');
  ov.innerHTML=`<div class="win" style="background:#fff;border-radius:16px;padding:14px;width:760px;max-width:94vw;max-height:92vh;overflow:auto"><h3 style="margin:0 0 8px">🔍 البحث عن صورة في الإنترنت</h3>
   <div class="bar"><input id="isq" class="grow" value="${esc(q0)}" placeholder="مثال: tomato / طماطم"><button class="big" id="isgo">بحث</button><button id="isx">إغلاق</button></div>
   <div class="muted" style="font-size:12px;margin-bottom:6px">اكتب الاسم بالإنجليزية أو الهولندية للحصول على نتائج أفضل. المصادر: Wikipedia / Wikimedia Commons / Openverse — تأكد من حق استخدام الصورة.</div><div id="isres" class="imgres"></div><div id="ismsg" class="muted"></div></div>`;
  document.body.appendChild(ov); trTree(ov);
  const go=async()=>{ const q=$('#isq').value.trim(); if(!q) return; $('#ismsg').textContent='⏳ جاري البحث…'; $('#isres').innerHTML='';
    try{ const r=await imgFind(q); $('#ismsg').textContent=r.length?'':'لا نتائج — جرّب كلمة أخرى (إنجليزية مثلاً)';
      $('#isres').innerHTML=r.map((x,i)=>`<div data-u="${esc(x.u)}"><img loading="lazy" src="${esc(x.u)}"><small>${x.src}</small></div>`).join('');
      $('#isres').querySelectorAll('div').forEach(d=>d.onclick=async()=>{ $('#ismsg').textContent='⏳ جاري تحميل الصورة…'; try{ const data=await imgFetchSquare(d.dataset.u); window._img=data; const pv=document.getElementById('imgpv'); if(pv){ pv.src=data; pv.style.visibility='visible'; } ov.remove(); }catch(e){ $('#ismsg').textContent='تعذّر تحميل هذه الصورة، اختر غيرها'; } });
    }catch(e){ $('#ismsg').textContent='تعذّر الاتصال بالإنترنت'; } };
  $('#isgo').onclick=go; $('#isx').onclick=()=>ov.remove(); $('#isq').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); }); if(q0) go(); else $('#isq').focus();
}

/* ===== الربط الحي مع موقع زعفران (Firebase / Firestore REST) =====
   كل ما يُدخل أو يُعدَّل في الموقع يصل للكاشير، وما يُدخل أو يُعدَّل بالكاشير يصل للموقع. */
const Z0={projectId:'saffraan-6206d',apiKey:'AIzaSyDiavUcJRTMmNVPO9_dkEZn2YsMkerw6YU'};
const zc=()=>{ db.z=db.z||{on:false,pushNew:true,rev:{}}; return db.z; };
const zwh=()=>zc().wh||mainWh();
const FS=()=>`https://firestore.googleapis.com/v1/projects/${zc().projectId||Z0.projectId}/databases/(default)/documents`;
const zKey=()=>zc().apiKey||Z0.apiKey;
function zenc(v){ if(v===null||v===undefined) return {nullValue:null}; if(typeof v==='boolean') return {booleanValue:v}; if(typeof v==='number') return Number.isInteger(v)&&Math.abs(v)<9e15?{integerValue:String(v)}:{doubleValue:v}; if(typeof v==='string') return {stringValue:v};
  if(Array.isArray(v)) return {arrayValue:{values:v.filter(x=>x!==undefined).map(zenc)}}; if(typeof v==='object'){ const f={}; for(const k in v){ if(v[k]===undefined||k==='') continue; f[k]=zenc(v[k]); } return {mapValue:{fields:f}}; } return {stringValue:String(v)}; }
function zdec(x){ if(!x||'nullValue' in x) return null; if('booleanValue' in x) return x.booleanValue; if('integerValue' in x) return Number(x.integerValue); if('doubleValue' in x) return x.doubleValue; if('stringValue' in x) return x.stringValue; if('timestampValue' in x) return Date.parse(x.timestampValue);
  if('arrayValue' in x) return (x.arrayValue.values||[]).map(zdec); if('mapValue' in x){ const o={},f=x.mapValue.fields||{}; for(const k in f) o[k]=zdec(f[k]); return o; } return null; }
const zdoc=d=>{ const o={},f=d.fields||{}; for(const k in f) o[k]=zdec(f[k]); return o; };
const zfields=o=>{ const f={}; for(const k in o){ if(o[k]!==undefined) f[k]=zenc(o[k]); } return f; };
async function zTok(){ const z=zc(); if(!z.refresh) return null; if(z.idTok&&Date.now()<z.exp-60000) return z.idTok;
  const r=await fetch(`https://securetoken.googleapis.com/v1/token?key=${zKey()}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(z.refresh)});
  const j=await r.json(); if(!r.ok) throw new Error('انتهت جلسة الموقع — سجّل الدخول من جديد'); z.idTok=j.id_token; z.refresh=j.refresh_token; z.exp=Date.now()+(+j.expires_in||3600)*1000; return z.idTok; }
async function zRest(method,path,body,query){ const t=await zTok().catch(e=>{throw e}); const h={'Content-Type':'application/json'}; if(t) h.Authorization='Bearer '+t;
  const r=await fetch(`${FS()}/${path}${query?'?'+query:''}`,{method,headers:h,body:body?JSON.stringify(body):undefined});
  if(r.status===404&&method==='GET') return null; if(!r.ok){ const tx=await r.text().catch(()=>''); const e=new Error(r.status===403?'لا صلاحية كتابة بهذا الحساب':(tx.slice(0,160)||('HTTP '+r.status))); e.code=r.status; throw e; } return r.status===204?null:r.json().catch(()=>null); }
async function zList(c){ let out=[],tok=''; for(let i=0;i<60;i++){ const j=await zRest('GET',c,null,'pageSize=300'+(tok?'&pageToken='+encodeURIComponent(tok):'')); ((j&&j.documents)||[]).forEach(d=>out.push({id:d.name.split('/').pop(),d:zdoc(d)})); tok=j&&j.nextPageToken; if(!tok) break; } return out; }
async function zSignIn(email,pw){ const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${zKey()}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pw,returnSecureToken:true})});
  const j=await r.json(); if(!r.ok) throw new Error(/INVALID|PASSWORD|NOT_FOUND|CREDENTIAL/.test((j.error||{}).message||'')?'الإيميل أو كلمة السر غلط':((j.error||{}).message||'خطأ')); const z=zc(); Object.assign(z,{email,uid:j.localId,refresh:j.refreshToken,idTok:j.idToken,exp:Date.now()+(+j.expiresIn||3600)*1000}); try{ const s=await zRest('GET','staffAuth/'+j.localId); z.staff=s?zdoc(s):null; }catch(e){ z.staff=null; } save(); return z; }
const zhash=o=>{ const s=JSON.stringify(o); let h=5381; for(let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return String(h); };
const ztx=(o,l)=>!o?'':typeof o==='string'?o:(o[l]||'');
const ztName=o=>ztx(o,'ar')||ztx(o,'nl')||ztx(o,'en')||ztx(o,'de')||ztx(o,'fa')||Object.values(o||{}).find(Boolean)||'';
const zImgCache={};
async function zImg(id){ if(!id) return ''; if(/^data:/.test(id)) return id; if(zImgCache[id]) return zImgCache[id]; try{ const r=await zRest('GET','images/'+id); const d=r&&zdoc(r).d; if(!d) return ''; const im=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=d; }); return zImgCache[id]=squareJpeg(im); }catch(e){ return ''; } }
async function zImgUp(dataUrl){ const id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); await zRest('PATCH','images/'+id,{fields:zfields({d:dataUrl,at:Date.now()})}); return id; }
const imgSig=s=>s?(s.length+':'+s.slice(-30)):'';
let zBusy=false, zMsg='';
async function zPull(force){
  const z=zc(); if(!z.on&&!force) return; zBusy=true;
  try{
    const [cats,prods]=await Promise.all([zList('categories'),zList('products')]); let pint={}; try{ if(z.refresh) (await zList('pinternal')).forEach(x=>pint[x.id]=x.d); }catch(e){}
    let nc=0,np=0;
    const catByZ=id=>db.categories.find(c=>c.zid===id);
    for(const c of cats){ let l=catByZ(c.id); const h=zhash(c.d);
      if(!l){ l={id:uid(),zid:c.id,name:'',names:{},parent:'',img:'',color:'#111111'}; db.categories.push(l); }
      if(l.zd||l.zh===h) continue; nc++;
      l.name=ztName(c.d.name); l.names=Object.assign({},typeof c.d.name==='object'?c.d.name:{ar:c.d.name}); l.zparent=c.d.parentId||''; l.order=c.d.order||0; l.hidden=!!c.d.hidden;
      l.zraw={}; Object.keys(c.d).forEach(k=>{ if(!['name','parentId','order','hidden','icon'].includes(k)) l.zraw[k]=c.d[k]; });
      if(c.d.icon&&/^[0-9a-f]{32}$/.test(c.d.icon)){ if(l.zimg!==c.d.icon){ l.img=await zImg(c.d.icon); l.zimg=c.d.icon; l.zimgSig=imgSig(l.img); } } else { l.zicon=c.d.icon||''; }
      l.zh=h; }
    const zset=new Set(cats.map(c=>c.id)); if(cats.length) db.categories=db.categories.filter(c=>!c.zid||zset.has(c.zid)||c.zd);
    db.categories.forEach(c=>{ if(c.zid&&c.zparent!==undefined&&!c.zd){ const p=catByZ(c.zparent); c.parent=p?p.id:''; } });
    for(const p of prods){ const d=p.d, pi=pint[p.id]||{}; const h=zhash([d,pi.updatedAt,pi.whQty,pi.cost,pi.vat]);
      let it=db.items.find(x=>x.zid===p.id)||(d.barcode?db.items.find(x=>!x.zid&&x.barcode&&x.barcode===d.barcode):null);
      if(!it){ it={id:uid(),stocks:{},stock:0,serial:nextSerial(),name:'',cost:0,price:0,unit:'قطعة'}; db.items.push(it); }
      it.zid=p.id; if(it.zd||it.zh===h) continue; np++; const keepStock=!!it.zsd;
      const cid=d.categoryId||(d.categoryIds||[])[0]||''; const lc=catByZ(cid);
      Object.assign(it,{name:ztName(d.name),names:Object.assign({},typeof d.name==='object'?d.name:{ar:d.name}),barcode:d.barcode||'',barcodes:d.barcodes||[],itemNo:d.itemNo||'',aisle:d.aisle||'',shelf:d.shelf||'',
        cat:lc?lc.id:'',zcats:d.categoryIds||[],price:num(d.price),offerPrice:d.offerPrice==null?'':d.offerPrice,offerFrom:d.offerFrom||'',offerTo:d.offerTo||'',bundles:d.bundles||[],
        weighed:d.unit==='kg',zunit:d.unit||'',unit:unitFromSite(d.unit,it.unit),weightNum:d.weightNum||'',weightUnit:d.weightUnit||'',
        hidden:!!d.hidden,featured:!!d.featured,inStock:d.inStock!==false,soon:!!d.soon,desc:d.desc||{},
        cost:pi.cost!=null?num(pi.cost):it.cost,vat:pi.vat!=null?pi.vat:it.vat,supplier:pi.supplier||'',min:pi.minQty!=null?pi.minQty:(it.min||0),expDate:pi.expDate||''});
      if(pi.whQty!=null&&!keepStock){ it.stocks=it.stocks||{}; it.stocks[zwh()]=num(pi.whQty); it.stock=r3(Object.values(it.stocks).reduce((a,b)=>a+num(b),0)); }
      it.zraw={}; Object.keys(d).forEach(k=>{ if(!['name','categoryId','categoryIds','barcode','barcodes','itemNo','aisle','shelf','price','offerPrice','offerFrom','offerTo','bundles','unit','weightNum','weightUnit','hidden','featured','inStock','soon','desc','image'].includes(k)) it.zraw[k]=d[k]; });
      it.zrawI={}; Object.keys(pi).forEach(k=>{ if(!['cost','vat','supplier','minQty','expDate','whQty'].includes(k)) it.zrawI[k]=pi[k]; });
      if(d.image){ if(it.zimg!==d.image){ it.img=await zImg(d.image); it.zimg=d.image; it.zimgSig=imgSig(it.img); } } else if(it.zimg){ it.img=''; it.zimg=''; }
      it.zh=h; }
    const ps=new Set(prods.map(p=>p.id)); if(prods.length) db.items=db.items.filter(i=>!i.zid||ps.has(i.zid)||i.zd);
    z.linked=true; z.last=Date.now(); zMsg=`↓ ${np} مادة، ${nc} تصنيف`; save();
    if(typeof tilesRender==='function'&&view==='cashier'&&document.getElementById('pgrid')) tilesRender(); else if(view==='items'&&typeof vItems==='function') vItems();
  }catch(e){ zMsg='⚠ '+e.message; } finally{ zBusy=false; }
}
async function zTouch(col){ try{ await zRest('PATCH','config/rev',{fields:zfields({[col]:Date.now()})},'updateMask.fieldPaths='+col); }catch(e){} }
async function zPush(){
  const z=zc(); if(!z.on||!z.refresh) return; let did=0;
  try{
    for(const d of (db.zdel||[]).slice()){ try{ await zRest('DELETE',d.c+'/'+d.id); if(d.c==='products') await zRest('DELETE','pinternal/'+d.id).catch(()=>{}); }catch(e){ if(e.code!==404) throw e; } db.zdel=db.zdel.filter(x=>x!==d); did++; await zTouch(d.c); }
    const zidOf=c=>c&&c.zid; const ensure=c=>{ if(c&&!c.zid) c.zid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); return c&&c.zid; };
    const pc=db.categories.filter(c=>c.zd&&(c.zid||z.pushNew)); pc.sort((a,b)=>(a.parent?1:0)-(b.parent?1:0));
    for(const c of pc){ ensure(c); const par=c.parent?db.categories.find(x=>x.id===c.parent):null; if(par&&!par.zid) ensure(par);
      let icon=c.zicon||''; if(c.img){ if(c.zimgSig!==imgSig(c.img)||!c.zimg){ c.zimg=await zImgUp(c.img); c.zimgSig=imgSig(c.img); } icon=c.zimg; }
      const names=Object.assign({ar:'',nl:'',en:'',de:'',fa:''},c.names||{}); if(!Object.values(names).some(Boolean)) names.ar=c.name; if(c.name&&!(c.names&&c.names.ar)&&!names.ar) names.ar=c.name;
      const doc=Object.assign({},c.zraw||{},{name:names,parentId:par?par.zid:'',order:c.order||0,icon,hidden:!!c.hidden});
      await zRest('PATCH','categories/'+c.zid,{fields:zfields(doc)}); c.zd=0; c.zh=zhash(doc); c.zparent=doc.parentId; did++; await zTouch('categories'); }
    const pi=db.items.filter(i=>i.zd&&(i.zid||z.pushNew));
    for(const it of pi){ if(!it.zid) it.zid='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
      if(it.img&&(it.zimgSig!==imgSig(it.img)||!it.zimg)){ it.zimg=await zImgUp(it.img); it.zimgSig=imgSig(it.img); }
      const lc=db.categories.find(c=>c.id===it.cat); if(lc&&!lc.zid){ lc.zid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); lc.zd=1; }
      const cz=lc?lc.zid:''; const cids=[cz,...(it.zcats||[]).filter(x=>x!==cz)].filter(Boolean);
      const names=Object.assign({ar:'',nl:'',en:'',de:'',fa:''},it.names||{}); if(!Object.values(names).some(Boolean)) names.ar=it.name;
      const now=Date.now(), off=it.offerPrice===''||it.offerPrice==null?null:num(it.offerPrice);
      const doc=Object.assign({},it.zraw||{},{name:names,desc:it.desc||{ar:'',nl:'',en:'',de:'',fa:''},image:it.zimg||'',categoryIds:cids,categoryId:cids[0]||'',barcode:it.barcode||'',barcodes:it.barcodes||[],itemNo:it.itemNo||'',aisle:it.aisle||'',shelf:it.shelf||'',
        weightNum:it.weightNum||'',weightUnit:it.weightUnit||'',unit:it.weighed?'kg':unitToSite(it.unit,it.zunit),price:num(it.price),needsPrice:false,offerPrice:off,bundles:it.bundles||[],offerFrom:it.offerFrom||'',offerTo:it.offerTo||'',
        inStock:it.inStock!==false,featured:!!it.featured,hidden:!!it.hidden,soon:!!it.soon,updatedBy:'MBG-Kassa',updatedAt:now,createdAt:(it.zraw&&it.zraw.createdAt)||now});
      const intl=Object.assign({},it.zrawI||{},{cost:num(it.cost),vat:it.vat===''||it.vat==null?9:num(it.vat),supplier:it.supplier||'',expDate:it.expDate||'',whQty:r3(num((it.stocks||{})[zwh()])),minQty:num(it.min),updatedAt:now});
      await zRest('PATCH','products/'+it.zid,{fields:zfields(doc)}); await zRest('PATCH','pinternal/'+it.zid,{fields:zfields(intl)});
      it.zd=0; it.zsd=0; it.zh=zhash([doc,intl.updatedAt,intl.whQty,intl.cost,intl.vat]); it.zraw=Object.fromEntries(Object.entries(doc).filter(([k])=>!['name','categoryId','categoryIds','barcode','barcodes','itemNo','aisle','shelf','price','offerPrice','offerFrom','offerTo','bundles','unit','weightNum','weightUnit','hidden','featured','inStock','soon','desc','image'].includes(k))); did++; await zTouch('products'); }
    for(const it of db.items.filter(i=>i.zsd&&i.zid&&!i.zd)){ const now=Date.now(); const q=r3(num((it.stocks||{})[zwh()]));
      await zRest('PATCH','pinternal/'+it.zid,{fields:zfields({whQty:q,updatedAt:now})},'updateMask.fieldPaths=whQty&updateMask.fieldPaths=updatedAt'); it.zsd=0; it.zh=''; did++; }
    if(did){ zMsg='↑ '+did+' تعديل أُرسل للموقع'; z.last=Date.now(); save(); }
  }catch(e){ zMsg='⚠ '+e.message; }
}
let zT=null; function zSchedule(){ clearTimeout(zT); zT=setTimeout(()=>zTick(true),2500); }
async function zTick(pushOnly){
  const z=zc(); if(!z.on||!z.refresh||zBusy||!navigator.onLine) return; zBusy=true;
  try{ await zPush(); zBusy=false; if(!pushOnly){ let rv=null; try{ const d=await zRest('GET','config/rev'); rv=d?zdoc(d):{}; }catch(e){}
      const ch=!rv||JSON.stringify([rv.products,rv.categories])!==JSON.stringify([z.rev.products,z.rev.categories]); if(ch||!z.linked){ await zPull(); if(rv) z.rev={products:rv.products,categories:rv.categories}; } } }
  finally{ zBusy=false; }
}
setInterval(()=>{ try{ if(zc().on) zTick(); }catch(e){} },30000);
window.addEventListener('load',()=>setTimeout(()=>{ try{ if(db.z&&db.z.on) zTick(); }catch(e){} },2500));
/* تتبّع التعديلات المحلية */
const _adj=adj; adj=function(it,wh,d){ _adj(it,wh,d); if(it.zid&&wh===zwh()&&d){ it.zsd=1; zSchedule(); } };
const _itemDel=itemDel; itemDel=function(id){ const it=itemById(id), z=it&&it.zid; _itemDel(id); if(z&&!itemById(id)){ (db.zdel=db.zdel||[]).push({c:'products',id:z}); zSchedule(); } };
const _catDel=catDel; catDel=function(){ const c=selCat&&catById(selCat), z=c&&c.zid; _catDel(); if(z&&!catById(c.id)){ (db.zdel=db.zdel||[]).push({c:'categories',id:z}); zSchedule(); } };
const _save=save; save=function(){ _save(); if(db.z&&db.z.on&&(db.items.some(i=>i.zd)||db.categories.some(c=>c.zd))) zSchedule(); };
function zsyncDlg(){
  const z=zc(), st=z.staff;
  modal('🔄 الربط مع موقع زعفران',`<div class="muted">الأصناف والأقسام (الشجرة) والصور والأسعار والعروض والمخزون تتزامن مباشرة في الاتجاهين.</div>
   <label class="f"><span>إيميل الموظف في الموقع (له صلاحية التعديل)</span><input id="z_e" dir="ltr" value="${esc(z.email||'')}"></label>
   <label class="f"><span>كلمة السر (لا تُحفظ — يُحفظ مفتاح جلسة فقط)</span><input id="z_p" type="password" dir="ltr"></label>
   <div class="bar"><button class="big" onclick="zLogin()">تسجيل الدخول للموقع</button>${z.refresh?`<span>✔ متصل: ${esc(z.email||'')} ${st?'(موظف)':'(بدون صلاحية كتابة)'}</span>`:'<span class="muted">غير متصل</span>'}</div>
   <label><input type="checkbox" id="z_on" style="width:auto" ${z.on?'checked':''}> تفعيل المزامنة التلقائية (كل 30 ثانية)</label><br>
   <label><input type="checkbox" id="z_pn" style="width:auto" ${z.pushNew!==false?'checked':''}> رفع المواد/الأقسام الجديدة المُدخلة بالكاشير إلى الموقع</label>
   <label><input type="checkbox" id="z_sa" style="width:auto" ${z.sales!==false?'checked':''}> رفع الفواتير والمبيعات للموقع (تقارير حسب المستخدم/اليوم/الشهر)</label>
   <label class="f"><span>مستودع الكاشير المرتبط بمخزون الموقع</span><select id="z_w">${whOpts(zwh())}</select></label>
   <div class="bar"><button onclick="zNow()">⟳ مزامنة الآن</button><button onclick="zPushAll()">⬆ رفع كل المواد المحلية للموقع</button></div>
   <div id="z_s" class="muted">${esc(zMsg||'')} ${z.last?'— آخر مزامنة: '+new Date(z.last).toLocaleString('en-GB'):''}</div>`,
   [{t:'حفظ',big:1,fn:()=>{ z.on=document.getElementById('z_on').checked; z.pushNew=document.getElementById('z_pn').checked; z.sales=document.getElementById('z_sa').checked; z.wh=val('z_w'); save(); if(z.on) zTick(); }},{t:'إغلاق'}]);
}
async function zLogin(){ const s=$('#z_s'); s.textContent='⏳…'; try{ await zSignIn(val('z_e').trim(),val('z_p')); s.textContent='✔ تم الدخول'+(zc().staff?'':' — هذا الحساب ليس موظفاً: القراءة فقط'); zc().on=true; save(); s.textContent='⏳ جاري تنزيل المواد والأقسام من الحساب…'; await zPull(true); await zPush(); s.textContent='✔ '+zMsg; if(typeof view!=='undefined'&&view==='items'&&typeof vItems==='function') vItems(); }catch(e){ s.textContent='⚠ '+e.message; } }
async function zNow(){ const s=$('#z_s'); const z=zc(); if(!z.refresh&&!navigator.onLine){ s.textContent='⚠ لا إنترنت'; return; } s.textContent='⏳ جاري المزامنة…'; await zPull(true); await zPush(); s.textContent=zMsg; }
function zPushAll(){ if(!confirm('رفع كل المواد والأقسام غير الموجودة بالموقع؟ (قد يضيف مواد تجريبية)')) return; db.items.forEach(i=>{ if(!i.zid) i.zd=1; }); db.categories.forEach(c=>{ if(!c.zid) c.zd=1; }); zc().pushNew=true; zc().on=true; save(); zSchedule(); }

/* ===== مرتجع مرتبط بفاتورة البيع (مسح باركود الفاتورة) ===== */
function invScanned(s){
  camStop(); const rets=db.sales.filter(r=>(r.retOfs||[]).includes(s.id));
  modal('فاتورة '+invCode(s)+' — '+(s.time||s.date),'<table><tr><th>المادة</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">المجموع</th></tr>'+s.lines.map(l=>`<tr><td dir="auto">${esc(l.name)}</td><td class="n">${l.qty}</td><td class="n">${fmt(l.price)}</td><td class="n">${fmt(lineTotal(l))}</td></tr>`).join('')+`</table><p>الإجمالي: <b>${fmt(s.total)}</b> · الدفع: ${esc(s.method||'')} ${s.cashier?'· '+esc(s.cashier):''}</p>${s.isReturn&&(s.retOfs||[]).length?`<p><b>مرتجع رقم ${invCode(s)} لفاتورة مبيع رقم ${s.retOfs.map(id=>{const o=db.sales.find(x=>x.id===id);return o?invCode(o):'';}).join(', ')}</b></p>`:''}${rets.length?`<p class="muted">مرتجعات سابقة: ${rets.map(r=>invCode(r)).join(', ')}</p>`:''}`,
   [...(s.total>0?[{t:'↩ مرتجع أصناف من هذه الفاتورة',big:1,fn:()=>{ setTimeout(()=>returnFrom(s),0); }}]:[]),{t:'إعادة طباعة',fn:()=>{ setTimeout(()=>printAsk(s,0),0); }},{t:'واتساب',fn:()=>{waAsk(saleText(s),(db.customers.find(c=>c.id===s.customerId)||{}).phone);return false}},{t:'إغلاق'}]);
}
function returnScan(){
  modal('مرتجع بفاتورة',`<label class="f"><span>امسح باركود الإيصال (أو اكتب رقمه مثل S000012)</span><input id="rs_in" dir="ltr" style="font-size:20px" autocomplete="off"></label>`,[{t:'فتح',big:1,fn:()=>{ const s=saleByCode(val('rs_in')); if(!s){ alert('الفاتورة غير موجودة'); return false; } setTimeout(()=>returnFrom(s),0); }},{t:'إلغاء'}]);
  setTimeout(()=>{ const e=document.getElementById('rs_in'); if(e){ e.focus(); e.addEventListener('keydown',ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); document.querySelector('#mfoot button').click(); } }); } },40);
}
function returnedQty(s){ const r={}; const add=l=>{ if(l.retOf===s.id&&l.qty<0) r[l.retLine]=r3((r[l.retLine]||0)-l.qty); };
  db.sales.forEach(x=>{ if((x.retOfs||[]).includes(s.id)) x.lines.forEach(add); }); cart.forEach(add); return r; }
function returnedAmt(s){ const r={}; const add=l=>{ if(l.retOf===s.id&&l.qty<0) r[l.retLine]=r2((r[l.retLine]||0)-lineTotal(l)); };
  db.sales.forEach(x=>{ if((x.retOfs||[]).includes(s.id)) x.lines.forEach(add); }); cart.forEach(add); return r; }
/* قيمة الاسترداد: إن أُرجع جزء من كمية عليها عرض كمية، يخسر العرض ويُحسب الباقي عند الزبون بسعره الأصلي */
function retRefund(s,k,i,dPrev,dNow,prevAmt){
  const l=s.lines[i], q=l.qty, S=r2(lineTotal(l)*k), d=r3(dPrev+dNow); if(!(dNow>0)) return 0;
  if(d>=q-0.0001) return r2(Math.max(0,S-prevAmt));
  let rem; const simple=l.manual||l.weighed||(l.sn&&l.sn.length)||!Number.isInteger(q)||l.damt;
  if(simple) rem=S*(q-d)/q; else { const u=num(l.price)*(1-num(l.dpct)/100)*k; rem=Math.min(S,(q-d)*u); }
  return r2(Math.max(0,Math.min(S-rem,S)-prevAmt)); }
function retPreview(){ const s=window._retS, k=window._retK, done=window._retDone, amt=window._retAmt; let tot=0;
  document.querySelectorAll('.rq').forEach(inp=>{ const i=+inp.dataset.i, mx=num(inp.dataset.max), q=Math.min(num(inp.value),mx); const v=q>0?retRefund(s,k,i,done[i]||0,q,amt[i]||0):0; const c=document.getElementById('rv'+i); if(c) c.textContent=q>0?fmt(v):''; tot+=v; });
  const t=document.getElementById('rvt'); if(t) t.textContent=fmt(r2(tot)); }
function returnFrom(s){
  const done=returnedQty(s), amt=returnedAmt(s), sub=r2(s.lines.reduce((a,l)=>a+lineTotal(l),0)), k=sub>0?(sub-num(s.discount))/sub:1;
  window._retS=s; window._retK=k; window._retDone=done; window._retAmt=amt;
  const rows=s.lines.map((l,i)=>{ const can=r3(l.qty-(done[i]||0)); return `<tr><td dir="auto">${esc(l.name)}</td><td class="n">${l.qty}</td><td class="n">${done[i]||0}</td><td class="n">${fmt(r2(lineTotal(l)*k/l.qty))}</td><td><input class="rq n" data-i="${i}" data-max="${can}" ${can<=0?'disabled':''} inputmode="decimal" style="width:64px" placeholder="0" oninput="retPreview()"></td><td><label><input type="checkbox" class="rd" data-i="${i}" ${can<=0?'disabled':''}> تالف</label></td><td class="n" id="rv${i}"></td></tr>`; }).join('');
  modal('مرتجع من فاتورة '+invCode(s),`<table><tr><th>المادة</th><th class="n">المباع</th><th class="n">مُرجَع سابقاً</th><th class="n">سعر الوحدة</th><th>كمية المرتجع</th><th>الحالة</th><th class="n">يُسترد</th></tr>${rows}</table><div class="bar"><button class="big" onclick="document.querySelectorAll('.rq:not([disabled])').forEach(i=>i.value=i.dataset.max);retPreview();document.querySelector('#mfoot button').click()">↩ إرجاع كل الأصناف</button><b>الإجمالي المسترد: <span id="rvt">0.00</span></b></div><div class="muted">• إن أُرجع جزء من كمية عليها «عرض كمية» (مثل ٢ بـ ١٠) يُلغى العرض ويُحسب ما بقي عند الزبون بسعره الأصلي.<br>• «تالف»: لا يعود الصنف للمخزون ويُسجَّل في سجل التالف.</div>`,
   [{t:'تأكيد المرتجع',big:1,fn:()=>{ let n=0; document.querySelectorAll('.rq').forEach(inp=>{ const q=num(inp.value); if(!(q>0)) return; const i=+inp.dataset.i, mx=num(inp.dataset.max), l=s.lines[i]; const qq=Math.min(q,mx); if(qq<=0) return;
       const R=retRefund(s,window._retK,i,window._retDone[i]||0,qq,window._retAmt[i]||0), dmg=!!(document.querySelector('.rd[data-i="'+i+'"]')||{}).checked; doneSale=null;
       cart.push({itemId:l.itemId,name:l.name,nm:l.nm||null,barcode:l.barcode,qty:-qq,price:r3(R/qq),sum:-R,cost:l.cost,weighed:!!l.weighed,vat:l.vat,manual:true,dmg:dmg||undefined,retOf:s.id,retLine:i,sn:l.sn&&l.sn.length?l.sn.slice(0,Math.ceil(qq)):undefined}); n++; });
     if(!n){ alert('اكتب كمية المرتجع'); return false; } if(s.customerId&&!cCust){ cCust=s.customerId; custUpd(); } sel=cart.length-1; cartRender(); posToast('أُضيف المرتجع — يمكنك إضافة أصناف للبيع ثم الدفع'); }},{t:'إلغاء'}]);
}
function refundStart(tc){
  pay={total:tc.total,list:[],round:0,tender:0,tc};
  modal('استرداد للزبون',`<div class="center"><div>المبلغ المستحق للزبون</div><div class="big-total">${fmt(-tc.total)}${cur()}</div><div class="bar" style="justify-content:center"><button class="big" onclick="refundPay('نقداً')">نقداً</button><button class="big" onclick="refundPay('بطاقة')">إلى البطاقة</button></div></div>`,[{t:'إلغاء',fn:()=>{pay=null;}}]);
}
function refundPay(m){ const R=-pay.total, Rr=(m==='نقداً'&&roundOn())?r2(round05(R)):R; pay.list=[{m,amt:-Rr}]; pay.round=r2(-Rr-pay.total); payFinish(0); }
const _ps=payStart;
payStart=function(){ if(!cart.length) return posToast('الفاتورة فارغة'); if(!openShift()) return shiftOpen(); const tc=calc(cart,curDisc());
  if(tc.total<-0.004) return refundStart(tc); if(Math.abs(tc.total)<=0.004){ pay={total:0,list:[],round:0,tender:0,tc}; return payFinish(0); } return _ps(); };
const _pq=payQuick;
payQuick=function(m){ if(!cart.length) return posToast('الفاتورة فارغة'); if(!openShift()) return shiftOpen(); const tc=calc(cart,curDisc()); if(tc.total<-0.004){ pay={total:tc.total,list:[],round:0,tender:0,tc}; return refundPay(m); } return _pq(m); };

/* ===== رفع الفواتير للموقع + تقارير المبيعات ===== */
const kz=k=>String(k||'').replace(/[\/\x00-\x1f]/g,'_')||'_';
function posAgg(S){
  const A={count:0,sales:0,returns:0,total:0,vat:0,byUser:{},byMethod:{},byDay:{},byItem:{}};
  const add=(m,k,l,q,t)=>{ const o=m[k]||(m[k]={name:l,qty:0,total:0}); o.qty+=q; o.total+=t; };
  S.forEach(s=>{ const t=num(s.total); A.count++; A.total+=t; A.vat+=num(s.vat); if(t>=0) A.sales+=t; else A.returns+=-t;
    const uk=kz(s.cashierId||s.cashier||'?'); const u=A.byUser[uk]||(A.byUser[uk]={name:s.cashier||'?',count:0,total:0,items:{}}); u.count++; u.total+=t;
    A.byMethod[kz(s.method||'—')]=(A.byMethod[kz(s.method||'—')]||0)+t; A.byDay[s.date]=(A.byDay[s.date]||0)+t;
    (s.lines||[]).forEach(l=>{ const k=kz(l.itemId||l.name), q=num(l.qty), v=lineTotal(l); add(A.byItem,k,l.name,q,v); add(u.items,k,l.name,q,v); }); });
  const rd=o=>{ for(const k in o){ if(typeof o[k]==='number') o[k]=r2(o[k]); else if(o[k]&&typeof o[k]==='object') rd(o[k]); } };
  const top=(m,n)=>{ const e=Object.entries(m).sort((a,b)=>Math.abs(b[1].total)-Math.abs(a[1].total)).slice(0,n); return Object.fromEntries(e); };
  A.byItem=top(A.byItem,500); Object.values(A.byUser).forEach(u=>{ u.items=top(u.items,200); }); ['sales','returns','total','vat'].forEach(k=>A[k]=r2(A[k])); rd(A); return A; }
function saleDoc(s){ return {no:s.no,code:invCode(s),date:s.date,month:String(s.date).slice(0,7),time:s.time||'',ts:Date.parse(String(s.time||s.date).replace(' ','T'))||0,cashier:s.cashier||'',cashierId:s.cashierId||'',wh:s.wh||'',whName:whName(s.wh),customerId:s.customerId||'',
  total:r2(s.total),vat:r2(s.vat),discount:r2(s.discount),method:s.method||'',isReturn:!!s.isReturn,retOf:(s.retOfs||[]).map(id=>{ const x=db.sales.find(y=>y.id===id); return x?invCode(x):''; }).filter(Boolean),
  lines:(s.lines||[]).map(l=>({itemId:l.itemId||'',zid:(itemById(l.itemId)||{}).zid||'',name:l.name,barcode:l.barcode||'',qty:num(l.qty),sum:r2(lineTotal(l)),cost:num(l.cost),vat:num(l.vat),dmg:!!l.dmg})),
  payments:(s.payments||[]).map(p=>({m:p.m,amt:r2(p.amt)})),at:Date.now()}; }
async function zStat(id,S,kind,key){ if(!S.length){ try{ await zRest('DELETE','posStats/'+id); }catch(e){ if(e.code!==404) throw e; } return; } const A=posAgg(S); await zRest('PATCH','posStats/'+id,{fields:zfields({kind,key,...A,at:Date.now()})}); }
async function zPushSales(){
  const z=zc(); if(!z.on||!z.refresh||z.sales===false) return;
  const todo=db.sales.filter(s=>!s.zsent).slice(0,40), del=(db.zdelS||[]).slice(0,40); if(!todo.length&&!del.length) return;
  const days=new Set();
  try{
    for(const d of del){ try{ await zRest('DELETE','posSales/'+d.id); }catch(e){ if(e.code!==404) throw e; } days.add(d.date); db.zdelS=db.zdelS.filter(x=>x!==d); }
    for(const s of todo){ await zRest('PATCH','posSales/'+s.id,{fields:zfields(saleDoc(s))}); s.zsent=Date.now(); days.add(s.date); }
    const months=new Set();
    for(const d of days){ await zStat('d_'+d,db.sales.filter(x=>x.date===d),'day',d); months.add(d.slice(0,7)); }
    for(const m of months) await zStat('m_'+m,db.sales.filter(x=>String(x.date).slice(0,7)===m),'month',m);
    zMsg='↑ '+todo.length+' فاتورة أُرسلت للموقع'; z.last=Date.now(); save();
    if(db.sales.some(s=>!s.zsent)||(db.zdelS||[]).length) zSchedule();
  }catch(e){ zMsg='⚠ '+e.message; }
}
const _zPushA=zPush; zPush=async function(){ await _zPushA(); await zPushSales(); };
const _saveS=save; save=function(){ _saveS(); const z=db.z; if(z&&z.on&&z.sales!==false&&(db.sales.slice(-30).some(s=>!s.zsent)||(db.zdelS||[]).length)) zSchedule(); };
const _ssbZ=saleStockBack; saleStockBack=function(s){ _ssbZ(s); if(s.zsent) (db.zdelS=db.zdelS||[]).push({id:s.id,date:s.date}); };
function zPushAllSales(){ db.sales.forEach(s=>s.zsent=0); save(); zSchedule(); }

let repPer='month', repUser='';
function repSales(){ let S=db.sales.filter(s=>repPer==='all'||inPeriod(s.date,repPer)); if(cu&&cu.role==='cashier') S=S.filter(s=>s.cashierId===cu.id||s.cashier===cu.name); if(repUser) S=S.filter(s=>(s.cashierId||s.cashier)===repUser); return S; }
function posReport(per,usr){
  if(per!==undefined&&per!==null) repPer=per; if(usr!==undefined&&usr!==null) repUser=usr;
  const S=repSales(), A=posAgg(S), all=db.sales.filter(s=>true); const users=[...new Map(all.map(s=>[s.cashierId||s.cashier,s.cashier])).entries()];
  const PER=[['day','اليوم'],['week','الأسبوع'],['month','الشهر'],['year','السنة'],['all','الكل']];
  const tabs=`<span class="bar">${PER.map(([k,t])=>`<button class="${repPer===k?'big':''}" onclick="posReport('${k}')">${t}</button>`).join('')}</span>`+(cu&&cu.role==='cashier'?'':`<select onchange="posReport(null,this.value)" style="margin:0 6px"><option value="">كل المستخدمين</option>${users.map(([k,n])=>`<option value="${esc(k)}" ${repUser===k?'selected':''}>${esc(n||k)}</option>`).join('')}</select>`);
  const tbl=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.join('')||'<tr><td colspan="9" class="muted">لا يوجد</td></tr>'}</table>`;
  const byUser=Object.values(A.byUser).sort((a,b)=>b.total-a.total);
  const items=Object.values(A.byItem).sort((a,b)=>b.total-a.total).slice(0,100);
  const days=Object.entries(A.byDay).sort((a,b)=>a[0]<b[0]?1:-1);
  const mon={}; days.forEach(([d,t])=>{ const m=d.slice(0,7); mon[m]=r2((mon[m]||0)+t); });
  const dm=(db.damaged||[]).filter(d=>repPer==='all'||inPeriod(d.date,repPer));
  const body=`<div class="cards"><div class="card"><div class="muted">الفواتير</div><b>${A.count}</b></div><div class="card"><div class="muted">المبيعات</div><b>${fmt(A.sales)}</b></div><div class="card"><div class="muted">المرتجعات</div><b>${fmt(A.returns)}</b></div><div class="card"><div class="muted">الصافي</div><b>${fmt(A.total)}</b></div><div class="card"><div class="muted">الضريبة</div><b>${fmt(A.vat)}</b></div></div>
   <h3>حسب المستخدم</h3>${tbl(['المستخدم','عدد الفواتير','الصافي'],byUser.map(u=>`<tr><td>${esc(u.name)}</td><td class="n">${u.count}</td><td class="n">${fmt(u.total)}</td></tr>`))}
   <h3>حسب طريقة الدفع</h3>${tbl(['الطريقة','الصافي'],Object.entries(A.byMethod).map(([m,t])=>`<tr><td>${esc(m)}</td><td class="n">${fmt(t)}</td></tr>`))}
   <h3>الأصناف المباعة</h3>${tbl(['الصنف','الكمية','المبلغ'],items.map(i=>`<tr><td dir="auto">${esc(i.name)}</td><td class="n">${i.qty}</td><td class="n">${fmt(i.total)}</td></tr>`))}
   ${repPer==='year'||repPer==='all'?`<h3>المبيعات الشهرية</h3>${tbl(['الشهر','الصافي'],Object.entries(mon).sort((a,b)=>a[0]<b[0]?1:-1).map(([m,t])=>`<tr><td>${m}</td><td class="n">${fmt(t)}</td></tr>`))}`:''}
   ${repPer!=='day'?`<h3>المبيعات اليومية</h3>${tbl(['اليوم','الصافي'],days.slice(0,62).map(([d,t])=>`<tr><td>${d}</td><td class="n">${fmt(t)}</td></tr>`))}`:''}
   <h3>التالف (مرتجع لم يعد للمخزون)</h3>${tbl(['التاريخ','الصنف','الكمية','التكلفة'],dm.map(d=>`<tr><td>${d.date}</td><td dir="auto">${esc(d.name)}</td><td class="n">${d.qty}</td><td class="n">${fmt(d.qty*d.cost)}</td></tr>`))}
   ${zc().on&&zc().sales!==false?`<p class="muted">الفواتير غير المرسلة للموقع: ${db.sales.filter(s=>!s.zsent).length} <button onclick="zPushAllSales()">إعادة إرسال الكل</button></p>`:''}`;
  ovShow('📊 تقارير المبيعات',tabs,body);
}

/* ===== طباعة المرتجع: الفاتورة القديمة معدّلة (خط على الكمية المُرجَعة) ثم فاتورة المرتجع/الاستبدال ===== */
const _printSale0=printSale;
printSale=function(s,mode,change,lang,solo){
  if(solo||!(s.retOfs||[]).length||(mode!=='receipt'&&mode!=='a4')) return _printSale0(s,mode,change,lang);
  const pa=document.getElementById('printarea'), parts=[]; window._noPrint=true;
  try{
    s.retOfs.forEach(id=>{ const o=db.sales.find(x=>x.id===id); if(!o) return; const rq=returnedQty(o), codes=db.sales.filter(x=>(x.retOfs||[]).includes(o.id)).map(invCode).join(', ');
      const SK={codes}; let any=false; Object.keys(rq).forEach(i=>{ if(rq[i]>0){ SK[i]=rq[i]; any=true; } }); if(!any) return;
      window._strike=SK; _printSale0(o,mode,0,lang); parts.push(pa.innerHTML); window._strike=null; });
    _printSale0(s,mode,change,lang); parts.push(pa.innerHTML);
  } finally { window._noPrint=false; window._strike=null; }
  pa.innerHTML=parts.join('<div style="page-break-after:always;height:1px"></div>'); setTimeout(()=>window.print(),50);
};

saleLookup=function(s){ invScanned(s); };

/* ===== تحديث تلقائي أونلاين: فحص كل دقيقة + زر يظهر عند وجود تحديث ===== */
const fmtVer=v=>{ const p=String(v||'').split('.'); return p.length<3?String(v||''):p[0]+'.'+String(parseInt(p[2])+1000*parseInt(p[1])).padStart(3,'0'); };
try{ if(window.api&&window.api.onUpdate) window.api.onUpdate(o=>{
  let b=document.getElementById('updbar');
  if(!o||o.state==='none'||o.state==='error'){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('button'); b.id='updbar'; b.className='noi18n'; b.style.cssText='position:fixed;left:12px;bottom:12px;z-index:99999;background:#16a34a;color:#fff;border:0;padding:12px 18px;border-radius:14px;box-shadow:0 4px 16px #0005;font:700 15px Tahoma,Arial;cursor:pointer'; document.body.appendChild(b); }
  if(o.state==='available'){ b.textContent='⬇ يوجد تحديث '+fmtVer(o.version)+' — جارٍ التنزيل…'; b.onclick=null; }
  else if(o.state==='downloading'){ b.textContent='⬇ جارٍ تنزيل التحديث '+o.percent+'%'; b.onclick=null; }
  else if(o.state==='ready'){ b.textContent='🔄 يوجد تحديث '+fmtVer(o.version)+' — اضغط للتثبيت وإعادة التشغيل'; b.onclick=()=>{ if(typeof cart!=='undefined'&&cart.length&&!confirm('توجد فاتورة مفتوحة. إعادة التشغيل الآن؟')) return; window.api.installUpdate(); }; } }); }catch(e){}

/* ===== عنوان ذكي: بحث ديناميكي أثناء الكتابة + تعبئة الرمز البريدي والمدينة والدولة ===== */
const acNL=co=>!co||/nederland|netherlands|holland|هولندا|^nl$/i.test(String(co).trim());
const acJ=async u=>{ const c=new AbortController(); const t=setTimeout(()=>c.abort(),6000); try{ const r=await fetch(u,{signal:c.signal}); return r.ok?await r.json():null; }catch(e){ return null; } finally{ clearTimeout(t); } };
async function acSearch(q,co){
  const out=[]; const nl=acNL(co);
  if(nl){ const j=await acJ('https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?rows=7&fq=type:(adres%20OR%20weg)&q='+encodeURIComponent(q));
    ((j&&j.response&&j.response.docs)||[]).forEach(d=>out.push({src:'pdok',id:d.id,type:d.type,label:d.weergavenaam})); }
  if(out.length<3){ const j=await acJ('https://photon.komoot.io/api/?limit=7&q='+encodeURIComponent(q+(co&&!nl?' '+co:'')));
    ((j&&j.features)||[]).forEach(f=>{ const p=f.properties||{}; const street=p.street?(p.housenumber?p.street+' '+p.housenumber:p.street):((p.type==='street'||p.osm_value==='residential')?p.name:''); if(!street) return;
      const city=p.city||p.town||p.village||p.county||p.state||''; const cc=p.country||'';
      if(co&&!nl&&cc&&!String(cc).toLowerCase().includes(String(co).toLowerCase().slice(0,4))&&String(p.countrycode||'').toLowerCase()!==String(co).toLowerCase()) return;
      out.push({src:'photon',st:street,pc:p.postcode||'',ci:city,co:cc,label:[street,[p.postcode,city].filter(Boolean).join(' '),cc].filter(Boolean).join(', ')}); }); }
  return out.slice(0,8);
}
async function acResolve(it){
  if(it.src!=='pdok') return it;
  const j=await acJ('https://api.pdok.nl/bzk/locatieserver/search/v3_1/lookup?fl=straatnaam,huisnummer,huisletter,huisnummertoevoeging,postcode,woonplaatsnaam&id='+encodeURIComponent(it.id)); const d=(j&&j.response&&j.response.docs&&j.response.docs[0])||{};
  const no=d.huisnummer?(d.huisnummer+(d.huisletter||'')+(d.huisnummertoevoeging?'-'+d.huisnummertoevoeging:'')):'';
  return {st:d.straatnaam?(d.straatnaam+(no?' '+no:' ')):'',pc:d.postcode?String(d.postcode).replace(/^(\d{4})(\w{2})$/,'$1 $2'):'',ci:d.woonplaatsnaam||'',co:'Nederland'};
}
function addrBind(ids){
  const g=k=>document.getElementById(ids[k]); const st=g('st'), pc=g('pc'); if(!st) return;
  let tok=0, tm=null, items=[], hi=-1, dd=null;
  const close=()=>{ if(dd){ dd.remove(); dd=null; } items=[]; hi=-1; };
  const apply=async it=>{ close(); const r=await acResolve(it); if(r.st) st.value=r.st; if(r.pc&&pc) pc.value=r.pc; if(r.ci&&g('ci')) g('ci').value=r.ci; if(r.co&&g('co')&&!g('co').value) g('co').value=r.co; if(r.st&&/\s$/.test(r.st)) st.focus(); };
  const show=el=>{ if(!items.length){ close(); return; } if(!dd){ dd=document.createElement('div'); dd.className='acdd noi18n'; document.body.appendChild(dd); }
    const b=el.getBoundingClientRect(); dd.style.cssText=`position:fixed;z-index:100000;left:${b.left}px;top:${b.bottom+2}px;width:${Math.max(b.width,320)}px;max-height:260px;overflow:auto;background:#fff;border:1px solid #3f78c8;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);direction:ltr;text-align:left`;
    dd.innerHTML=items.map((x,i)=>`<div data-i="${i}" style="padding:8px 12px;cursor:pointer;border-bottom:1px solid #e3ebf7;${i===hi?'background:#bcd4f5':''}">${esc(x.label)}</div>`).join('');
    dd.onmousedown=e=>{ const d=e.target.closest('[data-i]'); if(d){ e.preventDefault(); apply(items[+d.dataset.i]); } }; };
  const run=el=>{ clearTimeout(tm); const my=++tok; tm=setTimeout(async()=>{ const q=[st.value,pc&&pc.value,g('ci')&&g('ci').value].filter(x=>x&&x.trim()).join(' ').trim(); if(q.replace(/\s/g,'').length<3){ close(); return; }
    const r=await acSearch(q,g('co')&&g('co').value); if(my!==tok) return; items=r; hi=-1; show(el); },280); };
  [st,pc].filter(Boolean).forEach(el=>{
    el.addEventListener('input',()=>run(el));
    el.addEventListener('keydown',e=>{ if(!dd) return; if(e.key==='ArrowDown'){ e.preventDefault(); hi=Math.min(items.length-1,hi+1); show(el); } else if(e.key==='ArrowUp'){ e.preventDefault(); hi=Math.max(0,hi-1); show(el); } else if(e.key==='Enter'&&(hi>=0||items.length===1)){ e.preventDefault(); apply(items[hi>=0?hi:0]); } else if(e.key==='Escape'){ close(); } });
    el.addEventListener('blur',()=>{ setTimeout(()=>{ if(items.length===1&&dd&&document.activeElement!==el){ apply(items[0]); } else close(); },180); });
  });
}
const _vSettingsA=vSettings; vSettings=function(){ _vSettingsA(); addrBind({st:'s_address',pc:'s_postcode',ci:'s_city',co:'s_country'}); };

/* ===== بحث ذكي عن المواد + إضافة مادة جديدة من نافذة الاختيار ===== */
function _nz(s){ return String(s==null?'':s).toLowerCase().replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ک/g,'ك').replace(/ی/g,'ي').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim(); }
function _lev(a,b,max){ if(Math.abs(a.length-b.length)>max) return max+1; let p=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){ const c=[i]; let m=i; for(let j=1;j<=b.length;j++){ c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); if(c[j]<m) m=c[j]; } if(m>max) return max+1; p=c; } return p[b.length]; }
function _tokScore(t,words,codes){
  let best=0;
  for(const c of codes){ if(c===t) best=Math.max(best,100); else if(t.length>=3&&c.includes(t)) best=Math.max(best,45); }
  for(const w of words){
    let s=0;
    if(w===t) s=80; else if(w.startsWith(t)) s=65; else if(t.length>=2&&w.includes(t)) s=40;
    else if(t.length>=3){
      const mx=t.length>=6?2:1;
      const d=Math.min(_lev(t,w,mx),_lev(t,w.slice(0,t.length),mx));
      if(d<=mx) s=30-d*6;
      else { let k=0; for(const ch of w){ if(ch===t[k]) k++; } if(k===t.length) s=12; }
    }
    if(s>best) best=s;
  }
  return best;
}
function searchItems(q){
  q=_nz(q); if(!q) return [];
  const toks=q.split(' ');
  const out=[];
  for(const it of db.items){
    const names=[it.name].concat(Object.values(it.names||{}),Object.values(it.desc||{}),[it.cat&&catPath(it.cat),it.unit,it.aisle,it.shelf]);
    const words=[]; const full=[];
    names.forEach(n=>{ const z=_nz(n); if(z){ full.push(z); words.push(...z.split(' ')); } });
    const codes=[it.barcode,it.itemNo,it.plu,it.serial].concat(it.barcodes||[]).map(x=>String(x==null?'':x).toLowerCase().trim()).filter(Boolean);
    let tot=0, ok=true;
    for(const t of toks){ const s=_tokScore(t,words,codes); if(!s){ ok=false; break; } tot+=s; }
    if(!ok) continue;
    const nm=_nz(it.name);
    if(nm===q) tot+=120; else if(nm.startsWith(q)) tot+=60; else if(nm.includes(q)) tot+=30;
    out.push({it,s:tot-nm.length*0.01});
  }
  out.sort((a,b)=>b.s-a.s);
  return out.map(x=>x.it);
}
function findDlg(){
  modal('اختيار مادة',`<div class="bar"><input id="fq" class="grow" style="font-size:18px" autocomplete="off" placeholder="اسم / باركود / رقم / أي معلومة (بحث ذكي)"><button class="big" onclick="findNew()">+ مادة جديدة</button></div><div id="fres" class="scroll" style="max-height:55vh;margin-top:6px"></div>`,[{t:'إغلاق'}]);
  const run=()=>{ const q=val('fq').trim(); const r=q?searchItems(q).slice(0,60):db.items.slice(0,60); window._res=r; $('#fres').innerHTML=r.length?'<table>'+r.map((it,i)=>`<tr style="cursor:pointer" onclick="closeModal();pickRes(${i})"><td dir="auto">${esc(it.name)}</td><td>${esc(it.barcode||'')}</td><td class="n">${fmt(curPrice(it))}</td><td class="n">${stockIn(it,cu.wh)}</td></tr>`).join('')+'</table>':'<div class="muted" style="padding:10px">لا نتائج — اضغط «+ مادة جديدة» لإضافتها</div>'; };
  $('#fq').oninput=run;
  $('#fq').onkeydown=e=>{ if(e.key==='Enter'&&window._res&&window._res[0]){ e.preventDefault(); closeModal(); pickRes(0); } };
  run();
}
function findNew(){
  const q=($('#fq')||{}).value||'';
  const bc=/^\d{6,}$/.test(q.trim())?q.trim():'';
  itemForm(null,bc,()=>{
    const it=db.items[db.items.length-1];
    if(it){ if(it.weighed) weighedAdd(it); else cashierAdd(it,1); }
  });
  const w=document.querySelector('#modal .win'); if(w) w.classList.add('full');
  if(!bc&&q.trim()){ const n=document.getElementById('f_nm'); if(n&&!n.value) n.value=q.trim(); }
}

/* ===== ترقيم تلقائي لرقم الصنف: أول حرف من اسم الشركة + 10001 ===== */
function itemNoPrefix(){ const c=String((db.settings&&db.settings.company)||'').trim(); return c?Array.from(c)[0].toUpperCase():'A'; }
function nextItemNo(){
  const pf=itemNoPrefix(); let mx=10000;
  (db.items||[]).forEach(i=>{ const m=String(i.itemNo||'').trim().match(/^(.*?)(\d+)$/); if(m&&m[1].toUpperCase()===pf){ const n=parseInt(m[2],10); if(n>mx) mx=n; } });
  return pf+(mx+1);
}
(function(){
  const orig=itemForm;
  itemForm=function(id,pb,after){
    orig(id,pb,after);
    const e=document.getElementById('f_no'); if(!e) return;
    const tip='ترقيم تلقائي: يأخذ البرنامج أول حرف من اسم الشركة ويضيف رقماً يبدأ من 10001، مثال: S10001.\nاترك الخانة فارغة فيُعطى الصنف الرقم التالي تلقائياً، أو اكتب أول رقم بنفسك (مثل S20001) وستتابع الأرقام التالية من بعده لوحدها.';
    e.placeholder=nextItemNo()+'  (تلقائي)'; e.title=tip;
    const lb=e.closest('label'); if(lb) lb.title=tip;
    const sp=lb&&lb.querySelector('span'); if(sp) sp.textContent='رقم الصنف ⓘ';
    const sv=document.querySelector('#mfoot button.big');
    if(sv){ const f=sv.onclick; sv.onclick=function(ev){ if(!document.getElementById('f_no').value.trim()) document.getElementById('f_no').value=nextItemNo(); return f.call(this,ev); }; }
  };
})();

/* ===== تصنيفات متعددة للمادة (شجرة بمربعات صح) + إضافة تصنيف من نافذة المادة ===== */
function ctTreeHtml(checked){
  const walk=(p,l)=>db.categories.filter(c=>(c.parent||'')===p).map(c=>{
    const ed=window._ctEd===c.id;
    return `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;padding-right:${l*18}px"><input type="checkbox" class="ctk" value="${c.id}" style="width:auto" ${checked.has(c.id)?'checked':''}>`+
     (ed?`<input id="ct_ed" value="${esc(c.name)}" class="grow" style="min-width:0" onkeydown="if(event.key==='Enter'){event.preventDefault();ctEdOk('${c.id}')}"><button type="button" onclick="ctEdOk('${c.id}')">✔</button><button type="button" onclick="ctEdNo()">✖</button>`
      :`<span class="grow" style="cursor:pointer" onclick="this.previousElementSibling.click()">${l?'↳ ':'📁 '}${esc(c.name)}</span><button type="button" title="تعديل الاسم" onclick="ctEdit('${c.id}')">✏️</button><button type="button" title="حذف" onclick="ctDel('${c.id}')">🗑</button>`)+`</div>`+walk(c.id,l+1); }).join('');
  return walk('',0)||'<div class="muted">لا توجد تصنيفات بعد — أضف أول تصنيف من الأسفل</div>';
}
function ctEdit(id){ const chk=ctChecked(); window._ctEd=id; ctRender(chk); const e=document.getElementById('ct_ed'); if(e){ e.focus(); e.select(); } }
function ctEdNo(){ const chk=ctChecked(); window._ctEd=null; ctRender(chk); }
function ctEdOk(id){ const e=document.getElementById('ct_ed'); const c=db.categories.find(x=>x.id===id); const n=e?e.value.trim():''; if(!c||!n) return; c.name=n; c.zd=1; c.zdt=Date.now(); save(); ctEdNo(); }
function ctDel(id){ const c=db.categories.find(x=>x.id===id); if(!c) return;
  if(db.categories.some(x=>x.parent===id)) return alert('لا يمكن حذف تصنيف فيه تصنيفات فرعية. احذف الفرعية أولاً.');
  const n=db.items.filter(i=>i.cat===id||(i.cats||[]).includes(id)).length;
  if(n) return alert('لا يمكن حذف هذا التصنيف: فيه '+n+' مادة. انقل المواد لتصنيف آخر أولاً.');
  if(!confirm('حذف التصنيف «'+c.name+'»؟')) return;
  const chk=ctChecked(); chk.delete(id); db.categories=db.categories.filter(x=>x.id!==id); if(typeof selCat!=='undefined'&&selCat===id) selCat=''; save(); ctRender(chk); }
function ctChecked(){ return new Set([...document.querySelectorAll('#ct_tree .ctk:checked')].map(x=>x.value)); }
function ctRender(chk){ document.getElementById('ct_tree').innerHTML=ctTreeHtml(chk); const p=document.getElementById('ct_par'); if(p){ const v=p.value; p.innerHTML=catOptions(v,true).replace('— بدون تصنيف —','— تصنيف رئيسي —'); p.value=v; } }
function ctAdd(){
  const nm=document.getElementById('ct_new'); const n=nm.value.trim(); if(!n) return nm.focus();
  const par=document.getElementById('ct_par').value||'';
  const c={id:uid(),name:n,parent:par,img:'',color:'',names:{},zd:1,zdt:Date.now()}; db.categories.push(c); save();
  const chk=ctChecked(); chk.add(c.id); nm.value=''; ctRender(chk);
}
(function(){
  const o2=itemForm;
  itemForm=function(id,pb,after){
    o2(id,pb,after);
    const old=document.getElementById('f_ct'); if(!old) return;
    const it=id?itemById(id):null; const chk=new Set(it?[it.cat].concat(it.cats||[]).filter(Boolean):(typeof selCat!=='undefined'&&selCat?[selCat]:[]));
    const lb=old.closest('label');
    const box=document.createElement('div'); box.className='box'; box.style.cssText='flex:1 1 100%;margin:0';
    box.innerHTML=`<h3 style="margin:0 0 6px">التصنيفات — ضع ✔ على كل تصنيف تظهر فيه المادة</h3><input type="hidden" id="f_ct" value="">
      <div id="ct_tree" class="scroll" style="max-height:170px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 10px;background:#fff"></div>
      <div class="bar" style="margin-top:6px"><input id="ct_new" class="grow" placeholder="اسم تصنيف جديد (مثال: معلبات ثم فول داخلها)"><select id="ct_par"></select><button type="button" onclick="ctAdd()">+ إضافة تصنيف</button></div>
      <div class="muted">أول تصنيف تحدده هو التصنيف الأساسي. المادة بتظهر بكل التصنيفات المحددة بالكاشير وبالمواد.</div>`;
    lb.replaceWith(box); ctRender(chk);
    const sv=document.querySelector('#mfoot button.big');
    if(sv){ const f=sv.onclick; sv.onclick=function(ev){
        const ids=[...document.querySelectorAll('#ct_tree .ctk:checked')].map(x=>x.value);
        document.getElementById('f_ct').value=ids[0]||'';
        const before=db.items.length; const r=f.call(this,ev);
        const o=id?itemById(id):db.items[db.items.length-1];
        if(o&&(id||db.items.length>before)){ o.cats=ids.slice(1); if(typeof save==='function') save(); }
        return r; }; }
  };
})();

/* ===== التسعير التلقائي: مجموعات التسعير (ضريبة + نسبة ربح) وصفحة نسب الأرباح للمدير ===== */
function pgList(){ const s=db.settings; if(!Array.isArray(s.pgroups)) s.pgroups=[{id:'pg1',name:'مواد غذائية',vat:9,profit:65},{id:'pg2',name:'مفرزات',vat:9,profit:70},{id:'pg3',name:'مواد غير غذائية',vat:21,profit:100},{id:'pg4',name:'مواد بدون ضريبة',vat:0,profit:0}]; return s.pgroups; }
function pgById(id){ return pgList().find(g=>g.id===id); }
function pgCostIncl(){ return (db.settings.costVatMode||'incl')==='incl'; }
function pgPrice(cost,g){
  const v=num(g.vat)/100, p=num(g.profit)/100, c=num(cost);
  const net=pgCostIncl()?c/(1+v):c; const np=net*(1+p);
  return pgRound(r2(db.settings.vatMode==='excl'?np:np*(1+v)));
}
/* تقريب الأسعار إلى الأعلى لأقرب: .25 .49 .75 .99 */
function pgRound(x){
  if(db.settings.priceRound===false||!(x>0)) return x;
  let f=Math.floor(x+1e-9), fr=Math.round((x-f)*100)/100;
  for(const st of [0.25,0.49,0.75,0.99]){ if(fr<=st+1e-9&&!(fr===0&&f===0&&false)) return r2(f+(fr===0?0.25:st)); }
  return r2(f+1.25);
}
function pgCanEdit(){ return !!(cu&&(cu.role==='manager'||cu.role==='admin'||(cu.perms&&cu.perms.includes&&cu.perms.includes('profit')))); }
function pgOptions(sel){ return '<option value="">— بدون (تسعير يدوي) —</option>'+pgList().map(g=>`<option value="${g.id}" ${g.id===sel?'selected':''}>${esc(g.name)} — ضريبة ${num(g.vat)}% / ربح ${num(g.profit)}%</option>`).join(''); }
function pgApply(){
  const sel=document.getElementById('f_pg'); if(!sel) return; const g=pgById(sel.value); if(!g) return;
  const vt=document.getElementById('f_vt');
  if(vt){ if(![...vt.options].some(o=>o.value===String(num(g.vat)))){ const o=document.createElement('option'); o.value=String(num(g.vat)); o.textContent=num(g.vat)+'%'; vt.appendChild(o); } vt.value=String(num(g.vat)); }
  document.getElementById('f_pr').value=pgPrice(val('f_co'),g);
  if(typeof itemFormCalc==='function') itemFormCalc();
}
function pgOpen(){
  if(!pgCanEdit()) return alert('صفحة نسب الأرباح للمدير أو لمن لديه صلاحية التعديل فقط');
  const old=document.getElementById('pgov'); if(old) old.remove();
  const o=document.createElement('div'); o.id='pgov'; o.style.cssText='position:fixed;inset:0;z-index:70;background:#f3f7fd;display:flex;flex-direction:column;direction:rtl';
  const card=g=>`<div class="pgc box" data-id="${g.id}" style="background:#fff;border:1px solid #a9c1e6;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 2px 6px rgba(8,30,80,.15)"><div class="bar" style="margin:0"><input class="pg_n grow" value="${esc(g.name)}" placeholder="اسم المجموعة"><button type="button" title="حذف" onclick="this.closest('.pgc').remove()">✕</button></div><div class="bar" style="margin:0"><label class="f grow"><span>الضريبة %</span><input class="pg_v" value="${num(g.vat)}"></label><label class="f grow"><span>نسبة الربح %</span><input class="pg_p" value="${num(g.profit)}"></label></div></div>`;
  o.innerHTML=`<div style="background:linear-gradient(#5b97e8,#1f55a8);color:#fff;padding:10px 14px;display:flex;align-items:center;gap:10px"><b style="flex:1;font-size:16px">نسب الأرباح والضريبة — التسعير التلقائي</b><button type="button" onclick="document.getElementById('pgov').remove()" style="width:34px;height:34px;border-radius:50%">✕</button></div>
  <div style="padding:14px;overflow:auto;flex:1">
   <label class="f" style="max-width:420px"><span>حساب التكلفة في البرنامج</span><select id="pg_cm"><option value="incl" ${pgCostIncl()?'selected':''}>التكلفة شاملة الضريبة</option><option value="excl" ${pgCostIncl()?'':'selected'}>التكلفة بدون ضريبة</option></select></label>
   <label class="f" style="max-width:420px"><span><input type="checkbox" id="pg_rd" style="width:auto" ${db.settings.priceRound===false?'':'checked'}> تقريب سعر البيع تلقائياً إلى الأعلى لأقرب .25 / .49 / .75 / .99 (مثال: 0.97→0.99، 1.05→1.25، 1.30→1.49، 1.60→1.75، 1.80→1.99)</span></label>
   <h3>مجموعات التسعير (كل مجموعة = ضريبة + نسبة ربح)</h3>
   <div id="pg_list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">${pgList().map(card).join('')}</div>
   <div class="bar" style="margin-top:10px"><button type="button" onclick="pgAddCard()">+ إضافة مجموعة</button></div>
   <div class="box" style="margin-top:12px"><b>كيف يعمل؟</b><div class="muted">عند إضافة مادة اختر مجموعتها، فيتحدد تلقائياً سعر البيع = التكلفة + نسبة الربح، وتُضبط ضريبة المادة. مثال: تكلفة 1 يورو شاملة الضريبة، مجموعة «مواد غذائية» ربح 65% ← 1.65 ثم يُقرَّب (إن كان التقريب مفعّلاً) إلى 1.75. بعد التسعير التلقائي يمكنك تعديل السعر يدوياً داخل المادة.</div></div>
  </div>
  <div style="padding:10px 14px;border-top:1px solid #a9c1e6;display:flex;gap:8px"><button type="button" class="big" onclick="pgSave()">حفظ</button><button type="button" onclick="document.getElementById('pgov').remove()">إلغاء</button></div>`;
  document.body.appendChild(o);
}
function pgAddCard(){ const d=document.createElement('div'); d.innerHTML=''; const g={id:'pg'+Date.now().toString(36),name:'',vat:9,profit:0};
  const t=document.createElement('div'); t.innerHTML=`<div class="pgc box" data-id="${g.id}" style="background:#fff;border:1px solid #a9c1e6;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 2px 6px rgba(8,30,80,.15)"><div class="bar" style="margin:0"><input class="pg_n grow" placeholder="اسم المجموعة"><button type="button" title="حذف" onclick="this.closest('.pgc').remove()">✕</button></div><div class="bar" style="margin:0"><label class="f grow"><span>الضريبة %</span><input class="pg_v" value="9"></label><label class="f grow"><span>نسبة الربح %</span><input class="pg_p" value="0"></label></div></div>`;
  const el=t.firstChild; document.getElementById('pg_list').appendChild(el); el.querySelector('.pg_n').focus(); }
function pgSave(){
  const arr=[...document.querySelectorAll('#pg_list .pgc')].map(c=>({id:c.dataset.id,name:c.querySelector('.pg_n').value.trim(),vat:num(c.querySelector('.pg_v').value),profit:num(c.querySelector('.pg_p').value)})).filter(g=>g.name);
  db.settings.pgroups=arr; db.settings.costVatMode=document.getElementById('pg_cm').value; db.settings.priceRound=document.getElementById('pg_rd').checked; save();
  const sel=document.getElementById('f_pg'); if(sel){ const cur=sel.value; sel.innerHTML=pgOptions(cur); sel.value=arr.some(g=>g.id===cur)?cur:''; }
  const sp=document.querySelector('#f_co')&&document.querySelector('#f_co').closest('label').querySelector('span'); if(sp) sp.textContent='سعر الشراء ('+(pgCostIncl()?'شامل':'بدون')+' الضريبة)';
  document.getElementById('pgov').remove();
  if(sel&&sel.value) pgApply();
}
(function(){
  const o3=itemForm;
  itemForm=function(id,pb,after){
    o3(id,pb,after);
    const co=document.getElementById('f_co'); if(!co) return;
    const it=id?itemById(id):null; const box=co.closest('.box');
    const sp=co.closest('label').querySelector('span'); if(sp) sp.textContent='سعر الشراء ('+(pgCostIncl()?'شامل':'بدون')+' الضريبة)';
    const row=document.createElement('div'); row.innerHTML=`<div class="bar" style="margin:4px 0 8px"><label class="f grow"><span>مجموعة التسعير <a href="#" onclick="pgOpen();return false" style="margin-right:10px;color:#1f55a8;text-decoration:underline">⚙ نسب الأرباح</a></span><select id="f_pg">${pgOptions(it&&it.pg)}</select></label></div><div class="muted" style="margin-bottom:6px">اختر المجموعة فيُحسب سعر البيع تلقائياً من التكلفة + نسبة الربح، ويمكنك تعديل السعر يدوياً بعدها.</div>`;
    const h=box.querySelector('h3'); h.after(row);
    document.getElementById('f_pg').addEventListener('change',pgApply);
    co.addEventListener('input',()=>{ if(document.getElementById('f_pg').value) pgApply(); });
    const sv=document.querySelector('#mfoot button.big');
    if(sv){ const f=sv.onclick; sv.onclick=function(ev){ const pg=document.getElementById('f_pg').value; const before=db.items.length; const r=f.call(this,ev); const o=id?itemById(id):db.items[db.items.length-1]; if(o&&(id||db.items.length>before)){ o.pg=pg; save(); } return r; }; }
  };
})();


/* ===== عروض الكمية بمربعات (كمية + سعر) وعرض «اشترِ N واحصل على M مجاناً» ===== */
function buRow(q,p){ return `<div class="bar bu_r" style="margin:0 0 4px"><label class="f"><span>الكمية</span><input class="bu_q" value="${q}" style="width:90px" oninput="buSync()"></label><label class="f"><span>سعر العرض لهذه الكمية</span><input class="bu_p" value="${p}" style="width:130px" oninput="buSync()"></label><button type="button" onclick="this.closest('.bu_r').remove();buSync()">✕</button></div>`; }
function buSync(){ const t=[...document.querySelectorAll('#bu_list .bu_r')].map(r=>{const q=parseInt(r.querySelector('.bu_q').value),p=num(r.querySelector('.bu_p').value); return q>1&&p>0?q+'='+p:'';}).filter(Boolean).join('; '); const h=document.getElementById('f_bu'); if(h) h.value=t; }
function buAdd(){ const d=document.createElement('div'); d.innerHTML=buRow('',''); document.getElementById('bu_list').appendChild(d.firstChild); }
(function(){
  const o4=itemForm;
  itemForm=function(id,pb,after){
    o4(id,pb,after);
    const old=document.getElementById('f_bu'); if(!old) return; const it=id?itemById(id):null;
    const lb=old.closest('label'); const box=document.createElement('div'); box.className='box'; box.style.margin='6px 0';
    box.innerHTML=`<h3 style="margin:0 0 6px">عروض الكمية</h3><input type="hidden" id="f_bu" value="${esc(bundlesTxt(it||{}))}">
      <div class="muted" style="margin-bottom:4px">مثال: الكمية 3 وسعر العرض 2 ← 3 قطع بـ 2 يورو. يُطبَّق العرض تلقائياً بالكاشير عند وصول العدد.</div>
      <div id="bu_list">${((it&&it.bundles)||[]).map(b=>buRow(b.q,b.p)).join('')}</div><button type="button" onclick="buAdd()">+ إضافة عرض سعر</button>
      <div class="bar" style="margin-top:8px"><b>عرض مجاني:</b><label class="f"><span>اشترِ (كمية)</span><input id="f_fb" value="${it&&it.fbuy?it.fbuy:''}" style="width:90px" placeholder="10"></label><label class="f"><span>واحصل على (مجاناً)</span><input id="f_ff" value="${it&&it.ffree?it.ffree:''}" style="width:90px" placeholder="1"></label></div>
      <div class="muted">مثال: اشترِ 10 واحصل على 1 مجاناً ← كل 11 قطعة تُحسب 10 فقط، والزائد عن العرض يُحسب بالسعر العادي. وللزبون رسالة «أضف … لتكسب العرض» على شاشة الكاشير وشاشة الزبون.</div>`;
    lb.replaceWith(box);
    const sv=document.querySelector('#mfoot button.big');
    if(sv){ const f=sv.onclick; sv.onclick=function(ev){ buSync(); const fb=num(document.getElementById('f_fb').value), ff=num(document.getElementById('f_ff').value); const before=db.items.length; const r=f.call(this,ev); const o=id?itemById(id):db.items[db.items.length-1]; if(o&&(id||db.items.length>before)){ o.fbuy=fb>0&&ff>0?fb:''; o.ffree=fb>0&&ff>0?ff:''; save(); } return r; }; }
  };
})();


/* ===== الوحدات: كرتونة / قطعة / كغ / غرام (مطابقة لزعفران: box / pcs / kg / g) ===== */
const UNITS=[['قطعة','pcs'],['كرتونة','box'],['كغ','kg'],['غرام','g']];
function unitFromSite(su,cur){ su=String(su||'').toLowerCase(); const m={kg:'كغ',pcs:'قطعة',piece:'قطعة',box:'كرتونة',carton:'كرتونة',doos:'كرتونة',case:'كرتونة',g:'غرام',gr:'غرام',gram:'غرام'}; if(m[su]) return m[su]; return cur&&cur!=='كغ'?cur:'قطعة'; }
function unitToSite(u,z){ const f=UNITS.find(x=>x[0]===u); if(f) return f[1]; return z&&z!=='kg'?z:'pcs'; }
(function(){
  const o5=itemForm;
  itemForm=function(id,pb,after){
    o5(id,pb,after);
    const old=document.getElementById('f_un'); if(!old||old.tagName==='SELECT') return;
    const cur=old.value||'قطعة'; const list=UNITS.map(x=>x[0]); if(!list.includes(cur)) list.push(cur);
    const sel=document.createElement('select'); sel.id='f_un'; sel.innerHTML=list.map(u=>`<option value="${esc(u)}" ${u===cur?'selected':''}>${esc(u)}</option>`).join('');
    old.replaceWith(sel);
  };
})();

/* ===== تنزيل صورة الباركود (PNG) من نافذة المادة ===== */
function barcodePng(code,name,cb,showNum){
  const svg=barcodeSvg(code); if(!svg) return cb(null);
  const m=svg.match(/<svg[^>]*>/); let s=svg; if(!/xmlns=/.test(m[0])) s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
  const img=new Image();
  img.onload=()=>{
    const W=700, bw=620, bh=Math.round(img.height*(bw/img.width)||150), top=name?64:20, H=top+bh+(showNum===false?24:70);
    const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
    x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.fillStyle='#000'; x.textAlign='center';
    if(name){ x.font='bold 30px Arial'; x.fillText(String(name).slice(0,44),W/2,44); }
    x.imageSmoothingEnabled=false; x.drawImage(img,(W-bw)/2,top,bw,bh);
    if(showNum!==false){ x.font='bold 34px Arial'; x.fillText(String(code),W/2,top+bh+48); }
    cb(c.toDataURL('image/png'));
  };
  img.onerror=()=>cb(null);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
}
function barcodeDownload(){
  const code=val('f_bc').trim(); if(!code) return alert('اكتب أو ولّد باركود أولاً');
  const nm=(document.getElementById('f_nm')||{}).value||'';
  const wn=document.getElementById('bc_wn').checked, wd=document.getElementById('bc_wd').checked; db.settings.bcOpts={name:wn,num:wd}; save();
  barcodePng(code,wn?nm.trim():'',url=>{ if(!url) return alert('تعذّر إنشاء صورة الباركود');
    const a=document.createElement('a'); a.href=url; a.download='barcode-'+code+'.png'; document.body.appendChild(a); a.click(); a.remove(); if(typeof posToast==='function') posToast('تم تنزيل صورة الباركود'); },wd);
}
(function(){
  const o6=itemForm;
  itemForm=function(id,pb,after){
    o6(id,pb,after);
    const bc=document.getElementById('f_bc'); if(!bc) return;
    const o=db.settings.bcOpts||{name:true,num:true};
    const box=document.createElement('div'); box.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:6px;width:100%';
    box.innerHTML=`<b>صورة الباركود:</b><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="bc_wn" style="width:auto" ${o.name!==false?'checked':''}> مع اسم المادة</label><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="bc_wd" style="width:auto" ${o.num!==false?'checked':''}> مع الرقم</label><button type="button" onclick="barcodeDownload()">⬇ تنزيل صورة الباركود</button>`;
    bc.closest('label').appendChild(box);
  };
})();

/* ===== مواد تجريبية (حوالي 50 صنفاً بشجرة تصنيفات) لتجربة الكاشير ===== */
const DEMO_CATS=[['خضار وفواكه','Groente & fruit','','#2f9e44'],['فواكه','Fruit','خضار وفواكه','#f59a23'],['خضار','Groente','خضار وفواكه','#2f9e44'],['أعشاب','Kruiden','خضار وفواكه','#1aa6a6'],
 ['ألبان وأجبان','Zuivel & kaas','','#1e88e5'],['ألبان','Zuivel','ألبان وأجبان','#1e88e5'],['أجبان','Kaas','ألبان وأجبان','#ede58e'],['مخبوزات','Brood & gebak','','#f59a23'],
 ['أرز وبقوليات','Rijst & peulvruchten','','#c77ddb'],['أرز','Rijst','أرز وبقوليات','#c77ddb'],['عدس وحمص','Linzen & kikkererwten','أرز وبقوليات','#6a1fd0'],['معلبات','Blikken','','#e8321a'],
 ['مشروبات','Dranken','','#1aa6a6'],['بهارات وزيوت','Specerijen & olie','','#f59a23'],['حلويات وسناكس','Snoep & snacks','','#e91e8c'],['منظفات','Schoonmaak','','#111111']];
// [تصنيف, عربي, هولندي, تكلفة, ن=غير غذائي, وحدة, بالوزن, سريع]
const DEMO_ITEMS=[
['فواكه','موز','Bananen',0.9,0,'كغ',1,1],['فواكه','تفاح','Appels',1.2,0,'كغ',1,1],['فواكه','ليمون','Citroenen',1.5,0,'كغ',1,1],['فواكه','موز باك','Bananen pak',1.2,0,'قطعة',0,0],
['خضار','بندورة','Tomaten',1.6,0,'كغ',1,1],['خضار','خيار','Komkommer',0.6,0,'قطعة',0,1],['خضار','بصل','Uien',0.7,0,'كغ',1,0],['خضار','بطاطا','Aardappelen',0.8,0,'كغ',1,0],['خضار','جزر','Wortelen',0.7,0,'كغ',1,0],['خضار','فليفلة','Paprika',0.9,0,'قطعة',0,0],
['أعشاب','نعنع','Munt',0.4,0,'قطعة',0,0],['أعشاب','بقدونس','Peterselie',0.4,0,'قطعة',0,0],
['ألبان','حليب كامل الدسم','Volle melk',0.95,0,'قطعة',0,1],['ألبان','لبنة','Labneh',1.8,0,'قطعة',0,0],['ألبان','زبادي','Yoghurt',1.2,0,'قطعة',0,0],['ألبان','قشطة','Room',1.5,0,'قطعة',0,0],['ألبان','زبدة','Boter',2.0,0,'قطعة',0,0],
['أجبان','جبنة حلوم','Halloumi',2.1,0,'قطعة',0,1],['أجبان','جبنة بيضاء','Witte kaas',2.4,0,'قطعة',0,0],['أجبان','جبنة شيدر','Cheddar',2.3,0,'قطعة',0,0],
['مخبوزات','خبز عربي','Arabisch brood',0.9,0,'قطعة',0,1],['مخبوزات','خبز تورتيلا','Tortilla',1.4,0,'قطعة',0,0],['مخبوزات','صمون','Broodjes',1.0,0,'قطعة',0,0],['مخبوزات','معمول','Maamoul',2.5,0,'قطعة',0,0],['مخبوزات','خبز توست','Toastbrood',1.3,0,'قطعة',0,0],
['أرز','أرز بسمتي','Basmati rijst',2.5,0,'كرتونة',0,1],['أرز','أرز مصري','Egyptische rijst',1.8,0,'قطعة',0,0],
['عدس وحمص','عدس أحمر','Rode linzen',1.6,0,'قطعة',0,0],['عدس وحمص','حمص حب','Kikkererwten',1.9,0,'قطعة',0,0],['عدس وحمص','فاصولياء بيضاء','Witte bonen',1.7,0,'قطعة',0,0],['عدس وحمص','فول حب','Tuinbonen',1.5,0,'قطعة',0,0],
['معلبات','فول معلب','Tuinbonen blik',0.9,0,'قطعة',0,1],['معلبات','حمص معلب','Kikkererwten blik',0.95,0,'قطعة',0,0],['معلبات','تونة','Tonijn',1.5,0,'قطعة',0,0],['معلبات','ذرة معلبة','Mais',0.8,0,'قطعة',0,0],['معلبات','معجون بندورة','Tomatenpuree',0.7,0,'قطعة',0,0],
['مشروبات','ماء','Water',0.3,0,'قطعة',0,1],['مشروبات','عصير برتقال','Sinaasappelsap',1.4,0,'قطعة',0,0],['مشروبات','شاي','Thee',2.2,0,'قطعة',0,0],['مشروبات','قهوة','Koffie',3.5,0,'قطعة',0,0],['مشروبات','كولا','Cola',1.1,0,'قطعة',0,1],
['بهارات وزيوت','زيت زيتون','Olijfolie',5.5,0,'قطعة',0,1],['بهارات وزيوت','زيت دوار الشمس','Zonnebloemolie',2.2,0,'قطعة',0,0],['بهارات وزيوت','ملح','Zout',0.4,0,'قطعة',0,0],['بهارات وزيوت','سكر','Suiker',1.1,0,'قطعة',0,0],['بهارات وزيوت','بهارات مشكلة','Kruidenmix',1.3,0,'قطعة',0,0],
['حلويات وسناكس','شوكولاتة','Chocolade',1.2,0,'قطعة',0,0],['حلويات وسناكس','بسكويت','Koekjes',1.0,0,'قطعة',0,0],['حلويات وسناكس','شيبس','Chips',1.4,0,'قطعة',0,0],
['منظفات','مسحوق غسيل','Waspoeder',4.5,1,'قطعة',0,0],['منظفات','سائل جلي','Afwasmiddel',1.8,1,'قطعة',0,0],['منظفات','مناديل ورقية','Tissues',1.5,1,'قطعة',0,0],['منظفات','أكياس قمامة','Vuilniszakken',1.7,1,'قطعة',0,0]];
function demoCount(){ return db.items.filter(i=>i.demo).length; }
function seedDemo(){
  if(!pgCanEdit()) return alert('للمدير فقط');
  if(demoCount()) return alert('المواد التجريبية موجودة أصلاً ('+demoCount()+' مادة). احذفها أولاً إن أردت إعادتها.');
  if(!confirm('إضافة '+DEMO_ITEMS.length+' مادة تجريبية مع شجرة تصنيفات؟ (يمكن حذفها لاحقاً بزر «حذف المواد التجريبية»)')) return;
  const ids={}; const mk=(ar,nl,parent,color)=>{ const ex=db.categories.find(c=>c.name===ar&&(c.parent||'')===(parent||'')); if(ex){ return ex.id; } const c={id:uid(),name:ar,parent:parent||'',img:'',color,names:{nl},zd:1,zdt:Date.now(),demo:true}; db.categories.push(c); return c.id; };
  DEMO_CATS.forEach(([ar,nl,par,col])=>{ ids[ar]=mk(ar,nl,par?ids[par]:'',col); });
  const wh=db.warehouses[0].id; let plu=100;
  DEMO_ITEMS.forEach(([cat,ar,nl,cost,nf,unit,wgt,quick])=>{
    const pg=nf?'pg3':'pg1', g=pgById(pg); const o={id:uid(),stocks:{},stock:0,serial:nextSerial(),barcode:'',itemNo:nextItemNo(),name:ar,names:{nl},cat:ids[cat],cats:[],unit,cost,price:0,min:5,vat:g.vat,pg,weighed:!!wgt,plu:wgt?String(plu++):'',quick:!!quick,bundles:[],img:'',trackExpiry:false,trackSerial:false,offerPrice:'',offerFrom:'',offerTo:'',aisle:'',shelf:'',demo:true};
    o.price=pgPrice(cost,g); o.barcode=genBarcode(); db.items.push(o); adj(o,wh,wgt?25:40);
    if(ar==='خبز عربي'){ o.fbuy=10; o.ffree=1; }
    if(ar==='ماء'){ o.bundles=[{q:3,p:r2(o.price*3-0.3)}]; }
  });
  save(); if(view==='items') vItems(); else alert('تمت إضافة المواد التجريبية');
}
function removeDemo(){
  const n=demoCount(); if(!n) return alert('لا توجد مواد تجريبية');
  if(!confirm('حذف '+n+' مادة تجريبية وتصنيفاتها؟')) return;
  db.items=db.items.filter(i=>!i.demo); db.categories=db.categories.filter(c=>!c.demo||db.items.some(i=>i.cat===c.id)); save(); if(view==='items') vItems();
}
(function(){
  const ov=vItems;
  vItems=function(){
    ov.apply(this,arguments);
    if(!pgCanEdit()) return;
    const b=[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b) return;
    const a=document.createElement('button'); a.textContent='🧪 مواد تجريبية'; a.onclick=seedDemo; b.parentElement.appendChild(a);
    if(demoCount()){ const d=document.createElement('button'); d.textContent='🗑 حذف المواد التجريبية'; d.onclick=removeDemo; b.parentElement.appendChild(d); }
  };
})();

/* ===== إغلاق البرنامج مع تنبيه الفاتورة المفتوحة ===== */
function _quitNow(){ try{ save(); }catch(e){} setTimeout(()=>{ if(window.api&&api.quitApp) api.quitApp(); else window.close(); },400); }
function appExit(){
  if(typeof cart!=='undefined' && cart.length){
    const tot=fmt(r2(cart.reduce((a,l)=>a+lineTotal(l),0)-num(curDisc())));
    modal('⚠ يوجد فاتورة مفتوحة',`<p>على الكاشير فاتورة غير مدفوعة (<b>${cart.length}</b> سطر، المجموع <b>${tot}</b>).<br>ماذا تريد قبل الإغلاق؟</p>`,[
      {t:'💾 حفظها في الفواتير المنتظرة (Wachtbon) ثم الإغلاق',big:1,fn:()=>{ db.held.push({id:uid(),time:nowStr(),name:'Wachtbon',cart,discount:curDisc(),cust:cCust}); cart=[];cDiscount=0;cDiscPct=0;sel=-1;cCust=''; _quitNow(); }},
      {t:'إغلاق بدون حفظ (حذف الفاتورة)',fn:()=>{ cart=[]; _quitNow(); }},
      {t:'رجوع'}]);
  } else {
    modal('إغلاق البرنامج',`<p>هل تريد إغلاق البرنامج؟</p>`,[{t:'نعم، إغلاق',big:1,fn:_quitNow},{t:'رجوع'}]);
  }
}

/* ===== العروض المشكّلة (Mix & Match) والكومبو ===== */
const mixAll=()=>(db.mixOffers=db.mixOffers||[]);
const mixActive=()=>mixAll().filter(o=>o.on!==false&&(!o.from||o.from<=today())&&(!o.to||o.to>=today()));
function mixApply(){
  if(typeof cart==='undefined') return;
  cart.forEach(l=>{ l.mx=0; l.mxn=''; });
  const offs=mixActive(); if(!offs.length||!cart.length) return;
  const rem=new Map(); const elig=cart.filter(l=>l.cl&&Number.isInteger(l.qty)&&l.qty>0&&l.qty<500&&!l.weighed&&!l.sn&&!l.manual&&!l.noOffer&&!l.dpct&&!l.damt&&lineTotal(l)>=r2(l.qty*l.price)-0.001);
  elig.forEach(l=>rem.set(l,l.qty));
  const give=(units,price,name)=>{ const sum=r2(units.reduce((a,u)=>a+u.p,0)), S=r2(sum-price); if(S<=0.001) return false;
    let left=S; units.forEach((u,i)=>{ const sh=i===units.length-1?left:r2(S*u.p/sum); left=r2(left-sh); u.l.mx=r2(u.l.mx+sh); u.l.mxn=name; rem.set(u.l,rem.get(u.l)-1); }); return true; };
  offs.forEach(o=>{
    if(o.type==='combo'){
      const parts=(o.parts||[]).filter(p=>p.id&&p.q>0); if(!parts.length) return;
      for(let guard=0;guard<200;guard++){
        const units=[]; let ok=true;
        for(const p of parts){ const ls=elig.filter(l=>l.itemId===p.id&&rem.get(l)>0); let need=p.q;
          for(const l of ls){ while(need>0&&(rem.get(l)-units.filter(u=>u.l===l).length)>0){ units.push({l,p:l.price}); need--; } }
          if(need>0){ ok=false; break; } }
        if(!ok||!give(units,num(o.price),o.name||'كومبو')) break;
      }
    } else {
      const N=Math.max(2,parseInt(o.n)||2), ids=o.items||[];
      const pool=[]; elig.forEach(l=>{ if(ids.includes(l.itemId)) for(let i=0;i<rem.get(l);i++) pool.push({l,p:l.price}); });
      pool.sort((a,b)=>b.p-a.p);
      for(let j=0;(j+1)*N<=pool.length;j++){ const grp=pool.slice(j*N,(j+1)*N); if(!give(grp,num(o.price),o.name||'عرض مشكّل')) break; }
    }
  });
}
const _lt0=lineTotal; lineTotal=function(l){ const t=_lt0(l); if(l.sum!=null||!(l.mx>0)) return t; return r2(Math.max(0,t-l.mx)); };
const _lo0=lineOffer; lineOffer=function(l){ const o=_lo0(l); if(l.sum!=null||!(l.mx>0)) return o; return {txt:(o&&o.txt)||'عرض كمية',amt:r2((o?o.amt:0)+l.mx)}; };
const _calc0=calc; calc=function(lines,d){ if(lines===cart) mixApply(); return _calc0(lines,d); };
const _cr0=cartRender; cartRender=function(){ mixApply(); return _cr0.apply(this,arguments); };
const _cu0=custUpdate; custUpdate=function(){ mixApply(); return _cu0.apply(this,arguments); };
function mixHint(l,lang){
  if(!l.cl||!Number.isInteger(l.qty)||l.qty<=0||l.weighed||l.manual||l.noOffer) return '';
  const nl=lang==='nl', cnt=id=>cart.filter(x=>x.cl&&x.itemId===id&&Number.isInteger(x.qty)&&!x.weighed&&!x.manual).reduce((a,x)=>a+x.qty,0);
  const nm=id=>{ const it=itemById(id); return it?((nl&&it.names&&it.names.nl)||it.name):''; };
  for(const o of mixActive()){
    if(o.type==='combo'){ const parts=o.parts||[]; if(!parts.some(p=>p.id===l.itemId)) continue;
      const miss=parts.filter(p=>cnt(p.id)<p.q); if(!miss.length) continue;
      return nl?`Voeg toe: ${miss.map(p=>(p.q-cnt(p.id))+'× '+nm(p.id)).join(' + ')} voor combi-actie ${fmt(num(o.price))}`:`أضف ${miss.map(p=>(p.q-cnt(p.id))+' '+nm(p.id)).join(' + ')} لتكسب عرض الكومبو بسعر ${fmt(num(o.price))}`;
    } else if((o.items||[]).includes(l.itemId)){ const N=Math.max(2,parseInt(o.n)||2); const u=(o.items||[]).reduce((a,id)=>a+cnt(id),0), r=u%N; if(!r) continue; const need=N-r;
      return nl?`Voeg nog ${need} toe: ${N} voor ${fmt(num(o.price))} (mix & match)`:`أضف ${need} ${need===1?'قطعة':'قطع'} من أصناف العرض لتكسب ${N} بسعر ${fmt(num(o.price))}`; }
  }
  return '';
}
const _oh0=offerHint; offerHint=function(l,lang){ const h=_oh0(l,lang); return h||mixHint(l,lang); };

let mxf=null;
function mixSummary(o){ const nm=id=>{const it=itemById(id);return it?it.name:'؟';};
  return o.type==='combo'?(o.parts||[]).map(p=>p.q+'× '+nm(p.id)).join(' + ')+' = '+fmt(num(o.price)):(o.n+' قطع من: '+(o.items||[]).map(nm).join('، ')+' = '+fmt(num(o.price))); }
function mixOpen(){
  if(!pgCanEdit()) return alert('للمدير فقط');
  modal('🏷 العروض المشكّلة والكومبو',`<div class="bar"><button class="big" onclick="mixEdit()">+ عرض جديد</button></div><div id="mxl"></div>
   <p class="muted">مشكّل: أي N قطعة من الأصناف المختارة بسعر واحد (يُطبَّق تلقائياً على الكاشير). كومبو: أصناف محددة بكميات محددة بسعر واحد. يُطبَّق على الأصناف التي بدون عرض كمية خاص وبدون تعديل يدوي.</p>`,[{t:'إغلاق'}]);
  mixList();
}
function mixList(){ const e=document.getElementById('mxl'); if(!e) return; const a=mixAll();
  e.innerHTML=a.length?`<table><tr><th>الاسم</th><th>النوع</th><th>التفاصيل</th><th>الفترة</th><th></th></tr>${a.map((o,i)=>`<tr><td>${esc(o.name||'')}</td><td>${o.type==='combo'?'كومبو':'مشكّل'}</td><td>${esc(mixSummary(o))}</td><td class="muted">${esc((o.from||'')+(o.to?' → '+o.to:''))}</td><td><label><input type="checkbox" ${o.on!==false?'checked':''} onchange="mixAll()[${i}].on=this.checked;save()"> فعّال</label> <button onclick="mixEdit(${i})">تعديل</button> <button onclick="mixDel(${i})">حذف</button></td></tr>`).join('')}</table>`:'<p class="muted">لا توجد عروض بعد.</p>'; }
function mixDel(i){ if(!confirm('حذف هذا العرض؟')) return; mixAll().splice(i,1); save(); mixList(); }
function mixEdit(i){
  mxf=i!=null?JSON.parse(JSON.stringify(mixAll()[i])):{id:uid(),name:'',type:'mix',items:[],parts:[],n:3,price:'',from:'',to:'',on:true}; mxf._i=i;
  modal(i!=null?'تعديل عرض':'عرض جديد','<div id="mxf"></div>',[{t:'حفظ',big:1,fn:mixSave},{t:'رجوع',fn:()=>setTimeout(mixOpen,0)}]); mixForm();
}
function mixForm(){ const o=mxf, e=document.getElementById('mxf'); if(!e) return; const nm=id=>{const it=itemById(id);return it?esc(it.name):'؟';};
  e.innerHTML=`<div class="bar"><label class="f grow"><span>اسم العرض</span><input id="mx_n" value="${esc(o.name)}" placeholder="مثال: تونة الراعي 3 بـ 4.99"></label>
   <label class="f"><span>النوع</span><select id="mx_t" onchange="mxf.type=this.value;mixForm()"><option value="mix" ${o.type==='mix'?'selected':''}>مشكّل (أي N قطع من الأصناف)</option><option value="combo" ${o.type==='combo'?'selected':''}>كومبو (أصناف محددة بكميات)</option></select></label></div>
   <div class="bar">${o.type==='mix'?`<label class="f"><span>عدد القطع N</span><input id="mx_q" type="number" min="2" value="${o.n}" style="width:90px"></label>`:''}<label class="f"><span>سعر العرض</span><input id="mx_p" value="${esc(o.price)}" style="width:110px"></label><label class="f"><span>من (اختياري)</span><input type="date" id="mx_f" value="${esc(o.from||'')}"></label><label class="f"><span>حتى</span><input type="date" id="mx_to" value="${esc(o.to||'')}"></label></div>
   <div class="bar"><input id="mx_s" class="grow" placeholder="ابحث عن صنف لإضافته (اسم/باركود)" oninput="mixFind()"></div><div id="mx_r"></div>
   <h4>${o.type==='mix'?'الأصناف المشاركة':'مكوّنات الكومبو'}</h4>
   ${o.type==='mix'?o.items.map((id,k)=>`<div class="bar"><span class="grow">${nm(id)}</span><button onclick="mxf.items.splice(${k},1);mixForm()">✕</button></div>`).join(''):o.parts.map((p,k)=>`<div class="bar"><span class="grow">${nm(p.id)}</span><label>الكمية <input type="number" min="1" value="${p.q}" style="width:70px" onchange="mxf.parts[${k}].q=Math.max(1,parseInt(this.value)||1)"></label><button onclick="mxf.parts.splice(${k},1);mixForm()">✕</button></div>`).join('')}`; }
function mixFind(){ const q=document.getElementById('mx_s').value, r=document.getElementById('mx_r'); const list=q.trim()?searchItems(q).slice(0,8):[];
  r.innerHTML=list.map(i=>`<button class="pb" style="margin:2px" onclick="mixAddItem('${i.id}')">+ ${esc(i.name)}</button>`).join(''); }
function mixAddItem(id){ mixKeep(); if(mxf.type==='combo'){ const p=mxf.parts.find(x=>x.id===id); if(p) p.q++; else mxf.parts.push({id,q:1}); } else if(!mxf.items.includes(id)) mxf.items.push(id); mixForm(); const s=document.getElementById('mx_s'); if(s) s.focus(); }
function mixKeep(){ const g=id=>{const e=document.getElementById(id);return e?e.value:null;}; if(g('mx_n')!=null) mxf.name=g('mx_n'); if(g('mx_q')!=null) mxf.n=parseInt(g('mx_q'))||2; if(g('mx_p')!=null) mxf.price=g('mx_p'); if(g('mx_f')!=null) mxf.from=g('mx_f'); if(g('mx_to')!=null) mxf.to=g('mx_to'); }
function mixSave(){ mixKeep(); const o=mxf; o.price=num(o.price);
  if(!(o.price>0)){ alert('أدخل سعر العرض'); return false; }
  if(o.type==='mix'&&o.items.length<1){ alert('اختر صنفاً واحداً على الأقل'); return false; }
  if(o.type==='combo'&&o.parts.length<2){ alert('الكومبو يحتاج صنفين على الأقل'); return false; }
  if(!o.name.trim()) o.name=o.type==='mix'?(o.n+' بـ '+o.price):'كومبو '+o.price; const i=o._i; delete o._i;
  if(i!=null) mixAll()[i]=o; else mixAll().push(o); save(); setTimeout(mixOpen,0); }
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); if(!pgCanEdit()) return; const b=[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b) return; const a=document.createElement('button'); a.textContent='🏷 عروض مشكّلة'; a.onclick=mixOpen; b.parentElement.appendChild(a); }; })();

/* ===== الوزن/الحجم بعد اسم المادة (حسب اللغة) ===== */
const WUNITS=[['kg','KG'],['g','GR'],['pcs','PCS'],['box','BOX'],['l','LT'],['ml','ML']];
const WU_NAMES={kg:{ar:'كغ',nl:'kg',en:'kg'},g:{ar:'غ',nl:'g',en:'g'},pcs:{ar:'قطعة',nl:'st.',en:'pcs'},box:{ar:'كرتونة',nl:'doos',en:'box'},l:{ar:'لتر',nl:'l',en:'L'},ml:{ar:'مل',nl:'ml',en:'ml'}};
function wuNorm(u){ u=String(u||'').trim().toLowerCase(); const m={kg:'kg',kilo:'kg',كغ:'kg',g:'g',gr:'g',gram:'g',غ:'g',غرام:'g',pcs:'pcs',pc:'pcs',pices:'pcs',pieces:'pcs',piece:'pcs',st:'pcs',قطعة:'pcs',box:'box',doos:'box',كرتونة:'box',l:'l',lt:'l',ltr:'l',liter:'l',litre:'l',لتر:'l',ml:'ml',مل:'ml'}; return m[u]||''; }
function wtTxt(x,lang){ const n=String(x.wn!=null?x.wn:(x.weightNum||'')).trim(), u=wuNorm(x.wu!=null?x.wu:x.weightUnit); if(!n||!u) return ''; const L=WU_NAMES[u]; return n+' '+(L[lang]||L.en); }
function _withW(base,x,lang){ const w=wtTxt(x,lang); if(!w) return base; const n=String(x.wn!=null?x.wn:x.weightNum).trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); if(new RegExp('(^|\\D)'+n+'\\s*(g|gr|kg|ml|l|lt|ltr|غ|غرام|كغ|مل|لتر)(\\b|$)','i').test(base)) return base; return base+' '+w; }
const _lnm0=lnm; lnm=function(l,lang){ return _withW(_lnm0(l,lang),l,lang); };
function lblName(i){ const lang=curL(); const n=i.names; const b=(n&&(n[lang]||n.ar||n.nl||n.en))||i.name; return _withW(b,i,lang); }

/* ===== Tab: تنقل صريح بين الحقول ===== */
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.ctrlKey||e.altKey||e.metaKey) return;
  const a=document.activeElement; if(!a||!/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
  const root=a.closest('#mbody,#ov,#main')||document.body; if(root.id==='main'&&typeof view!=='undefined'&&view==='cashier') return;
  const ok=el=>{ if(el.disabled||el.readOnly||el.type==='hidden'||el.type==='file'||el.tabIndex<0) return false; const d=el.closest('details'); if(d&&!d.open) return false; const r=el.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&(!el.checkVisibility||el.checkVisibility()); };
  const all=[...root.querySelectorAll('input,select,textarea')].filter(ok); const i=all.indexOf(a); if(i<0||all.length<2) return;
  const nx=all[(i+(e.shiftKey?-1:1)+all.length)%all.length]; e.preventDefault(); nx.focus(); if(nx.select&&/^(text|number|search|tel|email|password|)$/.test(nx.type||'')) try{ nx.select(); }catch(x){}
},true);

/* ===== كيبورد اللمس على الشاشة ===== */
const TK_N={en:'EN',ar:'عربي',tr:'TR',de:'DE',fa:'فارسی'}, TK_LAT=['en','tr','de'];
function tkLangs(){ const map={ar:'ar',fa:'fa',tr:'tr',de:'de',en:'en',nl:'en',ckb:'ar',ku:'ar',ur:'ar'}; const out=[]; const add=c=>{ c=String(c||'').toLowerCase().split('-')[0]; const k=map[c]; if(k&&!out.includes(k)) out.push(k); };
  (navigator.languages||[navigator.language]).forEach(add); try{ add(curL()); }catch(e){} add('en'); return out; }
const TK={on:false,lang:'',shift:false,sym:false,el:null,t:0};
const TK_L={
  en:[['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l'],['z','x','c','v','b','n','m']],
  ar:[['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط'],['ئ','ء','ؤ','ر','ى','ة','و','ز','ظ','د','ذ']],
  tr:[['q','w','e','r','t','y','u','ı','o','p','ğ','ü'],['a','s','d','f','g','h','j','k','l','ş','i'],['z','x','c','v','b','n','m','ö','ç']],
  de:[['q','w','e','r','t','z','u','i','o','p','ü'],['a','s','d','f','g','h','j','k','l','ö','ä'],['y','x','c','v','b','n','m','ß']],
  fa:[['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج','چ'],['ش','س','ی','ب','ل','ا','ت','ن','م','ک','گ'],['ظ','ط','ز','ر','ذ','د','پ','و','ژ']],
  sym:[['1','2','3','4','5','6','7','8','9','0'],['@','#','€','$','%','&','*','-','+','/'],['.',',','!','?',':',';','(',')','=','_']]
};
const touchKbOk=()=>(db&&db.settings&&db.settings.touchKb!=='off')&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
function tkEl(){ let k=document.getElementById('tkb'); if(!k){ k=document.createElement('div'); k.id='tkb'; k.setAttribute('dir','ltr'); document.body.appendChild(k);
  k.addEventListener('mousedown',e=>e.preventDefault()); k.addEventListener('touchstart',e=>{ if(e.target.closest('button')) e.preventDefault(); },{passive:false});
  k.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) tkPress(b.dataset.k); }); }
  return k; }
function tkRender(){ const k=tkEl(); const num=TK.el&&(TK.el.inputMode==='decimal'||TK.el.inputMode==='numeric'||TK.el.type==='number'||TK.el.type==='tel');
  const row=(a)=>`<div class="tkr">${a.map(c=>`<button data-k="${c}">${TK.shift&&!TK.sym&&TK_LAT.includes(TK.lang)?c.toLocaleUpperCase(TK.lang):c}</button>`).join('')}</div>`;
  let rows;
  if(num) rows=`<div class="tkr">${['7','8','9'].map(c=>`<button data-k="${c}">${c}</button>`).join('')}<button data-k="⌫" class="w">⌫</button></div><div class="tkr">${['4','5','6'].map(c=>`<button data-k="${c}">${c}</button>`).join('')}<button data-k="⇥" class="w">Tab</button></div><div class="tkr">${['1','2','3'].map(c=>`<button data-k="${c}">${c}</button>`).join('')}<button data-k="↵" class="w ent">↵</button></div><div class="tkr"><button data-k="0">0</button><button data-k=".">.</button><button data-k=",">,</button><button data-k="x" class="w">✕ إغلاق</button></div>`;
  else { const LG=tkLangs(); if(!LG.includes(TK.lang)) TK.lang=LG[0]; const nxt=LG[(LG.indexOf(TK.lang)+1)%LG.length]; const L=TK.sym?TK_L.sym:TK_L[TK.lang]; rows=L.map(row).join('')+`<div class="tkr"><button data-k="⇧" class="w ${TK.shift?'on':''}">⇧</button><button data-k="sym" class="w">${TK.sym?'ABC':'123'}</button>${LG.length>1?`<button data-k="lang" class="w">🌐 ${TK_N[nxt]}</button>`:''}<button data-k=" " class="sp">␣</button><button data-k="⌫" class="w">⌫</button><button data-k="⇥" class="w">Tab</button><button data-k="↵" class="w ent">↵</button><button data-k="x" class="w">✕</button></div>`; }
  k.innerHTML=rows; k.style.display='block'; document.body.classList.add('kbOn'); document.documentElement.style.setProperty('--kbh',k.offsetHeight+'px'); }
function tkHide(){ const k=document.getElementById('tkb'); if(k) k.style.display='none'; document.body.classList.remove('kbOn'); TK.on=false; }
function tkInsert(s){ const el=TK.el; if(!el||!el.isConnected) return; el.focus(); const t=el.type;
  if(typeof el.selectionStart==='number'&&!/^(number|email)$/.test(t)){ const a=el.selectionStart,b=el.selectionEnd; el.setRangeText(s,a,b,'end'); }
  else { el.value=(el.value||'')+s; }
  el.dispatchEvent(new Event('input',{bubbles:true})); }
function tkBack(){ const el=TK.el; if(!el||!el.isConnected) return; el.focus();
  if(typeof el.selectionStart==='number'&&!/^(number|email)$/.test(el.type)){ let a=el.selectionStart,b=el.selectionEnd; if(a===b&&a>0) a--; el.setRangeText('',a,b,'end'); } else el.value=(el.value||'').slice(0,-1);
  el.dispatchEvent(new Event('input',{bubbles:true})); }
function tkPress(c){ const el=TK.el;
  if(c==='x'){ tkHide(); return; }
  if(c==='⇧'){ TK.shift=!TK.shift; tkRender(); return; }
  if(c==='sym'){ TK.sym=!TK.sym; tkRender(); return; }
  if(c==='lang'){ const LG=tkLangs(); TK.lang=LG[(LG.indexOf(TK.lang)+1)%LG.length]; TK.sym=false; tkRender(); return; }
  if(c==='⌫'){ tkBack(); return; }
  if(c==='⇥'){ if(el) el.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true})); return; }
  if(c==='↵'){ if(!el) return; if(el.tagName==='TEXTAREA'){ tkInsert('\n'); return; }
    ['keydown','keypress','keyup'].forEach(t=>el.dispatchEvent(new KeyboardEvent(t,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true}))); return; }
  let ch=c; if(TK.shift&&TK_LAT.includes(TK.lang)&&!TK.sym) ch=c.toLocaleUpperCase(TK.lang); tkInsert(ch); if(TK.shift){ TK.shift=false; tkRender(); } }
document.addEventListener('pointerdown',e=>{ TK.t=Date.now(); TK.tgt=e.target; },true);
document.addEventListener('focusin',e=>{ const el=e.target; if(!el||!/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
  if(/^(checkbox|radio|date|time|datetime-local|file|button|submit|color|range|month|week)$/.test(el.type)) return;
  if(!touchKbOk()) return; if(Date.now()-TK.t>700||TK.tgt!==el) return; TK.el=el; TK.on=true; tkRender();
  setTimeout(()=>{ try{ el.scrollIntoView({block:'center'}); }catch(x){} },60); });
document.addEventListener('pointerdown',e=>{ const k=document.getElementById('tkb'); if(!TK.on||!k) return; if(k.contains(e.target)||/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if(e.target.closest&&e.target.closest('button,select')) return; tkHide(); });
(function(){ const st=document.createElement('style'); st.textContent=`#tkb{display:none;position:fixed;left:0;right:0;bottom:0;z-index:200;background:#d9dde3;border-top:2px solid #98a;padding:6px;user-select:none}
#tkb .tkr{display:flex;gap:5px;margin-bottom:5px;justify-content:center}#tkb button{flex:1;max-width:80px;height:52px;font-size:22px;border-radius:7px;border:1px solid #889;background:#fff;color:#111;padding:0}#tkb button.w{max-width:110px;font-size:17px;background:#c4c9d2}#tkb button.on{background:#2f6fed;color:#fff}#tkb button.ent{background:#2f9e44;color:#fff}#tkb button.sp{max-width:none;flex:4}#tkb button:active{background:#aab}
body.kbOn{padding-bottom:var(--kbh,0)}body.kbOn #modal{padding-bottom:var(--kbh,0)}`; document.head.appendChild(st); })();
(function(){ const ov=vSettings; vSettings=function(){ ov.apply(this,arguments); const m=document.getElementById('main'); if(!m) return; const d=document.createElement('div'); d.className='box'; d.style.maxWidth='700px'; const on=db.settings.touchKb!=='off';
  d.innerHTML=`<h3>⌨ كيبورد اللمس</h3><label><input type="checkbox" id="s_tkb" ${on?'checked':''}> إظهار الكيبورد على الشاشة عند لمس حقل نصي (للشاشات التاتش فقط)</label><p class="muted">يمكن أيضاً إغلاقه بزر ✕ على الكيبورد نفسه.</p>`;
  m.appendChild(d); d.querySelector('#s_tkb').onchange=function(){ db.settings.touchKb=this.checked?'on':'off'; if(!this.checked) tkHide(); save(); }; }; })();


/* ===== فتح درج النقود ===== */
const drwCfg=()=>db.settings.drawer||{m:'off'};
async function drawerKick(silent){
  const c=drwCfg(); if(!c.m||c.m==='off'){ if(!silent) posToast('فعّل طريقة فتح الدرج من الإعدادات'); return false; }
  if(!(window.api&&api.openDrawer)){ if(!silent) posToast('فتح الدرج يعمل من برنامج الويندوز فقط'); return false; }
  const r=await api.openDrawer(c); if(!silent) posToast(r&&r.ok?'تم فتح الدرج':'تعذّر فتح الدرج: '+((r&&r.err)||'')); return !!(r&&r.ok); }
drawerOpen=function(){ db.drawerLog.push({t:nowStr(),u:cu.name}); save(); drawerKick(); };
const _pf0=payFinish; payFinish=function(){ const n=db.sales.length; const r=_pf0.apply(this,arguments); if(db.sales.length>n&&drwCfg().auto){ const s=db.sales[db.sales.length-1]; if((s.payments||[]).some(p=>p.m==='نقداً')) drawerKick(true); } return r; };
(function(){ const ov=vSettings; vSettings=function(){ ov.apply(this,arguments); const m=document.getElementById('main'); if(!m||!pgCanEdit()) return; const c=drwCfg(); const d=document.createElement('div'); d.className='box'; d.style.maxWidth='700px';
  d.innerHTML=`<h3>🗄 درج النقود</h3><div class="bar"><label class="f"><span>طريقة الفتح</span><select id="dw_m"><option value="off" ${c.m==='off'||!c.m?'selected':''}>معطّل</option><option value="win" ${c.m==='win'?'selected':''}>عبر طابعة الإيصال (ويندوز)</option><option value="net" ${c.m==='net'?'selected':''}>طابعة شبكة (IP)</option></select></label>
  <label class="f grow"><span>الطابعة</span><select id="dw_p"><option value="${esc(c.printer||'')}">${esc(c.printer||'— اختر —')}</option></select></label></div>
  <div class="bar"><label class="f"><span>IP الطابعة</span><input id="dw_i" dir="ltr" value="${esc(c.ip||'')}" placeholder="192.168.1.50"></label><label class="f"><span>المنفذ</span><input id="dw_t" dir="ltr" value="${esc(c.port||'9100')}" style="width:80px"></label>
  <label class="f"><span>مخرج الدرج</span><select id="dw_n"><option value="0" ${String(c.pin)!=='1'?'selected':''}>Pin 2 (الأشهر)</option><option value="1" ${String(c.pin)==='1'?'selected':''}>Pin 5</option></select></label></div>
  <label><input type="checkbox" id="dw_a" ${c.auto?'checked':''}> فتح الدرج تلقائياً عند الدفع نقداً</label><div class="bar"><button class="big" id="dw_s">حفظ</button><button id="dw_x">اختبار فتح الدرج</button></div><p class="muted">الدرج يتوصّل بمنفذ RJ11 بطابعة الإيصال. اختر اسم الطابعة كما يظهر بويندوز.</p>`;
  m.appendChild(d); const rd=()=>({m:val('dw_m'),printer:val('dw_p'),ip:val('dw_i').trim(),port:val('dw_t').trim()||'9100',pin:val('dw_n'),auto:document.getElementById('dw_a').checked});
  if(window.api&&api.listPrinters) api.listPrinters().then(l=>{ const sel=document.getElementById('dw_p'); if(!sel) return; const cur=c.printer||''; sel.innerHTML='<option value=""></option>'+l.map(n=>`<option ${n===cur?'selected':''}>${esc(n)}</option>`).join(''); if(cur&&!l.includes(cur)) sel.innerHTML+=`<option selected>${esc(cur)}</option>`; });
  document.getElementById('dw_s').onclick=()=>{ db.settings.drawer=rd(); save(); posToast('تم الحفظ'); };
  document.getElementById('dw_x').onclick=async()=>{ db.settings.drawer=rd(); save(); drawerKick(); }; }; })();

/* ===== نافذة «اختيار مادة (بحث)»: جدول يتفلتر أثناء الكتابة + زر تعديل المادة ===== */
let _fSel=-1;
function findList(q){
  q=String(q||'').trim(); if(!q) return db.items.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar'));
  const r=searchItems(q), seen=new Set(r.map(i=>i.id)), z=q.toLowerCase().replace(/\s+/g,'');
  db.items.forEach(i=>{ if(seen.has(i.id)) return; const w=(String(i.weightNum||'')+wuNorm(i.weightUnit)).toLowerCase(), w2=String(i.weightNum||'')+String(i.weightUnit||'').toLowerCase();
    if(z&&(w===z||w2===z||String(i.weightNum||'')===z)) r.push(i); });
  return r;
}
function findDlg(q0){
  const cm=pgCanEdit();
  modal('اختيار مادة (بحث)',`<div class="bar"><b>بحث:</b><input id="fq" class="grow" style="font-size:20px" autocomplete="off" value="${esc(q0||'')}" placeholder="اسم / باركود / رقم / وزن — الفارغ يعرض كل المواد"><button id="fqx" style="font-size:20px">✕</button></div>
   <div class="bar"><button class="big" id="f_ok" onclick="findPick()">✔ اختيار وإضافة للفاتورة</button><button id="f_ed" onclick="findEdit()">✎ تعديل المادة</button><button onclick="findNew()">+ مادة جديدة</button><span id="fcnt" class="muted"></span></div>
   <div id="fres" class="scroll" style="max-height:60vh"></div>`,[{t:'إغلاق'}]);
  const w=document.querySelector('#modal .win'); if(w) w.classList.add('full');
  const run=(keep)=>{ const q=val('fq'); const r=findList(q); window._res=r; if(!keep) _fSel=-1; const sh=r.slice(0,500);
    $('#fres').innerHTML=r.length?`<table><tr><th>الوصف</th><th>الرقم</th><th>الباركود</th><th class="n">السعر</th><th class="n">المخزون</th><th>القسم</th><th>المورد</th><th>BTW</th>${cm?'<th class="n">التكلفة</th>':''}</tr>`+sh.map((it,i)=>`<tr data-i="${i}" class="${i===_fSel?'fsel':''}" style="cursor:pointer"><td dir="auto"><b>${esc(it.name)}</b>${wtTxt(it,'ar')?' <span class="muted">'+esc(wtTxt(it,'ar'))+'</span>':''}</td><td>${esc(it.itemNo||it.serial||'')}</td><td>${esc(it.barcode||'')}</td><td class="n">${fmt(curPrice(it))}${it.weighed?' /كغ':''}</td><td class="n">${stockIn(it,cu.wh)}</td><td>${esc(catPath(it.cat)||'')}</td><td>${esc(it.supplier||'')}</td><td>${itemVat(it)}%</td>${cm?`<td class="n">${fmt(it.cost)}</td>`:''}</tr>`).join('')+'</table>':'<div class="muted" style="padding:10px">لا نتائج — اضغط «+ مادة جديدة» لإضافتها</div>';
    $('#fcnt').textContent=r.length+' مادة'+(r.length>500?' (يظهر أول 500)':''); findBtn(); };
  const sel=i=>{ _fSel=i; document.querySelectorAll('#fres tr.fsel').forEach(t=>t.classList.remove('fsel')); const t=document.querySelector('#fres tr[data-i="'+i+'"]'); if(t){ t.classList.add('fsel'); t.scrollIntoView({block:'nearest'}); } findBtn(); };
  $('#fres').onclick=e=>{ const t=e.target.closest('tr[data-i]'); if(t) sel(+t.dataset.i); };
  $('#fres').ondblclick=e=>{ const t=e.target.closest('tr[data-i]'); if(t){ sel(+t.dataset.i); findPick(); } };
  $('#fq').oninput=()=>run(false); $('#fqx').onclick=()=>{ $('#fq').value=''; run(false); $('#fq').focus(); };
  $('#fq').onkeydown=e=>{ const n=Math.min((window._res||[]).length,500);
    if(e.key==='ArrowDown'){ e.preventDefault(); sel(Math.min(n-1,_fSel+1)); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sel(Math.max(0,_fSel-1)); }
    else if(e.key==='Enter'){ e.preventDefault(); if(_fSel<0&&n) sel(0); findPick(); } };
  run(false); $('#fq').focus();
}
function findBtn(){ const on=_fSel>=0&&window._res&&window._res[_fSel]; ['f_ok','f_ed'].forEach(id=>{ const b=document.getElementById(id); if(b){ b.disabled=!on; b.style.opacity=on?1:.45; } }); }
function findPick(){ if(_fSel<0||!window._res[_fSel]) return; const i=_fSel; closeModal(); pickRes(i); }
function findEdit(){ if(_fSel<0||!window._res[_fSel]) return; const it=window._res[_fSel], q=val('fq');
  if(typeof can==='function'&&!can('items')&&!pgCanEdit()) return posToast('لا تملك صلاحية تعديل المواد');
  itemForm(it.id,'',()=>{ setTimeout(()=>findDlg(q),0); }); const w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); }
(function(){ const st=document.createElement('style'); st.textContent='#fres tr.fsel td{background:#1f5fd0!important;color:#fff!important}#fres tr.fsel .muted{color:#dde}#fres th{position:sticky;top:0;background:var(--bg,#eee)}'; document.head.appendChild(st); })();

/* ===== باركودات متعددة داخل المادة (Uitvoeringen) ===== */
function itemView(it,v){ if(!v||!v.own) return it; return Object.assign({},it,v.d||{},{_v:v.id,barcode:v.barcode,id:it.id,offerPrice:'',offerFrom:'',offerTo:'',bundles:[],fbuy:0,ffree:0}); }
function itemVariants(it){ const out=(it.variants||[]).slice(); (it.barcodes||[]).forEach(b=>{ if(b&&b!==it.barcode&&!out.some(v=>v.barcode===b)) out.push({id:'lg'+b,barcode:b,own:false,d:null}); }); return out; }
const _fi0=findItem; findItem=function(q){ q=String(q).trim(); const m=_fi0(q); if(m) return m; if(!q) return null;
  for(const it of db.items){ const v=itemVariants(it).find(x=>x.barcode===q); if(v) return itemView(it,v); } return null; };
const barcodeOwners=(b,exceptId)=>db.items.filter(i=>i.id!==exceptId&&(i.barcode===b||itemVariants(i).some(v=>v.barcode===b)));
const barcodeTaken=(b,exceptId)=>barcodeOwners(b,exceptId).length>0;
let _vr=[], _vrOpen=null;
function vrSnap(){ const g=id=>{const e=document.getElementById(id);return e?e.value:'';}; const names={}; LANGS.forEach(l=>{ const v=g('f_nm_'+l.c).trim(); if(v) names[l.c]=v; });
  return {name:g('f_nm').trim(),names,price:num(g('f_pr')),cost:num(g('f_co')),weightNum:g('f_wn').trim(),weightUnit:g('f_wu').trim(),unit:g('f_un'),img:window._img||''}; }
function vrSync(){ const e=document.getElementById('f_bcs'); if(e) e.value=_vr.map(v=>v.barcode).join(', '); }
let _vrSel=-2;
function vrSelect(i,flash){ _vrSel=i; vrRender(); const r=document.querySelector('#vr_box .vrow.sel'); if(r){ r.scrollIntoView({block:'nearest'}); if(flash) scFlash(r); } }
function vrRender(){ const b=document.getElementById('vr_box'); if(!b) return; vrSync(); const mainBc=((document.getElementById('f_bc')||{}).value||'').trim();
  const fld=(i,v)=>{ const d=v.own?v.d:vrSnap(); const dis=v.own?'':'disabled'; return `<div class="bar" style="margin:4px 0 0"><label class="f grow" style="min-width:140px"><span>الاسم</span><input ${dis} value="${esc(d.name||'')}" onchange="_vr[${i}].d.name=this.value;vrRender()"></label><label class="f"><span>السعر</span><input ${dis} style="width:80px" value="${d.price}" onchange="_vr[${i}].d.price=num(this.value);vrRender()"></label><label class="f"><span>التكلفة</span><input ${dis} style="width:80px" value="${d.cost}" onchange="_vr[${i}].d.cost=num(this.value)"></label><label class="f"><span>الوزن</span><input ${dis} style="width:70px" dir="ltr" value="${esc(d.weightNum||'')}" onchange="_vr[${i}].d.weightNum=this.value.trim();vrRender()"></label><label class="f"><span>الوحدة</span><select ${dis} onchange="_vr[${i}].d.weightUnit=this.value;vrRender()"><option value=""></option>${WUNITS.map(u=>`<option value="${u[0]}" ${wuNorm(d.weightUnit)===u[0]?'selected':''}>${u[1]}</option>`).join('')}</select></label></div>${v.own?'':'<div class="muted">نفس المادة — علّم «معلومات مختلفة» لتعديل سعر أو وزن أو اسم هذا الباركود.</div>'}`; };
  b.innerHTML=`<div class="bar"><b>الباركودات (${_vr.length+1})</b></div><div class="bar"><input id="vr_new" dir="ltr" class="grow" placeholder="اكتب أو امسح باركود"><button id="vr_add" class="big">+ إضافة</button><button id="vr_gen">توليد</button></div>
   <div class="vrow ${_vrSel===-1?'sel':''}" onclick="vrSelect(-1)" style="border:1px solid #bbb;border-radius:6px;padding:5px;margin:4px 0;cursor:pointer"><b dir="ltr">${esc(mainBc)||'—'}</b> <span class="muted">الباركود الأساسي (إعدادات المادة هي النموذج)</span></div>
   ${_vr.map((v,i)=>`<div class="vrow ${_vrSel===i?'sel':''}" style="border:1px solid #bbb;border-radius:6px;padding:5px;margin:4px 0"><div class="bar" style="margin:0;cursor:pointer" onclick="vrSelect(${i})"><label onclick="event.stopPropagation()"><input type="checkbox" style="width:auto" ${v.own?'checked':''} onchange="vrOwn(${i},this.checked)"> معلومات مختلفة</label><b dir="ltr" class="grow">${esc(v.barcode)}</b>${v.own?`<span class="muted">${fmt(v.d.price)} ${esc(wtTxt(v.d,'ar'))}</span>`:''}<button onclick="event.stopPropagation();vrDel(${i})">✕</button></div>${_vrSel===i?fld(i,v):''}</div>`).join('')}
   <div class="bar"><button id="vr_out" ${_vr.length?'':'style="opacity:.45"'}>⇪ إخراج الكل لمواد جديدة</button></div>`;
  document.getElementById('vr_add').onclick=vrAdd; document.getElementById('vr_gen').onclick=()=>{ document.getElementById('vr_new').value=genBarcode(); };
  document.getElementById('vr_out').onclick=vrOutForm; document.getElementById('vr_new').onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); vrAdd(); } }; }
function vrAdd(){ const e=document.getElementById('vr_new'); const b=e.value.trim(); if(!b) return e.focus(); vrAddCode(b); }
function vrAddCode(b){ const main=(document.getElementById('f_bc')||{value:''}).value.trim(); if(b===main){ vrSelect(-1,true); return; } const ex=_vr.findIndex(v=>v.barcode===b); if(ex>=0){ vrSelect(ex,true); return; }
  bcCheck(b,window._vrId,()=>{ _vr.push({id:uid(),barcode:b,own:false,d:vrSnap()}); vrSelect(_vr.length-1,true); const n=document.getElementById('vr_new'); if(n) n.focus(); }); }
function vrOwn(i,on){ _vr[i].own=on; if(on) _vr[i].d=vrSnap(); _vrSel=i; vrRender(); }
function vrDel(i){ if(!confirm('حذف هذا الباركود من المادة؟')) return; _vr.splice(i,1); vrRender(); }
function newItemFromVariant(it,v){ const c=JSON.parse(JSON.stringify(it)); ['zid','zraw','zh','zd','zsd','zdt','zimg','batches','serials'].forEach(k=>delete c[k]);
  Object.assign(c,v&&v.own&&v.d?v.d:{}); Object.assign(c,{id:uid(),barcode:v.barcode,barcodes:[],variants:[],stocks:{},stock:0,serial:nextSerial(),itemNo:nextItemNo(),zd:1,zdt:Date.now()}); db.items.push(c); return c; }
function extractVariants(it){ const vs=itemVariants(it); const out=vs.map(v=>newItemFromVariant(it,v)); it.variants=[]; it.barcodes=[]; it.zd=1; return out; }
function vrOutForm(){ if(!_vr.length) return; const it=window._vrId&&itemById(window._vrId); if(!it) return alert('احفظ المادة أولاً ثم أخرج الباركودات');
  if(!confirm('سيتم إنشاء '+_vr.length+' مادة جديدة (لكل باركود مادة بنسخة كاملة ورقم صنف خاص، مخزونها 0) وحذف الباركودات الإضافية من هذه المادة. متابعة؟')) return;
  it.variants=_vr.map(v=>({...v})); it.barcodes=_vr.map(v=>v.barcode); const n=extractVariants(it).length; save(); _vr=[]; vrRender(); posToast('تم إنشاء '+n+' مادة جديدة'); }
(function(){ const o7=itemForm;
  itemForm=function(id,pb,after){ o7(id,pb,after); const box=document.getElementById('vr_box'); if(!box) return; const it=id?itemById(id):null; window._vrId=id||null; window._bcOK=new Set();
    _vr=it?itemVariants(it).map(v=>({...v,d:v.d?{...v.d}:null})):[]; _vrSel=-2; vrRender();
    if(innerWidth>=1000){ const body=document.getElementById('mbody'), w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); const side=document.createElement('div'); side.id='vr_side'; side.style.cssText='width:360px;flex:none;position:sticky;top:0;align-self:flex-start;max-height:calc(100vh - 150px);overflow:auto'; const main=document.createElement('div'); main.style.cssText='flex:1;min-width:0'; [...body.childNodes].forEach(n=>{ if(n!==box) main.appendChild(n); }); const wrap=document.createElement('div'); wrap.style.cssText='display:flex;gap:12px;align-items:flex-start'; side.appendChild(box); wrap.appendChild(side); wrap.appendChild(main); body.appendChild(wrap); }
    const sv=document.querySelector('#mfoot button.big'); if(sv){ const f=sv.onclick; sv.onclick=function(ev){ const bc0=document.getElementById('f_bc').value.trim(); if(bc0&&!window._bcOK.has(bc0)&&barcodeOwners(bc0,window._vrId).length){ const me=this; bcCheck(bc0,window._vrId,()=>{ window._bcOK.add(bc0); me.click(); }); return false; } const r=f.call(this,ev); if(r===false) return r;
      const saved=id?itemById(id):db.items.find(x=>x.barcode===bc0&&x.name===(document.getElementById('f_nm')||{value:''}).value.trim())||db.items[db.items.length-1];
      if(saved){ saved.variants=_vr.map(v=>({id:v.id,barcode:v.barcode,own:!!v.own,d:v.own?v.d:(v.d||null)})); saved.barcodes=_vr.map(v=>v.barcode); save(); } return r; }; }
  }; })();
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); if(!pgCanEdit()) return; const b=[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b) return;
  const a=document.createElement('button'); a.textContent='⇪ إخراج الباركودات الإضافية لمواد'; a.onclick=extractAllVariants; b.parentElement.appendChild(a); }; })();
function extractAllVariants(){ const src=db.items.filter(i=>itemVariants(i).length); if(!src.length) return alert('لا توجد مواد لها باركودات إضافية'); const n=src.reduce((a,i)=>a+itemVariants(i).length,0);
  if(!confirm('يوجد '+src.length+' مادة لها باركودات إضافية ('+n+' باركود). سيُنشأ لكل باركود مادة مستقلة بنسخة كاملة ورقم صنف خاص (مخزونها 0). متابعة؟')) return;
  let made=0; src.forEach(i=>{ made+=extractVariants(i).length; }); save(); if(view==='items') vItems(); posToast('تم إنشاء '+made+' مادة'); }

/* ===== البحث عن المواد المكررة (بحث ذكي) ===== */
function dupGroups(){
  const L=db.items.map(it=>{ const nm=[it.name,(it.names||{}).nl,(it.names||{}).en].filter(Boolean).map(_nz); const toks=new Set(); nm.forEach(n=>n.split(' ').forEach(t=>{ if(t.length>1) toks.add(t); })); const w=_nz(wtTxt(it,'en')).replace(/\s/g,''); return {it,nm,toks,w,key:nm[0]||''}; });
  const idx=new Map(); L.forEach((x,i)=>x.toks.forEach(t=>{ if(!idx.has(t)) idx.set(t,[]); idx.get(t).push(i); }));
  const par=L.map((_,i)=>i); const fd=i=>{ while(par[i]!==i){ par[i]=par[par[i]]; i=par[i]; } return i; }; const best=new Map(); const seen=new Set();
  idx.forEach(ix=>{ if(ix.length>60) return; for(let a=0;a<ix.length;a++) for(let b=a+1;b<ix.length;b++){ const i=ix[a],j=ix[b],k=i*100000+j; if(seen.has(k)) continue; seen.add(k); const A=L[i],B=L[j];
    let sc=0; let inter=0; A.toks.forEach(t=>{ if(B.toks.has(t)) inter++; }); const un=A.toks.size+B.toks.size-inter; const jac=un?inter/un:0;
    const a0=A.key,b0=B.key; const mx=Math.max(a0.length,b0.length); const ed=mx?1-_lev(a0,b0,Math.ceil(mx*0.4))/mx:0;
    sc=Math.max(jac,ed>0?ed:0); if(A.w&&B.w&&A.w!==B.w) sc-=0.25; if(sc>=0.7){ par[fd(i)]=fd(j); best.set(i,Math.max(best.get(i)||0,sc)); best.set(j,Math.max(best.get(j)||0,sc)); } } });
  const g=new Map(); L.forEach((x,i)=>{ const r=fd(i); if(!g.has(r)) g.set(r,[]); g.get(r).push(i); });
  return [...g.values()].filter(a=>a.length>1).map(a=>a.sort((x,y)=>L[x].key.localeCompare(L[y].key,'ar')).map(i=>L[i].it)).sort((a,b)=>b.length-a.length||String(a[0].name).localeCompare(String(b[0].name),'ar'));
}
let _dupMode=false, _dupG=[];
(function(){ const o=findList; findList=function(q){ if(_dupMode){ _dupG=dupGroups(); const flat=[]; _dupG.forEach((g,gi)=>g.forEach((it,k)=>{ flat.push(it); it._dg=gi+1; it._dk=k; })); return flat; } const r=o(q); const ex=[]; const z=String(q||'').trim();
  const hit=z?findItems(z):[]; if(hit.length) return hit;
  r.forEach(it=>{ ex.push(it); (it.variants||[]).filter(v=>v.own).forEach(v=>ex.push(itemView(it,v))); }); return ex; }; })();
(function(){ const o=findDlg; findDlg=function(q0,keep){ if(!keep) _dupMode=false; o(q0); const bar=document.getElementById('f_ed'); if(!bar) return; const b=document.createElement('button'); b.id='f_dup'; b.textContent=_dupMode?'↩ رجوع للبحث العادي':'🔍 بحث عن المكرر'; b.onclick=()=>{ _dupMode=!_dupMode; const q=document.getElementById('fq').value; findDlg(q,true); if(_dupMode){ const c=document.getElementById('fcnt'); if(c) c.textContent=_dupG.length+' مجموعة مشتبهة (مرتبة بجانب بعضها)'; } }; bar.parentElement.appendChild(b);
    if(_dupMode){ document.getElementById('fq').disabled=true; document.querySelectorAll('#fres tr[data-i]').forEach(tr=>{ const it=window._res[+tr.dataset.i]; if(it&&it._dk===0){ tr.style.borderTop='4px solid #1f5fd0'; } const c=tr.firstElementChild; if(c&&it&&it._dg) c.insertAdjacentHTML('afterbegin','<span class="muted">#'+it._dg+'</span> '); }); const c=document.getElementById('fcnt'); if(c) c.textContent=_dupG.length+' مجموعة مشتبهة (مرتبة بجانب بعضها)'; } }; })();

/* ===== طباعة ستيكرات / كروت سعر لمادة من نافذة البحث ===== */
const PCFG_DEF={type:'small',W:40,H:25,copies:1,lang:'',lang2:'',cs:'upper',name:true,wt:true,price:true,old:true,bc:true,bcn:true,ino:false,co:false,unit:true,card:'a6',cols:3,rows:8,printer:'',all:false};
const PCARD={a7:[74,105],a6:[105,148],a5:[148,210],a4:[210,297]};
const pcfg=()=>Object.assign({},PCFG_DEF,db.settings.printCfg||{});
function _bcBox(code,w,h){ let v=barcodeSvg(code); if(!v) return ''; v=v.replace(/ width="[^"]*"/,' width="100%"').replace(/ height="[^"]*"/,' height="100%"').replace(/preserveAspectRatio="[^"]*"/,'').replace('<svg','<svg preserveAspectRatio="none"'); return `<div style="width:${w}mm;height:${h}mm;max-width:100%">${v}</div>`; }
function _pCase(t,c,lang){ if(c.cs!=='upper') return t; try{ return String(t).toLocaleUpperCase(lang==='tr'?'tr':undefined); }catch(e){ return String(t).toUpperCase(); } }
function _pName(it,c,lang0){ const lang=lang0||c.lang||curL(); const n=it.names; const b=(n&&(n[lang]||(lang==='ar'?n.ar:(n.nl||n.en||n.ar))))||it.name; return _pCase(c.wt?_withW(b,it,lang):b,c,lang); }
function _pPrice(it,c){ const cu_=db.settings.currency?esc(db.settings.currency)+' ':'€ '; const sale=c.old&&isSale(it);
  return `${sale?`<span style="font-size:.62em;font-weight:normal;text-decoration:line-through;text-decoration-thickness:.12em;opacity:.85">${fmt(it.price)}</span> `:''}<span style="font-weight:900">${cu_}${fmt(curPrice(it))}</span>${c.unit&&it.weighed?'<span style="font-size:.5em">/KG</span>':''}`; }
function lblBox(it,c,W,H,strip){ const s=Math.max(.6,Math.min(W/40,H/25)); const f=x=>(x*s).toFixed(1)+'pt';
  const l2=c.lang2&&c.lang2!==(c.lang||curL())?c.lang2:''; const n2=l2?_pName(it,c,l2):'';
  const nm=c.name?`<div dir="auto" style="font-size:${f(strip?11:8)};font-weight:bold;line-height:1.1;max-height:${H*(l2?0.4:0.3)}mm;overflow:hidden">${esc(_pName(it,c))}</div>${n2&&n2!==_pName(it,c)?`<div dir="auto" style="font-size:${f(strip?7.5:5.6)};font-weight:normal;line-height:1.1;margin-top:.3mm;max-height:${H*0.2}mm;overflow:hidden">${esc(n2)}</div>`:''}`:'';
  const pr=c.price?`<b style="font-size:${f(strip?24:15)};direction:ltr;white-space:nowrap;line-height:1.1">${_pPrice(it,c)}</b>`:'';
  const bc=c.bc?_bcBox(it.barcode,Math.min(W*(strip?0.45:0.85),W-4),H*(strip?0.42:0.3)):''; const bn=c.bcn&&it.barcode?`<div style="font-size:${f(6.5)};direction:ltr;line-height:1">${esc(it.barcode)}</div>`:'';
  const ino=c.ino&&it.itemNo?`<div style="font-size:${f(6.5)};direction:ltr">${esc(it.itemNo)}</div>`:''; const co=c.co?`<div style="font-size:${f(6)}">${esc(db.settings.company||'')}</div>`:'';
  const base=`width:${W}mm;height:${H}mm;box-sizing:border-box;padding:1mm 2mm;overflow:hidden;font-family:Arial,sans-serif;`;
  if(strip) return `<div style="${base}display:flex;flex-direction:column">${nm}<div style="display:flex;flex:1;align-items:center;justify-content:space-between;gap:2mm;min-height:0"><div style="text-align:center">${bc}${bn}</div>${pr}</div>${ino}${co}</div>`;
  return `<div style="${base}display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center">${co}${nm}${pr}${bc}${bn}${ino}</div>`; }
function itemPrintDlg(list,q){
  const c=pcfg(); window._pl=list; window._pq=q||''; const it=list[0]; if(!it) return; const L=db.settings.printCfg&&0;
  modal('🖨 طباعة ستيكر / كرت سعر — '+esc(it.name),`<div class="bar"><div style="min-width:330px;flex:1">
   <label class="f"><span>نوع الطباعة</span><select id="pr_t"><option value="small">ستيكر صغير (Bixolon / ملصقات رول)</option><option value="strip">ستيكر طولي (Citizen CL-S621II)</option><option value="card">كرت سعر للرف (A7 / A6 / A5 / A4)</option><option value="sheet">ورقة A4 ملصقات (شبكة)</option></select></label>
   <div class="bar" id="pr_sz"><label class="f"><span>العرض مم</span><input id="pr_w" style="width:80px"></label><label class="f"><span>الارتفاع مم</span><input id="pr_h" style="width:80px"></label>
    <label class="f" id="pr_cdw"><span>حجم الكرت</span><select id="pr_cd">${Object.keys(PCARD).map(k=>`<option value="${k}">${k.toUpperCase()}</option>`).join('')}</select></label>
    <label class="f" id="pr_sdw"><span>أعمدة × صفوف</span><span><input id="pr_cl" style="width:50px"> × <input id="pr_rw" style="width:50px"></span></label></div>
   <div class="bar"><label class="f"><span>عدد النسخ</span><input id="pr_n" type="number" min="1" style="width:80px"></label><label class="f grow"><span>لغة الطباعة الأساسية (خط كبير)</span><select id="pr_l"><option value="">حسب لغة الواجهة</option>${LANGS.map(l=>`<option value="${l.c}">${l.n}</option>`).join('')}</select></label></div>
   <div class="bar"><label class="f grow"><span>اللغة الثانية (تحتها بخط أصغر)</span><select id="pr_l2"><option value="">— بدون —</option>${LANGS.map(l=>`<option value="${l.c}">${l.n}</option>`).join('')}</select></label><label class="f grow"><span>شكل الأحرف</span><select id="pr_cs"><option value="upper">أحرف كبيرة دائماً (ABC)</option><option value="asis">كما هي مكتوبة بالبرنامج</option></select></label></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 10px">${[['name','الاسم'],['wt','الوزن بعد الاسم'],['price','السعر'],['old','سعر العرض: السعر القديم مشطوب + الجديد عريض'],['bc','صورة الباركود'],['bcn','رقم الباركود'],['ino','رقم الصنف'],['co','اسم المحل'],['unit','/كغ للموزون']].map(x=>`<label><input type="checkbox" class="prc" data-k="${x[0]}" style="width:auto"> ${x[1]}</label>`).join('')}</div>
   ${list.length>1?`<label><input type="checkbox" id="pr_all" style="width:auto"> طباعة كل المواد الظاهرة (${list.length})</label>`:''}
   <label class="f"><span>الطابعة</span><select id="pr_p"><option value="">نافذة الطباعة العادية (اختر الطابعة هناك)</option></select></label></div>
   <div><div class="muted">معاينة</div><div id="pr_pv" style="border:1px dashed #888;background:#fff;color:#000;display:inline-block;transform-origin:top left;padding:0"></div></div></div>`,
   [{t:'🖨 طباعة',big:1,keep:true,fn:itemPrintRun},{t:'رجوع',fn:()=>setTimeout(()=>findDlg(window._pq),0)}]);
  const w=document.querySelector('#modal .win'); if(w) w.classList.add('full');
  const g=id=>document.getElementById(id); g('pr_t').value=c.type; g('pr_w').value=c.W; g('pr_h').value=c.H; g('pr_cd').value=c.card; g('pr_cl').value=c.cols; g('pr_rw').value=c.rows; g('pr_n').value=c.copies; g('pr_l').value=c.lang; g('pr_l2').value=c.lang2||''; g('pr_cs').value=c.cs||'upper';
  document.querySelectorAll('.prc').forEach(e=>e.checked=!!c[e.dataset.k]); const al=g('pr_all'); if(al) al.checked=!!c.all;
  const rd=()=>{ const o={type:g('pr_t').value,W:num(g('pr_w').value)||40,H:num(g('pr_h').value)||25,card:g('pr_cd').value,cols:Math.max(1,parseInt(g('pr_cl').value)||3),rows:Math.max(1,parseInt(g('pr_rw').value)||8),copies:Math.max(1,parseInt(g('pr_n').value)||1),lang:g('pr_l').value,lang2:g('pr_l2').value,cs:g('pr_cs').value,printer:g('pr_p').value,all:!!(g('pr_all')&&g('pr_all').checked)}; document.querySelectorAll('.prc').forEach(e=>o[e.dataset.k]=e.checked); return o; };
  window._prRd=rd;
  const pv=()=>{ const o=rd(); const t=o.type; g('pr_sz').querySelectorAll('#pr_w,#pr_h').forEach(e=>e.closest('label').style.display=(t==='small'||t==='strip')?'':'none'); g('pr_cdw').style.display=t==='card'?'':'none'; g('pr_sdw').style.display=t==='sheet'?'':'none';
    const d=_prDims(o); const sc=Math.min(1,Math.min(300/(d.W*3.78),360/(d.H*3.78))); const el=g('pr_pv'); el.style.transform='scale('+Math.max(0.3,Math.min(1.6,Math.min(300/(d.W*3.78),360/(d.H*3.78))))+')'; el.innerHTML=lblBox(window._pl[0],o,d.W,d.H,t==='strip'); };
  document.getElementById('mbody').addEventListener('input',pv); document.getElementById('mbody').addEventListener('change',pv); pv();
  if(window.api&&api.listPrinters) api.listPrinters().then(l=>{ const sel=g('pr_p'); if(!sel) return; sel.innerHTML+=l.map(n=>`<option ${n===c.printer?'selected':''}>${esc(n)}</option>`).join(''); });
}
function _prDims(o){ if(o.type==='card'){ const [W,H]=PCARD[o.card]||PCARD.a6; return {W,H}; } if(o.type==='sheet') return {W:Math.floor((210-16)/o.cols*10)/10,H:Math.floor((297-16)/o.rows*10)/10}; if(o.type==='strip') return {W:Math.max(o.W,o.H),H:Math.min(o.W,o.H)}; return {W:o.W,H:o.H}; }
function itemPrintRun(){ const o=window._prRd(); db.settings.printCfg=o; save();
  let items=o.all?window._pl:[window._pl[window._prSel||0]]; items=items.filter(Boolean); const flat=[]; items.forEach(i=>{ for(let k=0;k<o.copies;k++) flat.push(i); }); const d=_prDims(o);
  const pa=$('#printarea'); pa.className='shelf'; let st=document.getElementById('shelfPage'); if(!st){ st=document.createElement('style'); st.id='shelfPage'; st.media='print'; document.head.appendChild(st); }
  if(o.type==='sheet'){ st.textContent='@page{size:210mm 297mm;margin:8mm}'; pa.innerHTML=`<div style="display:grid;grid-template-columns:repeat(${o.cols},${d.W}mm);grid-auto-rows:${d.H}mm;gap:0">${flat.map(i=>`<div style="break-inside:avoid;outline:0.2mm dotted #bbb">${lblBox(i,o,d.W,d.H,false)}</div>`).join('')}</div>`; }
  else { st.textContent=`@page{size:${d.W}mm ${d.H}mm;margin:0}`; pa.innerHTML=flat.map(i=>`<div class="sl">${lblBox(i,o,d.W,d.H,o.type==='strip')}</div>`).join(''); }
  if(o.printer&&window.api&&api.printSilent){ setTimeout(async()=>{ const r=await api.printSilent({printer:o.printer,w:o.type==='sheet'?210:d.W,h:o.type==='sheet'?297:d.H}); if(r&&!r.ok) posToast('تعذّرت الطباعة: '+(r.err||'')); },120); }
  else setTimeout(()=>window.print(),120);
  return false; }
(function(){ const o=findDlg; findDlg=function(q0,keep){ o(q0,keep); const e=document.getElementById('f_ed'); if(!e) return; const b=document.createElement('button'); b.id='f_pr'; b.textContent='🖨 طباعة ستيكر / كرت'; b.onclick=()=>{ if(_fSel<0||!window._res[_fSel]) return; const sel=window._res[_fSel]; const rest=window._res.filter(x=>x!==sel); window._prSel=0; itemPrintDlg([sel].concat(rest),document.getElementById('fq').value); }; e.after(b); findBtn(); }; })();
(function(){ const o=findBtn; findBtn=function(){ o(); const on=_fSel>=0&&window._res&&window._res[_fSel]; const b=document.getElementById('f_pr'); if(b){ b.disabled=!on; b.style.opacity=on?1:.45; } }; })();


/* ===== باركود مكرر: رسالة اختيار + مسح الباركود داخل نموذج المادة تلقائياً ===== */
function bcCheck(code,exceptId,ok){
  const owners=barcodeOwners(code,exceptId); if(!owners.length||(window._bcOK&&window._bcOK.has(code))) return ok();
  document.getElementById('bcdup')&&document.getElementById('bcdup').remove();
  const ov=document.createElement('div'); ov.id='bcdup'; ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:95;display:flex;align-items:center;justify-content:center;padding:14px';
  const isNew=!exceptId; const close=()=>ov.remove();
  const card=it=>`<div style="border:1px solid #999;border-radius:8px;padding:8px;margin:6px 0;background:#f4f7ff;text-align:right"><b style="font-size:18px">${esc(it.name)}</b> <span class="muted">${esc(wtTxt(it,'ar'))}</span><div>السعر: <b>${fmt(curPrice(it))}</b> — رقم الصنف: ${esc(it.itemNo||it.serial||'')} — القسم: ${esc(catPath(it.cat)||'-')} — المخزون: ${stockIn(it,cu.wh)}</div><div class="bar" style="margin-top:6px"><button class="big" data-ed="${it.id}">✎ هذه نفس المادة — تعديل القديمة</button></div></div>`;
  ov.innerHTML=`<div style="background:#fff;color:#111;border-radius:12px;max-width:640px;width:100%;max-height:92vh;overflow:auto;padding:14px" dir="rtl"><h3 style="margin:0 0 6px">⚠ الباركود <span dir="ltr">${esc(code)}</span> موجود لمادة أخرى</h3><div id="bcd_b"><div>المادة المسجّل عليها هذا الباركود:</div>${owners.map(card).join('')}
   <div class="bar"><button id="bcd_allow">هي مادة مختلفة — اسمح بنفس الباركود</button><button id="bcd_back">رجوع</button></div></div></div>`;
  document.body.appendChild(ov);
  ov.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{ const id=b.dataset.ed; const o=itemById(id);
    ov.querySelector('#bcd_b').innerHTML=`<p style="font-size:17px">${isNew?'هل تريد <b>إلغاء المادة الجديدة</b> (وكل ما كتبته فيها) وفتح المادة القديمة «'+esc(o.name)+'» لتعديلها؟':'هل تريد ترك تعديلات هذه المادة وفتح المادة القديمة «'+esc(o.name)+'» لتعديلها؟'}</p><div class="bar"><button class="big" id="bcd_yes">نعم، افتح القديمة</button><button id="bcd_no">لا، رجوع</button></div>`;
    ov.querySelector('#bcd_yes').onclick=()=>{ close(); closeModal(); setTimeout(()=>{ itemForm(id,'',()=>{ if(view==='items') itemsRender(); }); const w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); },0); };
    ov.querySelector('#bcd_no').onclick=close; });
  ov.querySelector('#bcd_allow').onclick=()=>{ (window._bcOK=window._bcOK||new Set()).add(code); close(); ok(); };
  ov.querySelector('#bcd_back').onclick=close;
}
function findItems(q){ q=String(q||'').trim(); if(!q) return []; const out=[]; const seen=new Set();
  db.items.forEach(it=>{ if(it.barcode===q&&!seen.has(it.id+'|')){ seen.add(it.id+'|'); out.push(it); } itemVariants(it).forEach(v=>{ if(v.barcode===q){ const k=it.id+'|'+(v.own?v.id:''); if(!seen.has(k)){ seen.add(k); out.push(itemView(it,v)); } } }); });
  return out; }
function pickDup(list,qty){ window._res=list; window._qty=qty||1;
  modal('هذا الباركود لأكثر من مادة — اختر',`<table>${list.map((it,i)=>`<tr style="cursor:pointer;font-size:20px" onclick="closeModal();pickRes(${i})"><td style="padding:12px" dir="auto"><b>${esc(it.name)}</b>${num(it.deposit)>0?' ♻':''} <span class="muted">${esc(wtTxt(it,'ar'))}</span><div class="muted" style="font-size:14px">${esc(catPath(it.cat)||'')} ${esc(it.itemNo||'')}</div></td><td class="n"><b>${fmt(curPrice(it))}</b>${num(it.deposit)>0?`<div style="font-size:14px;color:#b45309">♻ ${depName()} +${fmt(num(it.deposit))}${cur()}<br>= ${fmt(r2(curPrice(it)+num(it.deposit)))}${cur()}</div>`:`<div class="muted" style="font-size:14px">بدون ${depName()}</div>`}</td></tr>`).join('')}</table>`,[{t:'إغلاق'}]); }
const SC={buf:'',t:0,t0:0};
function scFlash(el){ if(!el) return; const o=el.style.background; el.style.background='#b6f2c2'; setTimeout(()=>{ el.style.background=o; },900); }
function scanInForm(code){ const bc=document.getElementById('f_bc'); if(!bc) return; const main=bc.value.trim();
  if(code===main){ vrSelect(-1,true); return; } const ex=_vr.findIndex(v=>v.barcode===code); if(ex>=0){ vrSelect(ex,true); return; }
  if(!main) bcCheck(code,window._vrId,()=>{ bc.value=code; scFlash(bc); vrSelect(-1,true); posToast('تم كتابة الباركود'); });
  else bcCheck(code,window._vrId,()=>{ _vr.push({id:uid(),barcode:code,own:false,d:vrSnap()}); vrSelect(_vr.length-1,true); posToast('تمت إضافة باركود جديد (نسخة من المادة)'); }); }
document.addEventListener('keydown',e=>{
  if(!document.getElementById('f_bc')||document.getElementById('modal').style.display!=='flex'||document.getElementById('bcdup')) return; if(e.ctrlKey||e.altKey||e.metaKey) return;
  const now=performance.now();
  if(e.key.length===1){ if(now-SC.t>80||!SC.buf){ SC.buf=''; SC.t0=now; } SC.buf+=e.key; SC.t=now; return; }
  if(e.key==='Enter'&&SC.buf.length>=6&&now-SC.t<150&&(SC.t-SC.t0)/(SC.buf.length-1)<45){
    e.preventDefault(); e.stopPropagation(); const code=SC.buf; SC.buf=''; const a=document.activeElement;
    if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&typeof a.value==='string'){ let ss=null; try{ ss=a.selectionStart; }catch(x){} let p=(typeof ss==='number'&&a.value.substr(ss-code.length,code.length)===code)?ss-code.length:a.value.lastIndexOf(code); if(p>=0){ a.value=a.value.slice(0,p)+a.value.slice(p+code.length); try{ a.setSelectionRange(p,p); }catch(x){} a.dispatchEvent(new Event('input',{bubbles:true})); } }
    scanInForm(code); }
},true);

(function(){ const st=document.createElement('style'); st.textContent='#vr_box .vrow.sel{background:#dce8ff;border-color:#1f5fd0!important;box-shadow:0 0 0 2px #1f5fd0}'; document.head.appendChild(st); })();

/* ===== مواد تشترك بنفس الباركود + توحيد الكتابة ===== */
function sharedOthers(codes,exceptId){ const out=[]; codes.filter(Boolean).forEach(c=>barcodeOwners(c,exceptId).forEach(i=>{ if(!out.includes(i)) out.push(i); })); return out; }
function sharedGroups(){ const m=new Map(); db.items.forEach(it=>{ [it.barcode].concat(itemVariants(it).map(v=>v.barcode)).filter(Boolean).forEach(c=>{ if(!m.has(c)) m.set(c,new Set()); m.get(c).add(it); }); });
  const seen=new Set(), out=[]; m.forEach((s,c)=>{ if(s.size<2) return; const ids=[...s].map(i=>i.id).sort().join(','); if(seen.has(ids)) return; seen.add(ids); out.push({code:c,items:[...s]}); }); return out; }
function vrSharedHtml(){ const main=((document.getElementById('f_bc')||{}).value||'').trim(); const codes=[main].concat(_vr.map(v=>v.barcode)); const oth=sharedOthers(codes,window._vrId); if(!oth.length) return '';
  return `<div style="border:2px solid #e8a21a;border-radius:8px;padding:6px;margin-top:8px;background:#fff7e0"><b>⚠ مواد لها نفس الباركود (${oth.length})</b>${oth.map(i=>`<div class="bar" style="margin:3px 0"><span class="grow" dir="auto">${esc(i.name)} <span class="muted">${esc(wtTxt(i,'ar'))} — ${fmt(curPrice(i))}</span></span><button onclick="vrOpenOther('${i.id}')">فتح</button></div>`).join('')}<div class="bar"><button class="big" onclick="vrUnify()">🔗 توحيد الكتابة</button></div></div>`; }
const _vrr0=vrRender; vrRender=function(){ _vrr0(); const b=document.getElementById('vr_box'); if(b) b.insertAdjacentHTML('beforeend',vrSharedHtml()); };
function vrOpenOther(id){ if(!confirm('فتح المادة الأخرى؟ (التعديلات غير المحفوظة في هذه المادة ستُترك)')) return; closeModal(); setTimeout(()=>{ itemForm(id,'',()=>{ if(view==='items') itemsRender(); }); const w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); },0); }
function vrUnify(){ if(!window._vrId) return alert('احفظ المادة أولاً ثم وحّد الكتابة'); const main=document.getElementById('f_bc').value.trim(); const oth=sharedOthers([main].concat(_vr.map(v=>v.barcode)),window._vrId); unifyDlg([window._vrId].concat(oth.map(i=>i.id)),()=>{ closeModal(); setTimeout(()=>{ itemForm(window._vrId,'',()=>{ if(view==='items') itemsRender(); }); const w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); },0); }); }
function unifyDlg(ids,after){ const its=ids.map(itemById).filter(Boolean); if(its.length<2) return; document.getElementById('unif')&&document.getElementById('unif').remove();
  const ov=document.createElement('div'); ov.id='unif'; ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:96;display:flex;align-items:center;justify-content:center;padding:14px';
  const F=[['txt','الاسم والأسماء باللغات والوصف'],['img','الصورة'],['price','الأسعار (البيع والتكلفة والضريبة)'],['wt','الوزن والوحدة'],['cat','التصنيفات']];
  ov.innerHTML=`<div dir="rtl" style="background:#fff;color:#111;border-radius:12px;max-width:680px;width:100%;max-height:92vh;overflow:auto;padding:14px"><h3 style="margin:0 0 6px">🔗 توحيد الكتابة — اختر المادة الأساسية</h3><div class="muted">المادة التي تختارها تُنسخ معلوماتها لباقي المواد المشتركة بالباركود. (المخزون ورقم الصنف والباركودات لا تتغير.) التعديلات غير المحفوظة في نموذج المادة تُترك.</div>
   ${its.map((i,k)=>`<label style="display:flex;gap:8px;align-items:center;border:1px solid #999;border-radius:8px;padding:8px;margin:6px 0;cursor:pointer"><input type="radio" name="un_m" value="${i.id}" style="width:auto" ${k===0?'checked':''}>${i.img?`<img src="${esc(i.img)}" style="width:44px;height:44px;object-fit:cover;border-radius:6px">`:''}<span dir="auto"><b>${esc(i.name)}</b> <span class="muted">${esc(wtTxt(i,'ar'))}</span><br>السعر ${fmt(curPrice(i))} — رقم الصنف ${esc(i.itemNo||i.serial||'')} — ${esc(catPath(i.cat)||'')}</span></label>`).join('')}
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;margin:6px 0">${F.map(f=>`<label><input type="checkbox" class="un_f" data-k="${f[0]}" checked style="width:auto"> ${f[1]}</label>`).join('')}</div>
   <div class="bar"><button class="big" id="un_go">توحيد</button><button id="un_x">إلغاء</button></div></div>`;
  document.body.appendChild(ov); ov.querySelector('#un_x').onclick=()=>ov.remove();
  ov.querySelector('#un_go').onclick=()=>{ const mid=ov.querySelector('input[name=un_m]:checked').value, m=itemById(mid); const on=k=>ov.querySelector('.un_f[data-k='+k+']').checked; const cp=x=>JSON.parse(JSON.stringify(x));
    const n=its.filter(i=>i!==m).map(o=>{ if(on('txt')){ o.name=m.name; o.names=cp(m.names||{}); o.desc=cp(m.desc||{}); } if(on('img')){ o.img=m.img||''; if(m.zimg!==undefined) o.zimg=m.zimg; } if(on('price')){ ['price','cost','vat','pg','offerPrice','offerFrom','offerTo'].forEach(k=>{ if(m[k]!==undefined) o[k]=m[k]; else delete o[k]; }); o.bundles=cp(m.bundles||[]); }
      if(on('wt')){ o.unit=m.unit; o.weightNum=m.weightNum||''; o.weightUnit=m.weightUnit||''; o.weighed=m.weighed; } if(on('cat')){ o.cat=m.cat; o.cats=cp(m.cats||[]); } o.zd=1; o.zdt=Date.now(); return o; }).length;
    save(); ov.remove(); posToast('تم توحيد '+n+' مادة على «'+m.name+'»'); if(after) after(); }; }
function sharedDlg(){ const g=sharedGroups(); if(!g.length) return alert('لا توجد مواد تشترك بنفس الباركود');
  modal('🔗 مواد لها نفس الباركود ('+g.length+' مجموعة)',g.map((x,k)=>`<div style="border:1px solid #999;border-radius:8px;padding:6px;margin:6px 0"><b dir="ltr">${esc(x.code)}</b>${x.items.map(i=>`<div class="bar" style="margin:3px 0"><span class="grow" dir="auto">${esc(i.name)} <span class="muted">${esc(wtTxt(i,'ar'))} — ${fmt(curPrice(i))} — ${esc(i.itemNo||'')}</span></span><button onclick="closeModal();setTimeout(()=>{itemForm('${i.id}','',()=>{if(view==='items')itemsRender();});document.querySelector('#modal .win').classList.add('full');},0)">فتح</button></div>`).join('')}<div class="bar"><button class="big" onclick="unifyDlg(${JSON.stringify(x.items.map(i=>i.id)).replace(/"/g,'&quot;')},()=>{closeModal();setTimeout(sharedDlg,0)})">🔗 توحيد الكتابة</button></div></div>`).join(''),[{t:'إغلاق'}]);
  const w=document.querySelector('#modal .win'); if(w) w.classList.add('full'); }
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); const b=[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b) return; const a=document.createElement('button'); a.textContent='🔗 مواد بنفس الباركود'; a.onclick=sharedDlg; b.parentElement.appendChild(a); }; })();

/* ===== ربط تطبيق الرفوف (APK العمال) — سحابة Firebase منفصلة ===== */
const shc=()=>{ db.shelf=db.shelf||{pid:'',key:''}; return db.shelf; };
let _shAuth=null;
async function shTok(){ const c=shc(); if(_shAuth&&Date.now()<_shAuth.exp-60000) return _shAuth.id; let r,j;
  if(_shAuth&&_shAuth.refresh){ r=await fetch('https://securetoken.googleapis.com/v1/token?key='+c.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(_shAuth.refresh)}); j=await r.json(); if(r.ok){ _shAuth={id:j.id_token,refresh:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000}; return _shAuth.id; } }
  r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+c.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})}); j=await r.json();
  if(!r.ok) throw new Error((j.error||{}).message||'تعذّر الدخول للسحابة'); _shAuth={id:j.idToken,refresh:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000}; return _shAuth.id; }
async function shReq(method,path,body,q){ const c=shc(); if(!c.pid||!c.key) throw new Error('أدخل Project ID و API Key أولاً'); const t=await shTok();
  const r=await fetch('https://firestore.googleapis.com/v1/projects/'+c.pid+'/databases/(default)/documents'+path+(q?'?'+q:''),{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:body?JSON.stringify(body):undefined});
  if(!r.ok){ const tx=await r.text().catch(()=>''); throw new Error(r.status===403?'لا صلاحية — راجع قواعد Firestore':(tx.slice(0,150)||'HTTP '+r.status)); } return r.json(); }
async function shList(col){ let out=[],tok=''; for(let i=0;i<40;i++){ const j=await shReq('GET','/'+col,null,'pageSize=300'+(tok?'&pageToken='+encodeURIComponent(tok):'')); (j.documents||[]).forEach(d=>{ const o=zdoc(d); o.id=d.name.split('/').pop(); out.push(o); }); tok=j.nextPageToken; if(!tok) break; } return out; }
async function shPushCatalog(){ const c=shc(); const ws=db.items.filter(i=>!i.off).map(it=>{ const nm=it.names||{}; return {update:{name:'projects/'+c.pid+'/databases/(default)/documents/catalog/'+it.id,fields:zfields({id:it.id,name:it.name||'',alt:[nm.nl,nm.en,nm.ar].filter(Boolean).join(' '),bc:it.barcode||'',bcs:(it.barcodes||[]).slice(0,10),price:+(curPrice(it)||0),no:it.itemNo||''})}}; });
  for(let i=0;i<ws.length;i+=400) await shReq('POST',':commit',{writes:ws.slice(i,i+400)}); return ws.length; }
async function shTaskSet(id,patch){ const f=zfields(patch); await shReq('PATCH','/tasks/'+id,{fields:f},Object.keys(patch).map(k=>'updateMask.fieldPaths='+k).join('&')); }
let _shT=[],_shTab='print';
const shWh=()=>(typeof cu!=='undefined'&&cu&&cu.wh)||mainWh();
async function shApplyCount(t){ const it=itemById(t.item); if(!it||t.qty==null||isNaN(+t.qty)) return false; const wh=shWh(); const old=stockIn(it,wh); adj(it,wh,r3(+t.qty-old)); it.zd=1; it.zdt=Date.now(); (db.invLog=db.invLog||[]).push({id:uid(),time:nowStr(),item:it.id,wh,old,qty:+t.qty,aisle:t.aisle||'',shelf:t.shelf||'',who:t.who||''}); save(); await shTaskSet(t.id,{status:'done'}); t.status='done'; return true; }
async function shelfDlg(){
  const c=shc();
  modal('📱 تطبيق الرفوف (العمال)',`<div id="sh_in"></div>`,[{t:'إغلاق'}]);
  const draw=()=>{ const L={print:'🖨 للطباعة',review:'📝 للمراجعة',count:'📦 الجرد'}; const arr=_shT.filter(t=>t.type===_shTab&&t.status!=='done').sort((a,b)=>(a.aisle||'').localeCompare(b.aisle||'',undefined,{numeric:true})||(a.shelf||'').localeCompare(b.shelf||'',undefined,{numeric:true}));
    const cnt=k=>_shT.filter(t=>t.type===k&&t.status!=='done').length;
    document.getElementById('sh_in').innerHTML=`<details ${c.pid?'':'open'} style="margin-bottom:8px"><summary>إعدادات السحابة</summary><div class="grid2"><div><label>Firebase Project ID</label><input id="sh_pid" dir="ltr" value="${esc(c.pid||'')}"></div><div><label>Web API Key</label><input id="sh_key" dir="ltr" value="${esc(c.key||'')}"></div></div><button id="sh_sv">حفظ</button></details>
    <div class="bar"><button id="sh_push">⬆ إرسال المواد للتطبيق</button><button id="sh_pull">🔄 تحديث القوائم</button>${_shTab==='print'&&arr.some(t=>t.item)?'<button id="sh_pall">🖨 طباعة كل القائمة ('+arr.filter(t=>t.item).length+')</button><button id="sh_dall">✔ تم للكل</button>':''}${_shTab==='count'&&arr.some(t=>t.item&&t.qty!=null)?'<button id="sh_capall">📦 تطبيق كل الجرد على المخزون</button>':''}</div>
    <div class="bar">${['print','review','count'].map(k=>`<button class="${_shTab===k?'big':''}" data-t="${k}">${L[k]} (${cnt(k)})</button>`).join('')}</div>
    <div style="max-height:55vh;overflow:auto"><table class="tbl"><thead><tr><th>حارة</th><th>رف</th><th>المادة</th><th>${_shTab==='count'?'الكمية':'سعر الرف / النظام'}</th><th>العامل</th><th></th></tr></thead><tbody>${arr.map(t=>`<tr><td>${esc(t.aisle)}</td><td>${esc(t.shelf)}</td><td>${t.photo?`<img src="${t.photo}" style="height:38px;vertical-align:middle;border-radius:4px;cursor:pointer" data-ph="${t.id}"> `:''}${esc(t.itemName||t.newName||t.aiName||t.barcode||'؟')}${t.note?`<br><small>${esc(t.note)}</small>`:''}</td><td>${_shTab==='count'?esc(t.qty):(t.tagPrice==null?'—':t.tagPrice)+' / '+(t.sysPrice==null?'—':t.sysPrice)}</td><td>${esc(t.who||'')}</td><td style="white-space:nowrap">${_shTab==='print'&&t.item?`<button data-a="pr" data-id="${t.id}">طباعة</button>`:''}${_shTab==='review'?`<button data-a="new" data-id="${t.id}">مادة جديدة</button>`:''}${_shTab==='count'&&t.item&&t.qty!=null?`<button data-a="cap" data-id="${t.id}">تطبيق على المخزون</button>`:''}${t.item?`<button data-a="ed" data-id="${t.id}">تعديل</button>`:''}<button data-a="done" data-id="${t.id}">✔ تم</button></td></tr>`).join('')||'<tr><td colspan=6>لا شيء</td></tr>'}</tbody></table></div>`;
    const q=s=>document.querySelector(s);
    q('#sh_sv').onclick=()=>{ c.pid=q('#sh_pid').value.trim(); c.key=q('#sh_key').value.trim(); _shAuth=null; save(); posToast('تم الحفظ'); };
    q('#sh_push').onclick=async()=>{ try{ q('#sh_push').disabled=true; const n=await shPushCatalog(); posToast('أُرسلت '+n+' مادة للتطبيق'); }catch(e){ alert(e.message); } q('#sh_push').disabled=false; };
    q('#sh_pull').onclick=load;
    if(q('#sh_pall')) q('#sh_pall').onclick=()=>{ const seen=new Set(); const l=arr.filter(t=>t.item&&!seen.has(t.item)&&seen.add(t.item)).map(t=>itemById(t.item)).filter(Boolean); if(!l.length) return alert('لا توجد مواد معروفة بالقائمة'); itemPrintDlg(l); setTimeout(()=>{ const a=document.getElementById('pr_all'); if(a) a.checked=true; },80); };
    if(q('#sh_dall')) q('#sh_dall').onclick=async()=>{ if(!confirm('تعليم كل بنود الطباعة "تم"؟')) return; try{ for(const t of arr){ await shTaskSet(t.id,{status:'done'}); t.status='done'; } }catch(e){ alert(e.message); } draw(); };
    if(q('#sh_capall')) q('#sh_capall').onclick=async()=>{ const l=arr.filter(t=>t.item&&t.qty!=null&&itemById(t.item)); if(!l.length) return; if(!confirm('سيتم ضبط مخزون '+l.length+' مادة حسب الجرد (المستودع: '+whName(shWh())+'). متابعة؟')) return; let n=0; try{ for(const t of l){ if(await shApplyCount(t)) n++; } }catch(e){ alert(e.message); } posToast('تم تطبيق الجرد على '+n+' مادة'); draw(); };
    document.querySelectorAll('#sh_in [data-t]').forEach(b=>b.onclick=()=>{ _shTab=b.dataset.t; draw(); });
    document.querySelectorAll('#sh_in [data-ph]').forEach(im=>im.onclick=()=>{ const w=window.open(); w.document.write('<img src="'+im.src+'" style="max-width:100%">'); });
    document.querySelectorAll('#sh_in [data-a]').forEach(b=>b.onclick=async()=>{ const t=_shT.find(x=>x.id===b.dataset.id); if(!t) return; const a=b.dataset.a;
      if(a==='done'){ try{ await shTaskSet(t.id,{status:'done'}); t.status='done'; draw(); }catch(e){ alert(e.message); } }
      else if(a==='cap'){ if(await shApplyCount(t)){ posToast('تم ضبط المخزون'); } draw(); }
      else if(a==='pr'){ const it=itemById(t.item); if(it) itemPrintDlg([it]); }
      else if(a==='ed'){ if(itemById(t.item)) itemForm(t.item); }
      else if(a==='new'){ itemForm(null,t.barcode||''); setTimeout(()=>{ const n=document.getElementById('f_nm'); if(n&&!n.value) n.value=t.newName||t.aiName||''; },60); } }); };
  const load=async()=>{ try{ _shT=await shList('tasks'); }catch(e){ document.getElementById('sh_in').insertAdjacentHTML('afterbegin','<div style="color:#b00">'+esc(e.message)+'</div>'); } draw(); };
  draw(); if(c.pid&&c.key) load(); }
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); const b=[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b||document.getElementById('sh_btn')) return;
  const a=document.createElement('button'); a.id='sh_btn'; a.textContent='📱 تطبيق الرفوف'; a.onclick=shelfDlg; b.parentElement.appendChild(a); }; })();

/* ===== أزرار تصغير + خروج في كل الواجهات (تسجيل الدخول، التسجيل، اللغة…) ===== */
function appMin(){ try{ if(window.api&&api.minimizeApp) api.minimizeApp(); else if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} }
function appExitAny(){ try{ if(typeof cu!=='undefined'&&cu&&typeof db!=='undefined') return appExit(); }catch(e){} if(confirm('هل تريد إغلاق البرنامج؟')) _quitNow(); }
(function(){
  const bx=document.createElement('div'); bx.id='wctl'; bx.style.cssText='position:fixed;top:8px;left:8px;z-index:9999;display:none;gap:6px;direction:ltr';
  const mk=(t,tt,fn,bg)=>{ const b=document.createElement('button'); b.textContent=t; b.title=tt; b.className='noi18n'; b.style.cssText='width:44px;height:36px;border:0;border-radius:8px;font-size:18px;font-weight:700;color:#fff;cursor:pointer;background:'+bg; b.onclick=fn; return b; };
  bx.appendChild(mk('—','تصغير',appMin,'#41618f')); bx.appendChild(mk('✕','إغلاق البرنامج',appExitAny,'#c0392b'));
  const add=()=>document.body&&document.body.appendChild(bx);
  const upd=()=>{ const top=document.getElementById('top')||document.body; let hasBar=false; try{ hasBar=!!(typeof cu!=='undefined'&&cu&&typeof session!=='undefined'&&session); }catch(e){} bx.style.display=hasBar?'none':'flex'; if(hasBar&&top&&!document.getElementById('top_min')){ const ex=[...document.querySelectorAll('button')].find(b=>/إغلاق البرنامج/.test(b.textContent)); if(ex){ const m=document.createElement('button'); m.id='top_min'; m.textContent='— تصغير'; m.onclick=appMin; ex.parentElement.insertBefore(m,ex); } } };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
  new MutationObserver(()=>{ if(!bx.isConnected) add(); upd(); }).observe(document.documentElement,{childList:true,subtree:true}); setInterval(upd,800);
})();

/* ===== إشعار فوري عند وصول شيء من تطبيق الرفوف ===== */
let _shSeen=null,_shNew=0;
async function shPoll(){ const c=shc(); if(!c.pid||!c.key||document.hidden&&0) return; try{ const l=(await shList('tasks')).filter(t=>t.status!=='done'&&t.type!=='qc'); const ids=new Set(l.map(t=>t.id));
  if(_shSeen===null){ _shSeen=ids; } else { const fresh=l.filter(t=>!_shSeen.has(t.id)); if(fresh.length){ const T={print:'للطباعة',review:'للمراجعة',count:'جرد'}; const f=fresh[0]; const msg='📱 '+(f.who||'عامل')+': '+(f.itemName||f.newName||f.aiName||f.barcode||'مادة')+' ('+(T[f.type]||'')+')'+(fresh.length>1?' +'+(fresh.length-1):'');
      _shNew+=fresh.length; posToast(msg); try{ if(window.Notification){ if(Notification.permission==='granted') new Notification('تطبيق الرفوف',{body:msg}); else if(Notification.permission==='default') Notification.requestPermission(); } }catch(e){} try{ const A=new (window.AudioContext||window.webkitAudioContext)(),o=A.createOscillator(),g=A.createGain(); o.connect(g); g.connect(A.destination); o.frequency.value=880; g.gain.value=.08; o.start(); setTimeout(()=>{ o.stop(); A.close(); },250); }catch(e){} shBadge(); }
    _shSeen=ids; } }catch(e){} }
function shBadge(){ const b=document.getElementById('sh_btn'); if(b) b.textContent='📱 تطبيق الرفوف'+(_shNew?' 🔴'+_shNew:''); }
setInterval(shPoll,30000); setTimeout(shPoll,5000);
(function(){ const o=shelfDlg; shelfDlg=function(){ _shNew=0; shBadge(); return o.apply(this,arguments); }; const ov=vItems; vItems=function(){ ov.apply(this,arguments); shBadge(); }; })();

/* ===== موافقة الموظف على تخفيض السعر التلقائي + سجل الأسعار (تقرير المدير وتاريخ الصنف) ===== */
const plog=()=>(db.priceLog=db.priceLog||[]);
function plAdd(it,o){ plog().push({id:uid(),time:nowStr(),ts:Date.now(),item:it.id,name:it.name||'',by:(typeof cu!=='undefined'&&cu&&cu.name)||'',oldP:o.oldP,newP:o.newP,oldC:o.oldC,newC:o.newC,src:o.src||'',sup:o.sup||'',auto:!!o.auto,kept:!!o.kept,prop:o.prop}); }
const plSup=id=>{ const s=(db.suppliers||[]).find(x=>x.id===id); return s?s.name:''; };
function plOv(html,closable,w){ let o=document.getElementById('plov'); if(!o){ o=document.createElement('div'); o.id='plov'; o.style.cssText='position:fixed;inset:0;z-index:96;background:rgba(10,20,40,.55);display:flex;align-items:center;justify-content:center;direction:rtl'; document.body.appendChild(o); }
  o.innerHTML=`<div style="background:#fff;border-radius:14px;padding:14px;width:${w||820}px;max-width:95vw;max-height:92vh;overflow:auto;box-shadow:0 10px 40px #0006">${html}${closable?'<div class="bar" style="margin-top:10px"><button type="button" onclick="plClose()">إغلاق</button></div>':''}</div>`; return o; }
function plClose(){ const o=document.getElementById('plov'); if(o) o.remove(); }
function plApply(it,newP,o){ const oldP=it.price; it.price=r2(newP); it.zd=1; it.zdt=Date.now(); plAdd(it,{oldP,newP:it.price,oldC:o.oldC,newC:it.cost,src:o.src,sup:o.sup,auto:o.auto,prop:o.prop}); }
/* خطوة لمادة واحدة: السعر القديم / الجديد / يدوي */
function plStep(P,i,fin){ if(i>=P.length){ plClose(); save(); if(fin) fin(); return; } const p=P[i], it=p.it;
  plOv(`<h3 style="margin:0 0 6px">⚠ سعر أقل من الحالي (${i+1} / ${P.length})</h3><div style="font-size:20px;font-weight:700;margin-bottom:6px">${esc(it.name)}</div>
   <div class="muted" style="margin-bottom:10px">التكلفة الجديدة ${fmt(p.cost)}${cur()} — حسب نسبة الربح التلقائية يصبح السعر أقل من السعر الحالي.</div>
   <div class="bar"><button type="button" id="pl_old" style="flex:1;font-size:20px;padding:16px">إبقاء القديم<br><b>${fmt(p.old)}${cur()}</b></button><button type="button" id="pl_new" class="big" style="flex:1;font-size:20px;padding:16px">السعر الجديد<br><b>${fmt(p.newP)}${cur()}</b></button></div>
   <div class="bar" style="margin-top:10px"><label class="f grow"><span>أو اكتب سعراً يدوياً</span><input id="pl_man" inputmode="decimal" style="font-size:18px"></label><button type="button" id="pl_mb">تطبيق</button></div>
   <div class="bar" style="margin-top:6px"><button type="button" id="pl_all">⏭ تجاهل الباقي (إبقاء القديم)</button></div>`,false,520);
  const dec=(price,kept)=>{ p.done=true; if(kept){ plAdd(it,{oldP:p.old,newP:p.old,oldC:p.oldC,newC:it.cost,src:p.src,sup:p.sup,kept:true,prop:p.newP}); } else if(Math.abs(price-it.price)>0.004||true){ if(p.onChoose) p.onChoose(price); else plApply(it,price,{oldC:p.oldC,src:p.src,sup:p.sup,auto:price===p.newP,prop:p.newP}); } plStep(P,i+1,fin); };
  document.getElementById('pl_old').onclick=()=>{ if(p.onChoose) p.onChoose(p.old,true); else dec(p.old,true); if(p.onChoose) plStep(P,i+1,fin); };
  document.getElementById('pl_new').onclick=()=>dec(p.newP,false);
  document.getElementById('pl_mb').onclick=()=>{ const v=num(document.getElementById('pl_man').value.replace(',','.')); if(!(v>0)) return alert('اكتب سعراً صحيحاً'); dec(v,false); };
  document.getElementById('pl_all').onclick=()=>{ for(let k=i;k<P.length;k++){ if(P[k].onChoose) P[k].onChoose(P[k].old,true); else plAdd(P[k].it,{oldP:P[k].old,newP:P[k].old,oldC:P[k].oldC,newC:P[k].it.cost,src:P[k].src,sup:P[k].sup,kept:true,prop:P[k].newP}); } plClose(); save(); if(fin) fin(); }; }
/* جدول الفاتورة */
function plTable(P,title,fin){
  plOv(`<h3 style="margin:0 0 6px">⚠ هناك أصناف جديدة بسعر أقل — ${esc(title||'')}</h3><div class="muted" style="margin-bottom:8px">لن يتغير أي سعر قبل موافقتك.</div>
   <div style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th>المادة</th><th>التكلفة</th><th>السعر الحالي</th><th>السعر الجديد</th><th>الفرق</th></tr></thead><tbody>${P.map(p=>`<tr><td>${esc(p.it.name)}</td><td>${fmt(p.cost)}</td><td><b>${fmt(p.old)}</b></td><td style="color:#c0392b"><b>${fmt(p.newP)}</b></td><td>${fmt(r2(p.newP-p.old))}</td></tr>`).join('')}</tbody></table></div>
   <div class="bar" style="margin-top:10px"><button type="button" class="big" id="pt_all">✔ عدّل الكل للأسعار الجديدة</button><button type="button" id="pt_one">مادة مادة…</button><button type="button" id="pt_none">✖ تجاهل الكل (إبقاء القديمة)</button></div>`,false,820);
  document.getElementById('pt_all').onclick=()=>{ P.forEach(p=>plApply(p.it,p.newP,{oldC:p.oldC,src:p.src,sup:p.sup,auto:true,prop:p.newP})); plClose(); save(); if(fin) fin(); };
  document.getElementById('pt_none').onclick=()=>{ P.forEach(p=>plAdd(p.it,{oldP:p.old,newP:p.old,oldC:p.oldC,newC:p.it.cost,src:p.src,sup:p.sup,kept:true,prop:p.newP})); plClose(); save(); if(fin) fin(); };
  document.getElementById('pt_one').onclick=()=>plStep(P,0,fin); }
/* فاتورة الشراء: ارفع تلقائياً / اطلب موافقة عند الخفض */
(function(){ const o=purchStockIn; purchStockIn=function(p){ const oldC=new Map(p.lines.map(l=>{ const it=itemById(l.itemId); return [l.itemId,it?num(it.cost):0]; })); o.apply(this,arguments);
  const P=[],src='فاتورة شراء #'+p.no,sup=plSup(p.supplierId);
  p.lines.forEach(l=>{ const it=itemById(l.itemId); if(!it) return; it.lastSup=p.supplierId||it.lastSup; const g=it.pg&&pgById(it.pg); const oc=oldC.get(l.itemId); const old=num(it.price);
    if(!g||!(num(l.cost)>0)){ if(oc!==num(l.cost)) plAdd(it,{oldP:old,newP:old,oldC:oc,newC:num(l.cost),src,sup}); return; }
    const np=pgPrice(l.cost,g);
    if(!(np>0)||Math.abs(np-old)<0.005){ if(oc!==num(l.cost)) plAdd(it,{oldP:old,newP:old,oldC:oc,newC:num(l.cost),src,sup}); }
    else if(np>old) plApply(it,np,{oldC:oc,src,sup,auto:true,prop:np});
    else P.push({it,old,newP:np,cost:num(l.cost),oldC:oc,src,sup}); });
  if(P.length) setTimeout(()=>plTable(P,'فاتورة شراء #'+p.no),150); }; })();
/* نموذج المادة: عدم خفض السعر قبل الموافقة */
(function(){ const o=pgApply; pgApply=function(){ o.apply(this,arguments); const f=document.getElementById('f_pr'); if(!f||!window._plOld) return; const g=pgById((document.getElementById('f_pg')||{}).value); const np=num(f.value), old=window._plOld.price;
  let h=document.getElementById('pg_hint'); if(!h){ h=document.createElement('div'); h.id='pg_hint'; h.style.cssText='color:#c0392b;font-size:12px'; f.parentElement.appendChild(h); }
  if(g&&old>0&&np>0&&np<old-0.004){ window._plProp=np; f.value=old; h.textContent='السعر التلقائي الجديد '+fmt(np)+' أقل من الحالي '+fmt(old)+' — سيُطلب تأكيدك عند الحفظ'; if(typeof itemFormCalc==='function') itemFormCalc(); } else { window._plProp=null; h.textContent=''; } }; })();
(function(){ const o8=itemForm; itemForm=function(id,pb,after){ window._plOld=null; window._plProp=null; window._plKept=null; const it=id?itemById(id):null; if(it) window._plOld={price:num(it.price),cost:num(it.cost)}; o8(id,pb,after); if(!it) return;
  if(pgCanEdit()){ const mb=document.getElementById('mbody'); if(mb){ const b=document.createElement('button'); b.type='button'; b.textContent='📜 سجل الأسعار وتفاصيل الصنف'; b.style.margin='0 0 6px'; b.onclick=()=>plItemDlg(id); mb.insertBefore(b,mb.firstChild); } }
  const sv=document.querySelector('#mfoot button.big'); if(!sv) return; const f=sv.onclick;
  sv.onclick=function(ev){ const self=this, el=document.getElementById('f_pr'); const cur0=el?num(el.value):0; const pr=window._plProp;
    const go=()=>{ const O=window._plOld; const r=f.call(self,ev); const n=itemById(id); if(window._plKept&&n){ plAdd(n,{oldP:O.price,newP:O.price,oldC:O.cost,newC:num(n.cost),src:'تعديل مادة',sup:plSup(n.lastSup),kept:true,prop:window._plKept}); window._plKept=null; } if(n&&O&&(Math.abs(num(n.price)-O.price)>0.004||Math.abs(num(n.cost)-O.cost)>0.004)){ plAdd(n,{oldP:O.price,newP:num(n.price),oldC:O.cost,newC:num(n.cost),src:'تعديل مادة',sup:plSup(n.lastSup),auto:!!pr&&Math.abs(num(n.price)-pr)<0.005,prop:pr}); save(); } return r; };
    if(pr&&Math.abs(cur0-window._plOld.price)<0.005){ const O=window._plOld; plStep([{it,old:O.price,newP:pr,cost:num(document.getElementById('f_co').value),oldC:O.cost,src:'تعديل مادة',sup:plSup(it.lastSup),onChoose:(v,kept)=>{ el.value=v; window._plProp=kept?null:pr; if(typeof itemFormCalc==='function') itemFormCalc(); if(kept) window._plKept=pr; }}],0,()=>{ plClose(); go(); }); return false; }
    return go(); }; }; })();
/* سجل صنف + تقرير المدير */
function plRows(L,withName){ return L.slice().sort((a,b)=>b.ts-a.ts).map(r=>`<tr><td>${esc(r.time)}</td>${withName?`<td>${esc(r.name)}</td>`:''}<td>${r.oldP==null?'—':fmt(r.oldP)}</td><td style="${r.kept?'':'font-weight:700'}">${r.kept?'<s>'+fmt(r.prop)+'</s> (رُفض)':fmt(r.newP)}</td><td>${r.oldC==null?'—':fmt(r.oldC)} → ${r.newC==null?'—':fmt(r.newC)}</td><td>${esc(r.sup)}</td><td>${esc(r.src)}${r.auto?' · تلقائي':''}</td><td>${esc(r.by)}</td></tr>`).join('')||'<tr><td colspan=8>لا توجد تعديلات مسجّلة</td></tr>'; }
function plItemDlg(id){ const it=itemById(id); if(!it) return; const L=plog().filter(r=>r.item===id); const lp=(db.purchases||[]).filter(p=>p.lines.some(l=>l.itemId===id)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  const lastLine=lp&&lp.lines.find(l=>l.itemId===id);
  plOv(`<h3 style="margin:0 0 8px">📜 ${esc(it.name)}</h3><div class="box" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:14px"><div>رقم الصنف: <b>${esc(it.itemNo||'')}</b></div><div>الباركود: <b>${esc(it.barcode||'')}</b></div><div>التصنيف: <b>${esc(catPath(it.cat||it.category||''))}</b></div><div>سعر البيع: <b>${fmt(it.price)}</b></div><div>التكلفة الحالية: <b>${fmt(it.cost)}</b></div><div>المخزون: <b>${esc(it.stock)}</b></div><div>آخر سعر شراء: <b>${lastLine?fmt(lastLine.cost):fmt(it.cost)}</b></div><div>آخر مورّد: <b>${esc(lp?plSup(lp.supplierId):plSup(it.lastSup))||'—'}</b></div><div>تاريخ آخر شراء: <b>${esc(lp?lp.date:(it.lastPurchase||''))||'—'}</b></div></div>
   <h4 style="margin:10px 0 4px">تاريخ التعديلات</h4><div style="max-height:45vh;overflow:auto"><table class="tbl"><thead><tr><th>التاريخ</th><th>السعر القديم</th><th>السعر الجديد</th><th>التكلفة</th><th>المورّد</th><th>المصدر</th><th>بواسطة</th></tr></thead><tbody>${plRows(L,false)}</tbody></table></div>`,true,900); }
function plReport(){ if(!pgCanEdit()) return alert('للمدير فقط');
  const draw=()=>{ const q=(document.getElementById('plq')||{value:''}).value.trim().toLowerCase(), d1=(document.getElementById('pld')||{value:''}).value, only=(document.getElementById('plo')||{checked:false}).checked;
    let L=plog().filter(r=>(!q||(r.name||'').toLowerCase().includes(q))&&(!d1||new Date(r.ts)>=new Date(d1))&&(!only||r.newP!==r.oldP||r.kept)); 
    plOv(`<h3 style="margin:0 0 8px">📊 تقرير تعديل الأسعار (${L.length})</h3><div class="bar"><input id="plq" placeholder="بحث باسم المادة" value="${esc(q)}" class="grow"><label class="f"><span>من تاريخ</span><input type="date" id="pld" value="${esc(d1)}"></label><label><input type="checkbox" id="plo" ${only?'checked':''}> تغيّر السعر فقط</label></div>
     <div style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>التاريخ</th><th>المادة</th><th>السعر القديم</th><th>السعر الجديد</th><th>التكلفة</th><th>المورّد</th><th>المصدر</th><th>بواسطة</th></tr></thead><tbody>${plRows(L.slice(-800),true)}</tbody></table></div>`,true,1100);
    ['plq','pld','plo'].forEach(i=>{ const e=document.getElementById(i); e.oninput=e.onchange=()=>{ const pos=e.selectionStart; draw(); const n=document.getElementById(i); n.focus&&n.focus(); try{ n.setSelectionRange(pos,pos); }catch(x){} }; }); };
  draw(); }
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); if(!pgCanEdit()) return; const b=document.getElementById('sh_btn')||[...document.querySelectorAll('#main .bar button')].find(x=>/مادة جديدة/.test(x.textContent)); if(!b||document.getElementById('pl_btn')) return; const a=document.createElement('button'); a.id='pl_btn'; a.textContent='📊 تقرير تعديل الأسعار'; a.onclick=plReport; b.parentElement.appendChild(a); }; })();
(function(){ const o=findDlg; findDlg=function(q0,keep){ o(q0,keep); const e=document.getElementById('f_ed'); if(!e||!pgCanEdit()||document.getElementById('f_hist')) return; const b=document.createElement('button'); b.id='f_hist'; b.textContent='📜 سجل الأسعار'; b.onclick=()=>{ const it=window._res&&window._res[_fSel]; if(it) plItemDlg((it.it||it).id); }; e.parentElement.insertBefore(b,e.nextSibling); }; })();

/* ===== رقابة التسعير: مواد مشابهة بأسعار مختلفة → توحيد الأسعار ===== */
const _simWt=it=>{ try{ return _nz(wtTxt(it,'en')).replace(/\s/g,''); }catch(e){ return ''; } };
function _simTok(it){ const L=[it.name,(it.names||{}).nl,(it.names||{}).en,(it.names||{}).ar,(it.names||{}).de,(it.names||{}).tr].filter(Boolean); const sets=[];
  L.forEach(n=>{ const t=new Set(_nz(n).split(' ').filter(x=>x.length>1&&!/^\d+([.,]\d+)?(l|ml|kg|g|gr|cl|st|x|lt|ltr|لتر|كغ|غ|غرام|مل)?$/.test(x)&&!/^(l|ml|kg|g|gr|cl|st|lt|ltr|لتر|كغ|غ|غرام|مل)$/.test(x))); if(t.size) sets.push(t); }); return sets; }
function simFind(it){ if(!it) return []; const A=_simTok(it); if(!A.length) return []; const wa=_simWt(it); const out=[];
  db.items.forEach(o=>{ if(o.id===it.id||o.off) return; const wb=_simWt(o); if(wa&&wb&&wa!==wb) return; const B=_simTok(o); let best=0;
    A.forEach(a=>B.forEach(b=>{ let inter=0; a.forEach(t=>{ if(b.has(t)) inter++; }); const un=a.size+b.size-inter; const j=un?inter/un:0; if(inter>=2&&j>best) best=j; }));
    if(best>=0.5&&_nz(o.name)!==_nz(it.name)) out.push({it:o,s:best}); });
  return out.sort((x,y)=>y.s-x.s).map(x=>x.it).slice(0,25); }
let _simDone=new Set();
function simDlg(it,sims,fin){ const grp=[it,...sims]; const prices=[...new Map(grp.map(i=>[r2(num(i.price)),0])).keys()].sort((a,b)=>a-b); const cnt=p=>grp.filter(i=>r2(num(i.price))===p).length;
  plOv(`<h3 style="margin:0 0 6px">⚠ مواد مشابهة بأسعار مختلفة</h3><div class="muted" style="margin-bottom:8px">المادة <b>${esc(it.name)}</b> (${fmt(it.price)}${cur()}) لها مواد مشابهة قديمة. اختر السعر الموحّد وحدد المواد.</div>
   <div style="max-height:36vh;overflow:auto"><table class="tbl"><thead><tr><th></th><th>المادة</th><th>الوزن</th><th>السعر</th></tr></thead><tbody>${grp.map((i,k)=>`<tr style="${k===0?'background:#fff6d6':''}"><td><input type="checkbox" class="sm_c" data-id="${i.id}" checked></td><td>${esc(i.name)}${k===0?' <b>(الجديدة)</b>':''}</td><td>${esc(_simWt(i)?wtTxt(i,'en'):'')}</td><td${r2(num(i.price))!==r2(num(it.price))?' style="color:#c0392b"':''}><b>${fmt(i.price)}</b></td></tr>`).join('')}</tbody></table></div>
   <div class="bar" style="margin-top:8px">${prices.map((p,k)=>`<label style="border:1px solid #9bb;border-radius:8px;padding:6px 10px"><input type="radio" name="sm_p" value="${p}" ${p===r2(num(it.price))?'checked':''}> ${fmt(p)}${cur()} <small>(${cnt(p)} مادة)</small></label>`).join('')}<label style="border:1px solid #9bb;border-radius:8px;padding:6px 10px"><input type="radio" name="sm_p" value="man"> يدوي <input id="sm_man" inputmode="decimal" style="width:80px"></label></div>
   <div class="bar" style="margin-top:10px"><button type="button" class="big" id="sm_go">وحّد الأسعار</button><button type="button" id="sm_no">تجاهل</button></div>`,false,760);
  document.getElementById('sm_no').onclick=()=>{ plClose(); if(fin) fin(); };
  document.getElementById('sm_go').onclick=()=>{ const r=document.querySelector('input[name=sm_p]:checked'); let v=r?(r.value==='man'?num((document.getElementById('sm_man').value||'').replace(',','.')):num(r.value)):0; if(!(v>0)) return alert('اختر أو اكتب سعراً صحيحاً');
    let n=0; document.querySelectorAll('.sm_c:checked').forEach(c=>{ const i=itemById(c.dataset.id); if(!i||Math.abs(num(i.price)-v)<0.004) return; plApply(i,v,{oldC:num(i.cost),src:'توحيد أسعار مواد مشابهة (مع '+it.name+')',sup:plSup(i.lastSup),auto:false,prop:v}); n++; });
    save(); plClose(); posToast('تم توحيد السعر '+fmt(v)+' لـ '+n+' مادة'); if(typeof view!=='undefined'&&view==='items'&&typeof vItems==='function') vItems(); if(fin) fin(); }; }
function simCheck(it,force,fin){ if(!it||_simDone.has(it.id)&&!force){ if(fin) fin(); return; } const s=simFind(it); const diff=s.filter(o=>Math.abs(num(o.price)-num(it.price))>0.004);
  if(!(force?s.length:diff.length)){ if(force) alert('لا توجد مواد مشابهة'); if(fin) fin(); return; } _simDone.add(it.id); s.forEach(o=>_simDone.add(o.id)); simDlg(it,s,fin); }
function simMany(list){ const q=[...new Set(list.filter(Boolean))]; const next=()=>{ const it=q.shift(); if(!it) return; simCheck(it,false,next); }; next(); }
/* من فاتورة الشراء بعد الموافقة على الأسعار */
(function(){ const o=plApply; plApply=function(it){ (window._plChg=window._plChg||[]).push(it); return o.apply(this,arguments); };
  const p0=purchStockIn; purchStockIn=function(p){ window._plChg=[]; _simDone=new Set(); const r=p0.apply(this,arguments); const chg=window._plChg.slice(); setTimeout(()=>{ if(document.getElementById('plov')){ const iv=setInterval(()=>{ if(!document.getElementById('plov')){ clearInterval(iv); simMany([...chg,...window._plChg]); } },400); } else simMany(chg); },300); return r; }; })();
/* من نموذج المادة: بعد حفظ مادة جديدة أو تغيّر سعرها */
(function(){ const o9=itemForm; itemForm=function(id,pb,after){ const before=db.items.length, it0=id?itemById(id):null, p0=it0?num(it0.price):null; o9(id,pb,after);
  if(!(cu&&cu.noSim)){ const mb=document.getElementById('mbody'); if(mb&&!document.getElementById('sm_btn')){ const b=document.createElement('button'); b.type='button'; b.id='sm_btn'; b.textContent='🔎 مواد مشابهة'; b.style.margin='0 0 6px 6px'; b.onclick=()=>{ const cur0=id?itemById(id):null; if(cur0) simCheck(cur0,true); else alert('احفظ المادة أولاً'); }; mb.insertBefore(b,mb.firstChild); } }
  const sv=document.querySelector('#mfoot button.big'); if(!sv) return; const f=sv.onclick;
  sv.onclick=function(ev){ const r=f.call(this,ev); let tries=0; const iv=setInterval(()=>{ tries++; if(document.getElementById('f_nm')&&tries<40) return; clearInterval(iv); if(tries>=40) return; const saved=id?itemById(id):(db.items.length>before?db.items[db.items.length-1]:null); if(saved&&(!id||Math.abs(num(saved.price)-p0)>0.004)){ _simDone.delete(saved.id); simCheck(saved); } },400); return r; }; }; })();

/* ===== جداول التسعير (تشييك أسعار سريع من الجوال) + أرشيف المطبوع ===== */
let _qcS=[],_qcT=[],_qcTab='';
const _qcV={mismatch:'غير مطابق',notfound:'غير موجود بالنظام',noprice:'بدون سعر'};
async function qcDlg(cached){ const c=shc(); if(!c.pid||!c.key) return alert('أدخل إعدادات السحابة من زر «تطبيق الرفوف» أولاً');
  if(!cached){ plOv('<div style="padding:30px;text-align:center">⏳ جاري التحميل…</div>',true,500); try{ _qcS=(await shList('sheets')).sort((a,b)=>(b.at||0)-(a.at||0)); _qcT=(await shList('tasks')).filter(t=>t.type==='qc'); }catch(e){ plOv('<div style="color:#b00">'+esc(e.message)+'</div>',true,500); return; } }
  const nw=sid=>_qcT.filter(t=>t.sheet===sid&&t.status!=='printed'); if(!_qcTab||(_qcTab!=='arch'&&!_qcS.some(s=>s.id===_qcTab))) _qcTab=_qcS.length?_qcS[0].id:'arch';
  const tabs=_qcS.map(s=>`<button class="${_qcTab===s.id?'big':''}" data-tab="${s.id}">${esc(s.name)} (${nw(s.id).length})</button>`).join('')+`<button class="${_qcTab==='arch'?'big':''}" data-tab="arch">🗄 مواد تم طبعها (${_qcT.filter(t=>t.status==='printed').length})</button>`;
  let body='';
  if(_qcTab==='arch'){ const P=_qcT.filter(t=>t.status==='printed').sort((a,b)=>(b.printedAt||0)-(a.printedAt||0)); const G=new Map(); P.forEach(t=>{ const k=t.printedAt||0; if(!G.has(k)) G.set(k,[]); G.get(k).push(t); });
    body=`<div class="bar"><button id="qc_re">🖨 إعادة طباعة المحدد</button><button id="qc_sel">☑ تحديد الكل</button></div><div style="max-height:56vh;overflow:auto">`+([...G.entries()].map(([k,l])=>`<div style="background:#e8eefb;padding:5px 8px;margin-top:6px;border-radius:6px"><b>🕒 ${new Date(k).toLocaleString('ar')}</b> — ${l.length} مادة</div><table class="tbl"><tbody>${l.map(t=>`<tr><td><input type="checkbox" class="qc_c" data-id="${t.id}"></td><td>${esc(t.itemName||t.barcode)}</td><td>${esc((_qcS.find(s=>s.id===t.sheet)||{}).name||t.sheetName||'')}</td><td>${t.sysPrice==null?'—':fmt(t.sysPrice)}</td><td>طُبعت ${t.printN||1} مرة</td></tr>`).join('')}</tbody></table>`).join('')||'<div class="muted" style="padding:14px">لا يوجد مطبوعات بعد</div>')+'</div>'; }
  else { const sh=_qcS.find(s=>s.id===_qcTab), E=nw(_qcTab).sort((a,b)=>(a.at||0)-(b.at||0));
    body=`<div class="muted" style="margin:4px 0">${sh?esc(sh.note||''):''} ${sh&&sh.aisle?'• حارة '+esc(sh.aisle):''} ${sh&&sh.shelf?'• رف '+esc(sh.shelf):''} • ${sh?esc(sh.who||''):''}</div>
     <div class="bar"><button id="qc_sel">☑ تحديد الكل</button><button id="qc_ps" class="big">🖨 طباعة المحدد</button><button id="qc_pa">🖨 طباعة الكل (${E.filter(t=>t.item).length})</button><button id="qc_rf">🔄 تحديث</button></div>
     <div style="max-height:54vh;overflow:auto"><table class="tbl"><thead><tr><th></th><th></th><th>المادة</th><th>الباركود</th><th>سعر الرف</th><th>سعر النظام</th><th>الحالة</th><th>موقع</th><th></th></tr></thead><tbody>${E.map(t=>`<tr><td><input type="checkbox" class="qc_c" data-id="${t.id}"></td><td>${t.photo?`<img src="${t.photo}" style="height:36px;border-radius:4px;cursor:pointer" data-ph="1">`:''}</td><td>${esc(t.itemName||'؟')}</td><td dir="ltr">${esc(t.barcode||'')}</td><td>${t.tagPrice==null?'—':fmt(t.tagPrice)}</td><td>${t.sysPrice==null?'—':fmt(t.sysPrice)}</td><td style="color:#c0392b">${_qcV[t.verdict]||''}</td><td>${esc(t.aisle||'')}/${esc(t.shelf||'')}</td><td style="white-space:nowrap">${t.item?`<button data-ed="${t.item}">تعديل المادة</button>`:`<button data-nw="${t.id}">مادة جديدة</button>`}<button data-del="${t.id}">🗑</button></td></tr>`).join('')||'<tr><td colspan=9>لا توجد مواد بحاجة إلى تسعير في هذا الجدول</td></tr>'}</tbody></table></div>`; }
  plOv(`<h3 style="margin:0 0 6px">📋 جداول التسعير — مواد بحاجة إلى تسعير</h3><div class="bar">${tabs}</div>${body}`,true,1100);
  const q=s=>document.querySelector('#plov '+s), qa=s=>document.querySelectorAll('#plov '+s);
  qa('[data-tab]').forEach(b=>b.onclick=()=>{ _qcTab=b.dataset.tab; qcDlg(true); });
  if(q('#qc_sel')) q('#qc_sel').onclick=()=>{ const cs=[...qa('.qc_c')]; const on=cs.some(x=>!x.checked); cs.forEach(x=>x.checked=on); };
  const sel=()=>[...qa('.qc_c:checked')].map(x=>x.dataset.id);
  if(q('#qc_ps')) q('#qc_ps').onclick=()=>{ const s=sel(); if(!s.length) return alert('حدد مواد أولاً'); qcPrint(s); };
  if(q('#qc_pa')) q('#qc_pa').onclick=()=>qcPrint(nw(_qcTab).map(t=>t.id));
  if(q('#qc_re')) q('#qc_re').onclick=()=>{ const s=sel(); if(!s.length) return alert('حدد مواد أولاً'); qcPrint(s); };
  if(q('#qc_rf')) q('#qc_rf').onclick=()=>qcDlg();
  qa('[data-ph]').forEach(im=>im.onclick=()=>{ const w=window.open(); if(w) w.document.write('<img src="'+im.src+'" style="max-width:100%">'); });
  qa('[data-ed]').forEach(b=>b.onclick=()=>{ plClose(); itemForm(b.dataset.ed); });
  qa('[data-nw]').forEach(b=>b.onclick=()=>{ const t=_qcT.find(x=>x.id===b.dataset.nw); plClose(); itemForm(null,t&&t.barcode||''); setTimeout(()=>{ const n=document.getElementById('f_nm'); if(n&&!n.value&&t) n.value=t.itemName||''; },60); });
  qa('[data-del]').forEach(b=>b.onclick=async()=>{ if(!confirm('حذف هذا البند من الجدول؟')) return; try{ await shReq('DELETE','/tasks/'+b.dataset.del); _qcT=_qcT.filter(x=>x.id!==b.dataset.del); qcDlg(true); }catch(e){ alert(e.message); } }); }
function qcPrint(ids){ const E=ids.map(id=>_qcT.find(t=>t.id===id)).filter(Boolean); const seen=new Set(); const list=E.filter(t=>t.item&&!seen.has(t.item)&&seen.add(t.item)).map(t=>itemById(t.item)).filter(Boolean);
  if(!list.length) return alert('لا توجد مواد معروفة بالنظام للطباعة (أضف المواد الجديدة أولاً)');
  if(list.length<E.length&&!confirm('بعض البنود غير معرّفة بالنظام ولن تُطبع. متابعة؟')) return;
  window._shCtx={ids:E.map(t=>t.id)}; window._shKeep=true; plClose(); itemPrintDlg(list); setTimeout(()=>{ const a=document.getElementById('pr_all'); if(a) a.checked=true; },80); }
(function(){ const od=itemPrintDlg; itemPrintDlg=function(l,q){ if(!window._shKeep) window._shCtx=null; window._shKeep=false; return od.apply(this,arguments); };
  const o=itemPrintRun; itemPrintRun=function(){ const ctx=window._shCtx; let ids=[]; if(ctx){ try{ const ob=window._prRd(); const its=(ob.all?window._pl:[window._pl[window._prSel||0]]).filter(Boolean).map(i=>i.id); ids=ctx.ids.filter(id=>{ const t=_qcT.find(x=>x.id===id); return t&&its.includes(t.item); }); }catch(e){} }
    const r=o.apply(this,arguments);
    if(ids.length){ const now=Date.now(); ids.forEach(id=>{ const t=_qcT.find(x=>x.id===id); const n=(t.printN||0)+1; shTaskSet(id,{status:'printed',printedAt:now,printN:n}).catch(()=>{}); t.status='printed'; t.printedAt=now; t.printN=n; }); window._shCtx=null; setTimeout(()=>{ try{ closeModal(); }catch(e){} _qcTab='arch'; qcDlg(true); },3000); }
    return r; }; })();
(function(){ const ov=vItems; vItems=function(){ ov.apply(this,arguments); const b=document.getElementById('sh_btn'); if(!b||document.getElementById('qc_btn')) return; const a=document.createElement('button'); a.id='qc_btn'; a.textContent='📋 جداول التسعير'; a.onclick=()=>qcDlg(); b.parentElement.appendChild(a); }; })();

/* ===== طباعة بون قديم: بحث بباركود الفاتورة أو من فواتير اليوم ===== */
let _rp={q:'',per:'day',pay:'',sel:null,d:''};
const _rpTime=s=>{ const t=String(s.time||''); const m=t.match(/(\d{1,2}:\d{2})/); return m?m[1]:''; };
function _rpList(){ const q=_rp.q.trim().toLowerCase(); const t=today(); const dt=new Date(t+'T00:00:00'); const ago=n=>fdate(new Date(dt.getTime()-n*864e5));
  let L=db.sales.filter(s=>s.wh===cu.wh||(cu.role==='manager'&&_rp.all));
  if(!q){ if(_rp.per==='day') L=L.filter(s=>s.date===t); else if(_rp.per==='yday') L=L.filter(s=>s.date===ago(1)); else if(_rp.per==='week') L=L.filter(s=>s.date>=ago(6)); else if(_rp.per==='date'&&_rp.d) L=L.filter(s=>s.date===_rp.d); }
  if(_rp.pay) L=L.filter(s=>salePays(s).some(p=>_rp.pay==='cash'?p.m==='نقداً':p.m!=='نقداً'));
  if(q){ L=L.filter(s=>invCode(s).toLowerCase()===q||String(s.no)===q||invCode(s).toLowerCase().includes(q)||(s.cashier||'').toLowerCase().includes(q)||s.lines.some(l=>(l.name||'').toLowerCase().includes(q)||String(l.barcode||'')===q)||fmt(s.total)===q); }
  return L.slice().sort((a,b)=>((b.date||'')+(b.time||'')).localeCompare((a.date||'')+(a.time||''))||b.no-a.no).slice(0,400); }
function vReprint(){ camStopSafe(); _rp.sel=null; _rp.q=''; _rp.per='day'; _rp.pay=''; rpDraw(true); setTimeout(()=>{ const i=document.getElementById('rp_q'); if(i) i.focus(); },50); }
function camStopSafe(){ try{ camStop(); }catch(e){} }
function rpDraw(first){ const L=_rpList(); if(!L.find(s=>s.id===_rp.sel)) _rp.sel=L[0]?L[0].id:null; const S=L.find(s=>s.id===_rp.sel);
  const tot=r2(L.reduce((a,s)=>a+num(s.total),0)); const chip=(k,v,t,cur0)=>`<button class="rpc ${cur0===v?'on':''}" onclick="${k}">${t}</button>`;
  const list=L.map(s=>{ const pays=salePays(s); const ic=pays.map(p=>p.m==='نقداً'?'💶':p.m==='بطاقة'?'💳':'🔖').join(''); const first=s.lines[0]; return `<div class="rpr ${s.id===_rp.sel?'on':''}" data-id="${s.id}" onclick="_rp.sel='${s.id}';rpDraw()" ondblclick="rpPrint()"><div class="rpt">${esc(_rpTime(s)||'')}<small>${esc((s.date||'').slice(5))}</small></div><div class="rpm"><b>${invCode(s)}</b><span>${s.lines.length} ${'مادة'} — ${esc(first?first.name:'')}${s.lines.length>1?' …':''}</span><span class="muted">${esc(s.cashier||'')}</span></div><div class="rpa"><b>${fmt(s.total)}</b><span>${ic}</span></div></div>`; }).join('')||'<div class="muted" style="padding:20px;text-align:center">لا توجد فواتير مطابقة</div>';
  const prev=S?`<div class="rpp"><div class="rcpt" dir="ltr" style="background:#fff;color:#000;border:1px solid #bbb;padding:12px;font-size:13px;max-width:340px;margin:0 auto;box-shadow:0 3px 12px #0003">${receiptHtml(S,0,_rpL())}</div></div>`:'<div class="muted" style="padding:30px;text-align:center">اختر فاتورة</div>';
  const langs=Object.keys(RL).map(l=>`<button class="rpc ${_rpL()===l?'on':''}" onclick="_rp.lang='${l}';rpDraw()">${langName(l)}</button>`).join('');
  ovShow('🖨 طباعة بون قديم','',`<style>.rpc{padding:7px 14px;border-radius:20px;border:1px solid #9ab;background:#fff;font-size:14px}.rpc.on{background:#2b5fb4;color:#fff;border-color:#2b5fb4}.rpr{display:flex;gap:10px;align-items:center;padding:9px 10px;border-radius:10px;background:#fff;border:2px solid transparent;margin-bottom:6px;cursor:pointer}.rpr.on{border-color:#2b5fb4;background:#eaf1ff}.rpt{font-size:20px;font-weight:700;min-width:62px;text-align:center;display:flex;flex-direction:column}.rpt small{font-size:11px;color:#667;font-weight:400}.rpm{flex:1;display:flex;flex-direction:column;gap:1px;min-width:0}.rpm span{font-size:12px;color:#556;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rpa{text-align:left;display:flex;flex-direction:column;align-items:flex-end;font-size:18px}.rpp{padding:6px}</style>
   <div style="display:grid;grid-template-columns:minmax(340px,430px) 1fr;gap:14px;height:calc(100vh - 90px)">
    <div style="display:flex;flex-direction:column;min-height:0"><input id="rp_q" value="${esc(_rp.q)}" placeholder="🔍 امسح باركود الفاتورة أو اكتب الرقم / مادة / موظف / المبلغ" style="font-size:18px;padding:12px;margin-bottom:8px" autocomplete="off">
     <div class="bar" style="margin:0 0 6px;gap:6px">${chip("_rp.per='day';rpDraw()",'day','اليوم',_rp.per)}${chip("_rp.per='yday';rpDraw()",'yday','أمس',_rp.per)}${chip("_rp.per='week';rpDraw()",'week','7 أيام',_rp.per)}${chip("_rp.per='all';rpDraw()",'all','الكل',_rp.per)}<input type="date" value="${esc(_rp.d)}" onchange="_rp.d=this.value;_rp.per='date';rpDraw()" style="padding:5px"></div>
     <div class="bar" style="margin:0 0 6px;gap:6px">${chip("_rp.pay='';rpDraw()",'','كل الدفعات',_rp.pay)}${chip("_rp.pay='cash';rpDraw()",'cash','💶 نقداً',_rp.pay)}${chip("_rp.pay='card';rpDraw()",'card','💳 بطاقة/أخرى',_rp.pay)}</div>
     <div class="muted" style="margin-bottom:6px">${L.length} فاتورة — المجموع <b>${fmt(tot)}</b></div><div id="rp_l" style="overflow:auto;flex:1">${list}</div></div>
    <div style="display:flex;flex-direction:column;min-height:0"><div style="overflow:auto;flex:1;background:#d9dde3;border-radius:12px;padding:10px">${prev}</div>
     <div class="bar" style="margin-top:8px;gap:6px"><button class="big" style="font-size:20px;padding:12px 22px" onclick="rpPrint()" ${S?'':'disabled'}>🖨 طباعة (Enter)</button>${langs}<button onclick="rpPrint(null,'a4')">A4</button><button onclick="${S?`waSale('${S.id}')`:''}">واتساب</button></div></div></div>`);
  const qi=document.getElementById('rp_q'); if(qi){ if(!first){ qi.focus(); const n=qi.value.length; try{ qi.setSelectionRange(n,n); }catch(e){} }
    qi.oninput=()=>{ _rp.q=qi.value; _rp.sel=null; rpDraw(); };
    qi.onkeydown=e=>{ const L2=_rpList(); const i=L2.findIndex(s=>s.id===_rp.sel);
      if(e.key==='Enter'){ e.preventDefault(); if(_rp.q.trim()){ const ex=L2.find(s=>invCode(s).toLowerCase()===_rp.q.trim().toLowerCase()||String(s.no)===_rp.q.trim()); if(ex) _rp.sel=ex.id; } rpPrint(); }
      else if(e.key==='ArrowDown'){ e.preventDefault(); if(L2[i+1]){ _rp.sel=L2[i+1].id; rpKeep(); } }
      else if(e.key==='ArrowUp'){ e.preventDefault(); if(L2[i-1]){ _rp.sel=L2[i-1].id; rpKeep(); } }
      else if(e.key==='Escape'){ ovClose(); } }; } }
function rpKeep(){ const sc=document.getElementById('rp_l'), top=sc?sc.scrollTop:0; rpDraw(); const n=document.getElementById('rp_l'); if(n){ n.scrollTop=top; const e=n.querySelector('.rpr.on'); if(e&&e.scrollIntoView) e.scrollIntoView({block:'nearest'}); } }
const _rpL=()=>(_rp&&_rp.lang&&RL[_rp.lang])?_rp.lang:recLang();
function rpPrint(lang,mode){ const s=db.sales.find(x=>x.id===_rp.sel); if(!s) return; printSale(s,mode||'receipt',0,lang||_rpL()); posToast('🖨 '+invCode(s)); }
vRecent=vReprint;

/* ===== شاشة ما بعد الدفع (مثل الكاشير الهولندي): Kassabon + ختم TRANSACTIE VOLTOOID/VOLGENDE + BTW + Geschiedenis ===== */
const DONE_T={
  nl:{bon:'Kassabon',paid:'BETAALD',part:'NIET VOLLEDIG BETAALD',hint:'Klik op de bonregels om dit scherm te legen.',disc:'Kortingsbedrag',tot:'Totaal',hist:'Geschiedenis',rest:'Restant',chg:'Teruggave',round:'Afronding',cash:'Contant',card:'PIN',credit:'Op rekening',t1:'TRANSACTIE',t2:'VOLTOOID',t3:'VOLGENDE',ref:'Terugbetaling'},
  en:{bon:'Receipt',paid:'PAID',part:'NOT FULLY PAID',hint:'Click the receipt lines to clear this screen.',disc:'Discount',tot:'Total',hist:'History',rest:'Remaining',chg:'Change',round:'Rounding',cash:'Cash',card:'Card',credit:'On account',t1:'TRANSACTION',t2:'COMPLETED',t3:'NEXT',ref:'Refund'},
  ar:{bon:'إيصال',paid:'مدفوع',part:'غير مسدّد بالكامل',hint:'اضغط على أسطر الإيصال لتفريغ الشاشة.',disc:'مبلغ الخصم',tot:'المجموع',hist:'السجل',rest:'المتبقي',chg:'الباقي للزبون',round:'تقريب',cash:'نقداً',card:'بطاقة',credit:'آجل',t1:'العملية',t2:'مكتملة',t3:'التالي',ref:'المبلغ المسترد'}};
function doneHtml(){
  const s=doneSale, L=curL(), T=DONE_T[L]||DONE_T.nl, nlf=L!=='en'&&L!=='ar'||L==='nl';
  const m=x=>{ const v=r2(num(x)).toFixed(2); return (L==='en'||L==='ar')?v:v.replace('.',','); };
  const pays=(s.payments&&s.payments.length)?s.payments:[], dueLeft=Math.max(0,r2(s.total-s.paid)), part=r2(s.total-s.paid)>0.004;
  const pm=n=>n==='نقداً'?T.cash:n==='بطاقة'?T.card:n==='آجل'?T.credit:n;
  const vb=(typeof vatBreak==='function')?vatBreak(s.lines,s.discount):[];
  const lines=dFold(s.lines).map(l=>{ const q=l.weighed?(Math.round(num(l.qty)*1000)/1000)+' kg':num(l.qty)+' x'; const mx=num(l.mx); return `<div class="dn_l"><span>${esc(q)} ${esc(lnm(l,L))}</span><b>${m(lineTotal(l))}</b></div>${l.dn?`<div class="dn_l dn_d" style="font-size:.8em"><span>${dTxt(l)}</span><b></b></div>`:''}${mx>0.004?`<div class="dn_l dn_d"><span>${T.disc}${l.mxn?' — '+esc(l.mxn):''}</span><b>-${m(mx)}</b></div>`:''}`; }).join('')+(num(s.discount)>0.004?`<div class="dn_l dn_d"><span>${T.disc}</span><b>-${m(s.discount)}</b></div>`:'');
  const stamp=`<svg viewBox="0 0 300 300" width="190" height="190" style="display:block;margin:4px auto;opacity:.82"><defs><path id="dnA" d="M45,150 A105,105 0 0 1 255,150"/><path id="dnB" d="M60,162 A90,90 0 0 0 240,162"/></defs>
    <circle cx="150" cy="150" r="138" fill="none" stroke="#3a4046" stroke-width="7"/><circle cx="150" cy="150" r="124" fill="none" stroke="#3a4046" stroke-width="2"/><circle cx="150" cy="150" r="88" fill="none" stroke="#3a4046" stroke-width="2"/>
    <text font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="30" fill="#3a4046" letter-spacing="3"><textPath href="#dnA" startOffset="50%" text-anchor="middle">${esc(T.t1)}</textPath></text>
    <text font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="24" fill="#3a4046" letter-spacing="3"><textPath href="#dnB" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">${esc(T.t2)}</textPath></text>
    <g fill="#3a4046" font-size="17"><text x="108" y="108">★</text><text x="134" y="98">★</text><text x="160" y="98">★</text><text x="186" y="108">★</text><text x="118" y="205">★</text><text x="141" y="212">★</text><text x="164" y="212">★</text><text x="187" y="205">★</text></g>
    <g transform="rotate(-18 150 150)"><rect x="12" y="112" width="276" height="76" rx="12" fill="#3a4046"/><text x="150" y="168" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="46" fill="#fff" letter-spacing="2">${esc(T.t3)}</text></g></svg>`;
  return `<div class="dn" style="padding:10px 14px;cursor:pointer;color:#3a3f45;font-family:Consolas,'Courier New',monospace">
   <style>.dn_l{display:flex;justify-content:space-between;gap:10px;font-size:18px;padding:2px 0}.dn_d{padding-inline-start:26px;color:#4a5058}.dn table{border-collapse:collapse}.dn td,.dn th{padding:1px 14px 1px 0;font-size:15px;text-align:right;font-weight:normal;background:none;border:0}</style>
   <div style="font-size:20px">${T.bon} ${esc(invCode(s))}</div><div style="font-size:19px;font-weight:700">${part?T.part:T.paid}</div><div style="font-size:15px;color:#667;margin-bottom:8px">${T.hint}</div>
   <div>${lines}</div>${stamp}
   <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:6px"><table dir="ltr"><tr><th>BTW%</th><th>Omzet</th><th>BTW</th></tr>${vb.map(v=>`<tr><td>${esc(v.r)}</td><td>${m(v.net)}</td><td>${m(v.vat)}</td></tr>`).join('')}</table><div style="font-size:22px">${T.tot} <b style="font-size:34px;margin-inline-start:18px">${m(s.total)}</b></div></div>
   <div style="text-align:center;margin:8px 0 2px;font-size:15px;color:#667">-- ${T.hist} --</div>
   <div style="font-size:17px">${pays.map(p=>`<div class="dn_l"><span>${esc(pm(p.m))}</span><span>${m(p.amt)}</span></div>`).join('')}${num(s.round)?`<div class="dn_l"><span>${T.round}</span><span>${m(s.round)}</span></div>`:''}
    ${s.total<-0.004?`<div class="dn_l"><b>${T.ref}</b><b>${m(-s.total-num(s.round))}</b></div>`:`<div class="dn_l"><b>${T.rest}</b><b>${m(dueLeft)}</b></div>`}${doneChange>0?`<div class="dn_l"><b>${T.chg}</b><b style="font-size:26px">${m(doneChange)}</b></div>`:''}</div>
   <div class="bar" onclick="event.stopPropagation()" style="margin-top:10px;font-family:inherit">${Object.keys(RL).map(l=>`<button class="pb" onclick="printSale(doneSale,'receipt',doneChange,'${l}')">🖨 ${langName(l)}</button>`).join('')}<button class="pb" onclick="waSale(doneSale.id)">واتساب</button><button class="pb big" onclick="doneSale=null;cartRender();posClr()">▶ ${T.t3}</button></div></div>`;
}

/* ===== شاشة الزبون بعد الدفع: نفس شاشة النظام الهولندي (إطار برتقالي + Kassabon + VOLGENDE KLANT) ===== */
function custDoneHtml(s,chg){
  const T=DONE_T.nl, m=x=>r2(num(x)).toFixed(2).replace('.',','), part=r2(s.total-s.paid)>0.004, dueLeft=Math.max(0,r2(s.total-s.paid));
  const pays=(s.payments&&s.payments.length)?s.payments:[], pm=n=>n==='نقداً'?T.cash:n==='بطاقة'?T.card:n==='آجل'?T.credit:n;
  const vb=(typeof vatBreak==='function')?vatBreak(s.lines,s.discount):[], cnt=s.lines.reduce((a,l)=>a+(l.weighed?1:num(l.qty)),0);
  const lines=dFold(s.lines).map(l=>{ const q=l.weighed?(Math.round(num(l.qty)*1000)/1000)+' kg':num(l.qty)+' x'; const mx=num(l.mx);
    return `<div class="cl"><span class="a">${esc(q)} ${esc(lnm(l,'nl').toUpperCase())}</span><span class="u">${m(l.price)}</span><b>${m(lineTotal(l))}</b></div>${l.dn?`<div class="cl d" style="font-size:.8em"><span class="a">${dTxt(l)}</span><span class="u"></span><b></b></div>`:''}${mx>0.004?`<div class="cl d"><span class="a">${T.disc}</span><span class="u"></span><b>-${m(mx)}</b></div>`:''}`; }).join('')+(num(s.discount)>0.004?`<div class="cl d"><span class="a">${T.disc}</span><span class="u"></span><b>-${m(s.discount)}</b></div>`:'');
  return `<div class="cdn" dir="ltr"><div class="cdp">
   <div class="h1">${T.bon} ${esc(invCode(s))}</div><div class="h2">${part?T.part:T.paid}</div><hr>
   <div class="body">${lines}<div class="stp">VOLGENDE KLANT</div></div>
   <hr><div class="ft"><div class="bt"><b>${cnt}x</b><table><tr><th>BTW%</th><th>Omzet</th><th>BTW</th></tr>${vb.map(v=>`<tr><td>${esc(v.r)}</td><td>${m(v.net)}</td><td>${m(v.vat)}</td></tr>`).join('')}</table></div>
   <div class="tt"><span>${T.tot}</span><b>${m(s.total)}</b></div></div>
   <div class="hs">-- ${T.hist} --</div>
   ${pays.map(p=>`<div class="pl"><span>${esc(pm(p.m))}</span><span>${m(p.amt)}</span></div>`).join('')}
   <div class="pl"><span>${s.total<-0.004?T.ref:T.rest}</span><span>${s.total<-0.004?m(-s.total-num(s.round)):m(dueLeft)}</span></div>
   ${chg>0?`<div class="pl chg"><span>${T.chg}</span><b>${m(chg)}</b></div>`:''}
  </div></div>`;
}
(function(){ const o=custUpdate; custUpdate=function(){
  if(!_cw||_cw.closed) return o(); const d=_cw.document; if(!d.getElementById('hd')) return o();
  if(!d.getElementById('cdcss')){ const st=d.createElement('style'); st.id='cdcss'; st.textContent=`
   #cdv{position:fixed;inset:0;background:#111;display:none;z-index:9}.cdn{width:100%;height:100%;box-sizing:border-box;padding:2.2vh 2.2vw;background:linear-gradient(#f6a54a,#e8892a)}
   .cdp{height:100%;box-sizing:border-box;background:#dfeaf2;border-radius:3vh;padding:2vh 2.2vw;color:#222;font-family:Verdana,Tahoma,Arial,sans-serif;display:flex;flex-direction:column}
   .cdp .h1{font-size:3.3vh}.cdp .h2{font-size:2.6vh}.cdp hr{border:0;border-top:1px solid #b7c4cf;margin:1vh 0;width:100%}
   .cdp .body{flex:1;overflow:hidden;position:relative}.cl{display:flex;gap:2vw;font-size:4vh;padding:.4vh 0}.cl .a{flex:1;text-align:right}.cl .u{font-size:2.8vh;min-width:8vw;text-align:right}.cl b{font-weight:normal;min-width:10vw;text-align:right}.cl.d .a{padding-right:6vw}
   .stp{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%) rotate(-12deg);font:900 3.4vh 'Arial Black',Arial,sans-serif;letter-spacing:.15vw;color:#111;opacity:.82;text-shadow:0 0 1px #000}
   .ft{display:flex;justify-content:space-between;align-items:flex-end}.bt{display:flex;align-items:flex-end;gap:3vw}.bt b{font-size:3.6vh}.bt table{border-collapse:collapse}.bt th,.bt td{font-size:2.3vh;font-weight:normal;padding:0 2vw 0 0;text-align:right;color:#444}
   .tt{display:flex;gap:3vw;align-items:baseline;font-size:3.6vh}.tt b{font-size:3.8vh}.hs{text-align:right;font-size:3vh;margin-top:1vh}.pl{display:flex;justify-content:flex-end;gap:5vw;font-size:3.4vh}.pl span:last-child,.pl b{min-width:10vw;text-align:right;font-weight:normal}.pl.chg{font-size:5vh;font-weight:bold}.pl.chg b{font-weight:bold}`;
   d.head.appendChild(st); const v=d.createElement('div'); v.id='cdv'; d.body.appendChild(v); }
  const v=d.getElementById('cdv'); if(doneSale){ v.innerHTML=custDoneHtml(doneSale,doneChange); v.style.display='block'; } else { v.style.display='none'; v.innerHTML=''; }
  return o(); }; })();

/* ===== نقاط العملاء + QR الزبون (برنامج/موقع زعفران) =====
   مسح QR الزبون بالكاشير ← يُقرأ حسابه من موقع زعفران (Firestore) ← شاشة الزبون تعرض الاسم والنقاط وما كسبه. */
const LOY_DEF={on:true,showName:true,col:'users',fPoints:'points',fName:'name',fAddr:'address',fPhone:'phone',fQr:'qr',per:10,write:true,qrPrefix:''};
const loyCfg=()=>{ const s=db.settings; s.loy=Object.assign({},LOY_DEF,s.loy||{}); return s.loy; };
let loyCust=null;
const loyDoc=n=>`projects/${zc().projectId||Z0.projectId}/databases/(default)/documents/${n}`;
async function loyReq(url,method,body){ const t=await zTok().catch(()=>null); const h={'Content-Type':'application/json'}; if(t) h.Authorization='Bearer '+t;
  const r=await fetch(url,{method,headers:h,body:body?JSON.stringify(body):undefined}); if(r.status===404) return null; const j=await r.json().catch(()=>null);
  if(!r.ok) throw new Error((j&&j.error&&j.error.message)||('HTTP '+r.status)); return j; }
function loyCands(raw){ const c=[]; const add=v=>{ v=String(v==null?'':v).trim(); if(v&&!c.includes(v)) c.push(v); }; const cf=loyCfg(); let q=String(raw).trim();
  if(cf.qrPrefix&&q.startsWith(cf.qrPrefix)) q=q.slice(cf.qrPrefix.length); add(q);
  try{ const u=new URL(q); u.searchParams.forEach(v=>add(v)); u.pathname.split('/').filter(Boolean).forEach(add); u.hash.replace(/^#\/?/,'').split(/[\/?&=]/).forEach(add); }catch(e){}
  if(/^[\[{]/.test(q)){ try{ const o=JSON.parse(q); (function w(x){ if(x&&typeof x==='object') Object.values(x).forEach(w); else add(x); })(o); }catch(e){} }
  const m=q.match(/^[A-Za-z_-]{2,20}[:|](.+)$/); if(m) add(m[1]); return c.slice(0,8); }
function loyAddr(a){ if(!a) return {}; if(typeof a==='string') return {addr:a}; if(Array.isArray(a)) a=a[0]||{}; if(typeof a!=='object') return {};
  const g=(...k)=>{ for(const x of k) if(a[x]) return String(a[x]); return ''; }; const st=[g('street','straat','line1','address1','addr'),g('houseNumber','number','huisnummer','nr')].filter(Boolean).join(' ');
  return {addr:st||g('full','text','formatted'),pc:g('postcode','postalCode','zip','pc'),city:g('city','stad','town'),country:g('country','land')}; }
function loyParse(id,d){ const cf=loyCfg(); const nm=d[cf.fName]||d.displayName||d.fullName||[d.firstName,d.lastName].filter(Boolean).join(' ')||d.email||id;
  const ad=loyAddr(d[cf.fAddr]||d.addresses||d.addr||d.adres); return {id,name:String(nm),points:Math.floor(num(d[cf.fPoints])),phone:String(d[cf.fPhone]||d.phone||d.tel||''),email:d.email||'',...ad,raw:d}; }
async function loyFind(raw){ const cf=loyCfg(), base=FS()+'/', cs=loyCands(raw);
  for(const id of cs){ if(!/^[\w.-]{6,128}$/.test(id)) continue; const d=await loyReq(base+cf.col+'/'+encodeURIComponent(id),'GET').catch(()=>null); if(d&&d.fields) return loyParse(id,zdoc(d)); }
  for(const id of cs.slice(0,4)){ for(const f of [...new Set([cf.fQr,'qr','qrCode','code','uid','customerId','phone'])]){ if(!f) continue;
      const j=await loyReq(FS()+':runQuery','POST',{structuredQuery:{from:[{collectionId:cf.col}],where:{fieldFilter:{field:{fieldPath:f},op:'EQUAL',value:{stringValue:id}}},limit:1}}).catch(()=>null);
      const hit=Array.isArray(j)&&j.find(x=>x.document); if(hit) return loyParse(hit.document.name.split('/').pop(),zdoc(hit.document)); } }
  return null; }
function loyLocal(c){ let l=db.customers.find(x=>x.zid===c.id); if(!l){ l={id:uid(),zid:c.id,name:c.name,phone:'',addr:'',pc:'',city:'',country:''}; db.customers.push(l); }
  l.name=c.name||l.name; ['phone','addr','pc','city','country'].forEach(k=>{ if(c[k]) l[k]=c[k]; }); if(c.email) l.email=c.email; save(); return l; }
function loyIsQr(q){ const cf=loyCfg(); return !!cf.on&&(/^(https?:|[\[{])/i.test(q)||(cf.qrPrefix&&q.startsWith(cf.qrPrefix))||/^[A-Za-z_-]{2,20}[:|]./.test(q)||(/^[A-Za-z0-9_-]{16,}$/.test(q)&&/[A-Za-z]/.test(q))); }
async function loyScan(q){ try{ posToast('⏳ …'); const c=await loyFind(q); if(!c){ beep(false); return posToast('⚠ لم يُعثر على حساب بهذا الـQR'); }
    const l=loyLocal(c); if(doneSale){ doneSale=null; } loyCust={id:c.id,name:c.name,points:c.points,earned:0,done:false,cfg:loyCfg().on}; cCust=l.id; custUpd(); cartRender(); beep(true); posToast('⭐ '+c.name+' — '+c.points+' نقطة'); }
  catch(e){ beep(false); posToast('⚠ '+e.message); } }
const loyEarn=t=>{ const c=loyCfg(), p=num(c.per)>0?num(c.per):10; return c.on&&t>0?Math.floor(r2(t)/p+1e-9):0; };
(function(){ const o=cashierEnter; cashierEnter=function(raw){ const q=String(raw).trim(); try{ if(q&&loyIsQr(q)&&!saleByCode(q)&&!findItem(q)&&!(findItems?findItems(q):[]).length&&!searchItems(q).length) return loyScan(q); }catch(e){} return o(raw); }; })();
(function(){ const o=payFinish; payFinish=function(ch,debt){ const L=loyCust, prev=doneSale; o(ch,debt); if(L&&doneSale&&doneSale!==prev){ loyAward(doneSale,L); } }; })();
async function loyAward(s,L){ const e=loyEarn(s.total); L.earned=e; L.after=L.points+e; L.done=true; s.loy={id:L.id,name:L.name,before:L.points,earned:e,after:L.after,gifts:(L.gifts||[]).map(g=>({n:g.n,why:g.why}))};
  if(e>0&&loyCfg().write){ (db.loyQ=db.loyQ||[]).push({sale:s.id,id:L.id,n:e}); } save(); try{ custUpdate(); }catch(x){} loyFlush(); }
let loyBusy=false;
async function loyFlush(){ const q=db.loyQ; if(!q||!q.length||loyBusy||!navigator.onLine||!zc().refresh) return; loyBusy=true; const cf=loyCfg();
  try{ for(const it of q.slice()){ await loyReq(`https://firestore.googleapis.com/v1/projects/${zc().projectId||Z0.projectId}/databases/(default)/documents:commit`,'POST',{writes:[{transform:{document:loyDoc(cf.col+'/'+it.id),fieldTransforms:[{fieldPath:cf.fPoints,increment:{integerValue:String(it.n)}}]}}]}); db.loyQ=db.loyQ.filter(x=>x!==it); save(); } }
  catch(e){ loyMsg='⚠ '+e.message; } finally{ loyBusy=false; } }
let loyMsg=''; setInterval(()=>{ try{ loyFlush(); }catch(e){} },30000);
/* شاشة الزبون: صندوق الاسم والنقاط */
(function(){ const o=custUpdate; custUpdate=function(){ o(); if(!_cw||_cw.closed) return; const d=_cw.document; if(!d.getElementById('hd')) return; const cf=loyCfg();
  if(!doneSale&&loyCust&&loyCust.done) loyCust=null;
  let b=d.getElementById('loyb'); if(!b){ const st=d.createElement('style'); st.textContent=`#loyb{position:fixed;top:1.6vh;right:2vw;z-index:20;background:#4b2a86;color:#fff;border:.5vh solid #ffb43a;border-radius:2vh;padding:1.2vh 2vw;font-family:Verdana,Tahoma,Arial,sans-serif;text-align:center;min-width:18vw;box-shadow:0 .6vh 2vh rgba(0,0,0,.4)}#loyb .n{font-size:3vh;font-weight:bold}#loyb .p{font-size:2.6vh;margin-top:.3vh}#loyb .p b{color:#ffd43b;font-size:3.6vh}#loyb .e{font-size:2.6vh;color:#7dffa0}`; d.head.appendChild(st); b=d.createElement('div'); b.id='loyb'; d.body.appendChild(b); }
  if(!loyCust||!cf.on){ b.style.display='none'; return; }
  const L=loyCust, tot=doneSale?doneSale.total:(cart.length?cartTotal():0), e=L.done?L.earned:loyEarn(tot), cnt=L.done?L.after:L.points;
  b.style.display='block'; b.innerHTML=`${cf.showName?`<div class="n">⭐ ${esc(L.name)}</div>`:'<div class="n">⭐ Klantenkaart</div>'}<div class="p">Uw punten: <b>${cnt}</b></div><div class="e">${L.done?'Verdiend':'Te verdienen'}: +${e}</div>${(L.gifts||[]).map(g=>`<div class="e" style="color:#ffd43b">🎁 Cadeau +${g.n}${g.why?' — '+esc(g.why):''}</div>`).join('')}`; }; })();
/* الإعدادات */
function loyDlg(){ const c=loyCfg(), f=(id,l,v,ph)=>`<label class="f"><span>${l}</span><input id="${id}" dir="ltr" value="${esc(v)}" placeholder="${ph||''}"></label>`;
  modal('⭐ نقاط العملاء وQR الزبون',`<label><input type="checkbox" id="ly_on" style="width:auto" ${c.on?'checked':''}> تفعيل نقاط العملاء (مسح QR الزبون بالكاشير)</label><br>
   <label><input type="checkbox" id="ly_nm" style="width:auto" ${c.showName?'checked':''}> إظهار اسم الزبون على شاشة الزبون</label><br>
   <label><input type="checkbox" id="ly_wr" style="width:auto" ${c.write?'checked':''}> إضافة النقاط المكسوبة إلى حسابه في الموقع تلقائياً</label>
   <label class="f"><span>نقطة واحدة لكل ... ${cur()} في الفاتورة الواحدة (10 = نقطة لكل 10؛ فاتورة 18 ← 1 نقطة، فاتورة 5 ← 0). كل فاتورة تُحسب لوحدها ولا تُجمع الفواتير الصغيرة.</span><input id="ly_rt" type="number" step="0.5" min="1" value="${c.per}"></label>
   <div class="muted">ربط حقول موقع زعفران (يجب تسجيل الدخول من ☰ ← 🔄 الربط مع موقع زعفران):</div>
   ${f('ly_col','اسم مجموعة العملاء (Collection)',c.col,'users')}<div class="bar">${f('ly_fn','حقل الاسم',c.fName)}${f('ly_fp','حقل النقاط',c.fPoints)}</div><div class="bar">${f('ly_fa','حقل العنوان',c.fAddr)}${f('ly_fh','حقل الهاتف',c.fPhone)}</div>${f('ly_fq','حقل محتوى الـQR (اختياري)',c.fQr)}${f('ly_pf','بادئة الـQR (اختياري)',c.qrPrefix||'')}
   <div class="bar"><button onclick="loyTest()">🔬 فحص: اعرض حقول أول عميل</button></div><div id="ly_o" class="muted" dir="ltr" style="white-space:pre-wrap;max-height:160px;overflow:auto"></div>`,
   [{t:'حفظ',big:1,fn:()=>{ Object.assign(loyCfg(),{on:$('#ly_on').checked,showName:$('#ly_nm').checked,write:$('#ly_wr').checked,per:num($('#ly_rt').value)>0?num($('#ly_rt').value):10,col:val('ly_col').trim()||'users',fName:val('ly_fn').trim(),fPoints:val('ly_fp').trim(),fAddr:val('ly_fa').trim(),fPhone:val('ly_fh').trim(),fQr:val('ly_fq').trim(),qrPrefix:val('ly_pf').trim()}); save(); try{ custUpdate(); }catch(e){} }},{t:'إغلاق'}]); }
async function loyTest(){ const o=$('#ly_o'); o.textContent='⏳…'; try{ const col=val('ly_col').trim()||'users'; const j=await loyReq(FS()+'/'+col+'?pageSize=1','GET'); const d=j&&j.documents&&j.documents[0]; o.textContent=d?('id: '+d.name.split('/').pop()+'\n'+JSON.stringify(zdoc(d),null,1).slice(0,1200)):'لا توجد وثائق أو لا صلاحية قراءة'; }catch(e){ o.textContent='⚠ '+e.message; } }
(function(){ const ov=vSettings; vSettings=function(){ ov.apply(this,arguments); const m=document.getElementById('main'); if(!m) return; const d=document.createElement('div'); d.className='box'; d.style.maxWidth='700px'; d.innerHTML=`<h3>⭐ نقاط العملاء</h3><button class="big" onclick="loyDlg()">إعدادات النقاط وQR الزبون</button>`; m.appendChild(d); }; })();

/* ===== تقريب المبلغ الإجمالي (هولندا: أصغر عملة 0.05) — خيار يدوي + جدول لكل عملة ===== */
payCard=function(){ const R=payRem(), Rr=roundOn()?r2(round05(R)):R, all=roundAll(); const v=val('payamt').trim(); let t=v?num(v):(all?Rr:R); if(!(t>0)) return;
  if(all&&t>=Rr-0.001){ t=Rr; pay.round=r2(pay.round+(Rr-R)); } else t=Math.min(t,R);
  pay.list.push({m:'بطاقة',amt:t}); if(payRem()<=0.004) return payFinish(0); payRender(); };
function roundDlg(){ const st=db.settings, m=st.roundMode||(String(st.roundCash)==='0'?'off':'auto'), tb=Object.assign({},RND_DEF,st.roundTbl||{});
  const NM={'€':'يورو €','$':'دولار $','£':'جنيه إسترليني £','₺':'ليرة تركية ₺','ل.س':'ليرة سورية جديدة','ل.س قديمة':'ليرة سورية قديمة','ج.م':'جنيه مصري'};
  const ex=(c,p)=>{ if(!(p>0)) return 'بدون تقريب (المبلغ كما هو)'; const a=r2(10+p*0.4), b=r2(10+p*0.6); const f=x=>x.toFixed(2); return `مثال: ${f(a)} ← ${f(Math.round(a/p+1e-9)*p)} (${Math.round(a/p+1e-9)*p<a?'خصم':'إضافة'} ${f(Math.abs(Math.round(a/p+1e-9)*p-a))}) — ${f(b)} ← ${f(Math.round(b/p+1e-9)*p)} (${Math.round(b/p+1e-9)*p<b?'خصم':'إضافة'} ${f(Math.abs(Math.round(b/p+1e-9)*p-b))})`; };
  modal('⚖ تقريب المبلغ الإجمالي',`<div class="muted">في هولندا لا توجد عملة أقل من 0.05€، فيُقرَّب المبلغ لأقرب 0.05: إذا كان 10.07 يُخصم 0.02 فيصير 10.05، وإذا كان 10.03 تُضاف 0.02 فيصير 10.05. لا يوجد باقي أصغر من 0.05 للزبون. يظهر سطر التقريب على الفاتورة.</div>
   <label class="f"><span>التفعيل</span><select id="rd_m"><option value="auto" ${m==='auto'?'selected':''}>تلقائي حسب العملة (يورو فقط — باقي العملات كما هي)</option><option value="on" ${m==='on'?'selected':''}>مفعّل دائماً (حسب الجدول، وإن كان 0 يُستخدم 0.05)</option><option value="off" ${m==='off'?'selected':''}>متوقف</option></select></label>
   <div class="muted"><b>التقريب للدفع النقدي فقط</b> — الدفع بالبطاقة يُحسب بالسنت بدون أي تقريب.</div>
   <div class="muted" style="margin-top:6px">خطوة التقريب لكل عملة (0 = بدون تقريب) — يمكن تعديلها يدوياً:</div>
   <table class="tbl">${Object.keys(NM).map((c,i)=>`<tr><td><b>${NM[c]}</b></td><td><input id="rd_${i}" type="number" step="0.01" min="0" style="width:90px" value="${tb[c]}" dir="ltr"></td><td class="muted" style="font-size:12px">${ex(c,num(tb[c]))}</td></tr>`).join('')}</table>`,
   [{t:'حفظ',big:1,fn:()=>{ st.roundMode=val('rd_m'); delete st.roundScope; st.roundTbl={}; Object.keys(NM).forEach((c,i)=>{ st.roundTbl[c]=Math.max(0,num(val('rd_'+i))); }); delete st.roundCash; save(); posToast('✔ تم حفظ إعداد التقريب'); }},{t:'إغلاق'}]); }

/* إهداء نقاط إضافية للزبون (مع السبب ومستخدم الكاشير) */
function loyGift(){ if(!loyCust) return posToast('امسح QR الزبون أولاً'); const L=loyCust;
  const hist=(db.loyGifts||[]).filter(g=>g.id===L.id).slice(-5).reverse();
  modal('🎁 إهداء نقاط — '+esc(L.name),`<div class="muted">نقاطه الحالية: <b>${L.done?L.after:L.points}</b></div>
   <label class="f"><span>عدد النقاط</span><input id="lg_n" type="number" min="1" step="1" inputmode="numeric" dir="ltr" style="font-size:22px"></label>
   <label class="f"><span>السبب (يظهر بجانبها)</span><input id="lg_w" placeholder="مثال: اعتذار عن تأخير / عيد ميلاده / منتج منتهي"></label>
   ${hist.length?`<div class="muted">آخر الإهداءات: ${hist.map(g=>`+${g.n} (${esc(g.why)}) — ${esc(g.by)}`).join(' | ')}</div>`:''}`,
   [{t:'إهداء',big:1,fn:()=>{ const n=Math.floor(num(val('lg_n'))), why=val('lg_w').trim(); if(!(n>0)){ alert('اكتب عدد النقاط'); return false; } if(!why){ alert('اكتب السبب'); return false; }
     const g={id:L.id,name:L.name,n,why,by:(cu&&cu.name)||'',time:nowStr()}; (db.loyGifts=db.loyGifts||[]).push(g); (L.gifts=L.gifts||[]).push({n,why});
     if(L.done){ L.after+=n; if(doneSale&&doneSale.loy){ doneSale.loy.after=L.after; (doneSale.loy.gifts=doneSale.loy.gifts||[]).push({n,why}); } } else L.points+=n;
     if(loyCfg().write) (db.loyQ=db.loyQ||[]).push({sale:'gift',id:L.id,n}); save(); loyFlush(); try{ custUpdate(); }catch(e){} posToast('🎁 +'+n+' — '+L.name); }},{t:'إلغاء'}]); }

/* ===== شاشة الدفع مثل الكاشير الهولندي: Contant / PIN + أوراق وقطع العملة كأزرار + الباقي ===== */
const DEN_DEF={'€':{c:[.05,.1,.2,.5,1,2],n:[5,10,20,50,100,200]},'$':{c:[.01,.05,.1,.25,.5],n:[1,2,5,10,20,50,100]},'£':{c:[.01,.02,.05,.1,.2,.5,1,2],n:[5,10,20,50]},'₺':{c:[.01,.05,.1,.25,.5,1],n:[5,10,20,50,100,200]},'ل.س':{c:[],n:[10,25,50,100,200,500]},'ل.س قديمة':{c:[],n:[50,100,200,500,1000,2000,5000]},'ج.م':{c:[.25,.5,1],n:[5,10,20,50,100,200]}};
const PAY_T={
 nl:{pick:'Kies biljet & munt',with:'Klant betaalt met',chg:'Wisselgeld',cash:'Contant',pin:'PIN',reset:'Annuleren',back:'Terug naar kassa',fin:'Afrekenen & Volgende klant',debt:'Op rekening',due:'Te betalen',rest:'Restant',recv:'Ontvangen',ret:'Terug aan klant',tot:'Totaal'},
 en:{pick:'Pick notes & coins',with:'Customer pays with',chg:'Change',cash:'Cash',pin:'Card',reset:'Reset',back:'Back to till',fin:'Checkout & Next customer',debt:'On account',due:'To pay',rest:'Remaining',recv:'Received',ret:'Give back',tot:'Total'},
 ar:{pick:'اختر الورقة أو القطعة',with:'الزبون دفع بـ',chg:'الباقي للزبون',cash:'نقداً',pin:'بطاقة PIN',reset:'مسح',back:'رجوع للكاشير',fin:'إنهاء ← الزبون التالي',debt:'تسجيل دَين',due:'المطلوب',rest:'المتبقي',recv:'المستلم',ret:'يُرجَع للزبون',tot:'المجموع'}};
const payT=()=>PAY_T[curL()]||PAY_T.nl;
const payDens=()=>Object.assign({},DEN_DEF[db.settings.currency||'€']||DEN_DEF['€'],(db.settings.denoms||{})[db.settings.currency||'€']||{});
const denLbl=v=>{ const c=db.settings.currency||'€'; return v<1?(Math.round(v*100)+(c==='€'||c==='$'?'c':c==='£'?'p':'')):String(v); };
const COIN_C={.01:['#c77d4b','#8a4f2a'],.02:['#c77d4b','#8a4f2a'],.05:['#c77d4b','#8a4f2a'],.1:['#e0b24a','#a8801f'],.2:['#e0b24a','#a8801f'],.25:['#cfd3d8','#8b9097'],.5:['#e0b24a','#a8801f']};
const denImgOf=(v,coin)=>{ const c=db.settings.currency||'€', U=((db.settings.denImg||{})[c]||{}), B=((typeof DEN_IMG_DEF!=='undefined'&&DEN_IMG_DEF[c])||{}), clash=payDens().n.includes(v);
  if(coin){ return U['c'+v]||B['c'+v]||(clash?'':(U[String(v)]||B[String(v)]||'')); } return U[String(v)]||B[String(v)]||''; };
function coinSvg(v){ const im=denImgOf(v,true); if(im) return `<img src="${im}" style="width:62px;height:62px;object-fit:contain">`; const bi=v>=1&&v<=2&&(db.settings.currency||'€')!=='$'&&(db.settings.currency||'€')!=='ل.س'&&(db.settings.currency||'€')!=='₺'||(v>=1&&(db.settings.currency||'€')==='£'&&v===2); const c=COIN_C[v]||['#d9dde1','#8b9097'], t=denLbl(v);
  return `<svg viewBox="0 0 100 100" width="62" height="62"><circle cx="50" cy="50" r="46" fill="${bi?'#e0b24a':c[0]}" stroke="${c[1]}" stroke-width="4"/>${bi?`<circle cx="50" cy="50" r="31" fill="#d9dde1" stroke="${c[1]}" stroke-width="3"/>`:`<circle cx="50" cy="50" r="38" fill="none" stroke="${c[1]}" stroke-width="2" stroke-dasharray="3 3"/>`}<text x="50" y="${t.length>3?60:63}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${t.length>3?26:t.length>2?30:36}" fill="#3a3f45">${esc(t)}</text></svg>`; }
const NOTE_C={5:['#c9ccd1','#7d8590'],10:['#f4a6a6','#c25555'],20:['#9db8f0','#4a6fc2'],50:['#f6bd7a','#c9771e'],100:['#a8d6a0','#4c9a41'],200:['#e6cf7d','#b08d1f']};
function noteSvg(v,i){ const im=denImgOf(v); if(im) return `<img src="${im}" style="width:124px;height:65px;object-fit:contain">`; const pal=NOTE_C[v]||[['#cde7d4','#5aa06e'],['#d6cdf0','#6b58b5'],['#f0d3cd','#b5614f'],['#f0e6b9','#a39331'],['#c9e3f0','#4f88a8'],['#e6c9f0','#9a4fb5'],['#d7d7d7','#777']][i%7], t=String(v);
  return `<svg viewBox="0 0 160 84" width="124" height="65"><rect x="2" y="2" width="156" height="80" rx="5" fill="${pal[0]}" stroke="${pal[1]}" stroke-width="3"/><rect x="10" y="10" width="140" height="64" rx="3" fill="none" stroke="${pal[1]}" stroke-width="1.2" stroke-dasharray="4 3"/><circle cx="125" cy="42" r="18" fill="none" stroke="${pal[1]}" stroke-width="2"/><text x="54" y="56" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${t.length>3?34:t.length>2?42:52}" fill="${pal[1]}">${esc(t)}</text><text x="12" y="22" font-size="11" font-family="Arial" fill="${pal[1]}">${esc((db.settings.currency||'€'))}</text></svg>`; }
let P=null;
function payCalc(){ const T=pay.total, cardA=Math.min(Math.max(0,num(P.card)),T), Rc=r2(T-cardA), Rcr=(roundOn()&&Rc>0.004)?r2(round05(Rc)):Rc, cashT=num(P.cash);
  const done=Rc<=0.004?true:cashT>=Rcr-0.001, change=(Rc>0.004&&done)?r2(cashT-Rcr):0, rest=done?0:r2(Rcr-cashT);
  return {T,cardA,Rc,Rcr,cashT,done,change,rest}; }
function payScr(){ P={cash:'',card:'',tape:{}}; const ov=document.createElement('div'); ov.id='payov'; document.body.appendChild(ov); payDraw(true); }
function payClose(){ const o=document.getElementById('payov'); if(o) o.remove(); P=null; window.payLive=null; try{ custUpdate(); }catch(e){} }
function payDraw(first){ const o=document.getElementById('payov'); if(!o||!P) return; const T=payT(), K=payCalc(), D=payDens(), cs=cur();
  const keep=document.activeElement&&document.activeElement.id, sel=document.activeElement&&document.activeElement.selectionStart;
  const tape=Object.entries(P.tape).filter(([,n])=>n>0).sort((a,b)=>b[0]-a[0]);
  const fmtv=x=>fmt(r2(x));
  const brk=(amt)=>{ const all=[...D.n,...D.c].sort((a,b)=>b-a); const out=[]; let r=Math.round(amt*100); for(const v of all){ const vv=Math.round(v*100); const k=Math.floor(r/vv); if(k>0){ out.push([v,k]); r-=k*vv; } } return out; };
  const mini=(v,cn)=>{ const isN=D.n.includes(v)&&!cn, im=denImgOf(v,!isN); return im?`<img src="${im}" style="height:${isN?30:32}px;object-fit:contain${isN?'':''}">`:isN?noteSvg(v,D.n.indexOf(v)).replace('width="124" height="65"','width="62" height="33"'):coinSvg(v).replace('width="62" height="62"','width="34" height="34"'); };
  o.innerHTML=`<style>
   #payov{position:fixed;inset:0;z-index:97;background:#2f3b57;color:#fff;display:flex;flex-direction:column;font-family:Verdana,Tahoma,Arial,sans-serif;direction:ltr}
   #payov .ptop{display:flex;justify-content:space-between;align-items:center;padding:8px 18px;background:#f4ece4;color:#222;font-size:15px}#payov .ptop b{font-size:22px}
   #payov .pmid{flex:1;display:flex;gap:14px;padding:14px;min-height:0}
   #payov .meth{width:330px;display:flex;flex-direction:column;gap:12px}
   #payov .mrow{display:flex;gap:8px;align-items:stretch}#payov .mb{flex:1;background:#ece5da;color:#222;border:2px solid #b9ae9d;border-radius:8px;font-size:22px;padding:18px 12px;text-align:left;cursor:pointer}#payov .mb.on{outline:4px solid #5b97e8}
   #payov .mi{width:150px;background:#f4ece4;border-radius:6px;display:flex;align-items:center;padding:0 6px}#payov .mi input{width:100%;border:0;background:transparent;font-size:22px;text-align:right;color:#222;direction:ltr;outline:none}#payov .mi span{color:#d33;cursor:pointer;padding:0 4px}
   #payov .pick{flex:1;display:flex;flex-direction:column;min-width:0}#payov .pick h4,#payov .rt h4{margin:0 0 6px;font-weight:normal;color:#fff;font-size:17px}
   #payov .den{flex:1;display:flex;flex-direction:column;gap:14px;align-content:flex-start;overflow:auto}#payov .dg{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
   #payov .den button{background:none;border:0;padding:2px;cursor:pointer;justify-self:start;border-radius:8px}#payov .den button:active{background:#ffffff33;transform:scale(.96)}
   #payov .rt{width:290px;display:flex;flex-direction:column;gap:12px}#payov .pbox{background:#26314a;border-radius:8px;padding:8px;min-height:90px}
   #payov .tp{display:flex;flex-wrap:wrap;gap:6px}#payov .tp button{background:#f4ece4;border:0;border-radius:6px;padding:2px 6px;color:#222;font-size:15px;display:flex;align-items:center;gap:4px;cursor:pointer}
   #payov .pbig{font-size:34px;font-weight:bold}#payov .pg_{color:#7dffa0}#payov .pr_{color:#ffb4b4}
   #payov .pbot{display:flex;gap:10px;padding:10px 14px;background:#2f3b57}#payov .pbot button{flex:1;min-height:76px;background:#ece5da;color:#222;border:2px solid #b9ae9d;border-radius:8px;font-size:21px;cursor:pointer}#payov .pbot button.fin{flex:1.3}#payov .pbot button:disabled{opacity:.45}#payov .pbot button.sm{flex:.5;font-size:17px}
  </style>
  <div class="ptop"><span>${esc(db.settings.company||'')} · ${esc(cu?cu.name:'')}</span><span>${T.tot}: <b>${fmtv(K.T)}${cs}</b></span></div>
  <div class="pmid"><div class="meth">
    <div class="mrow"><button class="mb ${P.f==='card'?'':'on'}" onclick="payMeth('cash')">💶 ${T.cash}</button><div class="mi"><input id="pc_cash" inputmode="decimal" value="${P.cash===''?'':esc(String(P.cash))}" oninput="payType('cash',this.value)" onfocus="P.f='cash'"><span onclick="payClr('cash')">✕</span></div></div>
    <div class="mrow"><button class="mb ${P.f==='card'?'on':''}" onclick="payMeth('card')">💳 ${T.pin}</button><div class="mi"><input id="pc_card" inputmode="decimal" value="${P.card===''?'':esc(String(P.card))}" oninput="payType('card',this.value)" onfocus="P.f='card'"><span onclick="payClr('card')">✕</span></div></div>
    <div class="pbox"><div>${T.due}: <b>${fmtv(K.T)}${cs}</b></div>${K.cardA>0?`<div>${T.pin}: ${fmtv(K.cardA)}</div>`:''}${K.Rc>0.004&&Math.abs(K.Rcr-K.Rc)>0.004?`<div class="muted" style="color:#cdd">${T.cash} (${Math.abs(K.Rcr-K.Rc)>0?(K.Rcr<K.Rc?'−':'+')+fmtv(Math.abs(K.Rcr-K.Rc)):''}): <b>${fmtv(K.Rcr)}</b></div>`:''}${K.done?'':`<div class="pr_">${T.rest}: <b>${fmtv(K.rest)}${cs}</b></div>`}</div>
    ${cCust&&!K.done?`<button class="mb" style="font-size:16px;padding:10px" onclick="payDebtScr()">📒 ${T.debt}</button>`:''}</div>
   <div class="pick"><h4>${T.pick}</h4><div class="den"><div class="dg">${D.c.map((v)=>`<button onclick="payDen(${v})">${coinSvg(v)}</button>`).join('')}</div><div class="dg">${D.n.map((v,i)=>`<button onclick="payDen(${v})">${noteSvg(v,i)}</button>`).join('')}</div></div></div>
   <div class="rt"><div><h4>${T.with}</h4><div class="pbox"><div class="tp">${tape.map(([v,n])=>`<button onclick="payDen(${v},-1)">${mini(+v)} ×${n}</button>`).join('')}</div><div class="pbig" style="margin-top:6px">${P.cash!==''?fmtv(num(P.cash)):''}</div></div></div>
    <div><h4>${T.chg}</h4><div class="pbox"><div class="pbig ${K.change>0?'pg_':''}">${K.change>0?fmtv(K.change)+cs:'0,00'}</div><div class="tp" style="margin-top:6px">${K.change>0?brk(K.change).map(([v,n])=>`<span style="display:flex;align-items:center;gap:3px;background:#ffffff22;border-radius:6px;padding:2px 6px">${mini(v)} ×${n}</span>`).join(''):''}</div></div></div></div></div>
  <div class="pbot"><button class="sm" onclick="payReset()">${T.reset}</button><button onclick="payClose()">⟵ ${T.back}</button><button class="fin" id="pc_fin" ${K.done?'':'disabled'} onclick="payFin()">✓ ${T.fin}</button></div>`;
  window.payLive={total:K.T,cash:K.cashT,card:K.cardA,change:K.change,rest:K.rest,done:K.done}; try{ custUpdate(); }catch(e){}
  if(keep==='pc_cash'||keep==='pc_card'){ const e=document.getElementById(keep); if(e){ e.focus(); try{ e.setSelectionRange(sel,sel); }catch(x){} } } else if(first){ const e=document.getElementById('pc_cash'); if(e) e.focus(); }
}
function payType(w,v){ v=String(v).replace(',','.'); P[w]=v.trim(); if(w==='cash') P.tape={}; payDraw(); }
function payClr(w){ P[w]=''; if(w==='cash') P.tape={}; payDraw(true); }
function payReset(){ P.cash=''; P.card=''; P.tape={}; payDraw(true); }
function payDen(v,d){ d=d||1; const n=(P.tape[v]||0)+d; if(n<0) return; P.tape[v]=n; P.cash=String(r2(num(P.cash)+d*v)); if(num(P.cash)<=0.0001) P.cash=''; payDraw(); try{ beep(true); }catch(e){} }
function payMeth(m){ const K=payCalc(); P.f=m; if(m==='card'){ const rest=r2(K.T-Math.min(K.cashT,K.T)); P.card=String(rest>0?rest:K.T); if(K.cashT>=K.T-0.004&&K.cashT>0){ /* دفع نقدي كامل: لا شي للبطاقة */ P.card=''; } }
  else { if(P.cash===''||num(P.cash)<=0){ P.cash=String(K.cardA>0?(roundOn()?r2(round05(K.T-K.cardA)):r2(K.T-K.cardA)):(roundOn()?r2(round05(K.T)):K.T)); } }
  payDraw(); }
function payFin(){ const K=payCalc(); if(!K.done) return; const list=[]; if(K.cardA>0.004) list.push({m:'بطاقة',amt:K.cardA}); if(K.Rcr>0.004) list.push({m:'نقداً',amt:K.Rcr});
  pay.list=list; pay.round=r2(K.Rcr-K.Rc); pay.tender=K.Rc>0.004?K.cashT:0; const ch=K.change; payClose(); payFinish(ch); }
function payDebtScr(){ const K=payCalc(); const list=[]; if(K.cardA>0.004) list.push({m:'بطاقة',amt:K.cardA}); const c=Math.min(K.cashT,K.Rcr); if(c>0.004) list.push({m:'نقداً',amt:c}); pay.list=list; pay.round=0; pay.tender=K.cashT; payClose(); payFinish(0,true); }
document.addEventListener('keydown',e=>{ if(!P||!document.getElementById('payov')) return; if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); const K=payCalc(); if(K.done) payFin(); } else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); payClose(); } },true);
/* شاشة الزبون أثناء الدفع: المبلغ، المستلم، الباقي */
(function(){ const o=custUpdate; custUpdate=function(){ o(); if(!_cw||_cw.closed||!window.payLive) return; const d=_cw.document, big=d.getElementById('big'); if(!big) return; const L=window.payLive, c=cur();
  big.innerHTML=`<div id="bq">Totaal</div><div id="bn">${fmt(L.total)}${c}</div>${L.cash>0?`<div id="bq" style="margin-top:14px">Ontvangen contant: ${fmt(L.cash)}</div>`:''}${L.card>0?`<div id="bq">PIN: ${fmt(L.card)}</div>`:''}${L.change>0?`<div id="bq" style="margin-top:12px">Wisselgeld</div><div id="bp">${fmt(L.change)}${c}</div>`:(L.done?'':`<div id="bq" style="margin-top:12px;color:#ffb4b4">Restant: ${fmt(L.rest)}${c}</div>`)}`; }; })();

/* صور العملة الحقيقية: يختارها المستخدم من ملفاته (لكل فئة، أو عدة ملفات دفعة واحدة باسم الفئة مثل 5.png و 0.5.png) */
async function denImgFile(f){ const b=await createImageBitmap(f), k=Math.min(1,360/Math.max(b.width,b.height)), c=document.createElement('canvas'); c.width=Math.round(b.width*k); c.height=Math.round(b.height*k); c.getContext('2d').drawImage(b,0,0,c.width,c.height); return c.toDataURL('image/png'); }
function denImgDlg(){ const cr=db.settings.currency||'€', D=payDens(), all=[...D.c,...D.n]; const m=()=>((db.settings.denImg=db.settings.denImg||{})[cr]=db.settings.denImg[cr]||{});
  modal('🖼 صور العملة — '+esc(cr),`<div class="muted">اختر صورة حقيقية لكل ورقة/قطعة (PNG/JPG). يمكنك اختيار كل الصور دفعة واحدة وتسمية الملفات بالفئة: <b dir="ltr">5.png 10.png 0.5.png 0.05.png</b> (وللقطعة التي تشبه ورقة بنفس القيمة، مثل 1$: <b dir="ltr">c1.png</b>). تُحفظ داخل البرنامج. للأوراق النقدية اليورو: الصور الرسمية «specimen» من موقع البنك المركزي الأوروبي.</div>
   <div class="bar"><label class="big" style="cursor:pointer">📁 اختيار عدة صور<input id="di_all" type="file" accept="image/*" multiple style="display:none"></label><button id="di_clr">🗑 حذف كل الصور</button></div>
   <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:8px">${all.map((v,ix)=>{ const cn=ix<D.c.length, k=(cn&&D.n.includes(v))?'c'+v:String(v); return `<div style="border:1px solid #bbb;border-radius:8px;padding:6px;text-align:center;background:#fff;color:#111">${cn?coinSvg(v):noteSvg(v,D.n.indexOf(v))}<div><b>${denLbl(v)}</b></div><label style="cursor:pointer;color:#1f55a8">اختيار<input type="file" accept="image/*" data-v="${k}" style="display:none"></label>${denImgOf(v,cn)?` · <a href="#" data-x="${k}">حذف</a>`:''}</div>`; }).join('')}</div>`,[{t:'إغلاق'}]);
  setTimeout(()=>{ const ro=()=>{ closeModal(); setTimeout(denImgDlg,50); save(); };
    document.querySelectorAll('input[data-v]').forEach(i=>i.onchange=async()=>{ if(i.files[0]){ m()[i.dataset.v]=await denImgFile(i.files[0]); ro(); } });
    document.querySelectorAll('a[data-x]').forEach(a=>a.onclick=ev=>{ ev.preventDefault(); delete m()[a.dataset.x]; ro(); });
    const al=document.getElementById('di_all'); if(al) al.onchange=async()=>{ let n=0; for(const f of al.files){ let nm=f.name.replace(/\.[^.]+$/,'').replace(',','.'), cn=/^c/i.test(nm); nm=nm.replace(/^c/i,''); const v=parseFloat(nm); const key=all.find(x=>Math.abs(x-v)<1e-9); if(key!=null){ m()[(cn&&D.n.includes(key))?'c'+key:String(key)]=await denImgFile(f); n++; } } posToast('✔ '+n+' / '+al.files.length); ro(); };
    const cl=document.getElementById('di_clr'); if(cl) cl.onclick=()=>{ if(confirm('حذف كل صور هذه العملة؟')){ db.settings.denImg[cr]={}; ro(); } }; },50); }
(function(){ const ov=vSettings; vSettings=function(){ ov.apply(this,arguments); const mn=document.getElementById('main'); if(!mn) return; const d=document.createElement('div'); d.className='box'; d.style.maxWidth='700px'; d.innerHTML=`<h3>🖼 صور العملة بشاشة الدفع</h3><button class="big" onclick="denImgDlg()">اختيار صور الأوراق والقطع</button>`; mn.appendChild(d); }; })();

/* ===== الأجهزة والمزامنة (رئيسي / فرعي) + العمل بدون إنترنت =====
   • الرئيسي: يشغّل خادماً على شبكة المحل فقط (مجاني، لا يحتاج إنترنت). الفرعي يسحب منه المواد والأسعار والعملاء.
   • الفرعي يعمل بدون اتصال: يبيع نقداً ويحفظ الفواتير، وترسل تلقائياً للرئيسي عندما يعود الاتصال.
   • أي تعديل في الرئيسي يظهر عند الفرعي زراً أصفر «تحديث البيانات». التحديث لا يمسّ الفواتير المعلّقة ولا المخرجة. */
const SY_LOCAL=/^(sync|nextSale|nextPurchase|printCfg|drawer|scale|autoPrint|touchKb|lang$|receiptLang|labelH|labelW|bcOpts|custOn|pin$)/;
const SY_MK=['items','categories','customers','suppliers','users','warehouses','costCenters'];
const syCfg=()=>{ const s=db.settings; if(!s.sync) s.sync={role:'',url:'',token:'',port:8765,idx:1,name:'',mv:0,hash:'',applied:0,sent:{sales:{},shifts:{},cashmoves:{},drawerLog:{},customers:{}},devs:{}}; return s.sync; };
const syMasterSettings=()=>{ const o={}; for(const k in db.settings){ if(!SY_LOCAL.test(k)) o[k]=db.settings[k]; } return o; };
let syDirty=true, syOn=true, syUpd=0, syBusy=false;
const syStrip=it=>{ const o={}; for(const k in it){ if(!/^(stocks?|batches|serials)$/.test(k)) o[k]=it[k]; } return o; };
function syHash(){
  const cu2=db.customers.map(c=>{ const o={}; for(const k in c){ if(!/^(points|pts|zpoints|loy.*)$/i.test(k)) o[k]=c[k]; } return o; });
  const str=JSON.stringify([db.items.map(syStrip),db.categories,cu2,db.suppliers,db.users,db.warehouses,db.costCenters,syMasterSettings()]);
  let h=5381; for(let i=0;i<str.length;i++){ h=((h<<5)+h+str.charCodeAt(i))|0; } return h+':'+str.length;
}
function syCheck(){ const c=syCfg(); if(c.role!=='main'||!syDirty) return; syDirty=false; const h=syHash(); if(h!==c.hash){ c.hash=h; c.mv=(c.mv||0)+1; } }
const _save3=save; save=function(){ _save3(); syDirty=true; };

/* ---- الجهاز الرئيسي: يخدم الأجهزة الفرعية ---- */
function syIngest(b){
  const c=syCfg(), dev=b.dev||{}, R=b.recs||{}; c.devs=c.devs||{}; c.devs[dev.idx||0]={name:dev.name||'',last:nowStr()};
  const ack={sales:[],shifts:[],cashmoves:[],drawerLog:[],customers:[]};
  (R.customers||[]).forEach(x=>{ if(!db.customers.some(z=>z.id===x.id)) db.customers.push(x); ack.customers.push(x.id); });
  (R.shifts||[]).forEach(x=>{ const i=db.shifts.findIndex(z=>z.id===x.id); if(i>=0) db.shifts[i]=x; else db.shifts.push(x); ack.shifts.push(x.id); });
  (R.cashmoves||[]).forEach(x=>{ if(!db.cashmoves.some(z=>z.id===x.id)) db.cashmoves.push(x); ack.cashmoves.push(x.id); });
  (R.drawerLog||[]).forEach(x=>{ const g=JSON.stringify(x); if(!db.drawerLog.some(z=>JSON.stringify(z)===g)) db.drawerLog.push(x); ack.drawerLog.push(g); });
  let n=0; (R.sales||[]).forEach(x=>{ if(!db.sales.some(z=>z.id===x.id)){ saleStockOut(x); db.sales.push(x); n++; } ack.sales.push(x.id); });
  save(); if(n&&typeof posToast==='function') posToast('وصلت '+n+' فاتورة من '+(dev.name||'جهاز فرعي'));
  return {ok:true,ack,mv:c.mv};
}
const SY_VIEWS=['sales','purchases','items','parties','expenses','payroll','shifts','reports','settings'];
const SY_VN={sales:'فواتير المبيعات',purchases:'فواتير الشراء',items:'المواد والتصنيفات',parties:'الزبائن والموردون',expenses:'المصاريف',payroll:'الرواتب',shifts:'الورديات',reports:'التقارير',settings:'الإعدادات'};
function syGate(did,name,idx){
  const c=syCfg(); c.reg=c.reg||{}; if(!did) return {ok:false,err:'old-version'};
  let r=c.reg[did]; if(!r){ r=c.reg[did]={name:name||'جهاز',idx:idx||0,status:'pending',perms:null,first:nowStr(),last:nowStr()}; save(); setTimeout(()=>{ try{ syPendingNotify(did); }catch(e){} },50); }
  r.last=nowStr(); if(name) r.name=name; if(idx) r.idx=idx;
  if(r.status==='pending') return {ok:false,err:'pending'}; if(r.status==='blocked') return {ok:false,err:'blocked'}; return null; }
window.syncServe=async function(url,body){
  const c=syCfg(); if(c.role!=='main') return {ok:false,err:'not-main'};
  const [path,qs]=String(url||'').split('?'); const q=new URLSearchParams(qs||'');
  let b={}; try{ b=body?JSON.parse(body):{}; }catch(e){}
  const dev=b.dev||{}; const did=q.get('d')||dev.did, nm=q.get('n')||dev.name, ix=num(q.get('i')||dev.idx);
  syCheck();
  if(path==='/ping') return {ok:true,mv:c.mv,t:Date.now(),shop:db.settings.company};
  const g=syGate(did,nm,ix); if(g) return Object.assign({mv:c.mv,shop:db.settings.company},g);
  const rg=c.reg[did]; const perms=Array.isArray(rg.perms)?rg.perms:SY_VIEWS.slice(0,0).concat(['sales','items','parties']);
  if(path==='/ver') return {ok:true,mv:c.mv,t:Date.now(),shop:db.settings.company,perms};
  if(path==='/pull'){ const d={}; SY_MK.forEach(k=>d[k]=db[k]); d.settings=syMasterSettings(); return {ok:true,mv:c.mv,data:d,perms}; }
  if(path==='/push'){ const r=syIngest(b); return r; }
  return {ok:false,err:'unknown'};
};
function syPendingNotify(did){
  const c=syCfg(), r=(c.reg||{})[did]; if(!r||r.status!=='pending') return;
  if(typeof posToast==='function') posToast('🔔 جهاز جديد يطلب الربط: '+r.name);
  const m=document.getElementById('modal'); if(m&&m.style.display==='flex') return;
  modal('🔔 طلب ربط جهاز جديد',`<div style="font-size:18px;text-align:center;padding:12px">الجهاز <b>${esc(r.name)}</b> يطلب الاتصال بهذا الجهاز الرئيسي.<br><span class="muted">وقت الطلب: ${esc(r.first)}</span></div><div class="muted">إذا لم تكن تعرف هذا الجهاز اضغط «رفض».</div>`,
    [{t:'✅ موافقة وتحديد الصلاحيات',big:1,fn:()=>{ setTimeout(()=>syDevPerms(did),50); }},{t:'⛔ رفض',fn:()=>{ r.status='blocked'; save(); }},{t:'لاحقاً'}]);
}
function syDevPerms(did){
  const c=syCfg(), r=c.reg[did]; if(!r) return; const cur=Array.isArray(r.perms)?r.perms:['sales','items','parties'];
  modal('⚙ صلاحيات الجهاز: '+r.name,`<div class="muted" style="margin-bottom:6px">ما يستطيع هذا الجهاز رؤيته وفتحه. (الكاشير مسموح دائماً). هذه صلاحيات الجهاز، ويضاف لها صلاحيات كل مستخدم: المستخدم لا يتجاوز صلاحيات الجهاز.</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px">${SY_VIEWS.map(v=>`<label style="display:flex;gap:8px;align-items:center;background:#f1f5fb;border:1px solid #bcd;border-radius:10px;padding:10px"><input type="checkbox" class="dp_v" value="${v}" style="width:auto" ${cur.includes(v)?'checked':''}> ${SY_VN[v]}</label>`).join('')}</div>`,
    [{t:r.status==='approved'?'حفظ':'✅ موافقة وحفظ',big:1,fn:()=>{ r.perms=[...document.querySelectorAll('.dp_v:checked')].map(x=>x.value); r.status='approved'; save(); setTimeout(syDlg,50); }},{t:'إلغاء'}]);
}
function syDevAct(did,act){ const c=syCfg(), r=(c.reg||{})[did]; if(!r) return;
  if(act==='perms') return syDevPerms(did);
  if(act==='approve') return syDevPerms(did);
  if(act==='block'){ r.status='blocked'; } else if(act==='unblock'){ r.status='pending'; } else if(act==='del'){ if(!confirm('حذف هذا الجهاز من القائمة؟ سيحتاج موافقة جديدة إذا حاول الاتصال.')) return; delete c.reg[did]; }
  save(); syDlg(); }

/* ---- الجهاز الفرعي ---- */
async function syFetch(path,body){
  const c=syCfg(); if(!c.did){ c.did='d'+uid()+Date.now().toString(36); save(); }
  path+=(path.includes('?')?'&':'?')+'d='+encodeURIComponent(c.did)+'&n='+encodeURIComponent(c.name||'')+'&i='+(c.idx||0); const base=(/^https?:/.test(c.url)?c.url:'http://'+c.url).replace(/\/+$/,''); const url=base+path;
  try{
    if(window.api&&window.api.syncFetch){ const r=await window.api.syncFetch({url,method:body?'POST':'GET',token:c.token,body:body?JSON.stringify(body):undefined,timeout:7000}); return r&&r.ok&&r.status===200?r.json:null; }
    const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),7000);
    const r=await fetch(url,{method:body?'POST':'GET',headers:{'x-token':c.token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:ctl.signal}); clearTimeout(t);
    return r.ok?await r.json():null;
  }catch(e){ return null; }
}
function syPend(){
  const c=syCfg(), S=c.sent=c.sent||{}; ['sales','shifts','cashmoves','drawerLog','customers'].forEach(k=>S[k]=S[k]||{});
  return { sales:db.sales.filter(x=>!S.sales[x.id]).slice(0,150), shifts:db.shifts.filter(x=>S.shifts[x.id]!==JSON.stringify(x)), cashmoves:db.cashmoves.filter(x=>!S.cashmoves[x.id]),
    drawerLog:db.drawerLog.filter(x=>!S.drawerLog[JSON.stringify(x)]), customers:db.customers.filter(x=>!S.customers[x.id]) };
}
const syPendN=r=>r.sales.length+r.shifts.length+r.cashmoves.length+r.drawerLog.length+r.customers.length;
function syBase(){ const c=syCfg(), S=c.sent={sales:{},shifts:{},cashmoves:{},drawerLog:{},customers:{}}; db.sales.forEach(x=>S.sales[x.id]=1); db.shifts.forEach(x=>S.shifts[x.id]=JSON.stringify(x)); db.cashmoves.forEach(x=>S.cashmoves[x.id]=1); db.drawerLog.forEach(x=>S.drawerLog[JSON.stringify(x)]=1); db.customers.forEach(x=>S.customers[x.id]=1); }
async function syPush(){
  const rec=syPend(); if(!syPendN(rec)) return true; const c=syCfg(), S=c.sent;
  const r=await syFetch('/push',{dev:{idx:c.idx,name:c.name},recs:rec}); if(!r||!r.ok) return false;
  r.ack.sales.forEach(id=>S.sales[id]=1); r.ack.cashmoves.forEach(id=>S.cashmoves[id]=1); r.ack.drawerLog.forEach(g=>S.drawerLog[g]=1); r.ack.customers.forEach(id=>S.customers[id]=1);
  rec.shifts.forEach(x=>{ if(r.ack.shifts.includes(x.id)) S.shifts[x.id]=JSON.stringify(x); });
  save(); return true;
}
/* تحديث البيانات: المواد والأسعار تتحدث في الفاتورة المفتوحة فقط؛ المعلّقة والمخرجة تبقى كما هي */
async function syApply(auto){
  const c=syCfg(); await syPush(); const r=await syFetch('/pull'); if(!r||!r.ok){ if(!auto&&typeof posToast==='function') posToast('تعذّر الاتصال بالجهاز الرئيسي'); return false; }
  const d=r.data||{}, keepId=cu&&cu.id, wh=cu&&cu.wh;
  SY_MK.forEach(k=>{ if(Array.isArray(d[k])) db[k]=d[k]; });
  Object.keys(d.settings||{}).forEach(k=>{ if(!SY_LOCAL.test(k)) db.settings[k]=d.settings[k]; });
  if(!db.warehouses.length) db.warehouses.push({id:'w1',name:'المستودع الرئيسي',cc:''});
  db.items.forEach(i=>{ if(!i.stocks){ i.stocks={}; i.stocks[db.warehouses[0].id]=num(i.stock); } });
  if(keepId){ const u=db.users.find(x=>x.id===keepId); if(u){ cu=u; cu.wh=wh||cu.wh; } }
  (typeof cart!=='undefined'?cart:[]).forEach(l=>{ if(!l.cl||l.manual||l.retOf||l.vid||l.qty<0) return; const it=itemById(l.itemId); if(!it) return; l.price=curPrice(it); l.lp=num(it.price); l.cost=it.cost; l.vat=itemVat(it); l.fz=false; delete l.np; });
  c.applied=r.mv; if(Array.isArray(r.perms)) c.dperm=r.perms; syUpd=0; save(); syUI();
  try{ if(view==='cashier'&&typeof cartRender==='function') cartRender(); else if(typeof nav==='function'&&view) nav(view); }catch(e){}
  if(!auto&&typeof posToast==='function') posToast('تم تحديث البيانات من الجهاز الرئيسي');
  return true;
}
async function syTick(){
  const c=syCfg(); if(c.role!=='client'||syBusy) return; syBusy=true;
  try{ const v=await syFetch('/ver'); syOn=!!(v&&v.ok); c.state=v?(v.ok?'ok':(v.err||'err')):(c.state==='pending'||c.state==='blocked'?c.state:'off'); if(v&&v.ok&&Array.isArray(v.perms)){ if(JSON.stringify(c.dperm)!==JSON.stringify(v.perms)){ c.dperm=v.perms; save(); try{ if(!can(view)&&typeof nav==='function') nav('cashier'); }catch(e){} } }
    if(syOn){ await syPush(); if(v.mv>(c.applied||0)){ if(!c.applied) await syApply(true); else syUpd=v.mv; } else syUpd=0; }
    syUI();
  }finally{ syBusy=false; }
}
setInterval(()=>{ try{ syTick(); }catch(e){} },8000);

/* ---- الواجهة: الزر الأصفر وشريط الحالة ---- */
const syNoNet=()=>typeof navigator!=='undefined'&&navigator.onLine===false;
const syCardBlocked=()=>syNoNet()&&db.settings.offCard!==false;
function syUI(){
  if(!db) return; const c=syCfg(); let b=document.getElementById('syBtn'), s=document.getElementById('syStat');
  if(!b){ b=document.createElement('button'); b.id='syBtn'; b.onclick=()=>syApply(); b.style.cssText='position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:200;background:#ffd43b;color:#4a3900;border:2px solid #e0a800;border-radius:10px;padding:8px 18px;font-weight:bold;font-size:15px;cursor:pointer;box-shadow:0 2px 8px #0005;display:none'; document.body.appendChild(b); }
  if(!s){ s=document.createElement('div'); s.id='syStat'; s.style.cssText='position:fixed;bottom:6px;left:6px;z-index:150;font-size:12px;padding:3px 9px;border-radius:12px;color:#fff;display:none;pointer-events:none'; document.body.appendChild(s); }
  const show=c.role==='client'&&syUpd>0; b.style.display=show?'block':'none'; b.textContent='🟡 تحديث البيانات — هناك تعديل في الجهاز الرئيسي';
  let msg='', col='';
  const pend=c.role==='client'?syPendN(syPend()):0;
  if(syNoNet()){ msg='🔴 بدون إنترنت — الدفع نقداً فقط'; col='#c0392b'; }
  if(c.role==='client'&&!syOn){ msg=(msg?msg+' · ':'')+'🟠 غير متصل بالجهاز الرئيسي'+(pend?' — '+pend+' بانتظار الإرسال':''); col=col||'#d9730d'; }
  else if(c.role==='client'&&pend){ msg=(msg?msg+' · ':'')+'⏳ جاري إرسال '+pend; col=col||'#2b6cb0'; }
  s.style.display=msg?'block':'none'; s.textContent=msg; s.style.background=col||'#444';
  let ov=document.getElementById('syWait'); const st=c.role==='client'?c.state:'';
  if(st==='pending'||st==='blocked'||st==='old-version'){ if(!ov){ ov=document.createElement('div'); ov.id='syWait'; ov.style.cssText='position:fixed;inset:0;z-index:9500;background:rgba(20,30,50,.94);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;font-family:Segoe UI,Tahoma,Arial,sans-serif;padding:20px'; document.body.appendChild(ov); }
    ov.innerHTML=`<div style="font-size:64px">${st==='blocked'?'⛔':'⏳'}</div><div style="font-size:26px;font-weight:bold">${st==='blocked'?'تم حظر هذا الجهاز من الجهاز الرئيسي':st==='old-version'?'الجهاز الرئيسي يحتاج تحديثاً لنفس الإصدار':'بانتظار موافقة الجهاز الرئيسي'}</div><div style="font-size:17px;opacity:.85">${st==='pending'?'تم إرسال طلب الربط باسم «'+esc(c.name||'')+'». وافق عليه من الجهاز الرئيسي (الأجهزة والمزامنة).':''}</div><button style="font-size:18px;padding:10px 22px;border-radius:12px" onclick="syWaitCancel()">إلغاء الربط والعمل كجهاز مستقل</button>`; }
  else if(ov) ov.remove();
}
function syWaitCancel(){ const c=syCfg(); c.role=''; c.state=''; save(); const o=document.getElementById('syWait'); if(o) o.remove(); syUI(); }
window.addEventListener('online',()=>{ syUI(); try{ syTick(); }catch(e){} });
window.addEventListener('offline',syUI);
setInterval(()=>{ try{ if(db) syUI(); }catch(e){} },5000);

/* ---- منع البطاقة بدون إنترنت (نقدي فقط) ---- */
(function(){
  const warn=()=>{ posToast('بدون إنترنت — الدفع نقداً فقط'); };
  const q=payQuick; payQuick=function(m){ if(m==='بطاقة'&&syCardBlocked()) return warn(); if(m==='بطاقة'&&pinNeedConfirm()) return pinAsk(r2(calc(cart,curDisc()).total),()=>q(m)); return q(m); };
  const pm=payMeth; payMeth=function(m){ if(m==='card'&&syCardBlocked()) return warn(); return pm.apply(this,arguments); };
  const pc=payCard; payCard=function(){ if(syCardBlocked()) return warn(); return pc.apply(this,arguments); };
  const pf=payFin; payFin=function(){ const K=payCalc(); if(K.done&&K.cardA>0.004){ if(syCardBlocked()) return warn(); if(pinNeedConfirm()&&!window._pinOk) return pinAsk(K.cardA,()=>{ window._pinOk=true; try{ pf.apply(this,arguments); } finally{ window._pinOk=false; } }); } return pf.apply(this,arguments); };
})();

/* ---- جهاز البطاقة (PIN): إرسال المبلغ وانتظار التأكيد. الاتصال الفعلي بـ Worldline غير مفعّل (يحتاج الجهاز ووثائقه) ---- */
const pinNeedConfirm=()=>(db.settings.pin||'manual')==='confirm';
function pinAsk(amt,ok){
  modal('جهاز البطاقة',`<div style="text-align:center;padding:10px"><div style="font-size:15px;color:#666">المبلغ المطلوب على الجهاز</div><div style="font-size:42px;font-weight:bold;margin:8px 0">${fmt(amt)} ${cur()}</div><div class="muted">اطلب من الزبون الدفع على جهاز البطاقة، ثم اضغط النتيجة.</div></div>`,
    [{t:'✔ تمّت الموافقة',big:1,fn:()=>{ setTimeout(()=>ok(),30); }},{t:'✖ رُفضت / إلغاء'}]);
}

/* ---- نافذة الإعدادات ---- */
async function syDlg(){
  const c=syCfg(); let ips=[]; try{ if(window.api&&api.syncIps) ips=await api.syncIps(); }catch(e){}
  const ST={pending:['⏳ بانتظار الموافقة','#d9730d'],approved:['✅ مفعّل','#2b8a3e'],blocked:['⛔ محظور','#c0392b']};
  const devs=Object.entries(c.reg||{}).map(([did,d])=>{ const s=ST[d.status]||ST.pending; return `<tr><td>${esc(d.name||'')}</td><td style="color:${s[1]};font-weight:bold">${s[0]}</td><td>${esc(d.last||'')}</td><td>${d.status==='approved'?`<button onclick="syDevAct('${did}','perms')">⚙ صلاحيات</button> <button onclick="syDevAct('${did}','block')">⛔ حظر</button>`:d.status==='blocked'?`<button onclick="syDevAct('${did}','unblock')">↩ رفع الحظر</button>`:`<button class="big" onclick="syDevAct('${did}','approve')">✅ موافقة</button> <button onclick="syDevAct('${did}','block')">⛔ رفض</button>`} <button onclick="syDevAct('${did}','del')">🗑</button></td></tr>`; }).join('');
  let di=null; try{ if(window.api&&api.dataInfo) di=await api.dataInfo(); }catch(e){}
  modal('🔗 الأجهزة والمزامنة',`
    <label class="f"><span>دور هذا الجهاز</span><select id="sy_r"><option value="" ${!c.role?'selected':''}>مستقل (جهاز واحد)</option><option value="main" ${c.role==='main'?'selected':''}>رئيسي (فيه كل البيانات)</option><option value="client" ${c.role==='client'?'selected':''}>فرعي (يسحب من الرئيسي)</option></select></label>
    <div id="sy_m" style="display:${c.role==='main'?'block':'none'}"><div class="bar"><label class="f"><span>المنفذ</span><input id="sy_p" type="number" value="${c.port||8765}" style="width:90px"></label><label class="f"><span>رمز الاقتران</span><input id="sy_t1" value="${esc(c.token||String(Math.floor(100000+Math.random()*900000)))}" style="width:120px"></label></div>
      <div class="muted">عنوان هذا الجهاز لإدخاله في الأجهزة الفرعية: <b dir="ltr">${ips.length?ips.map(x=>esc(x+':'+(c.port||8765))).join(' &nbsp; '):'(يظهر داخل البرنامج المثبّت)'}</b></div>
      <div class="muted" style="margin-top:6px">الأجهزة الفرعية لا تعمل إلا بعد موافقتك هنا، وتحدد لكل جهاز ما يراه.</div>${devs?`<table style="margin-top:6px"><tr><th>الجهاز</th><th>الحالة</th><th>آخر اتصال</th><th></th></tr>${devs}</table>`:'<div class="muted" style="margin-top:6px">لا توجد أجهزة فرعية بعد.</div>'}</div>
    <div id="sy_c" style="display:${c.role==='client'?'block':'none'}"><div class="bar"><label class="f"><span>عنوان الرئيسي (مثال 192.168.1.10:8765)</span><input id="sy_u" value="${esc(c.url||'')}" dir="ltr"></label><label class="f"><span>الرمز</span><input id="sy_t2" value="${esc(c.token||'')}" style="width:110px"></label></div>
      <div class="bar"><label class="f"><span>رقم هذا الجهاز (1–9)</span><input id="sy_i" type="number" min="1" max="9" value="${c.idx||1}" style="width:80px"></label><label class="f"><span>اسم الجهاز</span><input id="sy_n" value="${esc(c.name||'')}" placeholder="مثال: كاشير 2"></label><button onclick="syTest()">اختبار الاتصال</button></div>
      <div class="muted">⚠ الجهاز الفرعي يأخذ المواد والأسعار والعملاء من الرئيسي. عدّل المواد من الرئيسي فقط. أرقام فواتير هذا الجهاز تبدأ برقمه (مثال الجهاز 2 ← S200001).</div></div>
    ${di?`<hr><div><b>💾 مكان حفظ البيانات في هذا الجهاز</b> <span class="muted">(الحسابات، المواد، الفواتير، الصور… كلها)</span><div dir="ltr" style="background:#eef3fb;border:1px solid #bcd;border-radius:8px;padding:6px 10px;margin:6px 0;word-break:break-all">${esc(di.dir)}</div><div class="bar"><button onclick="dataChoose()">📁 تغيير مكان الحفظ…</button>${di.custom?'<button onclick="dataReset()">↩ الرجوع للمكان الافتراضي</button>':''}<span class="muted">${(di.size/1048576).toFixed(1)} MB</span></div><div class="muted">اختر مجلداً على قرص أو شبكة (مثل مجلد مشترك) ليحفظ فيه الجهاز الرئيسي كل البيانات.</div></div>`:''}
    <hr><label class="f"><span>جهاز البطاقة (PIN)</span><select id="sy_pin"><option value="manual" ${(db.settings.pin||'manual')==='manual'?'selected':''}>يدوي (تسجيل «بطاقة» فقط)</option><option value="confirm" ${db.settings.pin==='confirm'?'selected':''}>شاشة «بانتظار الجهاز» ثم تأكيد الموافقة</option></select></label>
    <label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="sy_oc" style="width:auto" ${db.settings.offCard!==false?'checked':''}> عند انقطاع الإنترنت: منع الدفع بالبطاقة (نقداً فقط)</label>`,
    [{t:'حفظ',big:1,fn:()=>{ return sySave(); }},{t:'إغلاق'}]);
  setTimeout(()=>{ const r=document.getElementById('sy_r'); if(r) r.onchange=()=>{ document.getElementById('sy_m').style.display=r.value==='main'?'block':'none'; document.getElementById('sy_c').style.display=r.value==='client'?'block':'none'; }; },30);
}
async function syTest(){ const c=syCfg(); const old=[c.url,c.token]; c.url=val('sy_u').trim(); c.token=val('sy_t2').trim(); const v=await syFetch('/ver'); c.url=old[0]; c.token=old[1]; alert(v&&v.err==='pending'?'✔ وصل الطلب للجهاز الرئيسي — بانتظار موافقته (يظهر له إشعار).':v&&v.err==='blocked'?'⛔ هذا الجهاز محظور من الجهاز الرئيسي.':v&&v.ok?'✔ الاتصال ناجح — '+(v.shop||''):'✖ تعذّر الاتصال. تحقق من العنوان والرمز وأن الرئيسي يعمل (وأن جدار الحماية سمح بالمنفذ).'); }
function sySave(){
  const c=syCfg(), role=val('sy_r'); db.settings.pin=val('sy_pin'); db.settings.offCard=document.getElementById('sy_oc').checked;
  if(role==='main'){ c.token=val('sy_t1').trim()||String(Math.floor(100000+Math.random()*900000)); c.port=num(val('sy_p'))||8765; c.role='main'; syDirty=true; syCheck(); if(window.api&&api.syncStart) api.syncStart({port:c.port,token:c.token}); }
  else if(role==='client'){
    const u=val('sy_u').trim(), t=val('sy_t2').trim(); if(!u||!t){ alert('اكتب عنوان الرئيسي والرمز'); return false; }
    if(c.role!=='client'&&!confirm('سيتم استبدال المواد والعملاء والأسعار في هذا الجهاز ببيانات الجهاز الرئيسي. متابعة؟')) return false;
    const was=c.role; c.url=u; c.token=t; c.idx=Math.min(9,Math.max(1,num(val('sy_i'))||1)); c.name=val('sy_n').trim()||('جهاز '+c.idx); c.role='client';
    if(was!=='client'){ syBase(); c.applied=0; } db.settings.nextSale=Math.max(num(db.settings.nextSale),c.idx*100000+1);
    if(window.api&&api.syncStop) api.syncStop(); setTimeout(()=>syTick(),300);
  } else { c.role=''; if(window.api&&api.syncStop) api.syncStop(); syUpd=0; }
  save(); syUI(); posToast('تم حفظ إعدادات الأجهزة');
}
/* الجهاز الفرعي لا يعدّل المواد (التعديل يُفقد عند التحديث) */
(function(){ const f=itemForm; itemForm=function(){ if(syCfg().role==='client'){ posToast('هذا جهاز فرعي — عدّل المواد من الجهاز الرئيسي'); return; } return f.apply(this,arguments); }; })();
/* بعد كل فاتورة: إرسال فوري إذا كان الاتصال متاحاً */
(function(){ const f=payFinish; payFinish=function(){ const r=f.apply(this,arguments); setTimeout(()=>{ try{ syTick(); }catch(e){} },400); return r; }; })();
window.addEventListener('load',()=>setTimeout(()=>{ try{ const c=syCfg(); if(c.role==='main'&&window.api&&api.syncStart) api.syncStart({port:c.port,token:c.token}); if(c.role==='client') syTick(); syUI(); }catch(e){} },2000));

/* ===== موافقة المدير للعمليات الحساسة (مطفأة افتراضياً — يفعّلها المدير من الإعدادات) ===== */
const MGR_OPS={del:'حذف سطر من الفاتورة',clear:'إلغاء الفاتورة كلها',disc:'الخصومات',price:'تغيير سعر سطر يدوياً',ret:'المرتجعات',drawer:'فتح الدرج بدون بيع',heldDel:'حذف فاتورة معلّقة'};
const mgrCfg=()=>{ const s=db.settings; if(!s.mgrApp) s.mgrApp={on:false,ops:{del:true,clear:true,disc:true,price:true,ret:true,drawer:true,heldDel:true}}; return s.mgrApp; };
async function mgrVerify(id,pw){
  id=String(id||'').trim().toLowerCase(); const a=db.account;
  if(a&&id===String(a.email||'').toLowerCase()) return (await hashPass(pw,a.salt))===a.hash?{name:a.company.name}:null;
  const x=db.users.find(u=>String(u.username||'').toLowerCase()===id&&u.role==='manager'); if(x&&x.salt&&(await hashPass(pw,x.salt))===x.hash) return {name:x.name};
  return null;
}
function mgrGuard(op,label,fn){
  const c=mgrCfg(); if(!c.on||!c.ops[op]||(cu&&cu.role==='manager')) return fn();
  modal('🔐 موافقة المدير — '+(label||MGR_OPS[op]),`<p class="muted">هذه العملية تحتاج موافقة المدير. أدخل بيانات المدير:</p><label class="f"><span>البريد / اسم المستخدم</span><input id="mg_u" dir="ltr" autocomplete="off"></label><label class="f"><span>كلمة السر</span><input id="mg_p" type="password"></label>`,
    [{t:'موافقة',big:1,fn:()=>{ const u=val('mg_u'), p=val('mg_p'); (async()=>{ const r=await mgrVerify(u,p); if(!r){ alert('بيانات المدير غير صحيحة'); return; } (db.mgrLog=db.mgrLog||[]).push({t:nowStr(),op:MGR_OPS[op]||op,by:cu?cu.name:'',ok:r.name}); save(); closeModal(); fn(); })(); return false; }},{t:'إلغاء'}]);
  setTimeout(()=>{ const e=document.getElementById('mg_u'); if(e) e.focus(); },60);
}
(function(){
  const g=(name,op,label)=>{ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ const a=arguments, self=this; return mgrGuard(op,label,()=>f.apply(self,a)); }; };
  cartDel=(f=>function(){ const a=arguments,s=this; return mgrGuard('del','حذف سطر',()=>f.apply(s,a)); })(cartDel);
  cancelAll=(f=>function(){ const a=arguments,s=this; return mgrGuard('clear','إلغاء الفاتورة كلها',()=>f.apply(s,a)); })(cancelAll);
  opDisc=(f=>function(){ const a=arguments,s=this; return mgrGuard('disc','خصم على سطر',()=>xfDiscRun(f,a,s)); })(opDisc);
  opTotDisc=(f=>function(){ const a=arguments,s=this; return mgrGuard('disc','خصم على الفاتورة',()=>xfDiscRun(f,a,s)); })(opTotDisc);
  opPrice=(f=>function(){ const a=arguments,s=this; return mgrGuard('price','تغيير السعر',()=>f.apply(s,a)); })(opPrice);
  lineReturn=(f=>function(){ const a=arguments,s=this; return mgrGuard('ret','مرتجع',()=>f.apply(s,a)); })(lineReturn);
  returnFrom=(f=>function(){ const a=arguments,s=this; return mgrGuard('ret','مرتجع فاتورة',()=>f.apply(s,a)); })(returnFrom);
  drawerOpen=(f=>function(){ const a=arguments,s=this; return mgrGuard('drawer','فتح الدرج',()=>f.apply(s,a)); })(drawerOpen);
  delHeld=(f=>function(){ const a=arguments,s=this; return mgrGuard('heldDel','حذف فاتورة معلّقة',()=>f.apply(s,a)); })(delHeld);
})();
function mgrDlg(){
  if(!(cu&&cu.role==='manager')) return alert('هذه الإعدادات للمدير فقط');
  const c=mgrCfg(), log=(db.mgrLog||[]).slice(-15).reverse();
  modal('🔐 موافقة المدير للعمليات الحساسة',`<label style="display:flex;gap:8px;align-items:center;font-size:17px"><input type="checkbox" id="mg_on" style="width:auto" ${c.on?'checked':''}> تشغيل موافقة المدير</label>
    <div class="muted" style="margin:6px 0">عند التشغيل: الكاشير غير المدير يحتاج إدخال بيانات المدير قبل العمليات المحدّدة. المدير نفسه لا يُسأل.</div>
    ${Object.entries(MGR_OPS).map(([k,t])=>`<label style="display:flex;gap:8px;align-items:center;margin:3px 0"><input type="checkbox" class="mg_o" data-k="${k}" style="width:auto" ${c.ops[k]?'checked':''}> ${t}</label>`).join('')}
    ${log.length?`<hr><b>آخر الموافقات</b><table>${log.map(l=>`<tr><td>${esc(l.t)}</td><td>${esc(l.op)}</td><td>${esc(l.by)}</td><td>${esc(l.ok)}</td></tr>`).join('')}</table>`:''}`,
    [{t:'حفظ',big:1,fn:()=>{ c.on=document.getElementById('mg_on').checked; document.querySelectorAll('.mg_o').forEach(e=>c.ops[e.dataset.k]=e.checked); save(); posToast(c.on?'موافقة المدير: مفعّلة':'موافقة المدير: متوقفة'); }},{t:'إغلاق'}]);
}

/* ===== ميزات إضافية (كلها مقفولة افتراضياً — يفعّلها المدير من ☰ ← ⚙ ميزات إضافية) ===== */
const xfCfg=()=>{ const s=db.settings; if(!s.xf) s.xf={expiry:{on:false,days:7},maxDisc:{on:false,pct:10},packs:{on:false},qr:{on:false,label:'Wero / iDEAL',img:''}}; const x=s.xf; x.expiry=x.expiry||{on:false,days:7}; x.maxDisc=x.maxDisc||{on:false,pct:10}; x.packs=x.packs||{on:false}; x.qr=x.qr||{on:false,label:'Wero / iDEAL',img:''}; return x; };
/* 1) خصم أقصى لغير المدير: يُتراجع عن الخصم إذا تجاوز النسبة */
function xfDiscRun(f,a,self){
  const c=xfCfg().maxDisc; if(!c.on||(cu&&cu.role==='manager')) return f.apply(self,a);
  const snap=JSON.stringify([cart.map(l=>[l.dpct,l.damt]),cDiscount,cDiscPct]); const r=f.apply(self,a);
  const mx=num(c.pct), sub=cart.reduce((t,l)=>t+r2(l.qty*l.price),0); let bad=false;
  cart.forEach(l=>{ const b=r2(l.qty*l.price)||1; const p=l.dpct?l.dpct:(l.damt?l.damt/b*100:0); if(p>mx+0.0001) bad=true; });
  const tp=cDiscPct?cDiscPct:(cDiscount&&sub?cDiscount/sub*100:0); if(tp>mx+0.0001) bad=true;
  if(bad){ const o=JSON.parse(snap); cart.forEach((l,i)=>{ l.dpct=o[0][i]?o[0][i][0]:undefined; l.damt=o[0][i]?o[0][i][1]:undefined; }); cDiscount=o[1]; cDiscPct=o[2]; cartRender(); posToast('الخصم أعلى من الحد الأقصى ('+mx+'%) — يحتاج المدير'); }
  return r;
}
/* 2) تنبيه المنتجات القريبة من الانتهاء عند البيع (غير المنتهية فقط؛ المنتهية لها تنبيه سابق) */
(function(){ const f=cashierAdd; cashierAdd=function(it,qty){
  try{ const c=xfCfg().expiry; if(c.on&&it&&it.trackExpiry){ const bs=(it.batches||[]).filter(b=>b.wh===cu.wh&&b.qty>0&&b.exp).sort((a,b)=>a.exp<b.exp?-1:1);
    if(bs.length&&bs[0].exp>=today()){ const d=Math.round((new Date(bs[0].exp)-new Date(today()))/864e5); if(d<=num(c.days)&&!confirm('تنبيه: '+it.name+' تنتهي صلاحيتها بعد '+d+' يوم ('+bs[0].exp+'). متابعة البيع؟')) return; } } }catch(e){}
  return f.apply(this,arguments); }; })();
/* 3) عبوات/كراتين بباركود خاص وسعر خاص: مسح باركود العبوة يضيف عدد الوحدات بسعر العبوة */
(function(){ const f=cashierEnter; cashierEnter=function(raw){
  const c=xfCfg().packs; const q=String(raw||'').trim();
  if(c.on&&q){ for(const it of db.items){ const pk=(it.packs||[]).find(p=>p.bc&&p.bc===q); if(pk){ cashierAdd(it,1); const l=cart[cart.length-1]; if(l&&l.itemId===it.id){ l.qty=num(pk.qty); l.price=r2(num(pk.price)/num(pk.qty)); l.fz=true; l.name=(l.name||it.name)+' ['+pk.qty+'×]'; cartRender(); } return; } } }
  return f.apply(this,arguments); }; })();
function xfPackDlg(){
  const rows=db.items.filter(i=>(i.packs||[]).length).map(i=>(i.packs||[]).map((p,k)=>`<tr><td dir="auto">${esc(i.name)}</td><td dir="ltr">${esc(p.bc)}</td><td class="n">${p.qty}</td><td class="n">${fmt(p.price)}</td><td><button onclick="xfPackDel('${i.id}',${k})">✕</button></td></tr>`).join('')).join('');
  modal('📦 عبوات / كراتين',`<div class="muted">لكل مادة: باركود العبوة + عدد الوحدات + سعر العبوة. مسح الباركود يضيف الوحدات بسعر العبوة ÷ العدد.</div>
    <div class="bar"><label class="f"><span>المادة (باركود أو اسم)</span><input id="pk_i"></label><label class="f"><span>باركود العبوة</span><input id="pk_b" dir="ltr"></label><label class="f"><span>العدد</span><input id="pk_q" type="number" style="width:70px"></label><label class="f"><span>سعر العبوة</span><input id="pk_p" type="number" step="0.01" style="width:90px"></label></div>
    <table><tr><th>المادة</th><th>باركود</th><th>العدد</th><th>سعر العبوة</th><th></th></tr>${rows||''}</table>`,
    [{t:'إضافة',big:1,fn:()=>{ const q=val('pk_i').trim(), it=findItem(q)||searchItems(q)[0], bc=val('pk_b').trim(), n=num(val('pk_q')), pr=num(val('pk_p')); if(!it||!bc||!(n>0)||!(pr>=0)){ alert('أكمل البيانات'); return false; } (it.packs=it.packs||[]).push({bc,qty:n,price:pr}); save(); setTimeout(xfPackDlg,30); }},{t:'إغلاق'}]);
}
function xfPackDel(id,k){ const it=itemById(id); if(it&&it.packs){ it.packs.splice(k,1); save(); closeModal(); xfPackDlg(); } }
/* 4) دفع بـ QR (Wero / iDEAL / Tikkie / بنك): صورة QR الخاصة بك تظهر على شاشة الزبون أثناء الدفع */
(function(){ const o=custUpdate; custUpdate=function(){ o.apply(this,arguments); try{
  const c=xfCfg().qr; if(!_cw||_cw.closed) return; const d=_cw.document; let e=d.getElementById('xqr'); const show=c.on&&c.img&&window.payLive&&!window.payLive.done;
  if(!show){ if(e) e.remove(); return; }
  if(!e){ e=d.createElement('div'); e.id='xqr'; e.style.cssText='position:fixed;right:18px;bottom:18px;background:#fff;color:#222;border-radius:12px;padding:10px;text-align:center;font-family:sans-serif;box-shadow:0 2px 12px #0006;z-index:50'; d.body.appendChild(e); }
  e.innerHTML=`<div style="font-weight:bold;margin-bottom:6px">Scan om te betalen</div><img src="${c.img}" style="width:170px;height:170px;object-fit:contain"><div style="font-size:13px;margin-top:4px">${esc(c.label||'')}</div>`;
 }catch(e){} }; })();
function xfDlg(){
  if(!(cu&&cu.role==='manager')) return alert('هذه الإعدادات للمدير فقط');
  const x=xfCfg();
  modal('⚙ ميزات إضافية (مقفولة افتراضياً)',`
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="xf_e" style="width:auto" ${x.expiry.on?'checked':''}> تنبيه عند بيع مادة قريبة الانتهاء، خلال <input id="xf_ed" type="number" value="${x.expiry.days}" style="width:60px"> يوم</label>
   <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="xf_m" style="width:auto" ${x.maxDisc.on?'checked':''}> حد أقصى للخصم لغير المدير: <input id="xf_mp" type="number" value="${x.maxDisc.pct}" style="width:60px">%</label>
   <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="xf_p" style="width:auto" ${x.packs.on?'checked':''}> أسعار العبوات/الكراتين بباركود خاص &nbsp;<button onclick="xfPackDlg()">إدارة العبوات</button></label>
   <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="xf_dp" style="width:auto" ${db.settings.depOn?'checked':''}> تفعيل وديعة العبوات (Statiegeld) — مخفية افتراضياً بالدول العربية</label>
   <hr><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="xf_q" style="width:auto" ${x.qr.on?'checked':''}> QR دفع (Wero / iDEAL / Tikkie) على شاشة الزبون</label>
   <div class="bar" style="margin-top:6px"><label class="f"><span>اسم الخدمة</span><input id="xf_ql" value="${esc(x.qr.label||'')}"></label><label class="f"><span>صورة QR الخاصة بك</span><input type="file" id="xf_qf" accept="image/*"></label>${x.qr.img?`<img src="${x.qr.img}" style="height:70px">`:''}</div>
   <div class="muted">يظهر الـQR أثناء شاشة الدفع. هذا QR ثابت (بدون مبلغ تلقائي)، والزبون يكتب المبلغ المعروض على الشاشة. الـQR الديناميكي بالمبلغ يحتاج مزوّد دفع (Mollie/Adyen).</div>`,
   [{t:'حفظ',big:1,fn:async()=>{ x.expiry={on:document.getElementById('xf_e').checked,days:num(val('xf_ed'))||7}; x.maxDisc={on:document.getElementById('xf_m').checked,pct:num(val('xf_mp'))||10}; x.packs.on=document.getElementById('xf_p').checked; db.settings.depOn=document.getElementById('xf_dp').checked;
     x.qr.on=document.getElementById('xf_q').checked; x.qr.label=val('xf_ql'); const f=document.getElementById('xf_qf').files[0]; if(f) x.qr.img=await denImgFile(f); save(); posToast('تم حفظ الميزات الإضافية'); }},{t:'إغلاق'}]);
}

/* ===== Statiegeld (وديعة العبوات): سطر منفصل بدون ضريبة تحت كل مادة، يتبع كميتها تلقائياً ===== */
function depSync(){
  if(typeof cart==='undefined'||!Array.isArray(cart)) return;
  if(!depOn()){ if(cart.some(l=>l.dep)) cart=cart.filter(l=>!l.dep); return; }
  const cur0=cart[sel]; const base=cart.filter(l=>!l.dep||l.solo); const out=[];
  base.forEach(l=>{ out.push(l); const it=l.itemId&&!l.weighed&&!l.dep?itemById(l.itemId):null; if(it&&num(it.deposit)>0&&l.qty&&!l.nodep){ const d=num(it.deposit); out.push({dep:true,depFor:l.itemId,name:depName()+' — '+(l.name||it.name),qty:l.qty,price:d,cost:d,vat:0,manual:true,noOffer:true,cl:false}); } });
  const had=cart.some(l=>l.dep); if(!had&&out.length===cart.length) return;
  cart=out; sel=cur0&&!cur0.dep?cart.indexOf(cur0):Math.min(sel,cart.length-1);
}
(function(){ const o=cartRender; cartRender=function(){ try{ if(!doneSale) depSync(); }catch(e){} return o.apply(this,arguments); }; })();
(function(){ const o=payStart; payStart=function(){ try{ depSync(); }catch(e){} return o.apply(this,arguments); }; })();
(function(){ const o=payQuick; payQuick=function(){ try{ depSync(); }catch(e){} return o.apply(this,arguments); }; })();

function dFold(lines){ const out=[]; (lines||[]).forEach((l,i)=>{ if(l.dep&&!l.solo) return; const n=lines[i+1]; if(n&&n.dep&&n.depFor===l.itemId){ const d=num(n.price); out.push({...l,_li:i,_o:l,price:r2(num(l.price)+d),sum:r2(lineTotal(l)+lineTotal(n)),dn:{d,q:n.qty,t:r2(lineTotal(n))}}); } else out.push({...l,_li:i}); }); return out; }
function dTxt(l,plain){ const n=l.dn; if(!n) return ''; const c=plain?(db.settings.currency||'€'):cur().trim(); return depName()+' '+fmt(n.d)+'×'+n.q+' = '+fmt(n.t)+' '+c; }
function dNote(l){ return l.dn?`<div class="muted" style="font-size:12px">♻ ${dTxt(l)}</div>`:''; }
function dWrap(l,html){ return html+(l.dn?`<div class="rs" style="font-size:10px">${dTxt(l)}</div>`:''); }
function bcDepPair(bc,id,dp){ const o=db.items.filter(x=>x.barcode===bc&&x.id!==id); if(o.length!==1) return false; return (num(o[0].deposit)>0)!==(dp>0); }

(function(){ const o=cashierAdd; cashierAdd=function(it,qty){ if(it&&it.askQty&&(qty===undefined||qty===1)&&!window._aqGo){
  modal('♻ '+it.name+' — '+fmt(curPrice(it))+cur(),`<div class="f"><span>اكتب العدد</span>${qtyBox("aq_n","")}</div>`,[{t:'إضافة',big:1,fn:()=>{ const n=Math.round(num(val('aq_n'))); if(!(n>0)){ return false; } window._aqGo=1; try{ o(it,n); }finally{ window._aqGo=0; } }},{t:'إلغاء'}]);
  setTimeout(()=>{ const e=document.getElementById('aq_n'); if(e){ e.focus(); qbPad('aq_n'); e.onkeydown=ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); const b=document.querySelector('#mfoot button.big'); if(b) b.click(); } }; } },50);
  return; }
  return o.apply(this,arguments); }; })();

const DEP_NAMES=[[/germany|deutschland|alman|ألماني|austria|österreich|osterreich|avusturya|النمسا|switzerland|schweiz|isvi|سويسرا|liechtenstein/i,'Pfand'],
 [/france|frans|fransa|فرنسا|luxemb|لوكسمبورغ|belgi.*fr|monaco/i,'Consigne'],
 [/united kingdom|\buk\b|england|britain|ireland|ierland|إنجلترا|بريطانيا|ايرلندا|إيرلندا|united states|\busa\b|america|amerika|أمريكا|canada|كندا|australia|أستراليا|new zealand/i,'Deposit'],
 [/denmark|danmark|denemarken|الدنمارك|sweden|sverige|zweden|السويد|norway|norge|noorwegen|النرويج/i,'Pant'],
 [/finland|suomi|فنلندا/i,'Pantti'],[/estonia|إستونيا/i,'Pant'],[/lithuania|litauen|لتوانيا|ليتوانيا/i,'Užstatas'],
 [/poland|polen|polska|بولندا/i,'Kaucja'],[/croatia|kroati|كرواتيا/i,'Povratna naknada'],
 [/italy|italië|italie|italia|إيطاليا/i,'Cauzione'],[/spain|spanje|españa|espana|إسبانيا/i,'Depósito'],
 [/turkey|türkiye|turkije|turkiye|تركيا/i,'Depozito'],
 [/syria|سوريا|سورية|egypt|مصر|jordan|الأردن|lebanon|لبنان|iraq|العراق|saudi|السعود|emirates|الإمارات|kuwait|الكويت|qatar|قطر|morocco|المغرب|algeria|الجزائر|tunisia|تونس|libya|ليبيا/i,'وديعة العبوة'],
 [/netherlands|nederland|holland|هولندا|belgium|belgië|belgie|بلجيكا/i,'Statiegeld']];
function depName(){ const c=String((db&&db.settings&&db.settings.country)||'').trim(); if(!c) return 'Statiegeld'; const r=DEP_NAMES.find(x=>x[0].test(c)); return r?r[1]:'Deposit'; }

function depOn(){ const c=String((db&&db.settings&&db.settings.country)||'').trim(); const ar=/syria|سوريا|سورية|egypt|مصر|jordan|الأردن|lebanon|لبنان|iraq|العراق|saudi|السعود|emirates|الإمارات|kuwait|الكويت|qatar|قطر|morocco|المغرب|algeria|الجزائر|tunisia|تونس|libya|ليبيا|yemen|اليمن|oman|عمان|bahrain|البحرين|sudan|السودان|palestin|فلسطين/i.test(c); return ar?db.settings.depOn===true:true; }

/* ===== تخصيص شاشة الكاشير: شجرة مجموعات (عمود أيمن) + مجموعات فرعية + شبكة أزرار مواد مختارة فقط ===== */
const layCfg=()=>{ const s=db.settings; if(!s.lay) s.lay={on:false,cols:5,rows:5,nodes:[],v3:true,ispan:1}; const l=s.lay; if(!l.v3){ l.v3=true; l.nodes=[]; l.seeded=false; l.fruitDone=false; l.cols=5; l.rows=5; l.ispan=1; } l.nodes=l.nodes||[]; l.cols=l.cols||5; l.rows=l.rows||5; return l; };
let layG='', layS='';
const layKids=pid=>layCfg().nodes.filter(n=>(n.parent||'')===pid);
const layNode=id=>layCfg().nodes.find(n=>n.id===id);
function layActive(){ let g=layNode(layG); if(!g||g.parent){ g=layKids('')[0]; layG=g?g.id:''; } if(!g){ layS=''; return null; } const k=layKids(g.id); let s=layNode(layS); if(!s||s.parent!==g.id) s=k[0]||null; layS=s?s.id:''; return s||g; }
var layP1=0,layP2=0;
function layStyle(edit){ const L=layCfg(); layActive(); return `direction:ltr;overflow:hidden;display:grid;gap:6px;padding:4px;grid-template-columns:repeat(${L.cols+(layG?2:1)},minmax(0,1fr));grid-template-rows:repeat(${L.rows},minmax(0,1fr));`; }
const LAY_FONTS=[['','الافتراضي'],['Arial,sans-serif','Arial'],['Tahoma,sans-serif','Tahoma'],['"Segoe UI",sans-serif','Segoe UI'],['Verdana,sans-serif','Verdana'],['Georgia,serif','Georgia'],['"Times New Roman",serif','Times New Roman'],['"Courier New",monospace','Courier New'],['Impact,sans-serif','Impact'],['"Comic Sans MS",cursive','Comic Sans'],['"Trebuchet MS",sans-serif','Trebuchet']];
const FS_OPTS=[35,40,45,50,55,60,75,90,100,115];
function fsOf(o){ const L=layCfg(); let v=(o&&o.fs)||L.fs||100; return Math.min(115,v); }
function fontSt(o){ if(!o) return ''; let s=''; if(o.ff) s+='font-family:'+o.ff.replace(/"/g,"'")+';'; { const v=fsOf(o); if(v!==100) s+='--fs:'+(v/100)+';'; } if(o.fw==='n') s+='font-weight:400;'; if(o.fi) s+='font-style:italic;'; return s; }
function fontBox(o){ o=o||{}; return `<div class="bar"><label class="f grow"><span>شكل الخط</span><select id="fx_ff">${LAY_FONTS.map(([v,t])=>`<option value="${esc(v)}" ${(o.ff||'')===v?'selected':''}>${t}</option>`).join('')}</select></label><label class="f grow"><span>حجم الخط</span><select id="fx_fs">${FS_OPTS.map(n=>`<option value="${n}" ${fsOf(o)===n?'selected':''}>${n}%</option>`).join('')}</select></label><label class="f grow"><span>النمط</span><select id="fx_st"><option value="b" ${o.fw==='n'||o.fi?'':'selected'}>عريض</option><option value="n" ${o.fw==='n'&&!o.fi?'selected':''}>عادي</option><option value="i" ${o.fi?'selected':''}>مائل</option></select></label><label class="f grow"><span>تطبيق حجم الخط على</span><select id="fx_all"><option value="">هذا الزر فقط</option><option value="1">كل الأزرار</option></select></label></div>`; }
function fontRead(o){ const st=val('fx_st'); o.ff=val('fx_ff'); o.fs=num(val('fx_fs'))||100; o.fw=st==='n'?'n':''; o.fi=st==='i'?1:0; if(val('fx_all')){ const L=layCfg(); L.fs=o.fs; L.nodes.forEach(n=>{ n.fs=o.fs; Object.values(n.cells||{}).forEach(c=>{ if(c) c.fs=o.fs; }); }); } return o; }
function layHtml(edit){
  const L=layCfg(), act=layActive(), tops=layKids(''), subs=(layG?layKids(layG):[]), cc=L.cols, R=L.rows;
  const T=(col,row,style,click,img,name,sub,pen,fx)=>`<div class="pt lt${img?' hi':''}" style="grid-column:${col};grid-row:${row};${style}" onclick="${click}">${img?`<img src="${img}">`:''}<span dir="auto" style="${fontSt(fx)}">${esc(name)}</span>${sub?`<i>${sub}</i>`:''}${pen?`<u onclick="event.stopPropagation();layNodeDlg('${pen}')" style="position:absolute;top:3px;right:3px;z-index:3;text-decoration:none;background:#fff;color:#000;border-radius:8px;padding:0 5px;font-size:14px">✏️</u>`:''}</div>`;
  const E=(col,row,click)=>edit?`<div class="pt lt" style="grid-column:${col};grid-row:${row};background:rgba(120,130,150,.22);border:1px dashed #667;box-shadow:none;color:#556;font-size:26px" onclick="${click}">+</div>`:'';
  const col=(all,gc,def,selId,newClick,pickJs,pk)=>{ const P=pk==='1'?'layP1':'layP2', pg=window[P]||0, big=all.length>R, per=big?R-1:R, pages=Math.max(1,Math.ceil(all.length/per)), cur=Math.min(pg,pages-1), list=all.slice(cur*per,cur*per+per); let h='';
    list.forEach((t,k)=>{ h+=T(gc,k+1,tileCss(t.color,def)+(t.id===selId?';outline:4px solid #fff;outline-offset:-4px':''),pickJs(t.id,edit),t.img,t.name,'',edit?t.id:'',t); });
    if(edit&&list.length<per) h+=E(gc,list.length+1,newClick); else if(edit&&big&&cur===pages-1&&false) h+='';
    if(big) h+=`<div class="pt lt" style="grid-column:${gc};grid-row:${R};background:#37465f;color:#fff;font-size:22px" onclick="${P}=(${cur}+1)%${pages};${edit?'layEdit()':'tilesRender()'}"><span>${cur+1}/${pages} ⟳</span></div>`;
    return h; };
  let h=col(tops,cc+(layG?2:1),'#d50000',layG,`layNodeDlg('','')`,(id,e)=>e?`layG='${id}';layS='';layEdit()`:`layG='${id}';layS='';tilesRender()`,'1');
  if(layG) h+=col(subs,cc+1,'#ff6a00',layS,`layNodeDlg('','${layG}')`,(id,e)=>e?`layS='${id}';layEdit()`:`layS='${id}';tilesRender()`,'2');
  for(let r=0;r<R;r++){ const gr=r+1;
    for(let c=0;c<cc;c++){ const cell=act&&act.cells&&act.cells[r+','+c], it=cell&&itemById(cell.itemId);
      if(cell&&cell.dep){ h+=T(c+1,gr,'background:'+(cell.color||'#e8f0fc')+';color:#1b4fa8',edit?`layCellDlg('${r},${c}')`:`depQuickDlg()`,cell.img||(depName()==='Statiegeld'?DEP_LOGO:DEP_ICON),cell.label||depName()); continue; }
      if(it) h+=T(c+1,gr,tileCss(cell.color||it.qcolor,'#d50000'),edit?`layCellDlg('${r},${c}')`:`tileItem('${it.id}')`,cell.img||it.img,cell.label||dispName(it),fmt(curPrice(it))+(it.weighed?'/kg':''),'',cell);
      else if(act) h+=E(c+1,gr,`layCellDlg('${r},${c}')`); } }
  return h;
}
(function(){const st=document.createElement('style');st.textContent='.pgrid .pt.lt{container-type:size;align-items:center;justify-content:center;text-align:center;border-radius:18px;color:#fff;min-height:0;min-width:0}.pgrid .pt.lt span{position:relative;z-index:2;display:block;width:100%;box-sizing:border-box;padding:2px 6px;background:none;font-weight:900;font-size:calc(clamp(13px,17cqw,40px)*var(--fs,1));line-height:1.12;text-shadow:0 2px 4px rgba(0,0,0,.55);overflow-wrap:anywhere}.pgrid .pt.lt.hi img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}.pgrid .pt.lt.hi span{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,rgba(0,0,0,.65));font-size:calc(clamp(12px,11cqw,26px)*var(--fs,1));padding:14px 4px 4px}.pgrid .pt.lt i{position:absolute;z-index:3;top:4px;left:4px;font-style:normal;font-size:clamp(11px,8cqw,18px);font-weight:700;background:#f59f00;color:#000;border-radius:8px;padding:1px 6px}';document.head.appendChild(st);})();
(function(){ const o=tilesRender; tilesRender=function(){ const L=layCfg(), g=document.getElementById('pgrid'); if(g&&L.on&&L.nodes.length){ g.classList.remove('cv'); g.style.cssText=layStyle(false); g.innerHTML=layHtml(false); return; } if(g) g.removeAttribute('style'); return o.apply(this,arguments); }; })();
function layEdit(){
  if(!(cu&&cu.role==='manager')) return alert('هذه الإعدادات للمدير فقط');
  const L=layCfg(); layActive();
  modal('🎛 تخصيص شاشة الكاشير',`<div class="bar"><label class="f"><span><input type="checkbox" style="width:auto" ${L.on?'checked':''} onchange="layCfg().on=this.checked;save();if(typeof tilesRender==='function')tilesRender()"> استخدام هذه الشاشة بالكاشير</span></label><label class="f"><span>أعمدة المواد</span><input id="ly_c" type="number" min="2" max="10" value="${L.cols}" style="width:70px" onchange="laySize()"></label><label class="f"><span>الصفوف</span><input id="ly_r" type="number" min="3" max="8" value="${L.rows}" style="width:70px" onchange="laySize()"></label></div>
   <div class="muted" style="font-size:13px">العمود الأيمن = الأقسام الرئيسية، الذي يليه = الفرعية. اضغط قسماً لاختياره ورؤية أزراره، وزر ✏️ على القسم لتعديل اسمه ولونه وصورته. اضغط أي مربع مادة لتعديله، أو ＋ لإضافة. المربعات الفارغة ما بتظهر عند البيع.</div><div class="bar"><button onclick="laySeed()">↻ ملء تلقائي من التصنيفات والمواد</button></div>
   <div class="pgrid" style="${layStyle(true)}height:430px;min-width:720px">${layHtml(true)}</div>`,[{t:'تم',big:1}]);
  const w=document.querySelector('#modal .win'); if(w) w.classList.add('full');
}
function laySize(){ const L=layCfg(); L.cols=Math.max(2,Math.min(8,Math.round(num(val('ly_c')))||5)); L.rows=Math.max(3,Math.min(8,Math.round(num(val('ly_r')))||5)); save(); layEdit(); }
function layFindDlg(q){ const e=document.getElementById('ly_res'); if(!e) return; q=String(q||'').trim().toLowerCase(); if(!q){ e.innerHTML=''; return; }
  const r=db.items.filter(i=>(dispName(i)+' '+(i.barcode||'')+' '+(i.itemNo||'')).toLowerCase().includes(q)).slice(0,10);
  e.innerHTML=r.map(i=>`<div style="padding:8px;border-bottom:1px solid #ccd;cursor:pointer" onclick="layPick('${i.id}')" dir="auto">${esc(dispName(i))} <span class="muted">${fmt(curPrice(i))}</span></div>`).join('')||'<div class="muted">لا نتائج</div>'; }
function layPick(id){ window._lyItem=id; const it=itemById(id); const e=document.getElementById('ly_pk'); if(e) e.textContent='✔ '+(it?dispName(it):''); const lb=document.getElementById('ly_lb'); if(lb&&!lb.value&&it) lb.placeholder=dispName(it); const e2=document.getElementById('ly_res'); if(e2) e2.innerHTML=''; }
function layCellDlg(key){ const act=layActive(); if(!act) return; act.cells=act.cells||{}; const cell=act.cells[key]||{}; window._lyItem=cell.itemId||''; window._lyImg=cell.img||''; const it=itemById(cell.itemId);
  modal('زر مادة',`<label class="f"><span>ابحث عن المادة (اسم / باركود)</span><input id="ly_q" oninput="layFindDlg(this.value)" autocomplete="off"></label><div id="ly_res" style="max-height:170px;overflow:auto"></div><div id="ly_pk" style="font-weight:bold;margin:6px 0">${it?'✔ '+esc(dispName(it)):''}</div>
   <label class="f"><span>الاسم على الزر (اختياري)</span><input id="ly_lb" value="${esc(cell.label||'')}" placeholder="${it?esc(dispName(it)):''}"></label>
   <div class="bar"><label class="f grow"><span>لون الزر</span>${palSel('ly_col',cell.color)}</label><label class="f grow"><span>صورة الزر</span><input type="file" id="ly_f" accept="image/*"></label></div>${fontBox(cell)}${cell.img?'<div class="muted">فيه صورة مخصصة <label><input type="checkbox" id="ly_ri" style="width:auto"> حذفها</label></div>':''}`,
   [{t:'حفظ',big:1,fn:async()=>{ if(!window._lyItem){ alert('اختر المادة'); return false; } const c={itemId:window._lyItem,label:val('ly_lb').trim(),color:val('ly_col'),img:window._lyImg}; fontRead(c); const f=document.getElementById('ly_f').files[0]; if(f) c.img=await denImgFile(f); if(document.getElementById('ly_ri')&&document.getElementById('ly_ri').checked) c.img=''; act.cells[key]=c; save(); setTimeout(layEdit,0); }},
    ...(depOn()?[{t:'♻ '+depName(),fn:()=>{ act.cells[key]={dep:true}; save(); setTimeout(layEdit,0); }}]:[]),...((cell.itemId||cell.dep)?[{t:'🗑 حذف الزر',fn:()=>{ delete act.cells[key]; save(); setTimeout(layEdit,0); }}]:[]),{t:'إلغاء',fn:()=>{ setTimeout(layEdit,0); }}]); }
function layNodeDlg(id,parent){ const n=id?layNode(id):null; window._lyImg=n?n.img||'':'';
  modal(n?'تعديل: '+n.name:(parent?'مجموعة فرعية جديدة':'مجموعة جديدة'),`<label class="f"><span>الاسم</span><input id="ln_n" value="${esc(n?n.name:'')}"></label><div class="bar"><label class="f grow"><span>اللون</span>${palSel('ln_c',n&&n.color)}</label><label class="f grow"><span>صورة (اختياري)</span><input type="file" id="ln_f" accept="image/*"></label></div>${fontBox(n)}`,
   [{t:'حفظ',big:1,fn:async()=>{ const nm=val('ln_n').trim(); if(!nm){ alert('اكتب الاسم'); return false; } const f=document.getElementById('ln_f').files[0]; const img=f?await denImgFile(f):window._lyImg; if(n){ n.name=nm; n.color=val('ln_c'); n.img=img; fontRead(n); } else { const x={id:uid(),name:nm,color:val('ln_c'),img,parent:parent||'',cells:{}}; fontRead(x); layCfg().nodes.push(x); if(parent) layS=x.id; else { layG=x.id; layS=''; } } save(); setTimeout(layEdit,0); }},
    ...(n?[{t:'▲',keep:1,fn:()=>layMove(n,-1)},{t:'▼',keep:1,fn:()=>layMove(n,1)},{t:'🗑 حذف',fn:()=>{ if(!confirm('حذف «'+n.name+'» وكل أزرارها؟')) return false; const ids=new Set([n.id]); layCfg().nodes.forEach(x=>{ if(ids.has(x.parent)) ids.add(x.id); }); layCfg().nodes=layCfg().nodes.filter(x=>!ids.has(x.id)); save(); setTimeout(layEdit,0); }}]:[]),{t:'إلغاء',fn:()=>{ setTimeout(layEdit,0); }}]); }
function layMove(n,d){ const L=layCfg(), sib=L.nodes.filter(x=>(x.parent||'')===(n.parent||'')), i=sib.indexOf(n), j=i+d; if(j<0||j>=sib.length) return; const a=L.nodes.indexOf(n), b=L.nodes.indexOf(sib[j]); [L.nodes[a],L.nodes[b]]=[L.nodes[b],L.nodes[a]]; save(); posToast('تم النقل'); }

/* ===== قفل الكاشير + شاشة المستخدمين (آخر 4 دخلوا) ===== */
const recGet=()=>{ try{ return JSON.parse(localStorage.getItem('mbg_recent')||'[]'); }catch(e){ return []; } };
const recAdd=id=>{ try{ localStorage.setItem('mbg_recent',JSON.stringify([id,...recGet().filter(x=>x!==id)].slice(0,12))); }catch(e){} };
(function(){ const o=loginOk; loginOk=function(u){ if(u&&u.id) recAdd(u.id); return o.apply(this,arguments); }; })();
function posLock(){ if(!cu) return; try{ closeModal(); }catch(e){} session=false; cu=null; boot(); }
function lAvatar(u){ const ph=u.owner?db.settings.logo:u.photo; return `<div class="lav"${u.owner&&ph?' style="background:#fff"':''}>${ph?`<img src="${ph}" style="width:100%;height:100%;object-fit:${u.owner?'contain':'cover'};${u.owner?'padding:6%;box-sizing:border-box':''}">`:esc((u.name||'?').trim().charAt(0).toUpperCase())}</div>`; }
function loginTiles(){
  const ac=db.account, all=[{id:'owner',name:ac.company.name,role:'manager',owner:1},...db.users];
  const rec=recGet(), rank=u=>{ const k=rec.indexOf(u.id); return k<0?99:k; };
  const list=all.map((u,i)=>[u,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
  const n=list.length, cfg=n<=1?[1,190]:n===2?[2,170]:n===3?[3,125]:n===4?[2,130]:n<=6?[3,105]:[4,84]; $('#l_body').innerHTML=`<div class="ltiles lscroll" style="--av:${cfg[1]}px;grid-template-columns:repeat(${cfg[0]},minmax(0,1fr))!important;${n===1?'max-width:240px;margin-inline:auto;':''}">${list.map(u=>`<button class="ltile" onclick="pinOpen('${u.id}')">${lAvatar(u)}<b>${esc(u.name)}</b><small>${{manager:'مدير',accountant:'محاسب',cashier:'كاشير'}[u.role]||''}</small></button>`).join('')}</div>${n>8?'<div class="center muted" style="font-size:13px">⇅ اسحب الشريط الأزرق لرؤية باقي الموظفين</div>':''}`;
  if(n>8) lBar();
  const sc=document.getElementById('l_scan'); if(sc) sc.focus();
}
function pinOpen(id){
  _pinUser=id; _pinBuf=''; const all=[{id:'owner',name:db.account.company.name,owner:1},...db.users], u=all.find(x=>x.id===id);
  $('#l_body').innerHTML=`<div class="center">${lAvatar(u)}<b style="font-size:20px">${esc(u.name)}</b><div id="l_dots" class="ldots"></div><div class="lpad">${[1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k=>`<button onclick="pinKey('${k}')">${k}</button>`).join('')}</div><div class="muted" style="font-size:13px">أدخل الرقم السري، أو امسح كرتك / قرّب مفتاح NFC</div><button onclick="loginTiles()">↩</button></div>`;
  pinDots();
}
document.addEventListener('keydown',e=>{ if(!session&&_pinUser&&document.getElementById('l_dots')){ window._lsb=window._lsb||{b:'',t:0}; const now=Date.now(); if(now-window._lsb.t>80) window._lsb.b=''; window._lsb.t=now; if(e.key.length===1) window._lsb.b+=e.key; else if(e.key==='Enter'&&window._lsb.b.length>=6){ const v=window._lsb.b; window._lsb.b=''; _pinBuf=''; e.stopImmediatePropagation(); e.preventDefault(); scanLogin(v); } } },true);

function lBar(){ const sc=document.querySelector('.lscroll'); if(!sc||sc.parentNode.classList.contains('lwrap')) return;
  sc.style.overflowY='hidden'; const w=document.createElement('div'); w.className='lwrap'; sc.parentNode.insertBefore(w,sc); w.appendChild(sc);
  const bar=document.createElement('div'); bar.className='lbar'; bar.innerHTML='<button class="lbu" type="button">▲</button><div class="ltr"><div class="lth"></div></div><button class="lbd" type="button">▼</button>'; w.appendChild(bar);
  const tr=bar.querySelector('.ltr'), th=bar.querySelector('.lth'), step=170;
  const upd=()=>{ const r=sc.clientHeight/sc.scrollHeight, h=Math.max(46,tr.clientHeight*r), max=tr.clientHeight-h, p=sc.scrollTop/(sc.scrollHeight-sc.clientHeight||1); th.style.height=h+'px'; th.style.top=(max*p)+'px'; };
  bar.querySelector('.lbu').onclick=()=>{ sc.scrollTop-=step; }; bar.querySelector('.lbd').onclick=()=>{ sc.scrollTop+=step; };
  sc.addEventListener('scroll',upd); sc.addEventListener('wheel',ev=>{ ev.preventDefault(); sc.scrollTop+=ev.deltaY; },{passive:false});
  let drag=null; th.onpointerdown=ev=>{ drag={y:ev.clientY,s:sc.scrollTop}; th.setPointerCapture(ev.pointerId); };
  th.onpointermove=ev=>{ if(!drag) return; const h=th.offsetHeight, max=tr.clientHeight-h; sc.scrollTop=drag.s+(ev.clientY-drag.y)*(sc.scrollHeight-sc.clientHeight)/(max||1); };
  th.onpointerup=()=>{ drag=null; };
  tr.onclick=ev=>{ if(ev.target===tr) sc.scrollTop+=(ev.offsetY>th.offsetTop?1:-1)*step; };
  setTimeout(upd,0); }

/* ===== فاتورة الشراء: مادة غير موجودة → اقتراح الأقرب + إضافة مادة جديدة تنزل بالفاتورة ===== */
function pClose(q){ const toks=_nz(q).split(' ').filter(t=>t.length>=2); if(!toks.length) return []; const out=[];
  db.items.forEach(it=>{ const z=_nz(it.name+' '+Object.values(it.names||{}).join(' ')); let s=0; toks.forEach(t=>{ if(z.includes(t)) s+=3; else if(t.length>=4&&z.includes(t.slice(0,t.length-1))) s+=1; else if(t.length>=4&&z.includes(t.slice(0,3))) s+=.5; }); if(s>0) out.push([it,s]); });
  return out.sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]); }
function pNewItem(q){ const n0=db.items.length; const isCode=/^\d{6,}$/.test(q);
  itemForm(null,isCode?q:'',()=>{ if(db.items.length>n0){ const it=db.items[db.items.length-1]; purchAdd(it); } if(typeof pRender==='function') pRender(); });
  if(!isCode) setTimeout(()=>{ const e=document.getElementById('f_nm'); if(e&&!e.value){ e.value=q; } },60); }
purchAddCode=function(raw){
  const q=String(raw).trim(); if(!q) return; const ex=findItem(q); if(ex) return purchAdd(ex);
  const res=searchItems(q); if(res.length===1) return purchAdd(res[0]);
  const box=$('#p_found'); window._pres=res.length?res:pClose(q); const list=window._pres.slice(0,12);
  if(!res.length) beep(false);
  box.innerHTML=`<div class="box">${res.length?'<b>نتائج البحث:</b>':`غير موجودة: <b>${esc(q)}</b>${list.length?' — هل تقصد:':''}`}<div style="margin-top:6px">${list.map((it,i)=>`<button style="margin:2px" onclick="purchAdd(window._pres[${i}]);$('#p_found').innerHTML=''">${esc(it.name)} <small class="muted">${fmt(it.cost)}</small></button>`).join('')}</div><div style="margin-top:8px"><button class="big" onclick="pNewItem(decodeURIComponent('${encodeURIComponent(q)}'))">➕ إضافة «${esc(q)}» كمادة جديدة</button></div></div>`;
};

/* ===== شريط أدوات المواد: عرض / تعديل / جديد / نسخة وتعديل / طباعة / حذف ===== */
var itSel='';
(function(){const st=document.createElement('style');st.textContent='#itable tr.rsel td{background:#cfe0ff!important}#itable tr{cursor:pointer}';document.head.appendChild(st);})();
function itBar(){ const b=document.getElementById('itbar'); if(!b) return; const on=itSel&&itemById(itSel); const d=on?'':' disabled';
  b.innerHTML=`<b>${on?esc(itemById(itSel).name):'اختر مادة من الجدول'}</b> <button${d} onclick="itView()">👁 عرض</button><button${d} onclick="itemForm(itSel)">✏️ تعديل</button><button onclick="itemForm()">➕ جديد</button><button${d} onclick="itCopy()">📄 نسخة وتعديل</button><button${d} onclick="itPrint()">🖨 طباعة</button><button${d} onclick="itDel()">🗑 حذف</button>`; }
function itPick(id){ itSel=id; itemsRender(); itBar(); }
function itView(){ const i=itemById(itSel); if(!i) return;
  modal('عرض — '+esc(i.name),`<table class="t"><tr><td>الرقم</td><td>${esc(i.serial||'')}</td></tr><tr><td>الباركود</td><td>${esc(i.barcode||'')}</td></tr><tr><td>التصنيف</td><td>${esc(catPath(i.cat))}</td></tr><tr><td>الوحدة</td><td>${esc(i.unit||'')}</td></tr><tr><td>الشراء</td><td>${fmt(i.cost)}</td></tr><tr><td>البيع</td><td>${fmt(i.price)}</td></tr><tr><td>الضريبة</td><td>${i.vat===''||i.vat==null?'—':i.vat+'%'}</td></tr><tr><td>المخزون</td><td>${i.stock}</td></tr></table>`,[{t:'تعديل',big:1,fn:()=>{setTimeout(()=>itemForm(itSel),50)}},{t:'إغلاق'}]); }
function itCopy(){ const i=itemById(itSel); if(!i) return; const c=JSON.parse(JSON.stringify(i));
  c.id=uid(); c.serial=nextSerial(); c.barcode=''; c.barcodes=''; c.plu=''; c.itemNo=''; c.stock=0; c.stocks={}; c.name=i.name+' (نسخة)';
  window._clone=c; setTimeout(()=>itemForm(),50); }
function itPrint(){ const i=itemById(itSel); if(!i) return; const keep=curItemList; curItemList=function(){return [i]}; try{ printLabels(); } finally{ curItemList=keep; } }
function itDel(){ if(!itSel) return; const id=itSel; itemDel(id); setTimeout(()=>{ if(!itemById(id)){ itSel=''; if(view==='items'){ itemsRender(); itBar(); } } },100); }

/* تبديل مكان قائمة الدفع وقائمة الأزرار في شاشة الكاشير */
(function(){const st=document.createElement('style');st.textContent='.pfn .pbig{order:1}.pfn .pwait{order:2}.pfn .pfl{order:3}';document.head.appendChild(st);})();


/* ===== Statiegeld: السؤال عند إضافة المادة (مع / بدون) + زر تبديل على السطر ===== */
(function(){ const o=cashierAdd; cashierAdd=function(it,qty){
  if(it&&depOn()&&num(it.deposit)>0&&!it.weighed&&!window._dpGo&&!cart.some(l=>l.itemId===it.id&&!l.dep&&l.qty>0)){
    const d=num(it.deposit); const go=no=>{ window._dpGo=true; try{ o.call(window,it,qty); const l=cart.find(x=>x.itemId===it.id&&!x.dep); if(l&&no) l.nodep=true; }finally{ window._dpGo=false; } cartRender(); const sc=$('#scan'); if(sc) sc.focus(); };
    modal(esc(it.name),`<div style="font-size:20px;text-align:center;margin-bottom:6px">${esc(depName())} ${fmt(d)}${cur()} ؟</div>`,[{t:'✔ مع '+depName()+' '+fmt(d),big:1,fn:()=>go(false)},{t:'✖ بدون',big:1,fn:()=>go(true)}]);
    setTimeout(()=>{ const b=document.querySelector('#mfoot button'); if(b) b.focus(); },60);
    return;
  }
  return o.apply(this,arguments); }; })();
function depToggle(i){ const l=cart[i]; if(!l||l.dep) return; if(l.nodep) delete l.nodep; else l.nodep=true; cartRender(); }

/* ===== Statiegeld دفعة وحدة لمواد التصنيف المختار (مثلاً المشروبات) ===== */
function depBulk(){
  if(!selCat) return alert('اختر تصنيفاً أولاً (مثلاً المشروبات)');
  const ids=catDescendants(selCat); const list=db.items.filter(i=>ids.some(d=>inCat(i,d))&&!i.weighed);
  modal('♻ '+depName()+' — '+esc(catById(selCat).name)+' ('+list.length+' مادة)',`<div class="bar"><button onclick="document.getElementById('db_v').value='0.15'">0.15</button><button onclick="document.getElementById('db_v').value='0.25'">0.25</button><button onclick="document.getElementById('db_v').value='0'">0 (إلغاء)</button></div><label class="f"><span>مبلغ الوديعة لكل المواد</span><input id="db_v" type="number" step="0.01" value="0.15"></label><div class="muted">بتنطبق على كل مواد هذا التصنيف. بعدها عدّل الكبيرة (نصف لتر وأكثر) لوحدها إلى 0.25.</div>`,
   [{t:'تطبيق',big:1,fn:()=>{ const v=num(val('db_v'))||0; list.forEach(i=>{i.deposit=v;i.zd=1;i.zdt=Date.now();}); save(); itemsRender(); posToast('تم: '+list.length+' مادة'); }},{t:'إلغاء'}]); }
(function(){ const o=itBar; itBar=function(){ o(); const b=document.getElementById('itbar'); if(b&&depOn()) b.insertAdjacentHTML('beforeend','<button onclick="depBulk()">♻ Statiegeld للتصنيف</button>'); }; })();


/* ===== زر Statiegeld على شاشة الكاشير (مستقل): يسأل العدد ويضيف سطر وديعة بدون ضريبة ===== */
var DEP_LOGO='data:image/png;base64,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';
var DEP_ICON='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#2e9e4f" stroke-width="6"/><g fill="none" stroke="#2e9e4f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M34 40 L50 14 L66 40"/><path d="M72 52 L86 76 L58 78"/><path d="M42 78 L14 76 L28 52"/></g><g fill="#2e9e4f"><path d="M26 46 l16 -2 l-6 -12z"/><path d="M80 58 l-14 8 l12 8z"/><path d="M50 86 l12 -12 l-24 0z"/></g></svg>');
function depQuickDlg(){
  const last=num(localStorage.getItem('mbg_depv'))||0.15;
  modal('♻ '+esc(depName()),`<div class="bar"><button onclick="document.getElementById('dq_v').value='0.15'">0.15</button><button onclick="document.getElementById('dq_v').value='0.25'">0.25</button></div><label class="f"><span>مبلغ ${esc(depName())} للعبوة</span><input id="dq_v" type="number" step="0.01" value="${last}"></label><div class="f"><span>العدد</span>${qtyBox("dq_n","1")}</div>`,
   [{t:'إضافة',big:1,fn:()=>{ const d=num(val('dq_v')), n=num(val('dq_n')); if(!(d>0)||!(n>0)){ alert('اكتب المبلغ والعدد'); return false; } try{localStorage.setItem('mbg_depv',d);}catch(e){} doneSale=null;
     const ex=cart.findIndex(l=>l.solo&&Math.abs(l.price-d)<0.005); if(ex>=0) cart[ex].qty=r3(cart[ex].qty+n); else cart.push({dep:true,solo:true,name:depName(),qty:n,price:d,cost:d,vat:0,manual:true,noOffer:true,cl:false}); sel=cart.length-1; cartRender(); const s=$('#scan'); if(s) s.focus(); }},{t:'إلغاء'}]);
  setTimeout(()=>{ const e=document.getElementById('dq_n'); if(e){ e.focus(); e.select(); qbPad('dq_n'); e.addEventListener('keydown',ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); document.querySelector('#mfoot button').click(); } }); } },60);
}
(function(){ const o=tilesRender; tilesRender=function(){ const r=o.apply(this,arguments); try{ if(depOn()){ const it=document.querySelector('#pgrid .pitems'); if(it&&!it.querySelector('.muted')) it.insertAdjacentHTML('beforeend',`<div class="pt" style="background:#e8f0fc;color:#1b4fa8" onclick="depQuickDlg()"><img src="${depName()==='Statiegeld'?DEP_LOGO:DEP_ICON}" style="object-fit:contain;padding:2px 2px 20px"><span dir="auto">${esc(depName())}</span></div>`); } }catch(e){} return r; }; })();


/* ===== مربع كمية: + على اليمين و − على اليسار، ولوحة أرقام مثل الآلة الحاسبة عند الضغط ===== */
(function(){const st=document.createElement('style');st.textContent='.qbx{display:flex;gap:6px;direction:ltr;align-items:stretch}.qbx button{width:64px;font-size:34px;font-weight:bold;border-radius:12px}.qbx input{flex:1;min-width:0;font-size:32px;text-align:center;border:2px solid #3b78d8;border-radius:12px}.qpad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px;direction:ltr}.qpad button{font-size:28px;min-height:54px;border-radius:12px}';document.head.appendChild(st);})();
function qtyBox(id,v){ return `<div class="qbx"><button type="button" onclick="qbStep('${id}',-1)">−</button><input id="${id}" type="text" inputmode="none" autocomplete="off" value="${v}" onclick="qbPad('${id}')" onfocus="this.select()"><button type="button" onclick="qbStep('${id}',1)">+</button></div><div id="${id}_pad"></div>`; }
function qbStep(id,d){ const e=document.getElementById(id); if(!e) return; const n=Math.max(0,Math.round(num(e.value))+d); e.value=n||''; e.select&&e.select(); window['_qf_'+id]=true; }
function qbPad(id){ const p=document.getElementById(id+'_pad'), e=document.getElementById(id); if(!p||!e||p.innerHTML) return; window['_qf_'+id]=true;
  p.innerHTML='<div class="qpad">'+[7,8,9,4,5,6,1,2,3,'⌫',0,'C'].map(k=>`<button type="button" onclick="qbKey('${id}','${k}')">${k}</button>`).join('')+'</div>'; }
function qbKey(id,k){ const e=document.getElementById(id); if(!e) return; let v=window['_qf_'+id]?'':String(e.value||''); window['_qf_'+id]=false;
  if(k==='⌫') v=String(e.value||'').slice(0,-1); else if(k==='C') v=''; else v=(v+k).replace(/^0+(?=\d)/,'').slice(0,5);
  e.value=v; }

/* ===== شجرة التصنيفات: + / − للطي والفتح، وسحب وإفلات لنقل أي قسم داخل أي قسم ===== */
var _catCol=(function(){ try{ return new Set(JSON.parse(localStorage.getItem('mbg_catcol')||'[]')); }catch(e){ return new Set(); } })();
function _catColSave(){ try{ localStorage.setItem('mbg_catcol',JSON.stringify([..._catCol])); }catch(e){} }
function ctTog(id,ev){ if(ev) ev.stopPropagation(); if(_catCol.has(id)) _catCol.delete(id); else _catCol.add(id); _catColSave(); treeRender(); }
function ctAll(open){ _catCol=new Set(open?[]:db.categories.filter(c=>db.categories.some(x=>x.parent===c.id)).map(c=>c.id)); _catColSave(); treeRender(); }
var _dragCat=null;
function ctDrop(target,ev){ ev.preventDefault(); ev.stopPropagation(); const id=_dragCat; _dragCat=null; document.querySelectorAll('#tree .dov').forEach(x=>x.classList.remove('dov'));
  const c=db.categories.find(x=>x.id===id); if(!c||c.id===target||(c.parent||'')===target) return;
  if(target){ let p=db.categories.find(x=>x.id===target); while(p){ if(p.id===id) return alert('لا يمكن نقل القسم داخل أحد فروعه'); p=db.categories.find(x=>x.id===p.parent); } }
  c.parent=target; c.zd=1; c.zdt=Date.now(); if(target) _catCol.delete(target); _catColSave(); save(); treeRender(); if(typeof posToast==='function') posToast('تم نقل «'+c.name+'»'); }
(function(){const st=document.createElement('style');st.textContent='#tree .tg{display:inline-block;width:20px;height:20px;line-height:18px;text-align:center;border:1px solid #6b8bbf;border-radius:4px;background:#fff;font-weight:bold;margin-left:4px;cursor:pointer}#tree .tgs{display:inline-block;width:24px}#tree .dov{outline:2px dashed #2f6fd8;background:#dce9ff}#tree [draggable=true]{cursor:grab}';document.head.appendChild(st);})();
treeRender=function(){
  const walk=parent=>{ const ch=db.categories.filter(c=>(c.parent||'')===parent); if(!ch.length) return '';
    return '<ul>'+ch.map(c=>{ const has=db.categories.some(x=>x.parent===c.id), col=_catCol.has(c.id);
      return `<li><div class="${c.id===selCat?'on':''}" draggable="true" ondragstart="_dragCat='${c.id}';event.dataTransfer.setData('text/plain','${c.id}')" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondrop="ctDrop('${c.id}',event)" onclick="selCat='${c.id}';vItems()">${has?`<span class="tg" onclick="ctTog('${c.id}',event)">${col?'+':'−'}</span>`:'<span class="tgs"></span>'}📁 ${esc(c.name)}</div>${col?'':walk(c.id)}</li>`; }).join('')+'</ul>'; };
  $('#tree').innerHTML=`<div class="bar" style="margin:0 0 4px"><button onclick="ctAll(true)">+ فتح الكل</button><button onclick="ctAll(false)">− طي الكل</button></div><ul><li><div class="${selCat===''?'on':''}" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondrop="ctDrop('',event)" onclick="selCat='';vItems()">كل المواد <span class="muted" style="font-size:11px">(أفلت هنا = قسم رئيسي)</span></div></li></ul>`+walk('');
};


/* ===== شاشة الكاشير ثابتة بدون تمرير: الأقسام الرئيسية عمودين على اليمين، وأزرار القسم المختار تتوزع لتملأ المساحة ===== */
(function(){const st=document.createElement('style');st.textContent=`
body:has(.pos){overflow:hidden}
.pos{overflow:hidden}.pright{min-height:0}.pgrid{min-height:0}
.pfn{height:clamp(170px,31vh,250px);flex:none;min-height:0}
.pfl{grid-auto-rows:minmax(0,1fr);align-content:stretch;min-height:0}.pfl button,.pbig button,.pwait>button{min-height:0!important;padding-top:2px;padding-bottom:2px}.pwl{min-height:0}
.pfl button,.pwait>button{font-size:clamp(10px,1.9vh,15px)!important;line-height:1.05;overflow:hidden;padding-left:3px;padding-right:3px}.pbig button{font-size:clamp(14px,3vh,22px)!important}
.pgrid.cv .pitems{overflow:hidden;align-content:start;justify-content:start;direction:rtl;padding:8px}
.pgrid.cv .pcats{width:268px;flex:none;overflow:hidden;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;align-content:start;direction:rtl}
.pgrid.cv .pcats .pt{min-height:0;flex:none;align-items:center;justify-content:center}
.pgrid.cv .pcats .pt span{font-size:inherit;line-height:1.15;padding:2px 4px;overflow:hidden}
.pgrid.cv .pcats .pt.cur{outline:4px solid #ffb300;outline-offset:-2px;filter:brightness(1.1)}`;document.head.appendChild(st);})();
function pFit(){
  const it=document.querySelector('#pgrid .pitems'), ct=document.querySelector('#pgrid .pcats'); if(!it||!ct) return;
  const n=ct.children.length;
  if(n){ const r=Math.ceil(n/2), avail=ct.clientHeight-16, gap=6; const h=Math.max(30,Math.min(70,(avail-gap*(r-1))/r)); ct.style.gridAutoRows=h+'px'; ct.style.fontSize=(h<44?12:h<56?14:16)+'px'; ct.style.overflowY=(h*r+gap*(r-1)>avail+1)?'auto':'hidden'; }
  const m=it.children.length; if(!m||it.querySelector('.muted')){ it.style.gridTemplateColumns=''; return; }
  const W=it.clientWidth-16, H=it.clientHeight-16, gap=8; let best=null;
  for(let c=1;c<=Math.min(m,12);c++){ const r=Math.ceil(m/c), tw=(W-gap*(c-1))/c, th=(H-gap*(r-1))/r; if(tw<80||th<46) continue; const sc=Math.min(Math.min(tw,200),Math.min(th,150)*1.5); if(!best||sc>best.sc) best={c,r,tw:Math.min(tw,200),th:Math.min(th,150),sc}; }
  if(best){ it.style.overflow='hidden'; it.style.gridTemplateColumns=`repeat(${best.c},${best.tw}px)`; it.style.gridAutoRows=best.th+'px'; }
  else { it.style.overflowY='auto'; it.style.gridTemplateColumns='repeat(auto-fill,minmax(110px,1fr))'; it.style.gridAutoRows='64px'; }
}
window.addEventListener('resize',()=>{ try{ pFit(); }catch(e){} });


/* ملء أولي للتخصيص: قسم «الرئيسية» (رئيسية 1..5، وفي رئيسية 1: Statiegeld وأكياس وبيض) ثم الأقسام من شجرة التصنيفات */
function layEnsureItem(name,ar,vat){ let it=db.items.find(i=>i.name===name); if(it) return it;
  it={id:uid(),serial:nextSerial(),barcode:'',name,cat:'',unit:'قطعة',cost:0,price:0,stock:0,stocks:{},min:0,vat,names:{ar},zd:1,zdt:Date.now()}; db.items.push(it); return it; }
function laySeed(silent){
  const L=layCfg(); if(!silent&&L.nodes.length&&!confirm('سيستبدل التخصيص الحالي بملء تلقائي من التصنيفات. متابعة؟')) return;
  const cap=L.cols*L.rows;
  const fill=(node,ids)=>{ const its=db.items.filter(i=>!i.hidden&&ids.some(d=>inCat(i,d))).slice(0,L.cols*Math.max(1,Math.floor(L.rows/(L.ispan||1)))); node.cells={}; its.forEach((it,k)=>{ node.cells[Math.floor(k/L.cols)+','+(k%L.cols)]={itemId:it.id,label:'',color:'',img:''}; }); };
  const tops=db.categories.filter(c=>!c.parent);
  L.rows=5; L.cols=5; L.ispan=1;
  const nodes=[]; const home={id:uid(),name:'الرئيسية',color:'#c62828',img:'',parent:'',cells:{}}; nodes.push(home);
  const hs=[1,2,3,4,5].map(n=>({id:uid(),name:'رئيسية '+n,color:'',img:'',parent:home.id,cells:{}})); hs.forEach(x=>nodes.push(x));
  const bag=[['Draagtas klein','كيس تسوق صغير',21],['Draagtas middel','كيس تسوق وسط',21],['Draagtas groot','كيس تسوق كبير',21],['Stoffen tas','كيس تسوق قماش',21],['Eieren 30','بيض 30 بيضة',9],['Eieren 10','بيض 10 بيضات',9]].map(x=>layEnsureItem(x[0],x[1],x[2]));
  const c1={}; let k=0; if(depOn()){ c1['0,0']={dep:true}; k=1; } bag.forEach(it=>{ c1[Math.floor(k/L.cols)+','+(k%L.cols)]={itemId:it.id,label:'',color:'',img:''}; k++; }); hs[0].cells=c1;
  tops.slice(0,8).forEach(c=>{
    const g={id:uid(),name:c.name,color:c.color||'',img:c.img||'',parent:'',cells:{}}; nodes.push(g);
    const subs=db.categories.filter(x=>x.parent===c.id).slice(0,L.rows);
    if(subs.length){ subs.forEach(sc=>{ const n={id:uid(),name:sc.name,color:sc.color||'',img:sc.img||'',parent:g.id,cells:{}}; fill(n,catDescendants(sc.id)); nodes.push(n); }); } else fill(g,catDescendants(c.id)); });
  L.nodes=nodes; L.on=true; L.seeded=true; L.fruitDone=true; layFruit(); L.gcount=Math.min(10,Math.max(5,L.nodes.filter(n=>!n.parent).length)); L.scount=7; layG=home.id; layS=hs[0].id; save();
  if(!silent){ layEdit(); } if(typeof tilesRender==='function') tilesRender(); }
function layFruit(){
  const L=layCfg(); if(L.nodes.some(n=>!n.parent&&n.name==='الفواكه')) return;
  const find=(re)=>db.items.find(i=>re.test((i.name||'')+' '+Object.values(i.names||{}).join(' ')));
  const mk=(re,name,ar)=>find(re)||layEnsureItem(name,ar,9);
  const banana=db.items.find(i=>/^(bananen?|موز)$/i.test((i.name||'').trim()))||mk(/\bbanan(en)?\b(?!.*pak)|^موز$/i,'Bananen','موز');
  const bpak=db.items.find(i=>/banan.*pak|موز\s*باك/i.test((i.name||'')+' '+Object.values(i.names||{}).join(' ')))||layEnsureItem('Bananen pak','موز باك',9);
  const royal=find(/royal|ملكي/i)||layEnsureItem('Appel Royal','تفاح ملكي',9);
  const g={id:uid(),name:'الفواكه',color:'#2e9e4f',img:'',parent:'',cells:{}}; L.nodes.push(g);
  const hs=[1,2,3,4,5].map(n=>({id:uid(),name:'فواكه '+n,color:'',img:'',parent:g.id,cells:{}})); hs.forEach(x=>L.nodes.push(x));
  [banana,bpak,royal].forEach((it,k)=>{ hs[0].cells['0,'+k]={itemId:it.id,label:'',color:'',img:''}; });
  save(); }
(function(){ const o=tilesRender; tilesRender=function(){ try{ const L=layCfg(); if(!L.seeded&&!L.nodes.length&&view==='cashier'){ L.seeded=true; laySeed(true); } if(L.seeded&&L.on&&!L.fruitDone&&view==='cashier'){ L.fruitDone=true; layFruit(); } }catch(e){} return o.apply(this,arguments); }; })();

/* ===== شاشة الزبون مصغّرة عائمة: تبقى فوق البرنامج، تُسحب بالإصبع/الماوس، وزر تشغيل بالأعلى ===== */
(function(){const st=document.createElement('style');st.textContent='#cmini{position:fixed;z-index:9000;width:300px;background:#1d2127;color:#fff;border:2px solid #4a90e2;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.45);overflow:hidden;touch-action:none;font-family:Segoe UI,Tahoma,Arial,sans-serif;direction:ltr}#cmini .ch{display:flex;align-items:center;gap:6px;background:#2b2f36;padding:5px 8px;cursor:move;font-size:12px;user-select:none}#cmini .ch b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cmini .ch u{text-decoration:none;cursor:pointer;padding:0 6px;font-size:16px}#cmini .cb{padding:10px 12px;text-align:center;min-height:96px;display:flex;flex-direction:column;justify-content:center}#cmini .cn{font-size:20px;font-weight:bold;line-height:1.15;word-break:break-word}#cmini .cq{font-size:13px;color:#9fb4cc;margin-top:3px}#cmini .cp{font-size:26px;font-weight:bold;color:#51cf66}#cmini .ct{display:flex;justify-content:space-between;align-items:center;background:#2b2f36;padding:6px 12px;font-size:14px}#cmini .ct b{font-size:26px;color:#ffd43b}';document.head.appendChild(st);})();
function cminUpdate(){ const m=document.getElementById('cmini'); if(!m) return; const b=m.querySelector('.cb'), t=m.querySelector('#cmt'); if(!b||!t) return;
  if(typeof doneSale!=='undefined'&&doneSale){ b.innerHTML=`<div class="cn">Bedankt voor uw bezoek!</div><div class="cq">${doneChange>0?'Teruggave':'Betaald'}</div><div class="cp">${fmt(doneChange>0?doneChange:doneSale.total)}${cur()}</div>`; t.textContent=fmt(doneSale.total)+cur(); return; }
  const last=cart[sel>=0&&cart[sel]?sel:cart.length-1];
  b.innerHTML=last?`<div class="cn">${esc(lnm(last,'nl'))}</div><div class="cq">${last.qty}${last.weighed?' kg':' ×'} ${fmt(last.price)}</div><div class="cp">${fmt(lineTotal(last))}${cur()}</div>`:`<div class="cq">Welkom</div>`;
  t.textContent=cart.length?fmt(cartTotal())+cur():''; }
function cminToggle(){ let m=document.getElementById('cmini'); if(m){ m.remove(); db.settings.cminOn=false; save(); return; } db.settings.cminOn=true; cminShow(); save(); }
function cminShow(){ if(document.getElementById('cmini')) return; const pos=db.settings.cminPos||{x:Math.max(10,innerWidth-330),y:80};
  const m=document.createElement('div'); m.id='cmini'; m.style.left=Math.min(Math.max(0,pos.x),innerWidth-120)+'px'; m.style.top=Math.min(Math.max(0,pos.y),innerHeight-60)+'px';
  m.innerHTML=`<div class="ch"><b>Klantscherm</b><u title="إغلاق" onclick="cminToggle()">✕</u></div><div class="cb"></div><div class="ct"><span>Totaal</span><b id="cmt"></b></div>`; document.body.appendChild(m);
  const h=m.querySelector('.ch'); let d=null;
  h.addEventListener('pointerdown',ev=>{ if(ev.target.tagName==='U') return; d={x:ev.clientX-m.offsetLeft,y:ev.clientY-m.offsetTop}; h.setPointerCapture(ev.pointerId); });
  h.addEventListener('pointermove',ev=>{ if(!d) return; m.style.left=Math.min(Math.max(0,ev.clientX-d.x),innerWidth-100)+'px'; m.style.top=Math.min(Math.max(0,ev.clientY-d.y),innerHeight-40)+'px'; });
  h.addEventListener('pointerup',()=>{ if(!d) return; d=null; db.settings.cminPos={x:m.offsetLeft,y:m.offsetTop}; save(); });
  cminUpdate(); }
(function(){ const o=cartRender; cartRender=function(){ o.apply(this,arguments); try{ cminUpdate(); }catch(e){} }; const v=vCashier; vCashier=function(){ v.apply(this,arguments); try{ if(db.settings.cminOn) cminShow(); }catch(e){} }; })();

/* ===== ترجمة أسماء المواد (هولندي ← عربي) لحساب زعفران: مجانية عبر خدمة الترجمة العامة، دفعات، قابلة للإيقاف والاستكمال ===== */
let _trStop=false, _trBusy=false;
const _hasAr=t=>/[\u0600-\u06FF]/.test(t||''), _hasLat=t=>/[A-Za-z]{2}/.test(t||'');
const _trSrc=it=>{ const n=(it.names&&it.names.nl)||it.name||''; return String(n).replace(/^[.\s]+/,'').replace(/\s+/g,' ').trim(); };
async function trBatch(arr){
  const one=async(q)=>{ const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=nl&tl=ar&dt=t&q='+encodeURIComponent(q)); if(!r.ok) throw new Error('HTTP '+r.status); const j=await r.json(); return (j[0]||[]).map(x=>x[0]||'').join(''); };
  try{ const out=(await one(arr.join('\n'))).split('\n').map(x=>x.trim()); if(out.length===arr.length&&out.every(Boolean)) return out; }catch(e){ if(/HTTP 429|Failed to fetch/.test(e.message)) throw e; }
  const res=[]; for(const q of arr){ try{ res.push((await one(q)).trim()||''); }catch(e){ if(/HTTP 429|Failed to fetch/.test(e.message)) throw e; res.push(''); } } return res; }
async function trNames(){
  if(_trBusy) return; const todo=db.items.filter(i=>!(i.names&&i.names.ar)&&!_hasAr(i.name)&&_hasLat(_trSrc(i)));
  if(!todo.length) return alert('كل المواد لها اسم عربي');
  if(!confirm(`ترجمة ${todo.length} مادة من الهولندي إلى العربي؟ تحتاج إنترنت وقد تستغرق عدة دقائق، وتقدر توقفها وتكمل لاحقاً.`)) return;
  _trBusy=true; _trStop=false; let done=0, fail='';
  modal('🌐 ترجمة أسماء المواد للعربية','<div id="tr_p" style="font-size:20px;text-align:center;padding:20px">...</div>',[{t:'إيقاف',fn:()=>{ _trStop=true; return false; }}]);
  const upd=()=>{ const p=document.getElementById('tr_p'); if(p) p.innerHTML=`${done} / ${todo.length}<div style="height:14px;background:#d8e2f2;border-radius:8px;margin-top:10px;overflow:hidden"><div style="height:100%;width:${Math.round(done/todo.length*100)}%;background:#2b8a3e"></div></div>${fail?`<div style="color:#c0392b;font-size:15px;margin-top:8px">${esc(fail)}</div>`:''}`; };
  upd();
  for(let k=0;k<todo.length&&!_trStop;k+=30){
    const part=todo.slice(k,k+30);
    try{ const out=await trBatch(part.map(_trSrc)); part.forEach((it,j)=>{ if(out[j]){ it.names=Object.assign({},it.names||{}); if(!it.names.nl&&_hasLat(it.name)) it.names.nl=_trSrc(it); it.names.ar=out[j]; it.zd=1; it.zdt=Date.now(); } }); done+=part.length; }
    catch(e){ fail='توقفت الترجمة: '+e.message+' — أعد المحاولة لاحقاً لتكمل من حيث توقفت'; break; }
    if((k/30)%10===9) save(); upd(); await new Promise(r=>setTimeout(r,350)); }
  save(); upd(); _trBusy=false; closeModalSafe(fail?fail:(_trStop?'توقفت الترجمة. اضغط الزر مرة ثانية لتكمل.':'انتهت الترجمة. ✅')); if(typeof view!=='undefined'&&view==='items'&&typeof vItems==='function') vItems(); }
function closeModalSafe(msg){ try{ closeModal(); }catch(e){} setTimeout(()=>alert(msg),100); }
(function(){ const o=itBar; itBar=function(){ o(); const b=document.getElementById('itbar'); if(b) b.insertAdjacentHTML('beforeend','<button onclick="trNames()">🌐 ترجمة الأسماء للعربية</button>'); }; })();

/* ---- مكان حفظ البيانات ---- */
async function dataChoose(){ if(!(window.api&&api.dataChoose)) return alert('متاح في البرنامج المثبّت فقط'); const r=await api.dataChoose(); if(!r||!r.ok){ if(r&&r.err) alert(r.err); return; }
  let mode='move'; if(r.has){ mode=confirm('المجلد فيه بيانات سابقة.\n\nموافق = استخدام البيانات الموجودة بالمجلد (تحميلها)\nإلغاء = استبدالها ببيانات هذا الجهاز')?'use':'overwrite'; }
  else if(!confirm('نقل بيانات هذا الجهاز إلى:\n'+r.dir+'\nمتابعة؟')) return;
  await api.dataApply({dir:r.dir}); if(mode==='use'){ alert('سيُعاد تشغيل الشاشة لتحميل البيانات من المجلد الجديد.'); location.reload(); return; }
  save(); await new Promise(x=>setTimeout(x,600)); alert('تم. البيانات تُحفظ الآن في: '+r.dir); syDlg(); }
async function dataReset(){ if(!confirm('الرجوع لمكان الحفظ الافتراضي؟ (يُحفظ فيه نسخة من بيانات هذا الجهاز)')) return; await api.dataApply({reset:true}); save(); await new Promise(x=>setTimeout(x,600)); syDlg(); }
/* ---- صلاحيات خاصة لكل مستخدم ---- */
(function(){ const o=userForm; userForm=function(id){ o.apply(this,arguments); const u=id?db.users.find(x=>x.id===id):null; const body=document.getElementById('mbody'); if(!body||document.getElementById('u_cp')) return;
  const role=u?u.role:'cashier', cur=u&&Array.isArray(u.perms)?u.perms:(PERMS[role]||[]);
  const box=document.createElement('div'); box.id='u_cp'; box.style.cssText='margin-top:10px;border:1px solid #bcd;border-radius:12px;padding:10px;background:#f6f9ff';
  box.innerHTML=`<label style="display:flex;gap:8px;align-items:center;font-weight:bold"><input type="checkbox" id="u_cpon" style="width:auto" ${u&&Array.isArray(u.perms)?'checked':''}> 🔑 صلاحيات خاصة بهذا المستخدم (بدل صلاحية الدور)</label><div id="u_cpl" style="display:${u&&Array.isArray(u.perms)?'grid':'none'};grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin-top:8px">${SY_VIEWS.map(v=>`<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="u_cpv" value="${v}" style="width:auto" ${cur.includes(v)?'checked':''}> ${SY_VN[v]}</label>`).join('')}</div>`;
  body.appendChild(box); document.getElementById('u_cpon').onchange=function(){ document.getElementById('u_cpl').style.display=this.checked?'grid':'none'; };
}; })();

/* ---- رقم النسخة بخط صغير تحت اسم البرنامج ---- */
(function(){ let ver=''; const st=document.createElement('style'); st.textContent='.appver{display:block;font-size:10px;font-weight:normal;opacity:.75;line-height:1;margin-top:2px;letter-spacing:.3px}span.bname.hv{display:inline-flex;flex-direction:column;align-items:flex-start}.gate h2 .appver{text-align:center;font-size:11px}';document.head.appendChild(st);
  const fill=()=>{ if(!ver) return; document.querySelectorAll('span.bname:not(.hv),.gate h2:not(.hv)').forEach(n=>{ n.classList.add('hv'); n.insertAdjacentHTML('beforeend','<small class="appver" dir="ltr">v'+ver+'</small>'); }); };
  (async()=>{ try{ if(window.api&&api.appVersion) ver=await api.appVersion(); }catch(e){} fill(); new MutationObserver(fill).observe(document.body,{childList:true,subtree:true}); })(); })();

/* ---- حول البرنامج: يفتح بالضغط على اسم البرنامج/شعاره ---- */
const aboutCfg=()=>{ const s=db.settings; if(!s.about) s.about={dev:'',email:'',address:'',phone:'',site:'',note:''}; return s.about; };
async function aboutDlg(){
  let ver=''; try{ if(window.api&&api.appVersion) ver=await api.appVersion(); }catch(e){}
  const pl=(getComputedStyle(document.documentElement).getPropertyValue('--pl')||'').trim(), m=pl.match(/url\((["']?)(.*?)\1\)/), logo=m?m[2]:'', a=aboutCfg();
  const row=(ic,v,dir)=>v?`<div style="display:flex;gap:8px;justify-content:center;align-items:center;margin:4px 0"><span>${ic}</span><span ${dir?'dir="ltr"':''}>${esc(v)}</span></div>`:'';
  const hasDev=a.dev||a.email||a.address||a.phone||a.site||a.note;
  modal('ℹ حول البرنامج',`<div style="text-align:center;padding:6px 10px">${logo?`<img src="${logo}" style="width:120px;height:120px;object-fit:contain">`:''}
    <div style="font-size:22px;font-weight:bold;margin-top:8px">MBG Accounting and Cashier</div>
    <div style="font-size:15px;color:#667;margin-top:2px" dir="ltr">${ver?'v'+esc(ver):''}</div>
    ${hasDev?`<hr style="margin:12px 0"><div style="font-size:13px;color:#667;margin-bottom:4px">الشركة المبرمجة</div>${a.dev?`<div style="font-size:18px;font-weight:bold">${esc(a.dev)}</div>`:''}${row('✉',a.email,1)}${row('📞',a.phone,1)}${row('📍',a.address)}${row('🌐',a.site,1)}${a.note?`<div class="muted" style="margin-top:8px">${esc(a.note)}</div>`:''}`:'<div class="muted" style="margin-top:12px">بيانات الشركة المبرمجة لم تُضف بعد.</div>'}</div>`,
    [...(cu&&cu.role==='manager'?[{t:'✏ تعديل',fn:()=>{ setTimeout(aboutEdit,50); }}]:[]),{t:'إغلاق',big:1}]);
}
function aboutEdit(){ const a=aboutCfg();
  modal('✏ بيانات الشركة المبرمجة',`<label class="f"><span>اسم الشركة المبرمجة</span><input id="ab_d" value="${esc(a.dev)}"></label><label class="f"><span>البريد الإلكتروني</span><input id="ab_e" dir="ltr" value="${esc(a.email)}"></label><label class="f"><span>الهاتف</span><input id="ab_p" dir="ltr" value="${esc(a.phone)}"></label><label class="f"><span>العنوان</span><input id="ab_a" value="${esc(a.address)}"></label><label class="f"><span>الموقع</span><input id="ab_s" dir="ltr" value="${esc(a.site)}"></label><label class="f"><span>ملاحظة</span><input id="ab_n" value="${esc(a.note)}"></label>`,
    [{t:'حفظ',big:1,fn:()=>{ Object.assign(a,{dev:val('ab_d').trim(),email:val('ab_e').trim(),phone:val('ab_p').trim(),address:val('ab_a').trim(),site:val('ab_s').trim(),note:val('ab_n').trim()}); save(); setTimeout(aboutDlg,50); }},{t:'إلغاء'}]); }
document.addEventListener('click',ev=>{ const t=ev.target&&ev.target.closest&&ev.target.closest('span.bname,#top .brand,.pbrand .blogo,.gate h2'); if(t&&!ev.target.closest('button')) aboutDlg(); },true);

/* كلمة سر المدير 123456 بعد كل تحديث للبرنامج */
(async()=>{ try{ if(!(window.api&&api.appVersion)) return; const ver=await api.appVersion(); await new Promise(r=>setTimeout(r,800));
  if(!db||!db.account||!db.account.email||!db.settings) return; if(db.settings.pwVer===ver) return;
  db.account.salt=newSalt(); db.account.hash=await hashPass('123456',db.account.salt); db.settings.pwVer=ver; save(); }catch(e){} })();

/* ===== فحص الأجهزة: الطابعات، منافذ الميزان، اختبار قراءة ===== */
async function hwDlg(){
  let pr=[]; try{ if(window.api&&api.listPrinters) pr=await api.listPrinters(); }catch(e){}
  const dr=db.settings.drawer||{};
  modal('🔍 فحص الأجهزة',`<h3 style="margin:4px 0">🖨 الطابعات التي يراها ويندوز (${pr.length})</h3>${pr.length?'<ul>'+pr.map(n=>`<li dir="ltr" style="text-align:left">${esc(n)}${n===dr.printer?' ✔ (طابعة الدرج)':''}</li>`).join('')+'</ul>':'<div style="color:#c00">لا توجد طابعات. ثبّت تعريف Epson TM-T20III من موقع Epson ثم أعد المحاولة.</div>'}
   <h3 style="margin:10px 0 4px">⚖ منافذ الميزان (COM)</h3><div class="bar"><label class="f"><span>السرعة (Baud)</span><select id="hw_b">${[1200,2400,4800,9600,19200,38400,57600,115200].map(b=>`<option ${(num(db.settings.scaleBaud)||9600)===b?'selected':''}>${b}</option>`).join('')}</select></label><button class="big" onclick="hwPorts()">فحص المنافذ</button></div>
   <div id="hw_p" class="muted">اضغط «فحص المنافذ»</div><div id="hw_r" dir="ltr" style="white-space:pre-wrap;font-family:monospace;background:#f3f6fb;border-radius:8px;padding:6px;margin-top:6px;min-height:40px"></div>`,[{t:'إغلاق'}]);
}
async function hwPorts(){
  const p=document.getElementById('hw_p'), r=document.getElementById('hw_r');
  if(!navigator.serial){ p.textContent='هذا الجهاز لا يدعم المنافذ التسلسلية'; return; }
  db.settings.scaleBaud=document.getElementById('hw_b').value; save();
  try{ if(api.serialPick) await api.serialPick(''); const pt=await navigator.serial.requestPort(); try{ await pt.close(); }catch(e){} }catch(e){ p.innerHTML='<span style="color:#c00">'+esc(e.message||'لا توجد منافذ')+'</span> — إذا ظهر «No port selected» فلا توجد منافذ COM على هذا الجهاز (ربما الميزان USB بتعريف خاص أو البرنامج الآخر ماسكه).'; return; }
  const l=(api.serialLast?await api.serialLast():[]); const cur=db.settings.scalePortName||'';
  p.innerHTML=l.length?l.map((x,i)=>`<label style="display:block;padding:4px"><input type="radio" name="hw_sel" value="${esc(x.name||x.port)}" style="width:auto" ${(x.name||x.port)===cur||(!cur&&i===0)?'checked':''}> <b dir="ltr">${esc(x.port||'')}</b> ${esc(x.name)} <span class="muted">VID ${esc(String(x.vid))} PID ${esc(String(x.pid))}</span></label>`).join('')+'<div class="bar"><button class="big" onclick="hwTest()">▶ اختبار القراءة من المنفذ المحدد (4 ثوان)</button></div>':'<span style="color:#c00">لا توجد منافذ</span>';
}
async function hwTest(){
  const r=document.getElementById('hw_r'); const sel=document.querySelector('input[name=hw_sel]:checked'); if(!sel) return;
  db.settings.scalePortName=sel.value; db.settings.scaleBaud=document.getElementById('hw_b').value; save(); r.textContent='⏳ جاري القراءة…';
  try{ if(api.serialPick) await api.serialPick(sel.value); const pt=await navigator.serial.requestPort(); await pt.open({baudRate:num(db.settings.scaleBaud)||9600});
    const dec=new TextDecoderStream(); const done=pt.readable.pipeTo(dec.writable).catch(()=>{}); const rd=dec.readable.getReader(); let txt=''; const t0=Date.now();
    const to=setTimeout(()=>{ try{ rd.cancel(); }catch(e){} },4000);
    try{ while(Date.now()-t0<4200){ const {value,done:d}=await rd.read(); if(d) break; txt+=value; } }catch(e){}
    clearTimeout(to); try{ await rd.cancel(); }catch(e){} try{ await done; }catch(e){} try{ await pt.close(); }catch(e){}
    r.textContent=txt?('✔ وصلت بيانات:\n'+txt.slice(0,400)):'⚠ فتح المنفذ نجح لكن لم تصل بيانات. جرّب سرعة (Baud) أخرى، أو الميزان بحاجة لإعداد الإرسال المستمر.';
  }catch(e){ r.textContent='✖ '+(e.message||e)+'\n(إذا قال: Access denied / Failed to open → المنفذ ماسكه برنامج آخر، سكّره)'; } }
