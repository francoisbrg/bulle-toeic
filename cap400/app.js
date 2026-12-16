(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const G=window.GEN;const {shuffle,R,P,nf}=G;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const LET='ABCDE';

/* ---------- référentiel des épreuves ---------- */
const EP={
  cg:{nom:'Culture générale, économique et managériale',court:'Culture G',ic:'CG',pts:2,min:45},
  fr:{nom:'Compréhension et expression écrite en français',court:'Français',ic:'Fr',pts:2,min:45},
  rl:{nom:'Raisonnement logique et numérique',court:'Raisonnement',ic:'RL',pts:5,min:45},
  en:{nom:'Compréhension et expression écrite en anglais',court:'Anglais',ic:'En',pts:2,min:45}
};
const ORDER=['cg','fr','rl','en'];
const CATN={
  cg:{eco:'Économie',entr:'Entreprise et management',inst:'Institutions et droit',monde:'Europe et monde',cult:'Histoire et culture',actu:'Actualité 2026'},
  fr:{acc:'Accords',homo:'Homophones et paronymes',conj:'Conjugaison',gram:'Grammaire et style',lex:'Orthographe',voc:'Vocabulaire',txt:'Compréhension de texte'},
  rl:{logi:'Raisonnement logique',num:'Calcul, graphiques et tableaux'},
  en:{temps:'Temps',struct:'Structures',verbe:'Verbes',mots:'Déterminants et mots',prep:'Prépositions et phrasal verbs',voc:'Faux amis et vocabulaire pro',bulle:'Vocabulaire',txt:'Compréhension de texte'}
};
const BANK={cg:window.DATA_CG,fr:window.DATA_FR,en:window.DATA_EN};
const TXT=window.DATA_TXT,VOC=window.DATA_VOC;
const GENS={};G.LOGI.forEach(g=>GENS[g.id]={g,cat:'logi'});G.NUM.forEach(g=>GENS[g.id]={g,cat:'num'});

/* ---------- stockage ---------- */
const KEY='cap400-v1',EKEY='cap400-exam';
const blank=()=>({ans:{cg:[],fr:[],rl:[],en:[]},cats:{},wrong:{},seen:{},errors:[],exams:[],days:[],warmBest:0,set:{date:'2027-01-26',dur:'normal'},daily:''});
let S=blank();
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S=Object.assign(blank(),o);S.set=Object.assign(blank().set,o.set||{});S.ans=Object.assign(blank().ans,o.ans||{})}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
const dkey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>dkey(new Date());
function markDay(){if(!S.days.includes(today())){S.days.push(today());S.days=S.days.slice(-200)}}
function streak(){const set=new Set(S.days);const d=new Date();if(!set.has(dkey(d)))d.setDate(d.getDate()-1);let k=0;while(set.has(dkey(d))){k++;d.setDate(d.getDate()-1)}return k}
function daysLeft(){const t=new Date(S.set.date+'T00:00:00');const n=new Date();n.setHours(0,0,0,0);return Math.round((t-n)/86400000)}
function estimate(ep){const a=S.ans[ep].slice(-60);if(a.length<8)return null;return Math.round(a.reduce((x,y)=>x+y,0)/a.length*100)}
function totalEst(){const v=ORDER.map(estimate);if(v.some(x=>x==null))return null;return v.reduce((a,b)=>a+b,0)}

/* ---------- fabrique de questions ---------- */
function bankQ(ep,i){const r=BANK[ep][i];const o=shuffle([0,1,2,3,4]);return {id:ep+':'+i,ep,cat:r[0],q:esc(r[1]),choices:o.map(k=>esc(r[2][k])),correct:o.indexOf(0),m:esc(r[3])}}
function txtQs(t){return t.qs.map((r,i)=>{const o=shuffle([0,1,2,3,4]);return {id:'txt:'+t.id+':'+i,ep:t.ep,cat:'txt',passage:t.id,q:esc(r[0]),choices:o.map(k=>esc(r[1][k])),correct:o.indexOf(0),m:esc(r[2])}})}
function vocQ(i){const w=VOC[i];const rev=Math.random()<0.35;
  const pool=shuffle(VOC.map((_,k)=>k).filter(k=>k!==i));const ds=[];
  for(const k of pool){const v=rev?VOC[k][0]:VOC[k][1];if(v!==(rev?w[0]:w[1])&&!ds.includes(v))ds.push(v);if(ds.length===4)break}
  const good=rev?w[0]:w[1];const ch=shuffle([good].concat(ds));
  return {id:'voc:'+i,ep:'en',cat:'bulle',q:rev?`Comment dit-on « ${esc(w[1])} » en anglais ?`:`Que signifie « ${esc(w[0])} » ?`,choices:ch.map(esc),correct:ch.indexOf(good),m:`<b>${esc(w[0])}</b> = ${esc(w[1])}.`+(w[2]?` Exemple : <i>${esc(w[2])}</i>`:'')}}
function genQ(id){const x=GENS[id];const q=x.g.f();q.id='g:'+id;q.ep='rl';q.cat=x.cat;return q}
function rebuild(id){
  if(id.startsWith('g:'))return GENS[id.slice(2)]?genQ(id.slice(2)):null;
  if(id.startsWith('voc:'))return VOC[+id.slice(4)]?vocQ(+id.slice(4)):null;
  if(id.startsWith('txt:'))return null;
  const [ep,i]=id.split(':');return BANK[ep]&&BANK[ep][+i]?bankQ(ep,+i):null;
}
function dueIds(prefixes){return Object.keys(S.wrong).filter(id=>prefixes.some(p=>id.startsWith(p))).sort((a,b)=>S.wrong[a].t-S.wrong[b].t)}
function pickBank(ep,n,taken){
  const due=dueIds([ep+':']).map(id=>+id.split(':')[1]).filter(i=>!taken.has(i)).slice(0,Math.ceil(n/3));
  const idx=BANK[ep].map((_,i)=>i).filter(i=>!taken.has(i)&&!due.includes(i));
  const unseen=shuffle(idx.filter(i=>!S.seen[ep+':'+i])),seen=shuffle(idx.filter(i=>S.seen[ep+':'+i]));
  const out=due.concat(unseen,seen).slice(0,n);out.forEach(i=>taken.add(i));return out.map(i=>{const q=bankQ(ep,i);if(due.includes(i))q.review=true;return q});
}
function pickVoc(n){const due=dueIds(['voc:']).slice(0,Math.ceil(n/3)).map(id=>+id.slice(4));const rest=shuffle(VOC.map((_,i)=>i).filter(i=>!due.includes(i)));
  return due.concat(rest).slice(0,n).map((i,k)=>{const q=vocQ(i);if(k<due.length)q.review=true;return q})}
function pickGens(kind,n){
  const ids=Object.keys(GENS).filter(id=>GENS[id].cat===kind);
  const due=dueIds(['g:']).map(x=>x.slice(2)).filter(id=>GENS[id]&&GENS[id].cat===kind).slice(0,Math.ceil(n/3));
  const out=due.map(id=>{const q=genQ(id);q.review=true;return q});
  let pool=shuffle(ids);while(out.length<n){if(!pool.length)pool=shuffle(ids);out.push(genQ(pool.pop()))}
  return out;
}
function pickText(ep){const ts=TXT.filter(t=>t.ep===ep);const un=ts.filter(t=>!S.seen['txt:'+t.id+':0']);return P(un.length?un:ts)}
function buildBlock(ep,n){
  if(ep==='rl'){const a=Math.ceil(n/2);return shuffle(pickGens('logi',a).concat(pickGens('num',n-a)))}
  if(ep==='cg')return pickBank('cg',n,new Set());
  let out=[];let m=n;
  if(n>=8&&Math.random()<0.4){out=txtQs(pickText(ep));m=n-5}
  let body;
  if(ep==='en'){const v=Math.round(m*0.35);body=pickBank('en',m-v,new Set()).concat(pickVoc(v))}else body=pickBank('fr',m,new Set());
  return shuffle(body).concat(out);
}

/* ---------- enregistrement ---------- */
function record(q,picked,ok,t){
  const a=S.ans[q.ep];a.push(ok?1:0);if(a.length>200)a.splice(0,a.length-200);
  const ck=q.ep+':'+q.cat;const c=S.cats[ck]||(S.cats[ck]={n:0,ok:0,t:0});c.n++;if(ok)c.ok++;c.t+=t||0;
  if(!q.id.startsWith('g:'))S.seen[q.id]=1;
  if(!q.id.startsWith('txt:')){
    if(!ok)S.wrong[q.id]={n:((S.wrong[q.id]||{}).n||0)+1,s:0,t:Date.now()};
    else if(S.wrong[q.id]){S.wrong[q.id].s++;S.wrong[q.id].t=Date.now();if(S.wrong[q.id].s>=2)delete S.wrong[q.id]}
  }
  if(!ok){S.errors.unshift({ep:q.ep,cat:q.cat,q:q.q,passage:q.passage||null,picked:picked<0?'Sans réponse':q.choices[picked],good:q.choices[q.correct],m:q.m,d:today()});S.errors=S.errors.slice(0,120)}
  markDay();
}

/* ---------- navigation ---------- */
const app=$('#view');
const TITLES={today:'Aujourd\'hui',train:'Épreuves',exam:'Examens blancs',prog:'Progrès',memo:'Mémo',errors:'Carnet d\'erreurs',settings:'Réglages',run:'Séance',examrun:'Examen blanc'};
let view='today',RUN=null,EX=null,errFilter='all',memoTab='strat',confirmReset=false,confirmEnd=false;
try{const raw=localStorage.getItem(EKEY);if(raw){EX=JSON.parse(raw);if(EX&&EX.done)EX=null}}catch(e){}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>go(b.dataset.v)));
function go(v){view=v;confirmReset=false;const tabv=v==='run'?(RUN&&RUN.from)||'today':v==='examrun'?'exam':v;
  document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-current',b.dataset.v===tabv?'page':'false'));render(true);window.scrollTo({top:0})}
function render(){
  $('#title').textContent=view==='run'&&RUN?RUN.title:TITLES[view];
  ({today:vToday,train:vTrain,exam:vExam,prog:vProg,memo:vMemo,errors:vErrors,settings:vSettings,run:vRun,examrun:vExamRun})[view]();
}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
const ICON={
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cross:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};
const gradDefs=id=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient></defs>`;
function fmtClock(s){s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')}

/* ---------- séance du jour ---------- */
const DUR={court:15,normal:25,long:40};
function dailyPlan(){
  const N=DUR[S.set.dur]||25;const rl=Math.round(N*0.32);
  const others=['cg','fr','en'];const sc=e=>{const v=estimate(e);return v==null?50:v};
  const weakest=others.slice().sort((a,b)=>sc(a)-sc(b))[0];
  const rest=others.filter(e=>e!==weakest);const day=Math.floor(Date.now()/86400000);const second=rest[day%2];
  const a=Math.round((N-rl)/2);
  return [{ep:weakest,n:a},{ep:'rl',n:rl},{ep:second,n:N-rl-a}];
}
function startDaily(){
  const plan=dailyPlan();let list=[];plan.forEach(b=>{list=list.concat(buildBlock(b.ep,b.n))});
  startRun({title:'Séance du jour',from:'today',list,daily:true,warm:S.set.dur!=='court'});
}
function startRun(o){RUN={title:o.title,from:o.from,list:o.list,i:0,res:[],ans:null,qStart:Date.now(),daily:!!o.daily,phase:o.warm?'warm':'q',w:o.warm?{q:G.warmQ(),ok:0,start:0,lock:false}:null};go('run')}

function vToday(){
  const dl=daysLeft(),tot=totalEst(),plan=dailyPlan(),done=S.daily===today();
  const phase=dl<0?'Le concours est passé. Change la date dans les réglages si tu le repasses.':dl===0?'C\'est le jour J. Pas de nouvelle notion : relis le mémo, respire, et réponds à toutes les questions.':dl<=7?'Dernière ligne droite : relis tes erreurs et le mémo, et fais un examen blanc tous les deux jours.':dl<=21?'Phase de rythme : une séance par jour et deux examens blancs par semaine, en plus de tes annales.':'Phase de bases : une séance par jour, et un examen blanc d\'épreuve chaque week-end.';
  const lastEx=S.exams.length?S.exams[S.exams.length-1].d:null;const needEx=!lastEx||(Date.now()-new Date(lastEx+'T12:00:00'))/86400000>6;
  app.innerHTML=`<section class="stage enter">
    <div class="card hero">
      <div class="count"><b class="num">${Math.max(0,dl)}</b><small>${dl===1?'jour':'jours'}</small></div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0"><h2>Score IAE-Message le ${new Date(S.set.date+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</h2><p class="note" style="padding:0">${phase}</p></div>
    </div>
    ${RUN&&RUN.i<RUN.list.length&&RUN.phase!=='done'?`<div class="card" style="display:flex;flex-direction:column;gap:12px"><h3>Séance en cours</h3><p class="note" style="padding:0">Question ${RUN.i+1} sur ${RUN.list.length}.</p><button class="btn block" id="resume">Reprendre</button></div>`:''}
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <div class="sec-title" style="padding:0"><h2>${done?'Séance du jour terminée':'Ta séance du jour'}</h2><small>${DUR[S.set.dur]} questions</small></div>
      <ul class="plan">${plan.map(b=>`<li><span class="dot ${'e-'+b.ep}"></span>${EP[b.ep].court}<span class="n num">${b.n} questions</span></li>`).join('')}</ul>
      <p class="note" style="padding:0">${S.set.dur!=='court'?'Avec 60 secondes de calcul mental pour démarrer. ':''}L\'épreuve où tu es le plus faible passe en premier. Tes erreurs reviennent jusqu\'à ce que tu les réussisses.</p>
      <button class="btn block" id="go">${done?'Faire une séance de plus':'Commencer'}</button>
    </div>
    ${needEx?`<div class="card" style="display:flex;flex-direction:column;gap:12px"><h3>Examen blanc conseillé</h3><p class="note" style="padding:0">${lastEx?'Ton dernier examen date de plus d\'une semaine.':'Tu n\'as pas encore fait d\'examen blanc.'} Il mesure ton niveau dans les vraies conditions et règle tes priorités.</p><button class="btn soft block" id="toex">Choisir un examen</button></div>`:''}
    <div class="sec-title"><h2>Score estimé</h2><small>${tot==null?'après quelques séances':''}</small></div>
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <div class="total"><b class="num">${tot==null?'–':tot}</b><span>/ 400</span></div>
      <div class="scores">${ORDER.map(e=>{const v=estimate(e);return `<button class="sc ${'e-'+e}" data-ep="${e}"><span class="t">${EP[e].court}</span><span class="v num">${v==null?'–':v}<small> /100</small></span><span class="bar"><i style="width:${v||0}%"></i></span></button>`}).join('')}</div>
      <p class="note" style="padding:0">Estimation à partir de tes 60 dernières réponses par épreuve. La moyenne nationale tourne autour de 180 sur 400.</p>
    </div>
    <div class="row"><button class="btn soft small" id="toerr">Mes erreurs · ${S.errors.length}</button><button class="btn soft small" id="toset">Réglages et sauvegarde</button></div>
  </section>`;
  $('#go').addEventListener('click',startDaily);
  if($('#resume'))$('#resume').addEventListener('click',()=>go('run'));
  if($('#toex'))$('#toex').addEventListener('click',()=>go('exam'));
  app.querySelectorAll('.sc').forEach(b=>b.addEventListener('click',()=>go('train')));
  $('#toerr').addEventListener('click',()=>go('errors'));$('#toset').addEventListener('click',()=>go('settings'));
}

/* ---------- épreuves ---------- */
function catRows(ep){
  return Object.keys(CATN[ep]).filter(c=>ep!=='en'||c!=='bulle'||true).map(c=>{const x=S.cats[ep+':'+c];const a=x&&x.n?Math.round(x.ok/x.n*100):null;
    const col=a==null?'var(--line)':a>=75?'var(--ok)':a>=50?'var(--warn)':'var(--ko)';
    return `<div class="cat"><span>${CATN[ep][c]}</span><span class="val">${a==null?'à tester':a+' % · '+x.n+' q'}</span><span class="track"><i style="width:${a||0}%;background:${col}"></i></span></div>`}).join('');
}
function vTrain(){
  app.innerHTML=`<section class="stage enter"><p class="note">Choisis une épreuve pour une série de 10 questions corrigées, ou travaille un thème précis.</p><div class="tiles4">${ORDER.map(e=>{const v=estimate(e);return `<div class="card ep">
    <div class="ep-h"><span class="ep-ic ${'e-'+e}">${EP[e].ic}</span><div><h3>${EP[e].court}</h3><small>${v==null?'Pas encore assez de réponses':'Estimé '+v+' / 100'}</small></div></div>
    <div class="cats">${catRows(e)}</div>
    <div class="row"><button class="btn small" data-tr="${e}">10 questions</button><button class="btn soft small" data-weak="${e}">Mon point faible</button></div>
  </div>`}).join('')}</div>
  <div class="card warm" style="gap:12px"><h3>Calcul mental</h3><p class="note" style="padding:0">90 secondes, réponses tapées au clavier. Record : <b class="num" style="color:var(--ink)">${S.warmBest}</b>.</p><button class="btn soft" id="wm">Lancer le chrono</button></div>
  </section>`;
  app.querySelectorAll('[data-tr]').forEach(b=>b.addEventListener('click',()=>{const e=b.dataset.tr;startRun({title:EP[e].court,from:'train',list:buildBlock(e,10)})}));
  app.querySelectorAll('[data-weak]').forEach(b=>b.addEventListener('click',()=>{const e=b.dataset.weak;startRun({title:EP[e].court+' · point faible',from:'train',list:weakBlock(e)})}));
  $('#wm').addEventListener('click',()=>startRun({title:'Calcul mental',from:'train',list:[],warm:true,warmOnly:true}));
}
function weakBlock(ep){
  const cats=Object.keys(CATN[ep]).filter(c=>c!=='txt');const sc=c=>{const x=S.cats[ep+':'+c];return x&&x.n>=3?x.ok/x.n:0.55};
  const c=cats.sort((a,b)=>sc(a)-sc(b))[0];
  if(ep==='rl')return pickGens(c,10);
  if(ep==='en'&&c==='bulle')return pickVoc(10);
  const idx=BANK[ep].map((r,i)=>r[0]===c?i:-1).filter(i=>i>=0);
  const due=idx.filter(i=>S.wrong[ep+':'+i]);const out=shuffle(due).concat(shuffle(idx.filter(i=>!due.includes(i)))).slice(0,10);
  return out.map(i=>bankQ(ep,i));
}

/* ---------- moteur d'entraînement ---------- */
function vRun(){
  if(!RUN){go('today');return}
  if(RUN.phase==='warm')return vWarm();
  if(RUN.phase==='done'||RUN.i>=RUN.list.length)return vRunDone();
  const q=RUN.list[RUN.i],r=RUN.ans,last=RUN.i===RUN.list.length-1;
  const cls=i=>!r?'':i===q.correct?('right'+(i===r.i?' pop':'')):i===r.i?'wrong shake':'dim';
  let fb='';
  if(r){fb=`<div class="fb ${r.ok?'ok':'ko'}" aria-live="polite">
      <p class="verdict"><span class="ic">${r.ok?ICON.check:ICON.cross}</span>${r.ok?'Juste':(r.i<0?'Passée':'Pas tout à fait')}<small class="num">${r.t} s</small></p>
      ${!r.ok?`<p style="font-weight:700">Bonne réponse : <b style="color:var(--ok)">${q.choices[q.correct]}</b></p>`:''}
      <div class="method"><span class="lbl">${q.ep==='rl'?'Méthode':'Explication'}</span>${q.m}</div>
      <button class="btn block" id="qnext">${last?'Voir mon bilan':'Question suivante'} <span class="k">Entrée</span></button></div>`}
  app.innerHTML=`<section class="stage">
    <div class="topq"><div class="progress" aria-hidden="true">${RUN.list.map((x,i)=>`<i class="${i<RUN.res.length?(RUN.res[i].ok?'ok':'ko'):i===RUN.i?'cur':''}"></i>`).join('')}</div>
    <span class="timer num" id="qclock">${ICON.clock}<span>${r?fmtClock(r.t):'0:00'}</span></span></div>
    ${qCard(q,{anim:!r,reveal:!!r,cls,fb,count:`${RUN.i+1} / ${RUN.list.length}`,skip:!r})}
  </section>`;
  bindChoices(i=>answer(i));
  if(r){$('#qnext').addEventListener('click',nextQ);$('#qnext').focus({preventScroll:true})}
  else if($('#qskip'))$('#qskip').addEventListener('click',()=>answer(-1));
}
function qCard(q,o){
  const t=q.passage?TXT.find(x=>x.id===q.passage):null;
  return `<article class="card q ${o.anim?'enter':''}">
    <div class="tags"><span class="tag ${'e-'+q.ep}">${EP[q.ep].court} · ${CATN[q.ep][q.cat]||''}</span>${q.review?'<span class="tag rev">À revoir</span>':''}<span class="qcount num">${o.count||''}</span></div>
    ${t?`<details class="passage" ${o.open===false?'':'open'}><summary>${esc(t.titre)}</summary>${t.texte.map(p=>`<p>${esc(p)}</p>`).join('')}</details>`:''}
    <p class="qtext">${q.q}</p>
    <div class="choices">${q.choices.map((c,i)=>`<button class="choice ${o.cls?o.cls(i):''}" data-i="${i}" ${o.reveal?'disabled':''}><span class="l">${LET[i]}</span><span>${c}</span></button>`).join('')}</div>
    ${o.fb||''}${o.skip?'<button class="link" id="qskip">Je ne sais pas, montre-moi la réponse</button>':''}${o.extra||''}
  </article>`;
}
function bindChoices(fn){app.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>fn(+b.dataset.i)))}
function answer(i){
  if(!RUN||RUN.ans)return;const q=RUN.list[RUN.i];
  const t=Math.max(1,Math.round((Date.now()-RUN.qStart)/1000));const ok=i===q.correct;
  RUN.ans={i,ok,t};RUN.res.push({ok,t,ep:q.ep});if(!ok)RUN.errs=(RUN.errs||[]).concat([{q,picked:i}]);
  record(q,i,ok,t);save();vRun();
  try{if(navigator.vibrate)navigator.vibrate(ok?12:[20,40,20])}catch(e){}
}
function nextQ(){RUN.i++;RUN.ans=null;RUN.qStart=Date.now();if(RUN.i>=RUN.list.length){RUN.phase='done';if(RUN.daily)S.daily=today();save()}vRun();window.scrollTo({top:0,behavior:'smooth'})}
function errHTML(e){const t=e.passage?TXT.find(x=>x.id===e.passage):null;
  return `<li class="card err"><span class="tag ${'e-'+e.ep}" style="align-self:flex-start">${EP[e.ep].court} · ${CATN[e.ep][e.cat]||''}</span>${t?`<p class="note" style="padding:0">Texte : ${esc(t.titre)}</p>`:''}<p class="qtext">${e.q}</p>
  <div class="ans"><span class="bad"><i></i>Ta réponse : ${e.picked}</span><span class="good"><i></i>Bonne réponse : ${e.good}</span></div>
  <div class="method"><span class="lbl">Explication</span>${e.m}</div></li>`}
function ring(v,max,label,sub){const C=2*Math.PI*66;return `<div class="ring"><svg viewBox="0 0 160 160">${gradDefs('gr')}<circle cx="80" cy="80" r="66" fill="none" style="stroke:var(--line)" stroke-width="12"/><circle class="arc" id="arc" cx="80" cy="80" r="66" fill="none" stroke="url(#gr)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C*(1-v/max)}"/></svg><div class="in"><span class="v num">${label}</span><span class="s">${sub||'bonnes réponses'}</span></div></div>`}
function animRing(){requestAnimationFrame(()=>requestAnimationFrame(()=>{const a=$('#arc');if(a)a.style.strokeDashoffset=a.dataset.to}))}
function vRunDone(){
  if(RUN.warmOnly){vWarmRes();return}
  const ok=RUN.res.filter(x=>x.ok).length,n=RUN.res.length,avg=n?Math.round(RUN.res.reduce((a,b)=>a+b.t,0)/n):0;
  const by={};RUN.res.forEach(x=>{by[x.ep]=by[x.ep]||[0,0];by[x.ep][1]++;if(x.ok)by[x.ep][0]++});
  const errs=RUN.errs||[];
  app.innerHTML=`<section class="stage enter"><div class="card bilan">
    ${ring(ok,n||1,ok+'/'+n)}
    <p style="font-weight:700;max-width:36ch">${n&&ok/n>=0.8?'Très solide. Garde ce rythme chaque jour.':n&&ok/n>=0.55?'Bonne séance. Tes erreurs reviendront dans les prochaines séances.':'C\u2019est en relisant les explications ci-dessous que tu progresses le plus.'}</p>
    <dl class="kv">${Object.keys(by).map(e=>`<div><dt>${EP[e].court}</dt><dd>${by[e][0]} / ${by[e][1]}</dd></div>`).join('')}<div><dt>Temps moyen</dt><dd>${avg} s</dd></div><div><dt>Jours d'affilée</dt><dd>${streak()}</dd></div></dl>
    <div class="actions" style="display:flex;flex-direction:column;gap:10px;width:100%"><button class="btn block" id="home">Terminer</button></div>
  </div>
  ${errs.length?`<div class="sec-title"><h2>À relire</h2><small>${errs.length} erreur${errs.length>1?'s':''}</small></div><ul class="errlist">${errs.map(x=>errHTML({ep:x.q.ep,cat:x.q.cat,q:x.q.q,passage:x.q.passage,picked:x.picked<0?'Sans réponse':x.q.choices[x.picked],good:x.q.choices[x.q.correct],m:x.q.m})).join('')}</ul>`:''}
  </section>`;
  animRing();$('#home').addEventListener('click',()=>{const f=RUN.from;RUN=null;go(f)});
}

/* ---------- calcul mental ---------- */
const WARM_S=60,WARM_ONLY_S=90;
function vWarm(){
  const w=RUN.w,dur=RUN.warmOnly?WARM_ONLY_S:WARM_S;const left=dur-(w.start?(Date.now()-w.start)/1000:0);
  app.innerHTML=`<section class="stage enter"><div class="card warm">
    <span class="tag e-rl">Calcul mental · ${dur} secondes</span>
    <div class="timer num" style="font-size:1.4rem;padding:8px 18px" id="wclock">${ICON.clock}<span>${fmtClock(left)}</span></div>
    <div class="expr num" id="wexpr" aria-live="polite">${w.q.e}</div>
    <label class="sr" for="win">Ta réponse</label>
    <input id="win" class="win num" inputmode="decimal" autocomplete="off" enterkeyhint="go" placeholder="Ta réponse">
    <p class="note">Justes : <b class="num" id="wok" style="color:var(--ink)">${w.ok}</b> · Record : <b class="num" style="color:var(--ink)">${S.warmBest}</b></p>
    <button class="btn soft" id="wpass">Passer ce calcul</button>
  </div><p class="note">Le chrono démarre à ta première touche. Une bonne réponse est validée toute seule.</p><button class="link" id="wjump">${RUN.warmOnly?'Arrêter':'Aller directement aux questions'}</button></section>`;
  const inp=$('#win');try{inp.focus({preventScroll:true})}catch(e){}
  inp.addEventListener('input',()=>{if(w.lock)return;if(!w.start&&inp.value.trim())w.start=Date.now();const v=parseFloat(inp.value.replace(',','.').replace(/\s/g,''));if(!isNaN(v)&&Math.abs(v-w.q.a)<1e-9){w.ok++;$('#wok').textContent=w.ok;flash('hit')}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(inp.value.trim()&&!w.lock){if(!w.start)w.start=Date.now();flash('reveal')}}});
  $('#wpass').addEventListener('click',()=>{if(w.lock)return;if(!w.start)w.start=Date.now();flash('reveal');inp.focus()});
  $('#wjump').addEventListener('click',endWarm);
}
function flash(kind){const w=RUN.w,ex=$('#wexpr'),inp=$('#win');w.lock=true;
  if(kind==='reveal'){ex.textContent=`${w.q.e} = ${nf(w.q.a,4)}`;ex.className='expr num reveal'}else ex.className='expr num hit';
  setTimeout(()=>{if(!RUN||RUN.phase!=='warm'||!$('#wexpr'))return;w.q=G.warmQ();w.lock=false;ex.textContent=w.q.e;ex.className='expr num';inp.value='';inp.focus()},kind==='reveal'?1100:240)}
function endWarm(){if(!RUN||RUN.phase!=='warm')return;const w=RUN.w;RUN.newRecord=w.ok>S.warmBest&&w.ok>0;
  if(RUN.newRecord)S.warmBest=w.ok;if(w.ok)markDay();save();
  if(RUN.warmOnly){RUN.phase='done';vRun();return}RUN.phase='q';RUN.qStart=Date.now();vRun()}
function vWarmRes(){app.innerHTML=`<section class="stage enter"><div class="card bilan"><span class="tag ${RUN.newRecord?'rev':'e-rl'}">${RUN.newRecord?'Nouveau record':'Chrono terminé'}</span><p class="num" style="font-size:3.4rem;font-weight:900;line-height:1">${RUN.w.ok}</p><p style="color:var(--muted);font-weight:700">calculs justes en ${WARM_ONLY_S} secondes</p><div class="row" style="width:100%"><button class="btn" id="again">Recommencer</button><button class="btn soft" id="home">Terminer</button></div></div></section>`;
  $('#again').addEventListener('click',()=>startRun({title:'Calcul mental',from:'train',list:[],warm:true,warmOnly:true}));$('#home').addEventListener('click',()=>{RUN=null;go('train')})}

/* ---------- examens blancs ---------- */
function buildExam(kind){
  const sec=[];const add=(ep,list)=>{sec.push({ep,from:0,to:0,list})};
  const mk={
    cg:()=>pickBank('cg',50,new Set()),
    fr:()=>{const ts=shuffle(TXT.filter(t=>t.ep==='fr')).slice(0,3);return pickBank('fr',35,new Set()).concat(...ts.map(txtQs))},
    rl:()=>shuffle(G.LOGI).slice(0,10).map(g=>genQ(g.id)).concat(shuffle(G.NUM).slice(0,10).map(g=>genQ(g.id))),
    en:()=>{const ts=shuffle(TXT.filter(t=>t.ep==='en')).slice(0,3);return shuffle(pickBank('en',25,new Set()).concat(pickVoc(10))).concat(...ts.map(txtQs))}
  };
  (kind==='complet'?ORDER:[kind]).forEach(e=>add(e,mk[e]()));
  let list=[];sec.forEach(s=>{s.from=list.length;list=list.concat(s.list);s.to=list.length;delete s.list});
  return {kind,list,sec,answers:list.map(()=>-1),i:0,start:Date.now(),dur:(kind==='complet'?180:45)*60000,done:false};
}
function saveEx(){try{if(EX&&!EX.done)localStorage.setItem(EKEY,JSON.stringify(EX));else localStorage.removeItem(EKEY)}catch(e){}}
function vExam(){
  const hist=S.exams.slice().reverse().slice(0,12);
  app.innerHTML=`<section class="stage enter">
    ${EX&&!EX.done?`<div class="card" style="display:flex;flex-direction:column;gap:12px"><h3>Examen en cours</h3><p class="note" style="padding:0">${EX.kind==='complet'?'Examen complet':EP[EX.kind].court} · temps restant ${fmtClock((EX.dur-(Date.now()-EX.start))/1000)}</p><button class="btn block" id="resume">Reprendre</button></div>`:''}
    <p class="note">Les vraies conditions du Score IAE-Message : 5 propositions, une seule bonne réponse, aucune correction avant la fin, et pas de point retiré pour une erreur. Réponds donc toujours.</p>
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="ep-h"><span class="ep-ic" style="background:linear-gradient(135deg,var(--e-rl),var(--e-cg))">400</span><div><h3>Examen complet</h3><small>170 questions · 3 heures · noté sur 400</small></div></div>
      <button class="btn block" data-ex="complet">Lancer l'examen complet</button>
    </div>
    <div class="tiles4">${ORDER.map(e=>`<div class="card ep"><div class="ep-h"><span class="ep-ic ${'e-'+e}">${EP[e].ic}</span><div><h3>${EP[e].court}</h3><small>${e==='rl'?'20 questions · 45 min · 5 points chacune':e==='cg'?'50 questions · 45 min':'35 expression + 15 compréhension · 45 min'}</small></div></div><button class="btn soft block" data-ex="${e}">Lancer</button></div>`).join('')}</div>
    <div class="sec-title"><h2>Historique</h2><small>${S.exams.length} examen${S.exams.length>1?'s':''}</small></div>
    ${hist.length?`<ul class="hist">${hist.map(x=>`<li><span class="dot ${x.kind==='complet'?'':'e-'+x.kind}" style="${x.kind==='complet'?'background:var(--accent)':''}"></span>${x.kind==='complet'?'Complet':EP[x.kind].court}<span style="color:var(--muted);font-weight:700">${new Date(x.d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</span><b>${x.total} / ${x.max}</b></li>`).join('')}</ul>`:`<div class="card empty"><b>Aucun examen pour l'instant</b>Commence par l'épreuve qui te fait le plus peur. 45 minutes suffisent.</div>`}
  </section>`;
  app.querySelectorAll('[data-ex]').forEach(b=>b.addEventListener('click',()=>{if(EX&&!EX.done&&!confirmEnd){confirmEnd=true;toast('Un examen est déjà en cours. Appuie à nouveau pour le remplacer.');setTimeout(()=>confirmEnd=false,3000);return}confirmEnd=false;EX=buildExam(b.dataset.ex);saveEx();go('examrun')}));
  if($('#resume'))$('#resume').addEventListener('click',()=>go('examrun'));
}
function exSection(i){return EX.sec.find(s=>i>=s.from&&i<s.to)}
function vExamRun(){
  if(!EX){go('exam');return}
  if(EX.done)return vExamDone();
  const q=EX.list[EX.i],sel=EX.answers[EX.i],s=exSection(EX.i);
  const answered=EX.answers.filter(a=>a>=0).length;
  app.innerHTML=`<section class="stage">
    <div class="topq"><span class="tag ${'e-'+s.ep}">${EP[s.ep].court}</span><span style="flex:1;color:var(--muted);font-weight:700;font-size:.85rem">${answered} / ${EX.list.length} répondues</span><span class="timer num" id="exclock">${ICON.clock}<span>${fmtClock((EX.dur-(Date.now()-EX.start))/1000)}</span></span></div>
    ${qCard(q,{anim:true,cls:i=>i===sel?'sel':'',count:`${EX.i-s.from+1} / ${s.to-s.from}`,open:!(EX.i>s.from&&EX.list[EX.i-1].passage===q.passage)})}
    <div class="row"><button class="btn soft" id="prev" ${EX.i===0?'disabled style="opacity:.4"':''}>Précédente</button><button class="btn" id="next">${EX.i===EX.list.length-1?'Dernière question':'Suivante'} <span class="k">Entrée</span></button></div>
    <details class="card"><summary style="cursor:pointer;font-weight:800">Toutes les questions</summary><div class="examnav" style="margin-top:12px">${EX.sec.map(se=>`<span class="sep">${EP[se.ep].court}</span>`+EX.list.slice(se.from,se.to).map((_,k)=>{const j=se.from+k;return `<button data-go="${j}" class="${EX.answers[j]>=0?'a':''} ${j===EX.i?'c':''}">${k+1}</button>`}).join('')).join('')}</div></details>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">${confirmEnd?`<p style="margin:0;font-weight:700">Terminer maintenant ? ${EX.list.length-answered} question${EX.list.length-answered>1?'s':''} sans réponse.</p><div class="row"><button class="btn" id="endyes">Oui, voir ma note</button><button class="btn soft" id="endno">Continuer</button></div>`:`<button class="btn soft block" id="end">Terminer l'examen</button>`}</div>
  </section>`;
  bindChoices(i=>{EX.answers[EX.i]=EX.answers[EX.i]===i?-1:i;saveEx();app.querySelectorAll('.choice').forEach(b=>b.classList.toggle('sel',+b.dataset.i===EX.answers[EX.i]))});
  $('#prev').addEventListener('click',()=>{if(EX.i>0){EX.i--;saveEx();vExamRun();window.scrollTo({top:0})}});
  $('#next').addEventListener('click',exNext);
  app.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{EX.i=+b.dataset.go;saveEx();vExamRun();window.scrollTo({top:0})}));
  if($('#end'))$('#end').addEventListener('click',()=>{confirmEnd=true;vExamRun()});
  if($('#endno'))$('#endno').addEventListener('click',()=>{confirmEnd=false;vExamRun()});
  if($('#endyes'))$('#endyes').addEventListener('click',finishExam);
}
function exNext(){if(EX.i<EX.list.length-1){EX.i++;saveEx();vExamRun();window.scrollTo({top:0})}else{confirmEnd=true;vExamRun()}}
function finishExam(){
  confirmEnd=false;if(!EX||EX.done)return;
  const scores={};let total=0,max=0;
  EX.sec.forEach(se=>{let ok=0;for(let j=se.from;j<se.to;j++){const q=EX.list[j],a=EX.answers[j],good=a===q.correct;if(good)ok++;record(q,a,good,0)}
    const pts=EP[se.ep].pts;scores[se.ep]={ok,n:se.to-se.from,pts:ok*pts};total+=ok*pts;max+=(se.to-se.from)*pts});
  EX.done=true;EX.res={scores,total,max,used:Math.min(EX.dur,Date.now()-EX.start)};
  S.exams.push({d:today(),kind:EX.kind,total,max,scores:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,v.pts]))});save();saveEx();if(view==='examrun'){vExamDone();window.scrollTo({top:0})}
}
function vExamDone(){
  const r=EX.res,blank=EX.answers.filter(a=>a<0).length;
  const wrong=EX.list.map((q,j)=>({q,a:EX.answers[j]})).filter(x=>x.a!==x.q.correct);
  app.innerHTML=`<section class="stage enter"><div class="card bilan">
    <span class="tag">${EX.kind==='complet'?'Examen complet':EP[EX.kind].nom}</span>
    ${ring(r.total,r.max,r.total,'points')}
    <p style="font-weight:800">sur ${r.max} points · en ${fmtClock(r.used/1000)}</p>
    <dl class="kv">${Object.entries(r.scores).map(([e,v])=>`<div><dt>${EP[e].court}</dt><dd>${v.pts} / ${v.n*EP[e].pts}</dd></div>`).join('')}</dl>
    ${blank?`<p class="note" style="padding:0">Tu as laissé ${blank} question${blank>1?'s':''} sans réponse. Au Score IAE-Message, une erreur ne retire aucun point : réponds toujours, même au hasard.</p>`:''}
    <div class="row" style="width:100%"><button class="btn" id="exhome">Terminer</button></div>
  </div>
  ${wrong.length?`<div class="sec-title"><h2>Correction</h2><small>${wrong.length} à revoir</small></div><ul class="errlist">${wrong.slice(0,80).map(x=>errHTML({ep:x.q.ep,cat:x.q.cat,q:x.q.q,passage:x.q.passage,picked:x.a<0?'Sans réponse':x.q.choices[x.a],good:x.q.choices[x.q.correct],m:x.q.m})).join('')}</ul>`:''}
  </section>`;
  r.max&&animRing();$('#exhome').addEventListener('click',()=>{EX=null;saveEx();go('exam')});
}
/* le ring de l'examen utilise un maximum différent */

/* ---------- progrès ---------- */
function examChart(){
  const ex=S.exams.filter(x=>x.kind==='complet').slice(-12);
  if(ex.length<2)return '<p class="note" style="text-align:center">La courbe des examens complets apparaît à partir du deuxième.</p>';
  const W=320,H=110,pl=38,pr=10,pt=10,pb=10,iw=W-pl-pr,ih=H-pt-pb;const x=i=>pl+i*iw/(ex.length-1),y=v=>pt+ih*(1-v/400);
  const pts=ex.map((o,i)=>[x(i),y(o.total)]);let d=`M${pts[0][0]},${pts[0][1]}`;for(let i=1;i<pts.length;i++){const[x0,y0]=pts[i-1],[x1,y1]=pts[i],cx=(x0+x1)/2;d+=` C${cx},${y0} ${cx},${y1} ${x1},${y1}`}
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Score des examens complets">${gradDefs('gp')}${[0,200,400].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)"/><text x="${pl-6}" y="${y(v)+3.5}" text-anchor="end" style="fill:var(--muted);font:700 10px var(--f-ui)">${v}</text>`).join('')}<path d="${d}" fill="none" stroke="url(#gp)" stroke-width="3" stroke-linecap="round"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" style="fill:var(--solid);stroke:var(--accent)" stroke-width="2.5"/>`).join('')}</svg>`;
}
function vProg(){
  const tot=totalEst();const n=Object.values(S.ans).reduce((a,b)=>a+b.length,0);
  app.innerHTML=`<section class="stage enter">
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <div class="total"><b class="num">${tot==null?'–':tot}</b><span>/ 400 estimé</span></div>
      <dl class="kv"><div><dt>Réponses</dt><dd>${n}</dd></div><div><dt>Jours d'affilée</dt><dd>${streak()}</dd></div><div><dt>Examens</dt><dd>${S.exams.length}</dd></div><div><dt>À revoir</dt><dd>${Object.keys(S.wrong).length}</dd></div></dl>
      ${examChart()}
    </div>
    <div class="tiles4">${ORDER.map(e=>{const v=estimate(e);return `<div class="card ep"><div class="ep-h"><span class="ep-ic ${'e-'+e}">${EP[e].ic}</span><div><h3>${EP[e].court}</h3><small>${v==null?'Pas encore assez de réponses':'Estimé '+v+' / 100'}</small></div></div><div class="cats">${catRows(e)}</div></div>`}).join('')}</div>
    <div class="row"><button class="btn soft" id="toerr">Carnet d'erreurs · ${S.errors.length}</button><button class="btn soft" id="toset">Réglages et sauvegarde</button></div>
  </section>`;
  $('#toerr').addEventListener('click',()=>go('errors'));$('#toset').addEventListener('click',()=>go('settings'));
}
function vErrors(){
  const list=S.errors.filter(e=>errFilter==='all'||e.ep===errFilter);const due=Object.keys(S.wrong).length;
  app.innerHTML=`<section class="stage enter">
    ${due?`<div class="card" style="display:flex;flex-direction:column;gap:12px"><h3>${due} question${due>1?'s':''} à retravailler</h3><p class="note" style="padding:0">Chaque question disparaît après deux bonnes réponses d'affilée.</p><button class="btn block" id="redo">Revoir mes erreurs</button></div>`:''}
    ${S.errors.length?`<div class="chips"><button class="chip" data-f="all" aria-pressed="${errFilter==='all'}">Toutes</button>${ORDER.map(e=>`<button class="chip" data-f="${e}" aria-pressed="${errFilter===e}">${EP[e].court}</button>`).join('')}</div><ul class="errlist">${list.slice(0,60).map(errHTML).join('')}</ul>`:`<div class="card empty"><b>Ton carnet est vide</b>Chaque question ratée arrive ici avec son explication. Relis-le la veille d'un examen blanc.</div>`}
  </section>`;
  app.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{errFilter=b.dataset.f;vErrors()}));
  if($('#redo'))$('#redo').addEventListener('click',()=>{const ids=Object.keys(S.wrong).sort((a,b)=>S.wrong[a].t-S.wrong[b].t).slice(0,15);const list=ids.map(rebuild).filter(Boolean).map(q=>{q.review=true;return q});if(!list.length){toast('Rien à revoir pour l\u2019instant.');return}startRun({title:'Mes erreurs',from:'errors',list})});
}

/* ---------- réglages ---------- */
const toCode=()=>btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function fromCode(c){const o=JSON.parse(decodeURIComponent(escape(atob(c.trim()))));if(!o||typeof o!=='object'||!o.ans)throw new Error('bad');const b=blank();return Object.assign(b,o,{set:Object.assign(b.set,o.set||{}),ans:Object.assign(b.ans,o.ans||{})})}
function vSettings(){
  app.innerHTML=`<section class="stage enter">
    <div class="card form">
      <label class="field" for="sdate">Date de ton Score IAE-Message<input type="date" id="sdate" value="${S.set.date}"></label>
      <div class="field"><span>Longueur de la séance du jour</span><div class="seg" role="group">${[['court','15 questions'],['normal','25 questions'],['long','40 questions']].map(([k,l])=>`<button data-dur="${k}" aria-pressed="${S.set.dur===k}">${l}</button>`).join('')}</div></div>
      <p class="note" style="padding:0">Conseil : 25 questions par jour, soit 20 à 30 minutes, en complément de tes annales.</p>
    </div>
    <div class="sec-title"><h2>Sauvegarde</h2></div>
    <div class="card form">
      <p class="note" style="padding:0">Ta progression est enregistrée sur cet appareil. Pour la passer de ton ordi à ton téléphone, ou la garder avant de supprimer l'appli, copie ton code et colle-le de l'autre côté.</p>
      <button class="btn soft block" id="bkcopy">Copier mon code de sauvegarde</button>
      <label class="sr" for="bkin">Code de sauvegarde</label><textarea id="bkin" class="bkin" rows="3" placeholder="Colle ton code ici"></textarea>
      <button class="btn soft block" id="bkload">Restaurer ma progression</button>
      <p class="note" id="bkmsg" style="padding:0" aria-live="polite"></p>
    </div>
    <div class="confirm row" style="justify-content:center">${confirmReset?`<span class="note">Tout effacer ? Ça ne peut pas être annulé.</span><button class="btn soft small" id="rsyes">Oui, effacer</button><button class="link" id="rsno">Annuler</button>`:`<button class="link" id="rsask">Réinitialiser mes données</button>`}</div>
  </section>`;
  $('#sdate').addEventListener('change',e=>{if(e.target.value){S.set.date=e.target.value;save();toast('Date enregistrée')}});
  app.querySelectorAll('[data-dur]').forEach(b=>b.addEventListener('click',()=>{S.set.dur=b.dataset.dur;save();vSettings()}));
  const msg=t=>{$('#bkmsg').textContent=t};
  $('#bkcopy').addEventListener('click',()=>{const c=toCode();const ta=$('#bkin');const fb=()=>{ta.value=c;ta.focus();ta.select();msg('Code affiché ci-dessus. Sélectionne-le et copie-le.')};try{navigator.clipboard.writeText(c).then(()=>msg('Code copié. Colle-le dans tes notes.'),fb)}catch(e){fb()}});
  $('#bkload').addEventListener('click',()=>{try{S=fromCode($('#bkin').value);save();toast('Progression restaurée');vSettings()}catch(e){msg('Ce code ne marche pas. Vérifie que tu l\u2019as collé en entier.')}});
  if(confirmReset){$('#rsyes').addEventListener('click',()=>{S=blank();save();RUN=null;confirmReset=false;toast('Données effacées');vSettings()});$('#rsno').addEventListener('click',()=>{confirmReset=false;vSettings()})}
  else $('#rsask').addEventListener('click',()=>{confirmReset=true;vSettings()});
}

/* ---------- mémo ---------- */
const MEMO={
 strat:['Stratégie',[
  ['Le format',['4 épreuves, 170 questions, 3 heures, noté sur 400.','Culture générale : 50 questions. Français : 35 d\'expression et 15 de compréhension. Anglais : pareil. Raisonnement : 10 de logique et 10 de calcul.','Chaque question a 5 propositions et une seule bonne réponse.','Une bonne réponse rapporte 2 points, et 5 points en raisonnement.']],
  ['Le jour J',['Une erreur ne retire pas de points : ne laisse jamais une case vide.','Compte environ 45 minutes par épreuve, mais tu gères ton temps librement.','En raisonnement, chaque question vaut 5 points : ne bâcle pas cette partie, et garde-lui du temps.','Repère les questions longues et reviens-y à la fin.']],
  ['Ta méthode jusqu\'au concours',['Une séance du jour, 20 à 30 minutes.','Un examen blanc par semaine au début, deux par semaine les trois dernières semaines.','Les annales officielles avant tout : Cap 400 est un complément.','Relis ton carnet d\'erreurs la veille de chaque examen blanc.']]]],
 cg:['Culture G',[
  ['Économie',['PIB : somme des valeurs ajoutées produites sur le territoire.','Inflation : hausse générale et durable des prix. Déflation : baisse. Désinflation : la hausse ralentit.','Taux de chômage = chômeurs ÷ population active.','Maastricht : déficit public sous 3 % du PIB, dette sous 60 %.','BCE à Francfort, objectif d\'inflation de 2 %.','Keynes : relance par la demande. Smith : main invisible. Schumpeter : destruction créatrice. Ricardo : avantages comparatifs.']],
  ['Entreprise',['SA : 37 000 € minimum. SARL et SAS : capital libre.','Bilan = patrimoine à une date. Compte de résultat = produits et charges de l\'exercice.','4 P : produit, prix, distribution, communication.','SWOT, BCG, 5 forces de Porter, pyramide de Maslow, Taylor, Fayol, Herzberg.','CSE obligatoire dès 11 salariés.']],
  ['Institutions',['Constitution du 4 octobre 1958. Quinquennat depuis 2000.','577 députés, 348 sénateurs.','49.3 : adoption sans vote, sauf motion de censure.','Conseil constitutionnel : 9 membres, contrôle les lois. QPC depuis 2010.']],
  ['Europe et monde',['Traité de Rome 1957, Maastricht 1992, 27 États membres depuis 2020.','Commission : propose. Parlement et Conseil : votent.','5 membres permanents du Conseil de sécurité : États-Unis, Russie, Chine, Royaume-Uni, France.','FMI et Banque mondiale : Bretton Woods, 1944. OCDE à Paris, OMC à Genève.']],
  ['Actualité à suivre',['Budget 2027 et cible de déficit à 5 % du PIB.','Politique de la BCE et inflation dans la zone euro.','Présidentielle du printemps 2027.','Lis chaque jour les titres économiques d\'un grand quotidien : 10 minutes suffisent.']]]],
 fr:['Français',[
  ['Participe passé',['Avec être : accord avec le sujet.','Avec avoir : accord avec le COD seulement s\'il est placé avant.','Verbes pronominaux : on cherche le COD. « Elles se sont parlé » : pas d\'accord, on parle à quelqu\'un.','« Fait » + infinitif : toujours invariable. Verbes impersonnels : invariables (il a fallu).']],
  ['Pièges d\'accord',['« Tout » adverbe s\'accorde seulement devant un adjectif féminin qui commence par une consonne : toute contente, tout étonnée.','Quel que + être : accord avec le sujet (quelles que soient). Quelque + nom : accord (quelques efforts). Quelque + nombre : invariable.','Vingt et cent prennent un s s\'ils sont multipliés et terminent le nombre. Mille est invariable.','Couleurs : marron, orange invariables. Couleurs composées invariables : bleu clair.']],
  ['Modes',['Subjonctif après : il faut que, bien que, pour que, avant que, je doute que, je souhaite que.','Indicatif après : après que, je pense que, j\'espère que.','Après « si » de condition : jamais de conditionnel.']],
  ['Constructions à connaître',['Pallier quelque chose (sans « à »). Se rappeler quelque chose (sans « de »).','Bien que, et non « malgré que ».','Dont = de + nom : la personne dont je parle.','Interrogation indirecte : je me demande s\'il vient, dis-moi ce que tu veux.']]]],
 rl:['Raisonnement',[
  ['Logique',['Si P alors Q. Non Q : donc non P (contraposée).','Si P alors Q. Q est vrai : on ne peut rien conclure sur P.','Syllogismes : dessine des cercles. « Tous A sont B, certains B sont C » : rien de certain.','Classements : dessine des cases, place d\'abord les indices sûrs.','Jours de la semaine : divise l\'écart par 7, seul le reste compte.']],
  ['Pourcentages',['Hausse de t % : × (1 + t/100). Évolutions successives : on multiplie les coefficients.','Taux d\'évolution = (arrivée − départ) ÷ départ.','HT = TTC ÷ 1,2. Après −20 %, il faut +25 % pour revenir.']],
  ['Calcul',['Règle de trois : valeur pour 1, puis pour n.','d = v × t. Moyenne aller-retour : 2 × v1 × v2 ÷ (v1 + v2).','× 25 = × 100 ÷ 4. × 99 = × 100 − n. ÷ 0,25 = × 4.','Probabilité = cas favorables ÷ cas possibles. Deux dés : 36 cas.']],
  ['Graphiques et tableaux',['Lis le titre, l\'unité et l\'échelle avant tout.','Appliquer une formule : calcule ligne par ligne, sans sauter d\'étape.','Estime l\'ordre de grandeur : souvent, ça élimine deux propositions.']]]],
 en:['Anglais',[
  ['Temps',['Since + point de départ, for + durée : present perfect.','Moment passé précis (last year, ago) : prétérit.','Après when, as soon as, until : présent, jamais will.','Used to + base verbale : habitude passée.']],
  ['Conditionnels',['If + présent, will.','If + prétérit (were), would.','If + past perfect, would have + participe.','Unless = if not.']],
  ['Verbes',['+ -ing : enjoy, avoid, suggest, deny, look forward to, be used to.','+ to : decide, want, agree, refuse, hope.','Make / let + base verbale sans to.','Mustn\'t = interdit. Don\'t have to = pas obligé.']],
  ['Pièges',['Indénombrables : advice, information, furniture, news.','Faux amis : actually (en fait), eventually (finalement), library (bibliothèque), sensible (raisonnable).','Its (possessif) / it\'s (it is). Their / there / they\'re.','Despite + nom, although + proposition.']]]]
};
function vMemo(){
  const [nom,cards]=MEMO[memoTab];
  app.innerHTML=`<section class="stage enter memo"><div class="memo-tabs chips">${Object.keys(MEMO).map(k=>`<button class="chip" data-m="${k}" aria-pressed="${memoTab===k}">${MEMO[k][0]}</button>`).join('')}</div>
  ${cards.map(([t,l])=>`<div class="card"><h3>${t}</h3><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</section>`;
  app.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>{memoTab=b.dataset.m;vMemo()}));
}

/* ---------- horloge et clavier ---------- */
setInterval(()=>{
  if(view==='run'&&RUN){
    if(RUN.phase==='warm'&&RUN.w.start){const dur=RUN.warmOnly?WARM_ONLY_S:WARM_S;const left=dur-(Date.now()-RUN.w.start)/1000;const c=$('#wclock');if(c)c.lastElementChild.textContent=fmtClock(left);if(left<=0)endWarm()}
    else if(RUN.phase==='q'&&!RUN.ans){const c=$('#qclock');if(c){const s=(Date.now()-RUN.qStart)/1000;c.lastElementChild.textContent=fmtClock(s);c.classList.toggle('slow',s>(RUN.list[RUN.i]&&RUN.list[RUN.i].ep==='rl'?135:60))}}
  }
  if(EX&&!EX.done){const left=(EX.dur-(Date.now()-EX.start))/1000;if(view==='examrun'){const c=$('#exclock');if(c){c.lastElementChild.textContent=fmtClock(left);c.classList.toggle('slow',left<300)}}if(left<=0){finishExam();if(view!=='examrun')toast('Temps écoulé : ton examen est corrigé.')}}
},250);
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();const li='abcde'.indexOf(k)>=0?'abcde'.indexOf(k):'12345'.indexOf(k);
  if(view==='run'&&RUN&&RUN.phase==='q'){if(!RUN.ans&&li>=0){e.preventDefault();answer(li)}else if(RUN.ans&&e.key==='Enter'){e.preventDefault();nextQ()}}
  else if(view==='examrun'&&EX&&!EX.done){if(li>=0){e.preventDefault();EX.answers[EX.i]=li;saveEx();app.querySelectorAll('.choice').forEach(b=>b.classList.toggle('sel',+b.dataset.i===li))}else if(e.key==='Enter'){e.preventDefault();exNext()}else if(e.key==='ArrowLeft'&&EX.i>0){EX.i--;vExamRun()}else if(e.key==='ArrowRight'){exNext()}}
});

go('today');
})();
