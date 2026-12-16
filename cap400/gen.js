/* Générateurs de questions de raisonnement logique et numérique. Chaque question a 5 propositions. */
(function(){
'use strict';
const R=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const P=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const round=(n,d=2)=>Math.round(n*10**d)/10**d;
const nf=(n,d=2)=>round(n,d).toLocaleString('fr-FR',{maximumFractionDigits:d});
const eur=n=>nf(n)+' €';
const eur2=n=>round(n,2).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const pct=n=>nf(n)+' %';
const spct=n=>(n>0?'+':n<0?'−':'')+nf(Math.abs(n))+' %';
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const lcm=(a,b)=>a*b/gcd(a,b);
const fr=(n,d)=>{const g=gcd(n,d)||1;n/=g;d/=g;if(d<0){n=-n;d=-d}return d===1?String(n):n+'/'+d};
const hm=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?(h+' h'+(r?' '+String(r).padStart(2,'0'):'')):r+' min'};
const decs=x=>(String(x).split('.')[1]||'').length;
const ORD=k=>k===1?'1er':k+'e';

function mk(o){
  const f=o.f||(x=>String(x));
  const A=f(o.ans);const set=[A];
  for(const x of o.d){
    if(x==null)continue;
    if(typeof x==='number'){if(!isFinite(x))continue;if(o.pos&&x<=0)continue}
    const s=f(x);if(!set.includes(s)&&set.length<5)set.push(s);
  }
  let k=1;
  while(set.length<5&&typeof o.ans==='number'&&k<40){
    const step=Math.max(1,Math.round(Math.abs(o.ans)*0.1));
    const v=o.ans+(k%2?1:-1)*Math.ceil(k/2)*step;k++;
    if(o.pos&&v<=0)continue;
    const s=f(v);if(!set.includes(s))set.push(s);
  }
  const choices=shuffle(set);
  return {q:o.q,choices,correct:choices.indexOf(A),m:o.m};
}

function seqGen(kind){
  let s=[],rule='';
  if(kind==='ar'){const r=P([3,4,6,7,8,9,11,12,-3,-4,-6,-7]);const a=r>0?R(2,40):R(45,90);for(let i=0;i<6;i++)s.push(a+i*r);rule=r>0?`On ajoute ${r} à chaque fois.`:`On retire ${-r} à chaque fois.`}
  else if(kind==='geo'){const r=P([2,3]);const a=R(1,r===3?4:7);for(let i=0;i<6;i++)s.push(a*r**i);rule=`Chaque terme est multiplié par ${r}.`}
  else if(kind==='diff'){const a=R(1,15),d0=R(1,5);s=[a];for(let i=0;i<5;i++)s.push(s[i]+d0+i);rule=`Les écarts augmentent de 1 à chaque pas : +${d0}, +${d0+1}, +${d0+2}, +${d0+3}, puis +${d0+4}.`}
  else if(kind==='alt'){const p=R(4,9),q=R(1,p-1),a=R(2,20);s=[a];for(let i=0;i<5;i++)s.push(s[i]+(i%2?-q:p));rule=`On alterne +${p} et −${q}. Regarde un terme sur deux.`}
  else if(kind==='car'){const n=R(1,7),off=P([0,1,-1,2]);for(let i=0;i<6;i++)s.push((n+i)**2+off);rule=`Ce sont les carrés ${n}², ${n+1}², ${n+2}²${off?(off>0?`, plus ${off}`:`, moins ${-off}`):''}.`}
  else if(kind==='fib'){const a=R(1,5),b=R(a,8);s=[a,b];for(let i=2;i<6;i++)s.push(s[i-1]+s[i-2]);rule='Chaque terme est la somme des deux précédents.'}
  else {const a=R(1,5),m=P([2,3]),k=P([1,-1,2]);s=[a];for(let i=0;i<5;i++)s.push(s[i]*m+k);rule=`On multiplie par ${m} puis on ${k>0?'ajoute '+k:'retire '+(-k)}.`}
  const ans=s[5],sh=s.slice(0,5),ld=sh[4]-sh[3];
  return mk({q:`Quel nombre vient ensuite ?<span class="seq">${sh.map(x=>'<span>'+nf(x,0)+'</span>').join('')}<span>?</span></span>`,ans,d:[sh[4]+ld,ans+ld,ans+1,ans-1,ans+2,ans-2],f:x=>nf(x,0),m:`${rule} Le suivant est donc <b>${nf(ans,0)}</b>.`});
}

/* ---------- logique ---------- */
const NAMES=['Alice','Bruno','Chloé','David','Emma','Farid','Inès','Jules','Léa','Malik','Nora','Paul'];
function perms(a){if(a.length<2)return[a];const out=[];a.forEach((x,i)=>perms(a.slice(0,i).concat(a.slice(i+1))).forEach(p=>out.push([x].concat(p))));return out}
function genOrdre(){
  for(let tries=0;tries<200;tries++){
    const names=shuffle(NAMES).slice(0,5);const real=shuffle(names);const pos=n=>real.indexOf(n);
    let cand=perms(names);const clues=[];
    for(let k=0;k<12&&cand.length>1;k++){
      const t=R(0,9);let c;
      const a=P(names);let b=P(names);while(b===a)b=P(names);
      if(t<=3){const[x,y]=pos(a)<pos(b)?[a,b]:[b,a];c={txt:`${x} est arrivé${/a$|e$|s$/.test(x)&&['Alice','Chloé','Emma','Inès','Léa','Nora'].includes(x)?'e':''} avant ${y}.`,f:p=>p.indexOf(x)<p.indexOf(y)}}
      else if(t<=5){const i=R(0,3);const x=real[i],y=real[i+1];c={txt:`${y} est arrivé${['Alice','Chloé','Emma','Inès','Léa','Nora'].includes(y)?'e':''} juste après ${x}.`,f:p=>p.indexOf(y)===p.indexOf(x)+1}}
      else if(t<=8){let kk=R(0,4);while(kk===pos(a))kk=R(0,4);c={txt:`${a} n\'est pas arrivé${['Alice','Chloé','Emma','Inès','Léa','Nora'].includes(a)?'e':''} ${ORD(kk+1)}.`,f:p=>p.indexOf(a)!==kk}}
      else {c={txt:`${a} est arrivé${['Alice','Chloé','Emma','Inès','Léa','Nora'].includes(a)?'e':''} ${ORD(pos(a)+1)}.`,f:p=>p.indexOf(a)===pos(a)}}
      if(clues.some(z=>z.txt===c.txt))continue;
      const nc=cand.filter(c.f);if(nc.length===cand.length)continue;
      cand=nc;clues.push(c);
    }
    if(cand.length!==1||clues.length>6||clues.length<3)continue;
    const k=R(1,5);const ans=real[k-1];
    const choices=shuffle(names);
    return {q:`Cinq amis terminent une course. On sait que :<ul class="clues">${clues.map(c=>'<li>'+c.txt+'</li>').join('')}</ul>Qui est arrivé ${ORD(k)} ?`,choices,correct:choices.indexOf(ans),
      m:`L\'ordre d\'arrivée est : ${real.map((n,i)=>`${ORD(i+1)} ${n}`).join(', ')}. Méthode : dessine 5 cases et place d\'abord les indices certains (« arrivé 3e », « juste après »), puis élimine.`};
  }
  return seqGen('ar');
}
const CTX=[
 {si:'Si un dossier est complet, il est traité sous 48 heures.',P:'Le dossier est complet.',nP:'Le dossier n\'est pas complet.',Q:'Le dossier est traité sous 48 heures.',nQ:'Le dossier n\'est pas traité sous 48 heures.',fP:'Ce dossier est complet.',fnP:'Ce dossier n\'est pas complet.',fQ:'Ce dossier a été traité sous 48 heures.',fnQ:'Ce dossier n\'a pas été traité sous 48 heures.'},
 {si:'Si Marc prend le train, il arrive avant 9 heures.',P:'Marc a pris le train.',nP:'Marc n\'a pas pris le train.',Q:'Marc arrive avant 9 heures.',nQ:'Marc n\'arrive pas avant 9 heures.',fP:'Aujourd\'hui, Marc a pris le train.',fnP:'Aujourd\'hui, Marc n\'a pas pris le train.',fQ:'Aujourd\'hui, Marc est arrivé avant 9 heures.',fnQ:'Aujourd\'hui, Marc est arrivé après 9 heures.'},
 {si:'Si une entreprise est cotée en Bourse, elle publie ses comptes.',P:'L\'entreprise est cotée.',nP:'L\'entreprise n\'est pas cotée.',Q:'L\'entreprise publie ses comptes.',nQ:'L\'entreprise ne publie pas ses comptes.',fP:'L\'entreprise Delta est cotée en Bourse.',fnP:'L\'entreprise Delta n\'est pas cotée en Bourse.',fQ:'L\'entreprise Delta publie ses comptes.',fnQ:'L\'entreprise Delta ne publie pas ses comptes.'},
 {si:'Si le stock passe sous 50 unités, une commande est lancée.',P:'Le stock est passé sous 50 unités.',nP:'Le stock n\'est pas passé sous 50 unités.',Q:'Une commande a été lancée.',nQ:'Aucune commande n\'a été lancée.',fP:'Ce matin, le stock est passé sous 50 unités.',fnP:'Ce matin, le stock est resté au-dessus de 50 unités.',fQ:'Ce matin, une commande a été lancée.',fnQ:'Ce matin, aucune commande n\'a été lancée.'},
 {si:'Si Sarah réussit le Score IAE, elle intègre un master.',P:'Sarah a réussi le Score IAE.',nP:'Sarah n\'a pas réussi le Score IAE.',Q:'Sarah intègre un master.',nQ:'Sarah n\'intègre pas de master.',fP:'Sarah a réussi le Score IAE.',fnP:'Sarah n\'a pas réussi le Score IAE.',fQ:'Sarah a intégré un master.',fnQ:'Sarah n\'a intégré aucun master.'}
];
function genImpl(){
  const c=P(CTX);const t=R(0,3);
  const opts={P:c.P,nP:c.nP,Q:c.Q,nQ:c.nQ,X:'On ne peut rien conclure.'};
  let fact,ans,m;
  if(t===0){fact=c.fnQ;ans='nP';m='C\'est la contraposée : si P entraîne Q, alors « non Q » entraîne « non P ». Ici la conséquence n\'a pas eu lieu, donc la condition n\'était pas remplie.'}
  else if(t===1){fact=c.fP;ans='Q';m='La condition est remplie, donc la conséquence suit : c\'est l\'application directe de la règle.'}
  else if(t===2){fact=c.fQ;ans='X';m='Piège classique : la conséquence peut avoir une autre cause. Savoir que Q est vrai ne dit rien sur P.'}
  else {fact=c.fnP;ans='X';m='Autre piège : la règle ne dit pas ce qui se passe quand la condition n\'est pas remplie. On ne peut rien conclure sur Q.'}
  const keys=shuffle(Object.keys(opts));const choices=keys.map(k=>opts[k]);
  return {q:`Règle : « ${c.si} »<br>On sait que : « ${fact} »<br>Que peut-on en conclure avec certitude ?`,choices,correct:keys.indexOf(ans),m};
}
const SYL=[
 ['Tous les {A} sont des {B}.','Tous les {B} sont des {C}.','all','Les {A} sont inclus dans les {B}, eux-mêmes inclus dans les {C}.'],
 ['Tous les {A} sont des {B}.','Aucun {B} n\'est un {C}.','none','Les {A} sont dans les {B}, et les {B} n\'ont rien en commun avec les {C}.'],
 ['Certains {A} sont des {B}.','Tous les {B} sont des {C}.','some','Les {A} qui sont des {B} sont aussi des {C}.'],
 ['Tous les {A} sont des {B}.','Certains {B} sont des {C}.','x','Les {C} peuvent être des {B} qui ne sont pas des {A}. Rien n\'est certain.'],
 ['Aucun {A} n\'est un {B}.','Tous les {C} sont des {B}.','none','Les {C} sont dans les {B}, et les {A} sont hors des {B}, donc hors des {C}.'],
 ['Certains {A} sont des {B}.','Aucun {B} n\'est un {C}.','somenot','Les {A} qui sont des {B} ne peuvent pas être des {C}.'],
 ['Aucun {A} n\'est un {B}.','Aucun {B} n\'est un {C}.','x','Deux négations ne permettent aucune conclusion sur les {A} et les {C}.']
];
function genSyl(){
  const w=shuffle(['zorb','plime','travon','kali','mépo','frule','gondi','splat']).slice(0,3);
  const [p1,p2,k,ex]=P(SYL);const W={A:w[0],B:w[1],C:w[2]};const sub=s=>s.replace(/(les|des|Certains|certains) \{(A|B|C)\}/g,(m,d,x)=>d+' '+W[x]+'s').replace(/\{(A|B|C)\}/g,(m,x)=>W[x]);
  const opts={all:sub('Tous les {A} sont des {C}.'),none:sub('Aucun {A} n\'est un {C}.'),some:sub('Certains {A} sont des {C}.'),somenot:sub('Certains {A} ne sont pas des {C}.'),x:'Aucune de ces conclusions n\'est certaine.'};
  const keys=shuffle(Object.keys(opts));
  return {q:`On admet que :<ul class="clues"><li>${sub(p1)}</li><li>${sub(p2)}</li></ul>Quelle conclusion est certaine ?`,choices:keys.map(x=>opts[x]),correct:keys.indexOf(k),m:sub(ex)+' Astuce : dessine des cercles (diagrammes de Venn). Les mots inventés évitent d\'utiliser tes connaissances.'};
}
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function genLettres(){
  const t=R(0,3);let seq=[],rule;
  if(t===0){const st=R(1,4),a=R(0,25-5*st);for(let i=0;i<6;i++)seq.push(a+i*st);rule=`On avance de ${st} lettre${st>1?'s':''} à chaque fois.`}
  else if(t===1){const a=R(0,8);let x=a;seq=[x];for(let i=1;i<6;i++){x+=i;seq.push(x)}rule='On avance de 1, puis 2, puis 3, puis 4, puis 5 lettres.'}
  else if(t===2){const st=R(1,3),a=R(10+5*st,25);for(let i=0;i<6;i++)seq.push(a-i*st);rule=`On recule de ${st} lettre${st>1?'s':''} à chaque fois.`}
  else {const a=R(0,8),b=R(14,25);seq=[a,b,a+1,b-1,a+2,b-2];rule='Deux suites alternées : l\'une avance d\'une lettre depuis le début, l\'autre recule d\'une lettre depuis la fin.'}
  const ans=AL[seq[5]];const sh=seq.slice(0,5).map(i=>AL[i]);
  const ds=[seq[5]+1,seq[5]-1,seq[5]+2,seq[5]-2,seq[4]+1,seq[5]-3,seq[5]+3,seq[5]-4,seq[4]-1].filter(i=>i>=0&&i<26).map(i=>AL[i]);
  const r=mk({q:`Quelle lettre vient ensuite ?<span class="seq">${sh.map(x=>'<span>'+x+'</span>').join('')}<span>?</span></span>`,ans,d:ds,m:`${rule} La lettre suivante est <b>${ans}</b>. Astuce : numérote l\'alphabet (A = 1, B = 2…). ${seq.slice(0,5).map(i=>AL[i]+' = '+(i+1)).join(', ')}.`});
  return r;
}
const JOURS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
function genCal(){
  if(R(0,1)){const d1=R(1,8),gap=R(5,22),d2=d1+gap,j=R(0,6),ans=JOURS[(j+gap)%7];
    const ch=shuffle([ans].concat(shuffle(JOURS.filter(x=>x!==ans)).slice(0,4)));
    return {q:`Le ${d1} mars est un ${JOURS[j]}. Quel jour de la semaine sera le ${d2} mars ?`,choices:ch,correct:ch.indexOf(ans),m:`Écart : ${gap} jours. ${gap} = 7 × ${Math.floor(gap/7)} + ${gap%7}. On avance donc de ${gap%7} jour${gap%7>1?'s':''} à partir du ${JOURS[j]} : <b>${ans}</b>.`}}
  const j=R(0,6),n=P([30,45,50,60,75,100,150,200]),ans=JOURS[(j+n)%7];
  const ch=shuffle([ans].concat(shuffle(JOURS.filter(x=>x!==ans)).slice(0,4)));
  return {q:`Nous sommes un ${JOURS[j]}. Quel jour serons-nous dans ${n} jours ?`,choices:ch,correct:ch.indexOf(ans),m:`${n} = 7 × ${Math.floor(n/7)} + ${n%7}. Les semaines complètes ne changent rien. On avance de ${n%7} jour${n%7>1?'s':''} : <b>${ans}</b>.`};
}
function genDenombr(){
  const t=R(0,3);
  if(t===0){const n=R(5,15),a=n*(n-1)/2;return mk({q:`Lors d\'une réunion, ${n} personnes se serrent toutes la main, une fois par paire. Combien de poignées de main au total ?`,ans:a,d:[n*(n-1),n*n,n*(n+1)/2,(n-1)*(n-1)],f:x=>nf(x,0),pos:true,m:`Chacun serre ${n-1} mains, mais chaque poignée compte pour deux personnes : ${n} × ${n-1} ÷ 2 = <b>${a}</b>.`})}
  if(t===1){const r=R(2,9);let b=R(2,9);while(b===r)b=R(2,9);const ans=fr(r,r+b);return mk({q:`Une urne contient ${r} boules rouges et ${b} boules bleues. On tire une boule au hasard. Probabilité qu\'elle soit rouge ?`,ans,d:[fr(r,b),fr(b,r+b),fr(1,r+b),fr(1,2),fr(r,r+b+1)],m:`Cas favorables ÷ cas possibles = ${r} ÷ ${r+b} = <b>${ans}</b>. Piège : ne divise pas par le nombre de bleues.`})}
  if(t===2){const n=R(3,6);let f=1;for(let i=2;i<=n;i++)f*=i;return mk({q:`De combien de façons différentes peut-on ranger ${n} livres différents sur une étagère ?`,ans:f,d:[n*n,n*(n-1),2**n,f/2,f+n],f:x=>nf(x,0),pos:true,m:`${n} choix pour la 1re place, ${n-1} pour la 2e, et ainsi de suite : ${Array.from({length:n},(_,i)=>n-i).join(' × ')} = <b>${f}</b>. On note ${n}! (factorielle).`})}
  const s=P([4,5,6,7,8,9,10]);const c=6-Math.abs(7-s);const ans=fr(c,36);
  return mk({q:`On lance deux dés équilibrés à six faces. Probabilité que la somme fasse ${s} ?`,ans,d:[fr(1,6),fr(1,12),fr(c,12),fr(1,36),fr(c+1,36),fr(s,36)],m:`Il y a 36 résultats possibles. Les couples qui donnent ${s} sont au nombre de ${c}. Probabilité : ${c}/36 = <b>${ans}</b>.`});
}
function genAge(){const m=P([3,4,5]);const f=R(3,10);const k=f*(m-2);
 return mk({q:`Un père a <b>${m} fois</b> l\'âge de son fils. Dans <b>${k} ans</b>, il aura le double de l\'âge de son fils. Quel âge a le fils aujourd\'hui ?`,ans:f,d:[k,f+2,m*f,f+k,f-1],f:x=>x+' ans',pos:true,
 m:`Fils = f, père = ${m}f. Dans ${k} ans : ${m}f + ${k} = 2(f + ${k}), donc ${m-2}f = ${k} et <b>f = ${f} ans</b>. Vérifie toujours avec les données.`})}

/* ---------- calcul ---------- */
const CALC=[
{id:'pct_of',f(){const p=P([5,10,12.5,15,20,25,30,40,60,75,120,150]);const y=R(3,25)*40;const a=y*p/100;
 return mk({q:`Combien font <b>${nf(p)} %</b> de <b>${nf(y)}</b> ?`,ans:a,d:[y*p/10,a*2,y-a,a+y/10,a/2],f:nf,pos:true,m:`${nf(p)} % de ${nf(y)} = ${nf(y)} × ${nf(p/100,3)} = <b>${nf(a)}</b>. Réflexe : 10 % de ${nf(y)} = ${nf(y/10)}, puis tu ajustes.`})}},
{id:'pct_succ',f(){const a=P([10,20,25,30,40,50]),b=P([10,20,25,30,40,50]);const s1=P([1,-1]),s2=P([1,-1]);const c1=1+s1*a/100,c2=1+s2*b/100;const r=round((c1*c2-1)*100,2);
 return mk({q:`${s1>0?'Une hausse':'Une baisse'} de <b>${a} %</b>, suivie ${s2>0?"d'une hausse":"d'une baisse"} de <b>${b} %</b>. Au total, le prix évolue de :`,ans:r,d:[s1*a+s2*b,-r,round(r+(r>=0?2:-2),2),s1*a*s2*b/100,round(r/2,2)],f:spct,m:`On multiplie les coefficients : ${nf(c1)} × ${nf(c2)} = ${nf(c1*c2,4)}, soit <b>${spct(r)}</b>. Les pourcentages successifs ne s\'additionnent pas.`})}},
{id:'pct_taux',f(){let V0,r,V1;do{V0=P([40,50,80,120,160,200,250,400,500]);r=P([-40,-25,-20,-15,-10,10,12.5,15,20,25,30,50,75]);V1=round(V0*(1+r/100),6)}while(!Number.isInteger(V1));
 return mk({q:`Le chiffre d\'affaires passe de <b>${nf(V0)} k€</b> à <b>${nf(V1)} k€</b>. Le taux d\'évolution est :`,ans:r,d:[round((V1-V0)/V1*100,2),-r,V1-V0,r/2,r*2],f:spct,m:`Taux = (arrivée − départ) ÷ départ = ${nf(V1-V0)} ÷ ${nf(V0)} = <b>${spct(r)}</b>. On divise toujours par la valeur de départ.`})}},
{id:'pct_ttc',f(){const HT=R(4,60)*5,T=HT*6/5;return mk({q:`Un article coûte <b>${eur(T)}</b> TTC, avec une TVA à 20 %. Son prix hors taxes est :`,ans:HT,d:[T*0.8,T-20,round(T/1.02,0),HT+5,HT-5],f:eur,pos:true,m:`HT = TTC ÷ 1,2 = <b>${eur(HT)}</b>. Piège : enlever 20 % au TTC donne ${eur(T*0.8)}, c\'est faux.`})}},
{id:'pct_retour',f(){const b=P([10,20,25,40,50,60,75,80]);const a=round(b/(100-b)*100,2);return mk({q:`Une action perd <b>${b} %</b>. Quelle hausse lui faut-il pour revenir à sa valeur de départ ?`,ans:a,d:[b,b*1.5,100-b,b+10,b*2],f:spct,pos:true,m:`Pour revenir : 1 ÷ ${nf(1-b/100)} ≈ ${nf(1/(1-b/100),3)}, soit <b>${spct(a)}</b>. Formule rapide : t ÷ (100 − t).`})}},
{id:'pct_compo',f(){const C=P([1000,2000,2500,4000,5000,10000]),t=P([5,10,20]);const c=1+t/100;const a=round(C*c*c,2);return mk({q:`Tu places <b>${eur(C)}</b> à <b>${t} %</b> par an, à intérêts composés. Capital au bout de 2 ans :`,ans:a,d:[C*(1+2*t/100),C*c,round(C*c**3,2),C+t*20,C*2],f:eur,pos:true,m:`${eur(C)} × ${nf(c)}² = ${eur(C)} × ${nf(c*c,4)} = <b>${eur(a)}</b>.`})}},
{id:'prop_dir',f(){const a=P([3,4,5,6,8]),u=P([1.5,2,2.5,3,3.5,4,6,7.5,12]);const b=a*u;let c;do{c=R(7,25)}while(c===a);const ans=c*u;return mk({q:`<b>${a}</b> cahiers coûtent <b>${eur(b)}</b>. Combien coûtent <b>${c}</b> cahiers ?`,ans,d:[b+(c-a),ans+u,ans-u,round(b*c/(a+1),2),ans+2*u],f:eur,pos:true,m:`Prix d\'un cahier : ${eur(b)} ÷ ${a} = ${eur(u)}. Puis ${c} × ${eur(u)} = <b>${eur(ans)}</b>.`})}},
{id:'prop_inv',f(){let n,j,m,T;do{n=P([2,3,4,5,6,8,10,12]);j=P([6,8,10,12,15,18,20,24,30]);T=n*j;const ds=[];for(let k=2;k<=24;k++)if(T%k===0&&k!==n)ds.push(k);m=ds.length?P(ds):0}while(!m);const ans=T/m;
 return mk({q:`<b>${n}</b> ouvriers terminent un chantier en <b>${j} jours</b>. Combien de jours faut-il à <b>${m}</b> ouvriers au même rythme ?`,ans,d:[round(j*m/n,1),j+(n-m),j-(m-n),ans+2,ans+1],f:x=>nf(x,1)+' j',pos:true,m:`Proportionnalité inverse. Travail total = ${n} × ${j} = ${T} jours-ouvrier. ${T} ÷ ${m} = <b>${nf(ans,1)} jours</b>.`})}},
{id:'prop_part',f(){const [a,b]=P([[2,3],[1,4],[3,5],[2,5],[3,7],[1,3],[4,5],[1,2]]);const S=(a+b)*P([20,25,30,40,50,60,100,120,150]);const big=S*b/(a+b),small=S*a/(a+b);
 return mk({q:`Deux associés se partagent <b>${eur(S)}</b> de bénéfice, proportionnellement aux nombres <b>${a}</b> et <b>${b}</b>. Combien touche le second ?`,ans:big,d:[small,S/2,round(S*b/(a+b+1),2),S-b*10,big+S/(a+b)],f:eur,pos:true,m:`${a} + ${b} = ${a+b} parts. Une part = ${eur(S/(a+b))}. Le second a ${b} parts : <b>${eur(big)}</b>.`})}},
{id:'frac_add',f(){let a,b,c,d;do{b=P([2,3,4,5,6,8,10,12]);d=P([2,3,4,5,6,8,10,12]);a=R(1,b-1);c=R(1,d-1)}while(b===d||gcd(a,b)!==1||gcd(c,d)!==1);const L=lcm(b,d),N=a*L/b+c*L/d;const ans=fr(N,L);
 return mk({q:`Calcule :<span class="fx">${a}/${b} + ${c}/${d}</span>`,ans,d:[fr(a+c,b+d),fr(a*c,b*d),fr(N+1,L),fr(N,L+1),fr(N-1,L)],m:`Dénominateur commun : ${L}. Somme : ${N}/${L} = <b>${ans}</b>. On n\'additionne jamais les dénominateurs.`})}},
{id:'frac_reste',f(){const p=P([2,3,4,5]),q=P([2,3,4,5,6]);const ans=fr((p-1)*(q-1),p*q);return mk({q:`Un étudiant dépense <b>1/${p}</b> de son budget en loyer, puis <b>1/${q}</b> de ce qui lui reste en courses. Quelle fraction du budget lui reste-t-il ?`,ans,d:[(p*q-p-q)>0?fr(p*q-p-q,p*q):null,fr(1,p*q),fr(p*q-1,p*q),fr(q-1,q),fr(p-1,p),fr(p+q-2,p*q+1),fr(1,p+q),fr(p*q-2,p*q),fr(1,2*p*q),fr(1,p+1)],m:`${p-1}/${p} × ${q-1}/${q} = <b>${ans}</b>. « Du reste » veut dire qu\'on multiplie.`})}},
{id:'vit_duree',f(){let v,t,d;do{v=P([45,60,75,80,90,100,120]);t=P([20,30,40,45,50,72,75,80,90,100,105,135]);d=v*t/60}while(!Number.isInteger(d));const h=t/60,dec=Math.round((h%1)*100);const err=(dec>0&&dec<60)?Math.floor(h)*60+dec:null;
 return mk({q:`Tu dois parcourir <b>${d} km</b> à <b>${v} km/h</b> de moyenne. Durée du trajet :`,ans:t,d:[err!==t?err:null,t+10,t-15,round(d/v*100),t+20],f:hm,pos:true,m:`t = d ÷ v = ${nf(h,3)} h = <b>${hm(t)}</b>.`+(err&&err!==t?` Piège : ${nf(h,2)} h ne veut pas dire ${hm(err)}.`:'')})}},
{id:'vit_moy',f(){const [a,b]=P([[60,40],[30,60],[60,90],[40,60],[80,120],[20,30],[100,150],[15,30],[12,24]]);const L=lcm(a,b);const T=L/a+L/b;const v=2*L/T;
 return mk({q:`${a>=40?'En voiture':'À vélo'}, tu fais l\'aller à <b>${a} km/h</b> et le retour, même trajet, à <b>${b} km/h</b>. Ta vitesse moyenne sur l\'aller-retour est :`,ans:v,d:[(a+b)/2,a+b,Math.max(a,b)-5,v+4,v-2],f:x=>nf(x,1)+' km/h',pos:true,m:`Pas la moyenne simple (${nf((a+b)/2)} km/h). Sur ${L} km : aller ${L/a} h, retour ${L/b} h, soit ${2*L} km en ${nf(T)} h = <b>${nf(v,1)} km/h</b>.`})}},
{id:'equ_lin',f(){let x,a,c,b,d;do{x=R(-5,12);a=R(3,8);c=R(1,a-1);b=R(-9,15);d=a*x+b-c*x}while(b===0||d===0);const sg=n=>n<0?`− ${-n}`:`+ ${n}`;const cx=c===1?'x':c+'x';
 return mk({q:`Résous :<span class="fx">${a}x ${sg(b)} = ${cx} ${sg(d)}</span>`,ans:x,d:[-x,round((d+b)/(a-c),2),round((d-b)/(a+c),2),x+1,x-1,x+2],f:n=>'x = '+nf(n),m:`${a-c}x = ${nf(d-b)}, donc <b>x = ${nf(x)}</b>.`})}},
{id:'equ_sys',f(){let c,k;do{c=R(12,24)/10;k=R(9,16)/10}while(c===k);const A=round(2*c+k,2),B=round(c+2*k,2),s=round(c+k,2);
 return mk({q:`2 cafés et 1 croissant coûtent <b>${eur2(A)}</b>. 1 café et 2 croissants coûtent <b>${eur2(B)}</b>. Prix d\'un café ?`,ans:c,d:[k,round(A/3,2),round((A+B)/6,2),round(A-B,2),round(c+0.1,2),round(c-0.1,2)],f:eur2,pos:true,m:`Additionne : 3 cafés + 3 croissants = ${eur2(A+B)}, donc 1 café + 1 croissant = ${eur2(s)}. Café = ${eur2(A)} − ${eur2(s)} = <b>${eur2(c)}</b>.`})}},
{id:'moy_pond',f(){const mat=['Maths','Gestion','Anglais'];let n,c;do{n=[R(6,18),R(6,18),R(6,18)];c=[R(1,4),R(1,4),R(1,4)]}while(c[0]===c[1]&&c[1]===c[2]);const sum=n[0]*c[0]+n[1]*c[1]+n[2]*c[2],sc=c[0]+c[1]+c[2];const a=round(sum/sc,2);const simple=round((n[0]+n[1]+n[2])/3,2);
 return mk({q:`Notes : ${mat.map((m,i)=>`${m} <b>${n[i]}</b> (coef ${c[i]})`).join(', ')}. La moyenne est :`,ans:a,d:[simple,round(a+0.5,2),round(a-0.5,2),round(a+1,2),round(a-1,2)],f:x=>nf(x),m:`Σ(note × coef) = ${sum}, Σ coef = ${sc}, ${sum} ÷ ${sc} ≈ <b>${nf(a)}</b>.`})}},
{id:'calc_div',f(){const x=P([0.12,0.25,0.4,0.05,0.6,0.08,1.5]);const y=x===1.5?R(4,30)*2:R(2,9)*10;const D=round(x*y,4);const k=10**decs(x);
 return mk({q:`Calcule de tête :<span class="fx">${nf(D,4)} ÷ ${nf(x)}</span>`,ans:y,d:[y/10,y*10,round(D*x,4),y/100,y+10],f:v=>nf(v,4),pos:true,m:`Multiplie les deux nombres par ${k} : ${nf(D*k,4)} ÷ ${nf(x*k)} = <b>${y}</b>.`})}},
{id:'calc_99',f(){const n=R(12,89);const a=99*n;return mk({q:`Calcule de tête :<span class="fx">99 × ${n}</span>`,ans:a,d:[100*n-99,a+n,a-10,a+100,a-n],f:x=>nf(x,0),m:`99 × ${n} = ${nf(100*n,0)} − ${n} = <b>${nf(a,0)}</b>.`})}}
];

/* ---------- graphiques et tableaux ---------- */
function barSVG(labels,vals,unit){
  const W=320,H=170,pl=8,pr=8,pt=22,pb=24,n=vals.length,bw=(W-pl-pr)/n,max=Math.max(...vals)*1.1;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique en barres">`+
   vals.map((v,i)=>{const h=(H-pt-pb)*v/max,x=pl+i*bw+bw*0.18,y=H-pb-h;return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="6" style="fill:var(--accent);fill-opacity:${0.45+0.11*i}"/><text x="${(x+bw*0.32).toFixed(1)}" y="${(y-6).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font:800 11px var(--f-ui)">${nf(v)}</text><text x="${(x+bw*0.32).toFixed(1)}" y="${H-7}" text-anchor="middle" style="fill:var(--muted);font:700 11px var(--f-ui)">${labels[i]}</text>`}).join('')+
   `<line x1="${pl}" x2="${W-pr}" y1="${H-pb}" y2="${H-pb}" style="stroke:var(--line);stroke-width:1.5"/></svg><p class="chart-cap">Chiffre d\'affaires annuel, en ${unit}</p>`;
}
function genGraph(){
  const yrs=['2021','2022','2023','2024','2025'];let v=[P([80,100,120,150,200,240])];
  for(let i=1;i<5;i++){v.push(round(v[i-1]*(1+P([-20,-10,-5,5,10,15,20,25])/100),1))}
  if(v.some(x=>x!==Math.round(x*2)/2))v=v.map(x=>Math.round(x));
  const chart=barSVG(yrs,v,'milliers d\'euros');const t=R(0,3);
  if(t===0){const i=R(0,3);const r=round((v[i+1]-v[i])/v[i]*100,1);
    return mk({q:`${chart}Quel est le taux d\'évolution du chiffre d\'affaires entre ${yrs[i]} et ${yrs[i+1]} ?`,ans:r,d:[round((v[i+1]-v[i])/v[i+1]*100,1),round(v[i+1]-v[i],1),-r,round(r/2,1),round(r+5,1)],f:x=>spct(x),m:`(${nf(v[i+1])} − ${nf(v[i])}) ÷ ${nf(v[i])} = ${nf(v[i+1]-v[i])} ÷ ${nf(v[i])} ≈ <b>${spct(r)}</b>.`})}
  if(t===1){const d=[1,2,3,4].map(i=>v[i]-v[i-1]);const mx=Math.max(...d);if(d.filter(x=>x===mx).length>1)return genGraph();const ans=yrs[d.indexOf(mx)+1];const ch=shuffle(yrs);
    return {q:`${chart}En quelle année la hausse du chiffre d\'affaires a-t-elle été la plus forte en valeur ?`,choices:ch,correct:ch.indexOf(ans),m:`Écarts d\'une année sur l\'autre : ${d.map((x,i)=>yrs[i+1]+' : '+(x>=0?'+':'')+nf(x)).join(', ')}. Le plus grand : <b>${ans}</b>. Attention, 2021 n\'a pas d\'année précédente sur le graphique.`}}
  if(t===2){const s=v.reduce((a,b)=>a+b,0),m=round(s/5,1);return mk({q:`${chart}Quel est le chiffre d\'affaires moyen sur les cinq années ?`,ans:m,d:[round(s/4,1),round((v[0]+v[4])/2,1),round(v[2],1),round(m+10,1),round(m-10,1)],f:x=>nf(x,1)+' k€',pos:true,m:`Somme : ${v.map(x=>nf(x)).join(' + ')} = ${nf(s)}. Divisée par 5 : <b>${nf(m,1)} k€</b>.`})}
  const s=v.reduce((a,b)=>a+b,0),p=round(v[4]/s*100,1);return mk({q:`${chart}Quelle part du chiffre d\'affaires cumulé sur la période a été réalisée en 2025 ?`,ans:p,d:[round(v[4]/v[0]*100,1),20,round(p+5,1),round(p-5,1),round(v[4]/s*10,1)],f:x=>pct(x),pos:true,m:`Total : ${nf(s)}. Part de 2025 : ${nf(v[4])} ÷ ${nf(s)} ≈ <b>${pct(p)}</b>.`});
}
function genTable(){
  const prods=['Alpha','Bravo','Cobalt','Delta','Écho'];let rows,marg;
  do{rows=prods.map(n=>{const c=R(4,30),p=c+R(2,15),q=R(10,60)*10;return {n,p,c,q}});marg=rows.map(r=>(r.p-r.c)*r.q)}while(new Set(marg).size<5);
  const tab=`<div class="tblwrap"><table class="tbl"><thead><tr><th>Produit</th><th>Prix unitaire</th><th>Coût unitaire</th><th>Quantité vendue</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.n}</td><td>${r.p} €</td><td>${r.c} €</td><td>${nf(r.q,0)}</td></tr>`).join('')}</tbody></table></div><p class="chart-cap">Marge totale = (prix unitaire − coût unitaire) × quantité vendue</p>`;
  if(R(0,1)){const i=marg.indexOf(Math.max(...marg));const ans=prods[i];const ch=shuffle(prods);
    return {q:`${tab}Quel produit dégage la plus forte marge totale ?`,choices:ch,correct:ch.indexOf(ans),m:`Marges : ${rows.map((r,k)=>`${r.n} ${(r.p-r.c)} × ${nf(r.q,0)} = ${nf(marg[k],0)} €`).join(' ; ')}. La plus forte : <b>${ans}</b>. Piège : la plus forte marge unitaire ou la plus grosse quantité ne suffisent pas.`}}
  const i=R(0,4),r=rows[i],a=marg[i];
  return mk({q:`${tab}Quelle est la marge totale du produit ${r.n} ?`,ans:a,d:[r.p*r.q,r.c*r.q,(r.p+r.c)*r.q,(r.p-r.c)*r.q/10,a+r.q],f:x=>nf(x,0)+' €',pos:true,m:`(${r.p} − ${r.c}) × ${nf(r.q,0)} = ${r.p-r.c} × ${nf(r.q,0)} = <b>${nf(a,0)} €</b>.`});
}

const LOGI=[
 {id:'l_ordre',f:genOrdre},{id:'l_impl',f:genImpl},{id:'l_syl',f:genSyl},{id:'l_lettres',f:genLettres},{id:'l_cal',f:genCal},{id:'l_denombr',f:genDenombr},{id:'l_age',f:genAge},
 {id:'l_suite_ar',f:()=>seqGen('ar')},{id:'l_suite_geo',f:()=>seqGen('geo')},{id:'l_suite_diff',f:()=>seqGen('diff')},{id:'l_suite_alt',f:()=>seqGen('alt')},{id:'l_suite_car',f:()=>seqGen('car')},{id:'l_suite_fib',f:()=>seqGen('fib')},{id:'l_suite_mix',f:()=>seqGen('mix')}
];
const NUM=CALC.map(g=>({id:'n_'+g.id,f:g.f})).concat([{id:'n_graph',f:genGraph},{id:'n_graph2',f:genGraph},{id:'n_table',f:genTable},{id:'n_table2',f:genTable}]);

/* échauffement calcul mental (réponse tapée) */
function warmQ(){const t=R(0,7);let e,a;
  if(t===0){const x=R(12,29),y=R(3,9);e=`${x} × ${y}`;a=x*y}
  else if(t===1){const p=P([5,10,15,20,25,50,75]);const y=R(2,20)*20;e=`${p} % de ${y}`;a=p*y/100}
  else if(t===2){const b=R(3,9),q=R(6,25);e=`${b*q} ÷ ${b}`;a=q}
  else if(t===3){const x=R(27,98),y=R(15,79);if(R(0,1)){e=`${x} + ${y}`;a=x+y}else{const M=Math.max(x,y),m=Math.min(x,y);e=`${M} − ${m}`;a=M-m}}
  else if(t===4){const n=R(11,19);e=`${n}²`;a=n*n}
  else if(t===5){const x=R(12,96)/10;const k=P(['× 10','÷ 10','× 0,5','× 100']);e=`${nf(x)} ${k}`;a={'× 10':x*10,'÷ 10':x/10,'× 0,5':x/2,'× 100':x*100}[k]}
  else if(t===6){const [n,d]=P([[1,4],[3,4],[2,3],[1,3],[3,5],[1,8],[3,8]]);const y=d*R(3,15);e=`${n}/${d} de ${y}`;a=n*y/d}
  else {const n=R(4,36)*4;e=`25 × ${n}`;a=25*n}
  return {e,a:round(a,4)};
}

window.GEN={LOGI,NUM,warmQ,shuffle,R,P,nf};
})();
