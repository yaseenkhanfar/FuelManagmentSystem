'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = value => Number(value || 0).toLocaleString(language === 'ar' ? 'ar' : 'en',{maximumFractionDigits:2});
const date = value => value ? new Date(/Z$|[+-]\d{2}:\d{2}$/.test(value) ? value : value+'Z').toLocaleString(language === 'ar' ? 'ar' : 'en') : '—';
let csrf, me, companyId, section = 'Overview', records = [], page = 1, editorSave;
async function api(path, method='GET', body) {
  const response = await fetch(path,{method,headers:{'Content-Type':'application/json',...(csrf?{'X-CSRF-TOKEN':csrf}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  if(response.status === 204) return null;
  const data = await response.json().catch(()=>({message:'Request failed. Please try again.'}));
  if(!response.ok) throw new Error(tText(data.message || Object.values(data.errors || {}).flat().join(' ') || 'Request failed. Please try again.'));
  return data;
}
const scoped = path => `/api/management/${path}${path.includes('?')?'&':'?'}companyId=${companyId || ''}`;
async function token(){csrf=(await api('/api/account/csrf')).token;}
async function enter(){
  me=await api('/api/account/me'); await token();
  $('login').hidden=true; $('workspace').hidden=false; $('account-name').textContent=me.name;
  const system=me.roles.includes('SystemAdmin');
  $('navigation').innerHTML=(system?['Companies']:['Overview','Tanks','Transactions','Users','Devices']).map(x=>`<button data-page="${x}">${x}</button>`).join('');
  $('navigation').onclick=e=>{if(e.target.dataset.page){section=e.target.dataset.page;page=1;render();}};
  $('workspace').classList.toggle('system-admin',system);
  if(system){section='Companies';} else { companyId=me.companyId; section='Overview'; }
  localize();
  await render();
}
$('login-form').onsubmit=async e=>{e.preventDefault();$('login-error').textContent='';const button=e.target.querySelector('button');button.disabled=true;try{await token();await api('/api/account/login','POST',Object.fromEntries(new FormData(e.target)));e.target.reset();await enter();}catch(err){$('login-error').textContent=err.message;}finally{button.disabled=false;localize();}};
$('logout').onclick=async()=>{try{await api('/api/account/logout','POST',{});location.reload();}catch(err){$('notice').textContent=err.message;}};
$('close-editor').onclick=()=>$('editor').close();
$('edit-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button[type=submit]');button.disabled=true;try{const data={};for(const input of $('fields').querySelectorAll('input')) data[input.name]=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value;const message=await editorSave(data);$('editor').close();await render();if(typeof message==='string')$('notice').textContent=message;}catch(err){$('editor-error').textContent=err.message;}finally{button.disabled=false;localize();}};
function edit(title,fields,save){$('editor-title').textContent=title;$('editor-error').textContent='';$('fields').innerHTML=fields.map(([name,label,type='text',value='',required=true])=>`<label>${esc(label)}<input name="${name}" type="${type}" ${type==='checkbox'?(value?'checked':''):`value="${esc(value)}"`} ${required&&type!=='checkbox'?'required':''} ${type==='number'?'step="any" min="0"':''} ${type==='password'?'minlength="12" autocomplete="new-password"':''}></label>`).join('');editorSave=save;localize();$('editor').showModal();}
function table(headers,rows){return rows.length?`<div class="table-wrap"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">No records yet. Your data will appear here.</div>';}
function badge(active){return `<span class="badge ${active?'':'warn'}">${active?'Active':'Disabled'}</span>`;}
function tankCard(t){
 const timestamp=t.lastReadingAt ? new Date(/Z$|[+-]\d{2}:\d{2}$/.test(t.lastReadingAt)?t.lastReadingAt:t.lastReadingAt+'Z').getTime():NaN;
 const fresh=t.sensorValid&&Number.isFinite(timestamp)&&Date.now()-timestamp<20000;
 const level=Math.max(0,Math.min(100,Number(t.levelPercentage)||0));
 const critical=level<=15;
 const status=!t.isEnabled?'Disabled':!fresh?'Stale / sensor fault':critical?'CRITICAL — SCHEDULE REFILL':'Level normal';
 return `<article class="card tank-card"><div class="tank-heading"><h3>${esc(t.name)}</h3></div><div class="tank-body"><div class="tank-visual ${critical?'critical':''}" role="img" aria-label="${esc(t.name)}: ${fresh?number(level)+'%':tText('Stale / sensor fault')}"><div class="tank-fill" style="height:${level}%"></div></div><div class="tank-details"><div class="tank-percent">${number(level)}%</div><div class="tank-quantity">${number(t.quantity)} ${tText('L remaining of')} ${number(t.capacity)} ${tText('L capacity')}</div><span class="badge ${!fresh||!t.isEnabled?'warn':critical?'danger':''}">${tText(status)}</span><div class="tank-meta">${tText('Last reading')} · ${esc(date(t.lastReadingAt))}</div></div></div></article>`;
}
async function render(){
  $('notice').textContent='';$('page-title').textContent=section;$('breadcrumb').textContent=section;$('add').textContent=section==='Companies'?'Create company':'+ Add new';$('add').hidden=!['Companies','Tanks','Users','Devices'].includes(section);$('page-description').textContent=({Overview:'Your fuel operation at a glance.',Companies:'Manage company access and workspaces.',Tanks:'Live estimates and calibrated tank settings.',Transactions:'A traceable record of every dispensing session.',Users:'RFID access and company administrators.',Devices:'Secure connections to your dispensing hardware.'})[section];
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===section));
  try{
    if(section!=='Companies'&&!companyId){$('page').innerHTML='<div class="empty">No company is assigned to this account.</div>';$('add').hidden=true;return;}
    if(section==='Overview'){const d=await api(scoped('dashboard'));$('page').innerHTML=`<div class="stats"><div class="card"><div class="stat-label">TOTAL FUEL ESTIMATE</div><div class="stat-value">${number(d.tanks.reduce((a,t)=>a+t.quantity,0))} <small>L</small></div></div><div class="card"><div class="stat-label">CONNECTED TANKS</div><div class="stat-value">${number(d.tanks.length)}</div></div><div class="card"><div class="stat-label">ACTIVE USERS</div><div class="stat-value">${number(d.users)}</div></div></div><div class="section-heading"><h2>Tank levels</h2><small>Sensor estimates · refreshed every 10s</small></div><div class="tank-grid">${d.tanks.map(tankCard).join('')||'<div class="empty">Add your first tank to begin monitoring.</div>'}</div><div class="section-heading"><h2>Recent transactions</h2></div>${table(['User','Tank','Quantity','Status','Date'],d.recentTransactions.map(x=>[esc(x.user),esc(x.tank),number(x.quantity)+' '+tText('L'),esc(tText(x.status)),esc(date(x.createdAt))]))}`;return;}
    if(section==='Transactions'){await renderTransactions();return;}
    records=await api(section==='Companies'?'/api/companies':scoped(section.toLowerCase()));
    const action=(i,label='Edit')=>`<button class="secondary" data-edit="${i}">${label}</button>`;
    if(section==='Companies')$('page').innerHTML=table(['Company','Email','Status','Created',''],records.map((x,i)=>[esc(x.companyName),esc(x.email),badge(x.isActive),esc(date(x.createdAt)),action(i)]));
    if(section==='Users')$('page').innerHTML=table(['Name','User ID','RFID','Administrator','Status',''],records.map((x,i)=>[esc(x.name),x.userId,esc(x.rfid),tText(x.isAdmin?'Yes':'No'),badge(x.isActive),action(i)]));
    if(section==='Tanks')$('page').innerHTML=`<div class="tank-grid">${records.map(tankCard).join('')}</div><div class="section-heading"><h2>Tank configuration</h2></div>`+table(['Tank','Capacity','Estimated quantity','Pulses/L','Status',''],records.map((x,i)=>[esc(x.name),number(x.capacity)+' '+tText('L'),number(x.quantity)+' '+tText('L'),number(x.pulsesPerLiter),badge(x.isEnabled),action(i)]));
    if(section==='Devices')$('page').innerHTML=table(['Device','Tank ID','State','Last seen','Status',''],records.map((x,i)=>[esc(x.deviceId),x.tankId,esc(tText(x.state)),esc(date(x.lastSeenAt)),badge(x.isActive),x.isActive?action(i,'Disable'):'—']));
    $('page').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(records[Number(b.dataset.edit)]));
  }catch(err){$('notice').textContent=err.message;}finally{localize();}
}
let transactionFilters={};
async function renderTransactions(){
 const query=new URLSearchParams({...transactionFilters,page});const result=await api(scoped('transactions?'+query));
 $('page').innerHTML=`<form id="filters" class="toolbar"><input name="search" placeholder="Search user or RFID" aria-label="Search" value="${esc(transactionFilters.search||'')}"><input name="from" type="date" aria-label="From date" value="${esc(transactionFilters.from||'')}"><input name="to" type="date" aria-label="To date" value="${esc(transactionFilters.to?.slice(0,10)||'')}"><select name="sort" aria-label="Sort"><option value="date">Newest first</option><option value="quantity" ${transactionFilters.sort==='quantity'?'selected':''}>Highest quantity</option></select><button class="secondary">Apply filters</button></form>`+table(['Transaction','User / RFID','Tank','Company','Quantity','Pulses','Start','End','Status'],result.items.map(x=>[esc(x.transactionId),esc(x.user)+'<br><small>'+esc(x.rfid)+'</small>',esc(x.tank),x.companyId,number(x.quantity)+' '+tText('L'),number(x.pulseCount),esc(date(x.startTime)),esc(date(x.endTime)),esc(tText(x.status))]))+`<div class="pagination"><button id="previous" class="secondary" ${page<=1?'disabled':''}>Previous</button><span>${tText('Page')} ${number(page)} · ${number(result.total)} ${tText('records')}</span><button id="next" class="secondary" ${page*20>=result.total?'disabled':''}>Next</button></div>`;
 $('filters').onsubmit=e=>{e.preventDefault();transactionFilters=Object.fromEntries([...new FormData(e.target)].filter(([,v])=>v));if(transactionFilters.to)transactionFilters.to+='T23:59:59.999Z';page=1;render();};$('previous').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
}
$('add').onclick=()=>openEditor();
function openEditor(r){
 if(section==='Companies'){edit(r?'Edit company':'Create company',r?[['companyName','Company name','text',r.companyName],['isActive','Active','checkbox',r.isActive]]:[['companyName','Company name'],['email','Administrator email','email'],['password','Initial password','password']],async data=>{await api('/api/companies'+(r?'/'+r.companyId:''),r?'PUT':'POST',data);});}
 if(section==='Users'){edit(r?'Edit user':'Add user',[['name','Full name','text',r?.name||''],['rfid','RFID (bit count:hex payload)','text',r?.rfid||''],['isAdmin','Company administrator','checkbox',r?.isAdmin||false],['isActive','Active','checkbox',r?.isActive??true],['email','Admin email (new admins only)','email','',false],['password','Initial admin password','password','',false]],data=>api(scoped('users'+(r?'/'+r.userId:'')),r?'PUT':'POST',{...data,email:data.email||null,password:data.password||null}));}
 if(section==='Tanks'){edit(r?'Configure tank':'Add tank',[['name','Tank name','text',r?.name||''],['capacity','Capacity (L)','number',r?.capacity||1000],['pulsesPerLiter','Calibrated pulses per liter','number',r?.pulsesPerLiter||0],['emptyVoltage','Measured empty voltage','number',r?.emptyVoltage||0],['fullVoltage','Measured full voltage','number',r?.fullVoltage||0],['maxDurationSeconds','Maximum duration (seconds)','number',r?.maxDurationSeconds||300],['flowTimeoutSeconds','Flow timeout (seconds)','number',r?.flowTimeoutSeconds||10],['maxTransactionLiters','Maximum transaction (L)','number',r?.maxTransactionLiters||50],['isEnabled','Enable dispensing (requires calibration)','checkbox',r?.isEnabled||false]],data=>api(scoped('tanks'+(r?'/'+r.tankId:'')),r?'PUT':'POST',data));}
 if(section==='Devices'){if(r){api(scoped('devices/'+encodeURIComponent(r.deviceId)),'DELETE').then(render).catch(e=>$('notice').textContent=e.message);return;}edit('Provision device',[['deviceId','Device ID'],['tankId','Tank ID','number']],async data=>{const result=await api(scoped('devices'),'POST',data);return `${tText('Device key (copy now)')}: ${result.key}`;});}
}
setInterval(()=>{if(me&&section==='Overview'&&!$('editor').open)render();},10000);
localize();
for(const id of ['language-toggle','workspace-language']) $(id).onclick=()=>{setLanguage(language==='ar'?'en':'ar');localize();if(me)render();};
token().then(()=>enter()).catch(()=>{$('login').hidden=false;$('workspace').hidden=true;});
