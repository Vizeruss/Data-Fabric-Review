// Browser-only fixtures. No API credentials, network requests or real login.
(() => {
  const key = 'datafabric-review-v1';
  const base = 'version: 1\ntables:\n  orders:\n    rows: 60\n    columns:\n      id: {type: integer, primary_key: true, generation: {strategy: sequence, start: 1}}\n      city: {type: string}\n';
  const user = {id: 1, name: 'Алексей', username:'demo@example.test', email:'demo@example.test'};
  let signed = true;
  const make = (state, yaml = base) => ({
    id: crypto.randomUUID(), title: 'orders', created: new Date().toISOString(),
    yaml, state, done: state==='complete'?60:0, total:state==='saved'?0:60,
    archived:false, bookmarked:false, error:'', phase:'', ahead:0, available:true, elapsed:0,
    generated: state==='complete'
  });
  let jobs, started = false;
  try { jobs = JSON.parse(localStorage.getItem(key)); } catch {}
  if (!jobs) {
    jobs = ['saved','complete','failed','cancelled','complete'].map((s,i)=>({
      ...make(s), created:new Date(Date.now()-(i+1)*3600000).toISOString(),
      bookmarked:i===1, archived:i===4, error:i===2?'Тестовая ошибка генерации':''
    }));
  } else started=true;
  const active = j => ['queued','running'].includes(j.state);
  function update(j) {
    if(!active(j)) return;
    const t=j.elapsed=Math.max(0, Math.floor((Date.now()-Date.parse(j.created))/1000));
    j.ahead=Math.max(0,3-Math.floor(t/2));
    if(t<7) return;
    j.state='running';
    j.done=Math.min(60, Math.floor((t-7)/3)*10);
    j.phase='orders, строки '+(j.done+1)+'–'+(j.done+10)+' · попытка 1/3';
    if(j.yaml.includes('# fail') && t>=14) {
      j.state='failed'; j.phase=''; j.error='Демо: модель не ответила. Повторите запуск.';
    } else if(t>=25) { j.generated=true; j.state='complete'; j.phase=''; }
  }
  const rows=()=>Array.from({length:60},(_,i)=>[String(i+1),['Пермь','Казань','Омск','Уфа'][i%4]]);
  const detail=j=>({...j,tables:j.generated?{orders:{columns:['id','city'],rows:rows()}}:{}});
  const summary=({yaml,...rest})=>rest;
  const reply=(obj,status=200)=>{
    if(started) try {localStorage.setItem(key,JSON.stringify(jobs));}catch{}
    return new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json'}});
  };
  window.fetch=async (path,options={})=>{
    const url=new URL(path,'http://localhost'), p=url.pathname, q=url.searchParams;
    const m=options.method||'GET', b=JSON.parse(options.body||'{}');
    console.info('[demo]',m,p+url.search);
    if(p.startsWith('/api/auth/')){
      if(m==='POST') signed=!p.endsWith('/logout/');
      return reply({user:signed?user:null,csrfToken:'demo-only'},p.endsWith('/register/')?201:200);
    }
    if(!signed) return reply({error:'Требуется вход'},401);
    if(!started){ started=true; jobs.unshift(make('queued')); }
    jobs.forEach(update);
    const current=jobs.find(active);
    if(p==='/api/schemas/'){
      const j=make('saved',b.yaml);jobs.unshift(j);return reply(detail(j),201);
    }
    if(p.startsWith('/api/schemas/')) return reply({yaml:b.yaml||base});
    if(p==='/api/jobs/'){
      if(m==='POST'){
        if(current) return reply({error:'У вас уже есть активное задание.',item:summary(current)},429);
        const j=make(b.background?'queued':'complete',b.yaml);jobs.unshift(j);
        return b.background?reply(summary(j),202):reply(detail(j),201);
      }
      const section=q.get('section');
      if(section==='active') return reply({item:current?summary(current):null,available:true});
      const all=jobs.filter(j=>section==='archive'?j.archived:!j.archived&&(section!=='bookmarks'||j.bookmarked))
        .map(({id,title,created,bookmarked,archived,state,done,total})=>({id,title,created,bookmarked,archived,state,done,total}));
      if(q.has('limit')||q.has('offset')){
        const start=Number(q.get('offset')),end=start+Number(q.get('limit')||30);
        return reply({items:all.slice(start,end),has_more:end<all.length});
      }
      return reply({items:all});
    }
    const j=jobs.find(x=>x.id===p.split('/')[3]);
    if(!j)return reply({error:'Запись не найдена'},404);
    if(m==='DELETE'){jobs=jobs.filter(x=>x!==j);return reply({deleted:true});}
    if(m==='PATCH') for(const k of ['bookmarked','archived']) if(typeof b[k]==='boolean')j[k]=b[k];
    if(m==='POST'&&(b.cancel||p.endsWith('/cancel/'))&&active(j)){
      j.state='cancelled';j.phase='';j.ahead=0;
    }
    return reply(/\/(progress|cancel)\/$/.test(p)?summary(j):detail(j));
  };
  window.demoExport=path=>{
    const fmt=path.split('=')[1], data=rows();
    const text=fmt==='csv'?'id,city\n'+data.map(r=>r.join(',')).join('\n'):
      fmt==='sql'?'CREATE TABLE orders (id INTEGER PRIMARY KEY, city TEXT);\n'+data.map(([i,c])=>"INSERT INTO orders VALUES ("+i+", '"+c+"');").join('\n'):
      JSON.stringify({orders:data.map(([id,city])=>({id:Number(id),city}))},null,2);
    const a=document.createElement('a');a.download='orders.'+fmt;
    a.href=URL.createObjectURL(new Blob([text]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  window.resetDemo=()=>{try{localStorage.removeItem(key);}catch{} location.reload();};
})();
