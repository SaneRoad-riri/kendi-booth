/* The private numbers page. It lives in its own file so /admin can refuse every script that is not ours (see vercel.json). */
const $=id=>document.getElementById(id),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const num=n=>n.toLocaleString('en-PH');
let token=store.get('admin'),setup=location.hash.match(/^#setup=([\w-]{20,})$/)?.[1],days=7,what='visitors',data=null,turn=0;
async function rpc(fn,body){let r;try{r=await STATS.rpc(fn,body)}catch{throw Error('No connection. Check your internet and try again.')}
 if(!r.ok)throw Error('The numbers could not be loaded. Try again in a minute.');const t=await r.text(),j=t?JSON.parse(t):null;if(j?.error)throw Object.assign(Error(j.error),{out:j.error==='signed out'});return j}

/* ---------- THE DOOR ---------- */
function door(){$('app').hidden=true;$('door').hidden=false;$('again').hidden=!setup;$('pw2').required=!!setup;$('pw').autocomplete=setup?'new-password':'current-password';
 $('hello').textContent=setup?'Choose a password for your admin page. Use at least 10 characters.':'Sign in to see how the booth is doing.';$('enter').textContent=setup?'Save password':'Sign in';$('pw').focus()}
$('door').onsubmit=async e=>{e.preventDefault();const p=$('pw').value;$('err').textContent='';if(setup&&p!==$('pw2').value)return $('err').textContent='The two passwords are not the same.';$('enter').disabled=true;
 try{token=(await rpc(setup?'kendi_admin_setup':'kendi_admin_login',setup?{p_code:setup,p_password:p}:{p_password:p})).token;store.set('admin',token);if(store.get('nocount')==null)store.set('nocount','1');
  setup=null;history.replaceState(null,'',location.pathname);$('pw').value=$('pw2').value='';open()}
 catch(x){$('err').textContent=x.message}$('enter').disabled=false};
$('out').onclick=()=>{rpc('kendi_admin_logout',{p_token:token}).catch(()=>{});token=null;store.set('admin',null);data=null;door()};
$('mine').onchange=()=>store.set('nocount',$('mine').checked?'0':'1');

/* ---------- CHARTS: one color, because every chart shows one thing. Names from visitors go in as text, never as HTML ---------- */
const tip=(e,t)=>{const q=$('tip');q.textContent=t;q.hidden=false;const b=e.currentTarget.getBoundingClientRect(),w=q.offsetWidth;q.style.left=Math.max(6,Math.min(innerWidth-w-6,b.left+b.width/2-w/2))+'px';q.style.top=Math.max(6,b.top-q.offsetHeight-6)+'px'};
const untip=()=>$('tip').hidden=true;addEventListener('scroll',untip,{passive:true});
const nice=m=>{if(m<=4)return 4;const p=10**Math.floor(Math.log10(m));for(const k of[1,2,4,5,10])if(k*p>=m&&k*p%2===0)return k*p;return 10*p};
function columns(box,rows,ends){const top=nice(Math.max(...rows.map(r=>r.v))),c=el('div',{className:'cols'});
 for(const f of[0,.5,1]){const g=el('div',{className:'rule'},el('span',{textContent:num(top*f)}));g.style.top=190*(1-f)+'px';box.append(g)}
 c.append(...rows.map(r=>{const i=el('i');i.style.height=r.v/top*100+'%';const t=`${r.k}: ${r.t}`,b=el('div',{className:'col',tabIndex:0,onpointerenter:e=>tip(e,t),onfocus:e=>tip(e,t),onpointerleave:untip,onblur:untip},i);b.setAttribute('role','img');b.setAttribute('aria-label',t);return b}));
 box.replaceChildren(...box.querySelectorAll('.rule'),c,el('div',{className:'axis'},...ends.map(t=>el('span',{textContent:t}))))}
function bars(ul,rows){const m=Math.max(1,...rows.map(r=>r[1]));
 ul.replaceChildren(...rows.length?rows.map(([k,v,x])=>{const i=el('i');i.style.width=`calc((100% - 74px) * ${v/m})`;if(!v)i.style.visibility='hidden';return el('li',{},el('span',{className:'n',textContent:k}),el('span',{className:'t'},i,el('span',{textContent:num(v)+(x?` (${x})`:'')})))}):[el('li',{className:'soft'},el('span',{textContent:'Nothing yet'}))])}
const dayName=(d,o={month:'short',day:'numeric'})=>new Date(d+'T00:00').toLocaleDateString('en-PH',o),hour=h=>(h%12||12)+(h<12?' AM':' PM');
const land=c=>{if(c==='?')return'Unknown';try{return new Intl.DisplayNames('en',{type:'region'}).of(c)||c}catch{return c}};
const s=(n,w)=>`${num(n)} ${w}${n===1?'':'s'}`;

function draw(){const d=data,E=d.events,B=d.events_before,P=d.people,full=new Date(d.first)<=new Date(Date.now()-2*d.days*864e5);
 const vs=(a,b)=>!full?'':b===0?(a?'None the period before':'Same as before'):a===b?'Same as before':`${a>b?'Up':'Down'} from ${num(b)}`;
 const links=q=>(q.link||0)+(q.invite||0);
 $('tiles').replaceChildren(...[['Visitors',d.now.visitors,vs(d.now.visitors,d.before.visitors)],['Visits',d.now.visits,vs(d.now.visits,d.before.visits)],['Strips made',E.strip||0,vs(E.strip||0,B.strip||0)],['Saved or shared',(E.save||0)+links(E),vs((E.save||0)+links(E),(B.save||0)+links(B))]]
  .map(([k,v,x])=>el('div',{className:'tile'},el('span',{textContent:k}),el('b',{textContent:num(v)}),el('span',{className:'soft',textContent:x}))));
 $('dt').textContent=(what==='visitors'?'Visitors':'Strips made')+' each day';
 $('daily').replaceChildren();columns($('daily'),d.daily.map(q=>({k:dayName(q.d,{weekday:'short',month:'short',day:'numeric'}),v:q[what],t:s(q[what],what.slice(0,-1))})),d.days===1?['Today']:[dayName(d.daily[0].d),'Today']);
 $('hours').replaceChildren();columns($('hours'),d.hours.map((v,h)=>({k:hour(h),v,t:s(v,'visit')})),['12 AM','6 AM','12 PM','6 PM','11 PM']);
 const base=P.visit||0,pc=n=>base?Math.min(100,Math.round(n/base*100))+'%':'';
 bars($('funnel'),base?[['Visited',base],['Started the camera',P.start||0,pc(P.start||0)],['Made a strip',P.strip||0,pc(P.strip||0)],['Saved a strip',P.save||0,pc(P.save||0)]]:[]);
 $('blocked').textContent=P.blocked?`${P.blocked===1?'1 person':num(P.blocked)+' people'} could not use the camera because it was blocked or missing.`:'';
 bars($('sharing'),[['Strip links made',E.link||0],['Friends invited',E.invite||0],['Friends who joined',E.joined||0]]);
 for(const u of document.querySelectorAll('[data-top]')){const g=u.dataset.top;bars(u,(d.top[g]||[]).map(([k,v])=>[g==='country'?land(k):k,v]))}}

async function open(){$('door').hidden=true;$('app').hidden=false;$('mine').checked=store.get('nocount')!=='1';const me=++turn;$('body').classList.add('wait');$('msg').hidden=true;
 try{const d=await rpc('kendi_admin_stats',{p_token:token,p_days:days});if(me!==turn||!token)return;data=d;draw()}
 catch(e){if(me!==turn)return;if(e.out){token=null;store.set('admin',null);return door()}$('msg').textContent=e.message;$('msg').hidden=false}
 $('body').hidden=!data;$('body').classList.remove('wait')}
const pick=(box,list,is,go)=>{const bs=list.map(([v,t])=>el('button',{type:'button',textContent:t,onclick(){go(v);mark()}})),mark=()=>bs.forEach((b,i)=>b.setAttribute('aria-pressed',is(list[i][0])));box.append(...bs);mark()};
pick($('days'),[[1,'Today'],[7,'7 days'],[30,'30 days'],[90,'90 days']],v=>v===days,v=>{days=v;open()});
pick($('what'),[['visitors','Visitors'],['strips','Strips']],v=>v===what,v=>{what=v;if(data)draw()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token&&!$('app').hidden)open()});
setup||!token?door():open();
