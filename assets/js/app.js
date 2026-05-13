(function(){
  const STORE_KEY='inzaPortalState.v3';
  const SESSION_KEY='inzaPortalSession.v3';
  const APP_VERSION='supabase-github-pages-2026-05-13';
  const ADMIN_CODE='ADMIN-INZA-2026';
  const STAFF_CODE='STAFF-INZA-2026';
  const root=()=>document.body.dataset.root||'';
  const qs=(s,el=document)=>el.querySelector(s);
  const qsa=(s,el=document)=>[...el.querySelectorAll(s)];
  const now=()=>new Date().toISOString();
  const today=()=>new Date().toLocaleDateString('ru-RU');
  const uid=(prefix='id')=>prefix+'_'+Math.random().toString(36).slice(2,9)+'_'+Date.now().toString(36);
  const roleName={admin:'Администратор',citizen:'Гражданин',administration:'Администрация'};
  const statusClass=s=>({['Закрыто']:'ok',['Ответ подготовлен']:'ok',['Подтверждена']:'ok',['В работе']:'warn',['На рассмотрении']:'warn',['Передано в отдел']:'warn',['Ожидает подтверждения']:'warn',['Отклонена']:'danger',['Отменена пользователем']:'danger'}[s]||'dark');
  function seed(){return {
    users:[
      {id:'u_admin',role:'admin',name:'Главный администратор',email:'admin@inza73.ru',phone:'+7 (84241) 2-55-05',password:'admin',department:'Управление сайтом',position:'Администратор портала',blocked:false,createdAt:now()},
      {id:'u_staff',role:'administration',name:'Сотрудник администрации',email:'staff@inza73.ru',phone:'+7 (84241) 2-55-05',password:'staff',department:'Общий отдел',position:'Специалист администрации',blocked:false,createdAt:now()},
      {id:'u_citizen',role:'citizen',name:'Иван Петров',email:'user@example.ru',phone:'+7 900 000-00-00',password:'demo',department:'',position:'',blocked:false,createdAt:now()}
    ],
    news:[
      {id:'n1',title:'В Инзенском районе продолжается благоустройство общественных территорий',category:'Благоустройство',date:'2026-05-10',authorId:'u_staff',pinned:true,image:'assets/images/center_inza.jpg',text:'На портале размещается информация о работах по благоустройству, содержанию общественных пространств и развитию городской среды. Жители могут направлять предложения и обращения через личный кабинет.'},
      {id:'n2',title:'График личного приёма граждан обновлён',category:'Администрация',date:'2026-05-06',authorId:'u_staff',pinned:false,image:'assets/images/admin_inza.jpg',text:'В разделе записи на приём доступны свободные даты и время. После отправки заявки пользователь видит статус записи в личном кабинете.'},
      {id:'n3',title:'Доступны электронные обращения в органы администрации',category:'Обращения',date:'2026-04-29',authorId:'u_admin',pinned:false,image:'assets/images/panorama_inza.jpg',text:'Граждане могут направить обращение, выбрать категорию, приложить файл и отслеживать этап рассмотрения. Ответ администрации отображается в карточке обращения.'}
    ],
    comments:[
      {id:'c1',newsId:'n1',userId:'u_citizen',text:'Хорошо, что можно отслеживать обращения в личном кабинете.',createdAt:now(),editedAt:null,hidden:false}
    ],
    appeals:[
      {id:'a1',userId:'u_citizen',title:'Не горит фонарь на улице',category:'ЖКХ и благоустройство',department:'ЖКХ',address:'г. Инза, центральная часть',text:'Прошу проверить освещение возле жилых домов.',fileName:'photo.jpg',status:'В работе',answer:'Обращение передано ответственному специалисту.',createdAt:now(),updatedAt:now(),responsibleId:'u_staff'}
    ],
    appointments:[
      {id:'r1',userId:'u_citizen',department:'Общий отдел',employee:'Глава администрации',date:'2026-05-20',time:'10:30',topic:'Вопрос по благоустройству',phone:'+7 900 000-00-00',comment:'Нужна консультация по обращению.',status:'Подтверждена',createdAt:now()}
    ],
    documents:[
      {id:'d1',title:'Постановления администрации',type:'Постановление',date:'2026-05-01',department:'Администрация',link:'#'},
      {id:'d2',title:'График личного приёма граждан',type:'График',date:'2026-04-25',department:'Общий отдел',link:'#'},
      {id:'d3',title:'Информация о порядке рассмотрения обращений',type:'Памятка',date:'2026-04-10',department:'Правовой отдел',link:'#'}
    ],
    audit:[{id:uid('log'),userId:'system',action:'Система инициализирована',createdAt:now()}]
  }}
  function normalizeState(data){
    const base=seed();
    let s=(data&&typeof data==='object'&&!Array.isArray(data))?data:{};
    ['users','news','comments','appeals','appointments','documents','audit'].forEach(k=>{if(!Array.isArray(s[k]))s[k]=base[k]||[]});
    // Обязательные демо-аккаунты. Если старый localStorage сломался или был неполным,
    // вход admin/staff/user снова будет работать без ручной чистки браузера.
    base.users.forEach(def=>{
      const email=String(def.email).toLowerCase();
      const existing=s.users.find(u=>String(u.email||'').toLowerCase()===email);
      if(existing){
        Object.entries(def).forEach(([key,value])=>{if(existing[key]===undefined||existing[key]===null||existing[key]==='')existing[key]=value});
        // Для стандартных демо-аккаунтов всегда восстанавливаем роль, пароль и доступ,
        // чтобы после обновления сайта вход admin/admin, staff/staff и user/demo точно работал.
        existing.role=def.role;
        existing.password=def.password;
        existing.blocked=false;
      }else{
        s.users.unshift(def);
      }
    });
    if(!s.news.length)s.news=base.news;
    if(!s.documents.length)s.documents=base.documents;
    if(!s.audit.length)s.audit=base.audit;
    s.appVersion=APP_VERSION;
    return s;
  }

  function cloudConfig(){
    const cfg=window.INZA_SUPABASE||{};
    if(!cfg.REST_URL||!cfg.API_KEY)return null;
    return {
      restUrl:String(cfg.REST_URL).replace(/\/+$/,''),
      apiKey:String(cfg.API_KEY),
      table:cfg.TABLE||'portal_state',
      rowId:cfg.ROW_ID||1
    };
  }
  function cloudHeaders(extra={}){
    const cfg=cloudConfig();
    const headers={apikey:cfg.apiKey,'Content-Type':'application/json'};
    // Старые anon-ключи Supabase выглядят как JWT и могут передаваться в Authorization.
    // Новые publishable-ключи sb_publishable_* не являются JWT, поэтому держим их только в apikey.
    if(String(cfg.apiKey).startsWith('eyJ'))headers.Authorization='Bearer '+cfg.apiKey;
    return Object.assign(headers,extra);
  }
  function cloudReady(){return !!cloudConfig()}
  function isEmptyStateObject(data){return !data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length===0}
  async function loadCloudState(){
    const cfg=cloudConfig();
    if(!cfg)return false;
    try{
      const url=`${cfg.restUrl}/${cfg.table}?id=eq.${encodeURIComponent(cfg.rowId)}&select=data,updated_at`;
      const res=await fetch(url,{headers:cloudHeaders({'Accept':'application/json'}),cache:'no-store'});
      if(!res.ok)throw new Error('Supabase GET '+res.status);
      const rows=await res.json();
      if(rows&&rows.length&&!isEmptyStateObject(rows[0].data)){
        const remote=normalizeState(rows[0].data);
        localStorage.setItem(STORE_KEY,JSON.stringify(remote));
        return true;
      }
      const local=getState();
      await saveStateToCloud(local);
      return true;
    }catch(e){
      console.warn('Supabase sync error:',e);
      return false;
    }
  }
  async function saveStateToCloud(state){
    const cfg=cloudConfig();
    if(!cfg)return false;
    const payload={id:cfg.rowId,data:normalizeState(state),updated_at:now()};
    try{
      const url=`${cfg.restUrl}/${cfg.table}?on_conflict=id`;
      const res=await fetch(url,{method:'POST',headers:cloudHeaders({'Prefer':'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify(payload),keepalive:true});
      if(!res.ok)throw new Error('Supabase SAVE '+res.status);
      return true;
    }catch(e){
      console.warn('Supabase save error:',e);
      return false;
    }
  }
  function usersTableName(){const cfg=cloudConfig();return cfg?(window.INZA_SUPABASE.USERS_TABLE||'portal_users'):'portal_users'}
  function normalizeEmail(email){return String(email||'').trim().toLowerCase()}
  function cloudUserFromRow(row){return {
    id:row.id,
    role:row.role||'citizen',
    name:row.name||'',
    email:normalizeEmail(row.email),
    phone:row.phone||'',
    password:row.password||'',
    department:row.department||'',
    position:row.position||'',
    blocked:!!row.blocked,
    createdAt:row.created_at||row.createdAt||now(),
    updatedAt:row.updated_at||row.updatedAt||now()
  }}
  function cloudUserToRow(u){return {
    id:u.id,
    role:u.role||'citizen',
    name:u.name||'',
    email:normalizeEmail(u.email),
    phone:u.phone||'',
    password:u.password||'',
    department:u.department||'',
    position:u.position||'',
    blocked:!!u.blocked,
    created_at:u.createdAt||now(),
    updated_at:now()
  }}
  function replaceLocalUsersFromCloud(remoteUsers){
    const state=getState();
    const merged=new Map();
    (state.users||[]).forEach(u=>{const email=normalizeEmail(u.email); if(email)merged.set(email,u)});
    (remoteUsers||[]).forEach(u=>{const email=normalizeEmail(u.email); if(email)merged.set(email,Object.assign({},merged.get(email)||{},u))});
    state.users=[...merged.values()];
    localStorage.setItem(STORE_KEY,JSON.stringify(normalizeState(state)));
  }
  async function loadCloudUsers(){
    const cfg=cloudConfig();
    if(!cfg)return false;
    try{
      const url=`${cfg.restUrl}/${usersTableName()}?select=*&order=created_at.asc`;
      const res=await fetch(url,{headers:cloudHeaders({'Accept':'application/json'}),cache:'no-store'});
      if(!res.ok)throw new Error('Supabase USERS GET '+res.status);
      const rows=await res.json();
      replaceLocalUsersFromCloud((rows||[]).map(cloudUserFromRow));
      return true;
    }catch(e){
      console.warn('Supabase users load error:',e);
      return false;
    }
  }
  async function saveCloudUser(user){
    const cfg=cloudConfig();
    if(!cfg)return true;
    try{
      const url=`${cfg.restUrl}/${usersTableName()}?on_conflict=email`;
      const res=await fetch(url,{method:'POST',headers:cloudHeaders({'Prefer':'resolution=merge-duplicates,return=representation'}),body:JSON.stringify(cloudUserToRow(user))});
      if(!res.ok)throw new Error('Supabase USER SAVE '+res.status);
      return true;
    }catch(e){
      console.warn('Supabase user save error:',e);
      return false;
    }
  }
  function getState(){
    let parsed=null;
    const raw=localStorage.getItem(STORE_KEY);
    if(raw){try{parsed=JSON.parse(raw)}catch(e){parsed=null}}
    const s=normalizeState(parsed);
    localStorage.setItem(STORE_KEY,JSON.stringify(s));
    return s;
  }
  function setState(s){s=normalizeState(s);localStorage.setItem(STORE_KEY,JSON.stringify(s));saveStateToCloud(s);}
  function getSession(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch(e){return null}}
  function setSession(user){localStorage.setItem(SESSION_KEY,JSON.stringify({userId:user.id,role:user.role,loginAt:now()}));}
  function clearSession(){localStorage.removeItem(SESSION_KEY)}
  function currentUser(){const s=getState(),session=getSession();return session?s.users.find(u=>u.id===session.userId&&!u.blocked):null}
  function byId(arr,id){return arr.find(x=>x.id===id)}
  function userName(id){return (byId(getState().users,id)||{}).name||'Пользователь'}
  function addAudit(action){const s=getState(),u=currentUser();s.audit.unshift({id:uid('log'),userId:u?u.id:'guest',action,createdAt:now()});setState(s)}
  function toast(msg){let el=qs('#toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';document.body.appendChild(el)}el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
  function fmtDate(d){try{return new Date(d).toLocaleString('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return d}}
  function dateOnly(d){try{return new Date(d).toLocaleDateString('ru-RU')}catch(e){return d}}
  function esc(v){return String(v??'').replace(/[&<>'"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[m]))}
  function relImg(path){if(!path)return root()+'assets/images/panorama_inza.jpg'; if(path.startsWith('http')||path.startsWith('../'))return path; return root()+path;}
  function requireRole(roles){const u=currentUser();if(!u||!roles.includes(u.role)){location.href=root()+'pages/auth.html';return null}return u}
  function dashboardUrl(role){return root()+(role==='admin'?'admin/dashboard.html':role==='administration'?'administration/dashboard.html':'citizen/dashboard.html')}
  function headerAuth(){const u=currentUser();if(!u&&getSession())clearSession();qsa('[data-auth-area]').forEach(el=>{if(u){el.innerHTML=`<a class="btn btn--light" href="${dashboardUrl(u.role)}">${esc(roleName[u.role]||'Кабинет')}</a><button class="btn btn--ghost btn--small" data-logout>Выйти</button>`}else{el.innerHTML=`<a class="btn" href="${root()}pages/auth.html">Войти</a>`}});qsa('[data-logout]').forEach(b=>b.onclick=()=>{clearSession();location.href=root()+'index.html'});}
  function initSearch(){qsa('[data-search]').forEach(input=>{const box=input.closest('.search-box')||input.parentElement;let res=document.createElement('div');res.className='search-results hidden';box.appendChild(res);input.addEventListener('input',()=>{const q=input.value.trim().toLowerCase();if(q.length<2){res.classList.add('hidden');return}const s=getState();const items=[];s.news.forEach(n=>items.push({title:n.title,type:'Новость',url:root()+'pages/news.html#'+n.id,text:n.text}));s.documents.forEach(d=>items.push({title:d.title,type:d.type,url:root()+'pages/documents.html',text:d.department}));['О районе','Обращения граждан','Запись на приём','Контакты','Услуги и сервисы'].forEach((t,i)=>items.push({title:t,type:'Раздел',url:root()+['pages/about.html','pages/appeals.html','pages/reception.html','pages/contacts.html','pages/services.html'][i],text:''}));const found=items.filter(x=>(x.title+' '+x.type+' '+x.text).toLowerCase().includes(q)).slice(0,7);res.innerHTML=found.length?found.map(x=>`<a class="search-result" href="${x.url}"><b>${esc(x.title)}</b><br><span class="meta">${esc(x.type)}</span></a>`).join(''):'<div class="search-result">Ничего не найдено</div>';res.classList.remove('hidden')});document.addEventListener('click',e=>{if(!box.contains(e.target))res.classList.add('hidden')})});}
  function initAccess(){let panel=qs('#accessPanel');if(!panel){panel=document.createElement('div');panel.id='accessPanel';panel.className='access-panel';panel.innerHTML=`<b>Версия для слабовидящих</b><div class="toolbar"><button class="btn btn--light btn--small" data-access="large">Крупный шрифт</button><button class="btn btn--light btn--small" data-access="contrast">Контраст</button><button class="btn btn--light btn--small" data-access="hideImages">Без изображений</button><button class="btn btn--light btn--small" data-access="underline">Подчеркнуть ссылки</button><button class="btn btn--ghost btn--small" data-access="reset">Сбросить</button></div>`;document.body.appendChild(panel)}
    const saved=JSON.parse(localStorage.getItem('inzaAccess')||'{}');applyAccess(saved);qsa('[data-toggle-access]').forEach(b=>b.onclick=()=>panel.classList.toggle('show'));qsa('[data-access]').forEach(b=>b.onclick=()=>{let st=JSON.parse(localStorage.getItem('inzaAccess')||'{}');const a=b.dataset.access;if(a==='reset')st={};else st[a]=!st[a];localStorage.setItem('inzaAccess',JSON.stringify(st));applyAccess(st)});
  }
  function applyAccess(st){document.body.classList.toggle('access-large',!!st.large);document.body.classList.toggle('access-contrast',!!st.contrast);document.body.classList.toggle('access-hide-images',!!st.hideImages);document.body.classList.toggle('access-underline',!!st.underline)}
  function renderNewsList(target,limit){const s=getState(),el=qs(target);if(!el)return;let news=[...s.news].sort((a,b)=>(b.pinned-a.pinned)||b.date.localeCompare(a.date));if(limit)news=news.slice(0,limit);el.innerHTML=news.map(n=>`<article class="news-card" id="${n.id}"><img src="${relImg(n.image)}" alt=""><div class="news-card__body"><div><span class="tag">${esc(n.category)}</span> ${n.pinned?'<span class="status warn">Важно</span>':''}</div><h3>${esc(n.title)}</h3><div class="meta">${dateOnly(n.date)} · ${esc(userName(n.authorId))}</div><p>${esc(n.text).slice(0,180)}...</p><button class="btn btn--light" data-open-news="${n.id}">Открыть новость</button></div></article>`).join('');qsa('[data-open-news]').forEach(b=>b.onclick=()=>openNewsModal(b.dataset.openNews));}
  function openNewsModal(id){const s=getState(),n=byId(s.news,id);if(!n)return;let modal=ensureModal();const u=currentUser();const comments=s.comments.filter(c=>c.newsId===id&&!c.hidden);modal.innerHTML=`<div class="modal-card"><div class="modal-head"><h3>${esc(n.title)}</h3><button class="close" data-close>&times;</button></div><img src="${relImg(n.image)}" alt="" style="width:100%;height:260px;object-fit:cover;border-radius:18px;margin-bottom:16px"><div class="meta">${dateOnly(n.date)} · ${esc(n.category)} · ${esc(userName(n.authorId))}</div><p>${esc(n.text)}</p><hr><h3>Комментарии</h3><div id="commentsList">${comments.length?comments.map(c=>commentHtml(c,u)).join(''):'<div class="empty">Комментариев пока нет.</div>'}</div>${u&&u.role==='citizen'?`<form id="commentForm" class="form-row"><label class="label">Ваш комментарий</label><textarea class="textarea" name="text" required placeholder="Напишите комментарий"></textarea><button class="btn" style="margin-top:10px">Отправить</button></form>`:u?'<p class="meta">Комментарии оставляют граждане. Администрация управляет модерацией в кабинете.</p>':`<a class="btn" href="${root()}pages/auth.html">Войти, чтобы оставить комментарий</a>`}</div>`;modal.classList.add('show');qs('[data-close]',modal).onclick=()=>modal.classList.remove('show');qsa('[data-edit-comment]',modal).forEach(b=>b.onclick=()=>editComment(b.dataset.editComment,id));qsa('[data-delete-comment]',modal).forEach(b=>b.onclick=()=>deleteComment(b.dataset.deleteComment,()=>openNewsModal(id)));const form=qs('#commentForm',modal);if(form)form.onsubmit=e=>{e.preventDefault();const s=getState();s.comments.unshift({id:uid('c'),newsId:id,userId:u.id,text:form.text.value.trim(),createdAt:now(),editedAt:null,hidden:false});setState(s);addAudit('Добавлен комментарий к новости');openNewsModal(id);toast('Комментарий добавлен')};}
  function commentHtml(c,u){const canOwn=u&&u.id===c.userId;const canModerate=u&&(u.role==='admin'||u.role==='administration');return `<div class="comment"><div class="comment-head"><b>${esc(userName(c.userId))}</b><span>${fmtDate(c.editedAt||c.createdAt)}${c.editedAt?' · изменён':''}</span></div><p>${esc(c.text)}</p>${canOwn||canModerate?`<div class="row-actions">${canOwn?`<button class="btn btn--light btn--small" data-edit-comment="${c.id}">Редактировать</button>`:''}<button class="btn btn--danger btn--small" data-delete-comment="${c.id}">${canModerate&&!canOwn?'Удалить как модератор':'Удалить'}</button></div>`:''}</div>`}
  function editComment(id,newsId){const s=getState(),c=byId(s.comments,id),u=currentUser();if(!c||!u||c.userId!==u.id)return;const text=prompt('Изменить комментарий',c.text);if(text===null)return;c.text=text.trim();c.editedAt=now();setState(s);addAudit('Отредактирован комментарий');openNewsModal(newsId);toast('Комментарий обновлён')}
  function deleteComment(id,cb){const s=getState(),c=byId(s.comments,id),u=currentUser();if(!c||!u)return;if(c.userId!==u.id&&!['admin','administration'].includes(u.role))return;if(!confirm('Удалить комментарий?'))return;s.comments=s.comments.filter(x=>x.id!==id);setState(s);addAudit('Удалён комментарий');toast('Комментарий удалён');if(cb)cb()}
  function ensureModal(){let modal=qs('#modal');if(!modal){modal=document.createElement('div');modal.id='modal';modal.className='modal';document.body.appendChild(modal);modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('show')})}return modal}
  function initAuth(){
    const formLogin=qs('#loginForm'),formReg=qs('#registerForm');
    const switchTab=(name)=>{qsa('[data-auth-tab]').forEach(x=>x.classList.toggle('active',x.dataset.authTab===name));qs('#loginPanel')?.classList.toggle('hidden',name!=='login');qs('#registerPanel')?.classList.toggle('hidden',name!=='register')};
    qsa('[data-auth-tab]').forEach(t=>t.onclick=()=>switchTab(t.dataset.authTab));
    const logged=currentUser();
    if(logged){toast('Вы уже вошли в систему');}
    if(formLogin)formLogin.onsubmit=e=>{
      e.preventDefault();
      const s=getState();
      const loginData=new FormData(formLogin);
      const email=String(loginData.get('email')||'').trim().toLowerCase();
      const pass=String(loginData.get('password')||'');
      const u=s.users.find(x=>String(x.email||'').trim().toLowerCase()===email&&String(x.password||'')===pass);
      if(!u){toast('Неверный e-mail или пароль. Проверьте раскладку и пробелы.');return}
      if(u.blocked){toast('Аккаунт заблокирован администратором');return}
      setSession(u);
      addAudit('Выполнен вход в систему');
      location.href=dashboardUrl(u.role);
    };
    if(formReg){
      const roleSelect=qs('#regRole');
      const updateRoleFields=()=>{const role=roleSelect.value;qs('#staffFields').classList.toggle('hidden',role==='citizen');qs('#codeLabel').textContent=role==='admin'?'Служебный код администратора':'Служебный код сотрудника администрации'};
      roleSelect.onchange=updateRoleFields;updateRoleFields();
      formReg.onsubmit=async e=>{
        e.preventDefault();
        const submit=formReg.querySelector('button[type=\"submit\"],button:not([type])');
        if(submit){submit.disabled=true;submit.textContent='Сохраняю в Supabase...'}
        const fd=new FormData(formReg),role=String(fd.get('role')||'citizen'),email=normalizeEmail(fd.get('email')),pass=String(fd.get('password')||''),pass2=String(fd.get('password2')||'');
        if(pass.length<3){toast('Пароль должен быть не короче 3 символов');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        if(pass!==pass2){toast('Пароли не совпадают');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        await loadCloudUsers();
        const s=getState();
        if(s.users.some(u=>normalizeEmail(u.email)===email)){toast('Пользователь с таким e-mail уже существует');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        if(role==='admin'&&String(fd.get('code')||'').trim()!==ADMIN_CODE){toast('Неверный код администратора');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        if(role==='administration'&&String(fd.get('code')||'').trim()!==STAFF_CODE){toast('Неверный код сотрудника администрации');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        const u={id:uid('u'),role,name:String(fd.get('name')||'').trim(),email,phone:String(fd.get('phone')||'').trim(),password:pass,department:String(fd.get('department')||'').trim(),position:String(fd.get('position')||'').trim(),blocked:false,createdAt:now(),updatedAt:now()};
        const cloudOk=await saveCloudUser(u);
        if(!cloudOk&&cloudReady()){toast('Не удалось записать пользователя в Supabase. Проверь таблицу portal_users и SQL-политики.');if(submit){submit.disabled=false;submit.textContent='Зарегистрироваться'}return}
        s.users.push(u);
        setState(s);
        setSession(u);
        addAudit('Зарегистрирован новый пользователь: '+roleName[role]);
        toast(cloudReady()?'Регистрация выполнена и сохранена в Supabase':'Регистрация выполнена');
        setTimeout(()=>location.href=dashboardUrl(role),500);
      }
    }
  }
  function initCitizen(){const u=requireRole(['citizen']);if(!u)return;fillUser(u);activateTabs();renderCitizen();}
  function fillUser(u){qsa('[data-user-name]').forEach(e=>e.textContent=u.name);qsa('[data-user-role]').forEach(e=>e.textContent=roleName[u.role]);}
  function activateTabs(){qsa('[data-section-btn]').forEach(btn=>btn.onclick=()=>{qsa('[data-section-btn]').forEach(b=>b.classList.remove('active'));btn.classList.add('active');qsa('[data-section]').forEach(s=>s.classList.add('hidden'));qs(`[data-section="${btn.dataset.sectionBtn}"]`).classList.remove('hidden')})}
  function renderCitizen(){renderCitizenStats();renderMyAppeals();renderAppealForm();renderAppointmentForm();renderMyAppointments();renderMyComments();renderProfile();renderNewsList('#citizenNews',3)}
  function renderCitizenStats(){const s=getState(),u=currentUser();const a=s.appeals.filter(x=>x.userId===u.id),r=s.appointments.filter(x=>x.userId===u.id),c=s.comments.filter(x=>x.userId===u.id);const el=qs('#citizenStats');if(el)el.innerHTML=`<div class="stat"><b>${a.length}</b><span>обращений</span></div><div class="stat"><b>${a.filter(x=>x.status!=='Закрыто').length}</b><span>в работе</span></div><div class="stat"><b>${r.length}</b><span>записей</span></div><div class="stat"><b>${c.length}</b><span>комментариев</span></div>`}
  function renderMyAppeals(){const s=getState(),u=currentUser(),el=qs('#myAppeals');if(!el)return;const arr=s.appeals.filter(a=>a.userId===u.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));el.innerHTML=arr.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Тема</th><th>Категория</th><th>Статус</th><th>Ответ</th><th>Дата</th></tr></thead><tbody>${arr.map(a=>`<tr><td><b>${esc(a.title)}</b><br><span class="meta">${esc(a.address||'Адрес не указан')}</span></td><td>${esc(a.category)}</td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span></td><td>${esc(a.answer||'Ответ пока не подготовлен')}</td><td>${fmtDate(a.createdAt)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Обращений пока нет.</div>'}
  function renderAppealForm(){const form=qs('#appealForm');if(!form)return;form.onsubmit=e=>{e.preventDefault();const u=currentUser(),s=getState(),fd=new FormData(form);s.appeals.unshift({id:uid('a'),userId:u.id,title:fd.get('title').trim(),category:fd.get('category'),department:autoDept(fd.get('category')),address:fd.get('address').trim(),text:fd.get('text').trim(),fileName:(form.file.files[0]||{}).name||'',status:'Принято',answer:'',createdAt:now(),updatedAt:now(),responsibleId:''});setState(s);addAudit('Создано обращение гражданина');form.reset();renderCitizen();toast('Обращение отправлено')}}
  function autoDept(cat){return {'ЖКХ и благоустройство':'ЖКХ','Дороги и транспорт':'Отдел дорожного хозяйства','Образование':'Отдел образования','Социальная поддержка':'Социальный отдел','Культура и спорт':'Отдел культуры','Иное':'Общий отдел'}[cat]||'Общий отдел'}
  function renderAppointmentForm(){const form=qs('#appointmentForm');if(!form)return;const date=qs('#appointmentDate');if(date){const min=new Date();min.setDate(min.getDate()+1);date.min=min.toISOString().slice(0,10)}form.onsubmit=e=>{e.preventDefault();const u=currentUser(),s=getState(),fd=new FormData(form);const exists=s.appointments.some(r=>r.date===fd.get('date')&&r.time===fd.get('time')&&r.status!=='Отменена пользователем');if(exists){toast('Это время уже занято');return}s.appointments.unshift({id:uid('r'),userId:u.id,department:fd.get('department'),employee:fd.get('employee'),date:fd.get('date'),time:fd.get('time'),topic:fd.get('topic').trim(),phone:fd.get('phone').trim(),comment:fd.get('comment').trim(),status:'Ожидает подтверждения',createdAt:now()});setState(s);addAudit('Создана запись на приём');form.reset();renderCitizen();toast('Заявка на приём отправлена')}}
  function renderMyAppointments(){const s=getState(),u=currentUser(),el=qs('#myAppointments');if(!el)return;const arr=s.appointments.filter(r=>r.userId===u.id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));el.innerHTML=arr.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Дата и время</th><th>Куда</th><th>Тема</th><th>Статус</th><th></th></tr></thead><tbody>${arr.map(r=>`<tr><td><b>${esc(r.date)} ${esc(r.time)}</b></td><td>${esc(r.department)}<br><span class="meta">${esc(r.employee)}</span></td><td>${esc(r.topic)}</td><td><span class="status ${statusClass(r.status)}">${esc(r.status)}</span></td><td>${r.status!=='Отменена пользователем'?`<button class="btn btn--danger btn--small" data-cancel-app="${r.id}">Отменить</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Записей на приём пока нет.</div>';qsa('[data-cancel-app]').forEach(b=>b.onclick=()=>{const s=getState(),r=byId(s.appointments,b.dataset.cancelApp);if(r&&r.userId===currentUser().id){r.status='Отменена пользователем';setState(s);addAudit('Отменена запись на приём');renderCitizen();toast('Запись отменена')}})}
  function renderMyComments(){const s=getState(),u=currentUser(),el=qs('#myComments');if(!el)return;const arr=s.comments.filter(c=>c.userId===u.id);el.innerHTML=arr.length?arr.map(c=>`<div class="comment"><div class="comment-head"><b>${esc((byId(s.news,c.newsId)||{}).title||'Новость')}</b><span>${fmtDate(c.createdAt)}</span></div><p>${esc(c.text)}</p><div class="row-actions"><button class="btn btn--light btn--small" data-edit-comment="${c.id}">Редактировать</button><button class="btn btn--danger btn--small" data-del-my-comment="${c.id}">Удалить</button></div></div>`).join(''):'<div class="empty">Комментариев пока нет.</div>';qsa('[data-edit-comment]').forEach(b=>b.onclick=()=>{const c=byId(getState().comments,b.dataset.editComment);const text=prompt('Изменить комментарий',c.text);if(text!==null){const s=getState(),c2=byId(s.comments,b.dataset.editComment);c2.text=text.trim();c2.editedAt=now();setState(s);renderCitizen();toast('Комментарий изменён')}});qsa('[data-del-my-comment]').forEach(b=>b.onclick=()=>deleteComment(b.dataset.delMyComment,renderCitizen))}
  function renderProfile(){const form=qs('#profileForm');if(!form)return;const u=currentUser();form.name.value=u.name;form.email.value=u.email;form.phone.value=u.phone;form.onsubmit=e=>{e.preventDefault();const s=getState(),me=byId(s.users,u.id);me.name=form.name.value.trim();me.phone=form.phone.value.trim();if(form.password.value)me.password=form.password.value;setState(s);setSession(me);headerAuth();fillUser(me);toast('Профиль обновлён')}}
  function initStaff(){const u=requireRole(['administration']);if(!u)return;fillUser(u);activateTabs();renderStaff();}
  function renderStaff(){renderStaffStats();renderAppealsManage(false);renderAppointmentsManage(false);renderNewsManage(false);renderCommentsModeration(false);renderDocsManage(false)}
  function initAdmin(){const u=requireRole(['admin']);if(!u)return;fillUser(u);activateTabs();renderAdmin();}
  function renderAdmin(){renderAdminStats();renderUsersManage();renderAppealsManage(true);renderAppointmentsManage(true);renderNewsManage(true);renderCommentsModeration(true);renderDocsManage(true);renderAudit()}
  function renderStaffStats(){const s=getState();const el=qs('#staffStats');if(el)el.innerHTML=`<div class="stat"><b>${s.appeals.filter(a=>a.status!=='Закрыто').length}</b><span>активных обращений</span></div><div class="stat"><b>${s.appointments.filter(a=>a.status==='Ожидает подтверждения').length}</b><span>записей ждут</span></div><div class="stat"><b>${s.news.length}</b><span>новостей</span></div><div class="stat"><b>${s.comments.length}</b><span>комментариев</span></div>`}
  function renderAdminStats(){const s=getState();const el=qs('#adminStats');if(el)el.innerHTML=`<div class="stat"><b>${s.users.length}</b><span>пользователей</span></div><div class="stat"><b>${s.appeals.length}</b><span>обращений</span></div><div class="stat"><b>${s.appointments.length}</b><span>записей</span></div><div class="stat"><b>${s.audit.length}</b><span>действий</span></div>`}
  function renderAppealsManage(isAdmin){const el=qs('#manageAppeals');if(!el)return;const s=getState(),staff=s.users.filter(u=>['administration','admin'].includes(u.role));el.innerHTML=`<div class="table-wrap"><table class="table"><thead><tr><th>Обращение</th><th>Гражданин</th><th>Категория</th><th>Статус</th><th>Ответственный</th><th>Действия</th></tr></thead><tbody>${s.appeals.map(a=>`<tr><td><b>${esc(a.title)}</b><br><span class="meta">${esc(a.text)}</span><br><span class="meta">Файл: ${esc(a.fileName||'нет')}</span></td><td>${esc(userName(a.userId))}</td><td>${esc(a.category)}<br><span class="meta">${esc(a.department)}</span></td><td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span></td><td>${esc(userName(a.responsibleId)||'Не назначен')}</td><td><button class="btn btn--light btn--small" data-edit-appeal="${a.id}">Открыть</button></td></tr>`).join('')}</tbody></table></div>`;qsa('[data-edit-appeal]').forEach(b=>b.onclick=()=>{const s=getState(),a=byId(s.appeals,b.dataset.editAppeal),modal=ensureModal();modal.innerHTML=`<div class="modal-card"><div class="modal-head"><h3>${esc(a.title)}</h3><button class="close" data-close>&times;</button></div><form id="editAppealForm"><p>${esc(a.text)}</p><div class="form-grid"><div><label class="label">Статус</label><select class="select" name="status">${['Принято','На рассмотрении','Передано в отдел','В работе','Ответ подготовлен','Закрыто'].map(st=>`<option ${a.status===st?'selected':''}>${st}</option>`).join('')}</select></div><div><label class="label">Ответственный</label><select class="select" name="responsibleId"><option value="">Не назначен</option>${staff.map(x=>`<option value="${x.id}" ${a.responsibleId===x.id?'selected':''}>${esc(x.name)} — ${esc(x.department||roleName[x.role])}</option>`).join('')}</select></div></div><label class="label">Официальный ответ</label><textarea class="textarea" name="answer">${esc(a.answer||'')}</textarea><button class="btn" style="margin-top:12px">Сохранить</button></form></div>`;modal.classList.add('show');qs('[data-close]',modal).onclick=()=>modal.classList.remove('show');qs('#editAppealForm',modal).onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),s=getState(),a2=byId(s.appeals,b.dataset.editAppeal);a2.status=fd.get('status');a2.answer=fd.get('answer');a2.responsibleId=fd.get('responsibleId');a2.updatedAt=now();setState(s);addAudit('Изменён статус обращения');modal.classList.remove('show');isAdmin?renderAdmin():renderStaff();toast('Обращение обновлено')}})}
  function renderAppointmentsManage(isAdmin){const el=qs('#manageAppointments');if(!el)return;const s=getState();el.innerHTML=`<div class="table-wrap"><table class="table"><thead><tr><th>Дата</th><th>Гражданин</th><th>Куда</th><th>Тема</th><th>Статус</th><th>Действия</th></tr></thead><tbody>${s.appointments.map(r=>`<tr><td><b>${esc(r.date)} ${esc(r.time)}</b></td><td>${esc(userName(r.userId))}<br><span class="meta">${esc(r.phone)}</span></td><td>${esc(r.department)}<br><span class="meta">${esc(r.employee)}</span></td><td>${esc(r.topic)}</td><td><span class="status ${statusClass(r.status)}">${esc(r.status)}</span></td><td><div class="row-actions"><button class="btn btn--success btn--small" data-app-status="${r.id}:Подтверждена">Подтвердить</button><button class="btn btn--danger btn--small" data-app-status="${r.id}:Отклонена">Отклонить</button><button class="btn btn--light btn--small" data-app-status="${r.id}:Приём завершён">Завершить</button></div></td></tr>`).join('')}</tbody></table></div>`;qsa('[data-app-status]').forEach(b=>b.onclick=()=>{const [id,status]=b.dataset.appStatus.split(':'),s=getState(),r=byId(s.appointments,id);r.status=status;setState(s);addAudit('Изменён статус записи на приём');isAdmin?renderAdmin():renderStaff();toast('Статус записи изменён')})}
  function renderNewsManage(isAdmin){const el=qs('#manageNews');if(!el)return;const s=getState(),u=currentUser();const allowed=s.news.filter(n=>isAdmin||n.authorId===u.id);el.innerHTML=`<form id="newsForm" class="panel"><h3>Публикация новости</h3><input type="hidden" name="id"><div class="form-grid"><div><label class="label">Заголовок</label><input class="input" name="title" required></div><div><label class="label">Категория</label><input class="input" name="category" required value="Администрация"></div><div><label class="label">Дата</label><input class="input" name="date" type="date" required value="${new Date().toISOString().slice(0,10)}"></div><div><label class="label">Изображение</label><select class="select" name="image"><option value="assets/images/admin_inza.jpg">Администрация</option><option value="assets/images/center_inza.jpg">Центр Инзы</option><option value="assets/images/panorama_inza.jpg">Панорама</option></select></div></div><label class="label">Текст новости</label><textarea class="textarea" name="text" required></textarea><label style="display:flex;gap:8px;margin:10px 0"><input type="checkbox" name="pinned"> Закрепить как важное</label><button class="btn">Сохранить новость</button><button type="button" class="btn btn--ghost" id="resetNewsForm">Очистить</button></form><div class="table-wrap"><table class="table"><thead><tr><th>Новость</th><th>Автор</th><th>Дата</th><th>Действия</th></tr></thead><tbody>${allowed.map(n=>`<tr><td><b>${esc(n.title)}</b><br><span class="meta">${esc(n.category)} ${n.pinned?'· важно':''}</span></td><td>${esc(userName(n.authorId))}</td><td>${dateOnly(n.date)}</td><td><div class="row-actions"><button class="btn btn--light btn--small" data-edit-news="${n.id}">Редактировать</button><button class="btn btn--danger btn--small" data-del-news="${n.id}">Удалить</button></div></td></tr>`).join('')}</tbody></table></div>`;const form=qs('#newsForm',el);qs('#resetNewsForm',el).onclick=()=>{form.reset();form.id.value='';form.date.value=new Date().toISOString().slice(0,10)};form.onsubmit=e=>{e.preventDefault();const fd=new FormData(form),s=getState();let n=byId(s.news,fd.get('id'));if(n){if(!isAdmin&&n.authorId!==u.id)return;n.title=fd.get('title');n.category=fd.get('category');n.date=fd.get('date');n.image=fd.get('image');n.text=fd.get('text');n.pinned=!!fd.get('pinned');addAudit('Отредактирована новость')}else{s.news.unshift({id:uid('n'),title:fd.get('title'),category:fd.get('category'),date:fd.get('date'),image:fd.get('image'),text:fd.get('text'),pinned:!!fd.get('pinned'),authorId:u.id});addAudit('Опубликована новость')}setState(s);isAdmin?renderAdmin():renderStaff();toast('Новость сохранена')};qsa('[data-edit-news]',el).forEach(b=>b.onclick=()=>{const n=byId(getState().news,b.dataset.editNews);form.id.value=n.id;form.title.value=n.title;form.category.value=n.category;form.date.value=n.date;form.image.value=n.image;form.text.value=n.text;form.pinned.checked=!!n.pinned;window.scrollTo({top:0,behavior:'smooth'})});qsa('[data-del-news]',el).forEach(b=>b.onclick=()=>{if(!confirm('Удалить новость?'))return;const s=getState();s.news=s.news.filter(n=>n.id!==b.dataset.delNews);s.comments=s.comments.filter(c=>c.newsId!==b.dataset.delNews);setState(s);addAudit('Удалена новость');isAdmin?renderAdmin():renderStaff();toast('Новость удалена')})}
  function renderCommentsModeration(isAdmin){const el=qs('#manageComments');if(!el)return;const s=getState();el.innerHTML=s.comments.length? s.comments.map(c=>`<div class="comment"><div class="comment-head"><b>${esc(userName(c.userId))}</b><span>${fmtDate(c.createdAt)}</span></div><div class="meta">Новость: ${esc((byId(s.news,c.newsId)||{}).title||'Удалённая новость')}</div><p>${esc(c.text)}</p><button class="btn btn--danger btn--small" data-del-comment-mod="${c.id}">Удалить комментарий</button></div>`).join(''):'<div class="empty">Комментариев нет.</div>';qsa('[data-del-comment-mod]').forEach(b=>b.onclick=()=>deleteComment(b.dataset.delCommentMod,isAdmin?renderAdmin:renderStaff))}
  function renderDocsManage(isAdmin){const el=qs('#manageDocs');if(!el)return;const s=getState();el.innerHTML=`<form id="docForm" class="panel"><h3>Добавить документ</h3><div class="form-grid"><input class="input" name="title" placeholder="Название" required><input class="input" name="type" placeholder="Тип документа" required><input class="input" name="department" placeholder="Подразделение" required><input class="input" name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></div><button class="btn" style="margin-top:12px">Добавить</button></form><div class="table-wrap"><table class="table"><thead><tr><th>Название</th><th>Тип</th><th>Дата</th><th></th></tr></thead><tbody>${s.documents.map(d=>`<tr><td><b>${esc(d.title)}</b><br><span class="meta">${esc(d.department)}</span></td><td>${esc(d.type)}</td><td>${dateOnly(d.date)}</td><td><button class="btn btn--danger btn--small" data-del-doc="${d.id}">Удалить</button></td></tr>`).join('')}</tbody></table></div>`;qs('#docForm',el).onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),s=getState();s.documents.unshift({id:uid('d'),title:fd.get('title'),type:fd.get('type'),department:fd.get('department'),date:fd.get('date'),link:'#'});setState(s);addAudit('Добавлен документ');isAdmin?renderAdmin():renderStaff();toast('Документ добавлен')};qsa('[data-del-doc]').forEach(b=>b.onclick=()=>{const s=getState();s.documents=s.documents.filter(d=>d.id!==b.dataset.delDoc);setState(s);addAudit('Удалён документ');isAdmin?renderAdmin():renderStaff();toast('Документ удалён')})}
  function renderUsersManage(){
    const el=qs('#manageUsers');if(!el)return;
    const s=getState();
    const counts={all:s.users.length,admin:s.users.filter(u=>u.role==='admin').length,administration:s.users.filter(u=>u.role==='administration').length,citizen:s.users.filter(u=>u.role==='citizen').length};
    el.innerHTML=`<div class="admin-local-note"><b>Supabase подключён:</b> пользователи читаются из таблицы <code>portal_users</code>. После регистрации с другого устройства нажмите «Обновить из Supabase». Если пользователя нет — заново выполни файл <code>SUPABASE_SETUP.sql</code> в SQL Editor.</div><div class="stat-grid stat-grid--compact"><div class="stat"><b>${counts.all}</b><span>Всего</span></div><div class="stat"><b>${counts.citizen}</b><span>Граждан</span></div><div class="stat"><b>${counts.administration}</b><span>Администрация</span></div><div class="stat"><b>${counts.admin}</b><span>Админов</span></div></div><div class="filter-row"><input class="input" data-user-search placeholder="Поиск: ФИО, e-mail, телефон"><select class="select" data-user-role-filter><option value="">Все роли</option><option value="citizen">Граждане</option><option value="administration">Администрация</option><option value="admin">Администраторы</option></select><button class="btn btn--light" type="button" data-refresh-cloud>Обновить из Supabase</button><button class="btn btn--light" type="button" data-export-users>Скачать список</button></div><div id="usersTableWrap"></div>`;
    const draw=()=>{
      const q=(qs('[data-user-search]',el)?.value||'').toLowerCase();
      const role=qs('[data-user-role-filter]',el)?.value||'';
      const list=s.users.filter(u=>(!role||u.role===role)&&(`${u.name} ${u.email} ${u.phone} ${u.department} ${u.position}`.toLowerCase().includes(q)));
      const wrap=qs('#usersTableWrap',el);
      wrap.innerHTML=`<div class="table-wrap"><table class="table"><thead><tr><th>Пользователь</th><th>Роль</th><th>Контакты</th><th>Дата регистрации</th><th>Статус</th><th>Действия</th></tr></thead><tbody>${list.map(u=>`<tr><td><b>${esc(u.name)}</b><br><span class="meta">${esc(u.position||'')}</span></td><td>${esc(roleName[u.role]||u.role)}<br><span class="meta">${esc(u.department||'')}</span></td><td>${esc(u.email)}<br><span class="meta">${esc(u.phone)}</span></td><td>${u.createdAt?fmtDate(u.createdAt):'—'}</td><td><span class="status ${u.blocked?'danger':'ok'}">${u.blocked?'Заблокирован':'Активен'}</span></td><td><div class="row-actions"><select class="select" style="min-width:170px" data-role-change="${u.id}"><option value="citizen" ${u.role==='citizen'?'selected':''}>Гражданин</option><option value="administration" ${u.role==='administration'?'selected':''}>Администрация</option><option value="admin" ${u.role==='admin'?'selected':''}>Администратор</option></select><button class="btn btn--warning btn--small" data-block-user="${u.id}">${u.blocked?'Разблокировать':'Блокировать'}</button></div></td></tr>`).join('')||'<tr><td colspan="6">Пользователи не найдены</td></tr>'}</tbody></table></div>`;
      qsa('[data-role-change]',wrap).forEach(sel=>sel.onchange=()=>{const state=getState(),u=byId(state.users,sel.dataset.roleChange),me=currentUser();if(!u)return;if(me&&u.id===me.id&&sel.value!=='admin'&&state.users.filter(x=>x.role==='admin'&&!x.blocked).length<=1){toast('Нельзя снять права с единственного активного администратора');renderUsersManage();return}u.role=sel.value;u.updatedAt=now();setState(state);saveCloudUser(u);addAudit('Изменена роль пользователя');renderAdmin();toast('Роль изменена')});
      qsa('[data-block-user]',wrap).forEach(b=>b.onclick=()=>{const state=getState(),u=byId(state.users,b.dataset.blockUser),me=currentUser();if(!u)return;if(me&&u.id===me.id){toast('Нельзя заблокировать текущий аккаунт');return}if(u.role==='admin'&&!u.blocked&&state.users.filter(x=>x.role==='admin'&&!x.blocked).length<=1){toast('Нельзя заблокировать единственного активного администратора');return}u.blocked=!u.blocked;u.updatedAt=now();setState(state);saveCloudUser(u);addAudit('Изменён статус пользователя');renderAdmin();toast('Статус пользователя изменён')})
    };
    qs('[data-user-search]',el).oninput=draw;qs('[data-user-role-filter]',el).onchange=draw;
    qs('[data-refresh-cloud]',el).onclick=async()=>{const okState=await loadCloudState();const okUsers=await loadCloudUsers();renderAdmin();toast(okUsers?'Пользователи обновлены из Supabase':okState?'Основные данные обновлены, но таблица portal_users недоступна':'Не удалось подключиться к Supabase')};
    qs('[data-export-users]',el).onclick=()=>{const state=getState();const rows=[['ФИО','Роль','E-mail','Телефон','Должность','Отдел','Статус','Дата регистрации'],...state.users.map(u=>[u.name,roleName[u.role]||u.role,u.email,u.phone,u.position||'',u.department||'',u.blocked?'Заблокирован':'Активен',u.createdAt||''])];const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='users_inza_portal.csv';a.click();URL.revokeObjectURL(url);};
    draw();
  }
  function renderAudit(){const el=qs('#auditLog');if(!el)return;const s=getState();el.innerHTML=`<div class="table-wrap"><table class="table"><thead><tr><th>Дата</th><th>Пользователь</th><th>Действие</th></tr></thead><tbody>${s.audit.slice(0,80).map(l=>`<tr><td>${fmtDate(l.createdAt)}</td><td>${esc(userName(l.userId)||l.userId)}</td><td>${esc(l.action)}</td></tr>`).join('')}</tbody></table></div>`}
  function initStaticPages(){renderNewsList('#newsGrid');renderNewsList('#homeNews',3);const docs=qs('#documentsList');if(docs){const s=getState();docs.innerHTML=`<div class="table-wrap"><table class="table"><thead><tr><th>Документ</th><th>Тип</th><th>Подразделение</th><th>Дата</th></tr></thead><tbody>${s.documents.map(d=>`<tr><td><b>${esc(d.title)}</b></td><td>${esc(d.type)}</td><td>${esc(d.department)}</td><td>${dateOnly(d.date)}</td></tr>`).join('')}</tbody></table></div>`}const hash=location.hash.replace('#','');if(hash)setTimeout(()=>openNewsModal(hash),300)}
  document.addEventListener('DOMContentLoaded',async()=>{getState();const synced=await loadCloudState();const usersSynced=await loadCloudUsers();if(cloudReady()&&!synced&&!usersSynced)toast('Supabase недоступен, временно используются данные браузера');headerAuth();initSearch();initAccess();initStaticPages();const p=document.body.dataset.page;if(p==='auth')initAuth();if(p==='citizen')initCitizen();if(p==='administration')initStaff();if(p==='admin')initAdmin();});
})();
