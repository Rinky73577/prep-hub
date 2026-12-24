// ---------- STORAGE LAYER ----------
// Set USE_BACKEND to true once your Spring Boot API is running.
const USE_BACKEND=false;
const API_URL='http://localhost:8080/api';
const USER_ID=1; // later: take this from login (JWT)

async function loadState(){
  if(USE_BACKEND){
    try{const r=await fetch(API_URL+'/users/'+USER_ID+'/state');if(r.ok)return await r.json()}catch(e){}
  }
  try{return JSON.parse(localStorage.getItem('prephub'))||{}}catch(e){return {}}
}
async function pushState(){
  try{localStorage.setItem('prephub',JSON.stringify(S))}catch(e){}
  if(!USE_BACKEND){$('foot').textContent='Saved on this device';return}
  try{
    const r=await fetch(API_URL+'/users/'+USER_ID+'/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(S)});
    $('foot').textContent=r.ok?'Saved to server ✓':'Server error, saved on this device';
  }catch(e){$('foot').textContent='Server offline, saved on this device'}
}

// ---------- FILE STORAGE (handwritten notes: images / PDFs) ----------
// Files are kept in the browser's IndexedDB. For a live site, replace these
// three functions with upload/download calls to a Spring Boot MultipartFile endpoint.
const idb=new Promise((res,rej)=>{const r=indexedDB.open('prephub-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function tx(mode,fn){const d=await idb;return new Promise((res,rej)=>{const t=d.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})}
const filePut=(id,f)=>tx('readwrite',s=>s.put({id,name:f.name,type:f.type,blob:f}));
const fileGet=id=>tx('readonly',s=>s.get(id));
const fileDel=id=>tx('readwrite',s=>s.delete(id));
async function viewFile(fid){const r=(fid);if(r)window.open(URL.createObjectURL(r.blob),'_blank')}
async function downloadFile(fid){const r=(fid);if(!r)return;const a=document.createElement('a');a.href=URL.createObjectURL(r.blob);a.download=r.name;a.click()}

// ---------- CONTENT (edit freely) ----------
const DATA=[
{k:'intro',e:'👋',n:'Self Introduction',d:'Your first 60 seconds set the tone.',items:['Write a 60-second intro (name, education, skills, one proud project)','Prepare a 2-minute extended version','Practice "Tell me about yourself" aloud','Record yourself once and review','Prepare a one-line career goal']},
{k:'apt',e:'🧮',n:'Aptitude',d:'Speed and accuracy over cleverness.',items:['Percentages, profit and loss','Time, speed and distance','Time and work','Ratio, averages, mixtures','Permutations and combinations, probability','Number series and puzzles','Logical reasoning and seating arrangement','Verbal: reading comprehension and grammar']},
{k:'code',e:'💻',n:'Coding',d:'Consistent daily practice wins.',items:['Arrays and strings','Hashing, two pointers, sliding window','Linked list, stack, queue','Recursion and backtracking','Trees and graphs (BFS/DFS)','Sorting and searching','Dynamic programming basics','Solve 2 problems daily','Revise time and space complexity']},
{k:'tech',e:'☕',n:'Technical',d:'Core Java, Spring and fundamentals.',items:['Core Java: OOP, collections, exceptions','Java 8+: streams, lambdas, Optional','Multithreading and concurrency','Advanced Java: JDBC, Servlets, JSP','Spring Core: IoC, DI, beans','Spring Boot: REST APIs, config, starters','Spring Data JPA and Hibernate','SQL: joins, indexes, normalization','DBMS, OS and networking basics','Revise old concepts and project details']},
{k:'mgr',e:'🧭',n:'Managerial',d:'Show ownership, judgment and teamwork.',items:['Prepare 5 STAR stories (situation, task, action, result)','Handling conflict and deadlines','Leadership and ownership examples','Failure and what you learned','Explain your project architecture and your role']},
{k:'hr',e:'🤝',n:'HR Round',d:'Be honest, clear and calm.',items:['Why this company and this role?','Strengths and weaknesses','Where do you see yourself in 5 years?','Salary expectation and notice period','Questions to ask the interviewer','Research the company, products and recent news','Documents, dress code and logistics ready']},
{k:'more',e:'📚',n:'Other / Revise',d:'Anything else you need to learn or revisit.',items:['Resume walkthrough: know every line','Mock interview with a friend','Revise weak topics list','Sleep and rest the night before']}
];
// Extra input boxes shown at the bottom of a round: [label, placeholder, rows]
const FIELDS={
 intro:[
  ['My 60-second introduction','Hi, my name is … I completed my … in … My key skills are … One project I am proud of is …',6],
  ['My 2-minute extended version','Add more about your education, internships, projects, strengths and interests…',8],
  ['Education details','Degree, college, year, CGPA, certifications…',3],
  ['Skills','Java, Spring Boot, MySQL, React…',2],
  ['Best project (one-liner and my role)','Project name, what it does, tech used, what you built…',4],
  ['Career goal','In 5 years I want to…',2]
 ]
};
// A 🔗 button on a topic opens a practice link. Key = round key + topic number (starting at 0).
const LEETCODE='https://leetcode.com/tag/',IB='https://www.indiabix.com/';
const LINKS={
 code0:LEETCODE+'array/',code1:LEETCODE+'hash-table/',code2:LEETCODE+'linked-list/',
 code3:LEETCODE+'backtracking/',code4:LEETCODE+'tree/',code5:LEETCODE+'sorting/',
 code6:LEETCODE+'dynamic-programming/',code7:'https://leetcode.com/problemset/'
};
// Practice-site shortcuts shown at the top of a round
const SITES={
 apt:[['IndiaBIX','https://www.indiabix.com/aptitude/questions-and-answers/'],['PrepInsta','https://prepinsta.com/'],['GeeksforGeeks','https://www.geeksforgeeks.org/'],['M4Maths','https://www.m4maths.com/']],
 code:[['LeetCode','https://leetcode.com/problemset/'],['GeeksforGeeks','https://www.geeksforgeeks.org/'],['HackerRank','https://www.hackerrank.com/domains/algorithms'],['CodeChef','https://www.codechef.com/practice'],['Codeforces','https://codeforces.com/problemset']]};

// ---------- APP ----------
let S={},cur='intro',t0;const open={};
const $=id=>document.getElementById(id);
const st=k=>{const o=S[k]||(S[k]={});o.done=o.done||{};o.custom=o.custom||[];o.notes=o.notes||'';o.fields=o.fields||{};o.tn=o.tn||{};o.files=o.files||{};return o};
const all=k=>{const r=DATA.find(x=>x.k===k);return r.items.map((t,i)=>({id:k+i,t})).concat(st(k).custom)};
const prog=k=>{const a=all(k),d=st(k).done;return[a.filter(x=>d[x.id]).length,a.length]};
function save(){clearTimeout(t0);t0=setTimeout(pushState,500)}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(cls,txt,title,fn){const b=el('button',cls,txt);b.title=title;b.onclick=e=>{e.stopPropagation();fn()};return b}

function renderItem(it,s,P){
  const custom=s.custom.some(c=>c.id===it.id),files=s.files[it.id]||[],note=s.tn[it.id]||'';
  const wrap=el('div','itemwrap'),row=el('div','item'+(s.done[it.id]?' done':''));
  const box=el('div','box',s.done[it.id]?'✓':''),t=el('span','t',it.t),acts=el('span','acts');
  row.onclick=()=>{s.done[it.id]=!s.done[it.id];save();render()};
  if(LINKS[it.id]){const a=el('a','ic','🔗');a.href=LINKS[it.id];a.target='_blank';a.rel='noopener';a.title='Practice this topic';a.onclick=e=>e.stopPropagation();acts.append(a)}
  acts.append(btn('ic'+(note?' dot':''),'📝','Short notes',()=>{open[it.id]=!open[it.id];render()}));
  acts.append(btn('ic'+(files.length?' dot':''),'📎','Handwritten notes (images / PDF)',()=>{open[it.id]=true;render()}));
  if(custom)acts.append(btn('ic','×','Remove',()=>{
    (s.files[it.id]||[]).forEach(f=>fileDel(f.fid));
    s.custom=s.custom.filter(c=>c.id!==it.id);delete s.tn[it.id];delete s.files[it.id];save();render()}));
  row.append(box,t,acts);wrap.append(row);
  if(open[it.id]){
    const d=el('div','detail'),ta=el('textarea');
    ta.placeholder='Short important notes for this topic: definitions, key points, formulas…';ta.value=note;
    ta.oninput=()=>{s.tn[it.id]=ta.value;save()};d.append(ta);
    const list=el('div','files');
    files.forEach(f=>{
      const r=el('div','file');r.append(el('span','',f.type==='application/pdf'?'📄':'🖼️'),el('span','n',f.name));
      r.append(btn('ic','View','View',()=>viewFile(f.fid)),btn('ic','⬇','Download',()=>downloadFile(f.fid)),
        btn('ic','×','Delete file',()=>{fileDel(f.fid);s.files[it.id]=files.filter(x=>x.fid!==f.fid);save();render()}));
      list.append(r)});
    const inp=el('input');inp.type='file';inp.accept='image/*,application/pdf';inp.multiple=true;inp.hidden=true;
    inp.onchange=async()=>{for(const f of inp.files){const fid='f'+Date.now()+Math.random().toString(36).slice(2,6);await filePut(fid,f);(s.files[it.id]=s.files[it.id]||[]).push({fid,name:f.name,type:f.type})}save();render()};
    const add=el('button','btn sm','📎 Add handwritten notes');add.onclick=()=>inp.click();
    d.append(list,add,inp);wrap.append(d);
  }
  P.append(wrap);
}

// ---------- INTERVIEW QUESTIONS ----------
// Rounds that show the "Interview questions" section. Add 'mgr', 'hr', 'code' to enable it there too.
const QA_ROUNDS=['tech'];
const qs={q:'',rev:false,edit:null},qopen={};
function renderQA(P,s){
  s.qa=s.qa||[];
  const sec=el('div','qa'),head=el('h3','','Interview questions');sec.append(head);
  const form=el('div','qaform'),qi=el('input'),ai=el('textarea'),ti=el('input'),row=el('div','qarow');
  qi.type='text';qi.placeholder='Question, e.g. Difference between HashMap and Hashtable?';
  ai.rows=4;ai.style.minHeight='0';ai.placeholder='Your answer / key points…';
  ti.type='text';ti.placeholder='Tag (Java, Spring, SQL…)';ti.maxLength=30;
  const sv=el('button','btn sm','Add question'),cx=el('button','btn sm ghost','Cancel');cx.hidden=true;
  row.append(ti,sv,cx);form.append(qi,ai,row);
  const fl=el('div','qafilter'),si=el('input'),rv=el('button','tab'+(qs.rev?' on':''),'⭐ Revise only');
  si.type='text';si.placeholder='Search questions…';si.value=qs.q;
  rv.onclick=()=>{qs.rev=!qs.rev;rv.classList.toggle('on',qs.rev);draw()};
  si.oninput=()=>{qs.q=si.value.toLowerCase();draw()};
  fl.append(si,rv);
  const list=el('div','qalist');
  function reset(){qs.edit=null;qi.value=ai.value=ti.value='';sv.textContent='Add question';cx.hidden=true}
  sv.onclick=()=>{const q=qi.value.trim();if(!q)return;
    const x=qs.edit&&s.qa.find(i=>i.id===qs.edit);
    if(x){x.q=q;x.a=ai.value.trim();x.tag=ti.value.trim()}
    else s.qa.unshift({id:'q'+Date.now(),q,a:ai.value.trim(),tag:ti.value.trim(),rev:false});
    reset();save();draw()};
  cx.onclick=reset;
  function draw(){
    list.textContent='';
    head.textContent='Interview questions ('+s.qa.length+')';
    const items=s.qa.filter(x=>(!qs.rev||x.rev)&&(!qs.q||(x.q+' '+x.a+' '+x.tag).toLowerCase().includes(qs.q)));
    if(!items.length)list.append(el('p','d',s.qa.length?'No matches.':'No questions yet. Add the ones you were asked or want to practise.'));
    items.forEach(x=>{
      const d=document.createElement('details');d.className='qc';d.open=!!qopen[x.id];d.ontoggle=()=>{qopen[x.id]=d.open};
      const sm=el('summary','',x.q);if(x.tag)sm.append(el('span','chip',x.tag));
      const star=btn('ic',x.rev?'⭐':'☆','Mark for revision',()=>{x.rev=!x.rev;save();draw()});
      star.onclick=e=>{e.preventDefault();e.stopPropagation();x.rev=!x.rev;save();draw()};
      sm.append(star);
      const body=el('div','qb'),ans=el('div','qans',x.a||'(no answer added yet)'),acts=el('div','qarow');
      acts.append(
        btn('btn sm ghost','Edit','Edit',()=>{qs.edit=x.id;qi.value=x.q;ai.value=x.a;ti.value=x.tag||'';sv.textContent='Save changes';cx.hidden=false;form.scrollIntoView({behavior:'smooth',block:'center'});qi.focus()}),
        btn('btn sm ghost','Delete','Delete',()=>{if(!confirm('Delete this question?'))return;s.qa=s.qa.filter(i=>i.id!==x.id);save();draw()}));
      body.append(ans,acts);d.append(sm,body);list.append(d)});
  }
  sec.append(form,fl,list);P.append(sec);draw();
}

function render(){
 let D=0,T=0;DATA.forEach(r=>{const[a,b]=prog(r.k);D+=a;T+=b});
 const p=T?Math.round(D/T*100):0;$('pct').textContent=p+'%';$('fill').style.width=p+'%';$('cnt').textContent=D+' of '+T+' topics done';
 const tabs=$('tabs');tabs.textContent='';
 DATA.forEach(r=>{const[a,b]=prog(r.k),e=el('button','tab'+(r.k===cur?' on':''),r.e+' '+r.n);e.append(el('small','',a+'/'+b));e.onclick=()=>{cur=r.k;render()};tabs.append(e)});
 const r=DATA.find(x=>x.k===cur),s=st(cur),P=$('panel');P.textContent='';
 P.append(el('h2','',r.e+' '+r.n),el('p','d',r.d));
 if(SITES[cur]){const w=el('div','sites');SITES[cur].forEach(([n,u])=>{const a=el('a','',n+' ↗');a.href=u;a.target='_blank';a.rel='noopener';w.append(a)});P.append(w)}
 all(cur).forEach(it=>renderItem(it,s,P));
 const add=el('div','add');add.innerHTML='<input type="text" placeholder="Add your own topic…" maxlength="120"><button class="btn">Add</button>';
 const inp=add.querySelector('input'),go=()=>{const v=inp.value.trim();if(!v)return;s.custom.push({id:'u'+Date.now(),t:v});save();render()};
 add.querySelector('button').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};P.append(add);
 (FIELDS[cur]||[]).forEach(([label,ph,rows])=>{const f=el('textarea');f.rows=rows;f.style.minHeight='0';f.placeholder=ph;f.value=s.fields[label]||'';f.oninput=()=>{s.fields[label]=f.value;save()};P.append(el('h3','',label),f)});
 if(QA_ROUNDS.includes(cur))renderQA(P,s);
 const ta=el('textarea');ta.placeholder='Your private notes for this round: formulas, answers, links, mistakes to avoid…';ta.value=s.notes;ta.oninput=()=>{s.notes=ta.value;save()};P.append(el('h3','','My notes'),ta)}
loadState().then(s=>{S=s;render()});
