const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const seed={
 hospitals:[
  {id:'HSP-001',name:'Central City Hospital',email:'admin@centralcity.org',type:'Multi-specialty',license:'DL-HSP-1021',phone:'+91 98765 43210',address:'New Delhi, India',status:'Verified'},
  {id:'HSP-002',name:'City General Hospital',email:'contact@citygeneral.org',type:'General',license:'DL-HSP-1022',phone:'+91 98765 43211',address:'New Delhi, India',status:'Verified'},
  {id:'HSP-003',name:'Green Valley Medical',email:'office@greenvalley.org',type:'Specialty',license:'DL-HSP-1023',phone:'+91 98765 43212',address:'Gurugram, Haryana',status:'Pending'},
  {id:'HSP-004',name:'St. Mary’s Hospital',email:'admin@stmarys.org',type:'Multi-specialty',license:'DL-HSP-1024',phone:'+91 98765 43213',address:'Noida, Uttar Pradesh',status:'Verified'}
 ],
 resources:[
  {id:'RES-101',name:'Ventilator V-200',category:'Life support',quantity:12,available:12,batch:'CE-2026-014',expiry:'2027-04-18',storage:'Temperature controlled',hospital:'Central City Hospital'},
  {id:'RES-102',name:'Patient monitor PM-80',category:'Monitoring',quantity:28,available:28,batch:'CE-2026-021',expiry:'2027-08-12',storage:'Standard',hospital:'Central City Hospital'},
  {id:'RES-103',name:'ICU hospital bed',category:'Furniture',quantity:6,available:6,batch:'CE-2026-009',expiry:'—',storage:'Standard',hospital:'City General Hospital'},
  {id:'RES-104',name:'Oxygen concentrator',category:'Life support',quantity:14,available:14,batch:'CE-2026-025',expiry:'2027-01-30',storage:'Standard',hospital:'St. Mary’s Hospital'},
  {id:'RES-105',name:'Insulin transport kit',category:'Consumables',quantity:42,available:42,batch:'CE-2026-031',expiry:'2026-11-14',storage:'Cold-chain monitored',hospital:'Green Valley Medical'},
  {id:'RES-106',name:'Infusion pump',category:'Monitoring',quantity:3,available:3,batch:'CE-2026-017',expiry:'2026-11-20',storage:'Standard',hospital:'Central City Hospital'}
 ],
 requests:[
  {id:'REQ-084',resource:'Ventilator',quantity:4,priority:'Urgent',hospital:'City General Hospital',status:'Pending',date:'30 Oct 2026',note:'Required for ICU expansion'},
  {id:'REQ-083',resource:'Patient monitor',quantity:8,priority:'High',hospital:'Green Valley Medical',status:'Pending',date:'30 Oct 2026',note:'Patient monitoring ward'},
  {id:'REQ-082',resource:'Hospital bed',quantity:6,priority:'Urgent',hospital:'St. Mary’s Hospital',status:'Pending',date:'29 Oct 2026',note:'Additional ward capacity'},
  {id:'REQ-081',resource:'Oxygen concentrator',quantity:3,priority:'Normal',hospital:'Riverside Clinic',status:'Approved',date:'29 Oct 2026',note:''},
  {id:'REQ-080',resource:'Infusion pump',quantity:5,priority:'High',hospital:'Northside Hospital',status:'Pending',date:'28 Oct 2026',note:''}
 ],
 allocations:[
  {id:'ALC-032',request:'REQ-081',resource:'Oxygen concentrator',from:'Central City Hospital',to:'Riverside Clinic',quantity:3,status:'In transit',date:'29 Oct 2026'},
  {id:'ALC-031',request:'REQ-079',resource:'ECG machine',from:'St. Mary’s Hospital',to:'Hope Medical Centre',quantity:2,status:'Completed',date:'27 Oct 2026'}
 ],
 audit:[
  {title:'Resource allocation completed',detail:'3 oxygen concentrators allocated to Riverside Clinic.',time:'Today, 10:42 AM'},
  {title:'New resource request submitted',detail:'City General Hospital requested 4 ventilators.',time:'Today, 9:18 AM'},
  {title:'Hospital registration received',detail:'Green Valley Medical submitted an organization registration.',time:'Yesterday, 4:35 PM'}
 ]
};
// ============================================================
// 2. LOCAL DEMO DATABASE AND PERSISTENCE
// ============================================================
let db;
try {
 const saved=JSON.parse(localStorage.getItem('careexchange_demo_db'));
 db=saved&&typeof saved==='object'?{
  hospitals:Array.isArray(saved.hospitals)?saved.hospitals:seed.hospitals.map(x=>({...x})),
  resources:Array.isArray(saved.resources)?saved.resources:seed.resources.map(x=>({...x})),
  requests:Array.isArray(saved.requests)?saved.requests:seed.requests.map(x=>({...x})),
  allocations:Array.isArray(saved.allocations)?saved.allocations:seed.allocations.map(x=>({...x})),
  audit:Array.isArray(saved.audit)?saved.audit:seed.audit.map(x=>({...x}))
 }:JSON.parse(JSON.stringify(seed));
} catch { db=JSON.parse(JSON.stringify(seed)); }

// ============================================================
// 3. APPLICATION STATE
// ============================================================
let currentUser=null,currentPortal='hospital',activePage='overview',requestFilter='All';
function save(){localStorage.setItem('careexchange_demo_db',JSON.stringify(db))}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
// ============================================================
// 4. SHARED UI HELPERS
// ============================================================
function initials(n){return n.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}
function pill(s){let c=({'Pending':'pending','Approved':'approved','Rejected':'rejected','Allocated':'allocated','Verified':'verified','Under review':'review','Available':'available','Completed':'completed','In transit':'approved'})[s]||'review';return `<span class="pill ${c}">${esc(s)}</span>`}
function btn(label,attr,cls='btn-small action'){return `<button class="${cls}" ${attr}>${label}</button>`}
function navConfig(){return currentPortal==='admin'?[
 ['overview','▦','Overview'],['hospitals','⌂','Hospital accounts',db.hospitals.filter(h=>h.status==='Pending').length],['inventory','▤','Resource inventory'],['requests','⇄','Resource requests',db.requests.filter(r=>r.status==='Pending').length],['allocations','✓','Allocations'],['logistics','⌁','Logistics & custody'],['audit','◷','Audit trail'],['sustainability','♧','Sustainability']
]:[['overview','▦','Overview'],['myresources','▤','My resources'],['marketplace','⌕','Resource exchange'],['myrequests','⇄','My requests',db.requests.filter(r=>r.hospital===currentUser.name&&r.status==='Pending').length],['allocations','✓','My allocations'],['profile','⚙','Hospital profile']]}
function renderNav(){const cfg=navConfig();$('#portalLabel').textContent=currentPortal==='admin'?'ADMINISTRATOR CONSOLE':'HOSPITAL WORKSPACE';$('#sideNav').innerHTML='<div class="nav-group">'+cfg.map(([id,ic,label,count])=>`<button class="nav-item ${activePage===id?'active':''}" data-page="${id}"><span class="nav-icon">${ic}</span>${label}${count?`<span class="nav-badge">${count}</span>`:''}</button>`).join('')+'</div>';$$('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page))}
function pageHead(title,desc,actions=''){return `<div class="page-head"><div><div class="eyebrow">${currentPortal==='admin'?'PLATFORM MANAGEMENT':'HOSPITAL WORKSPACE'}</div><h1>${title}</h1><p>${desc}</p></div><div class="head-actions">${actions}</div></div>`}
function stat(label,value,note,ic,cl=''){return `<article class="stat"><div class="stat-label">${label}<span class="stat-icon ${cl}">${ic}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></article>`}
function table(headers,rows){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||'<tr><td colspan="9" class="empty">No records found.</td></tr>'}</tbody></table></div>`}
function resourceRows(list,admin=false){return list.map(r=>`<tr><td><div class="resource-name"><span class="resource-symbol">▤</span><div><strong>${esc(r.name)}</strong><small style="display:block;color:#a1adb1;font-size:8px;margin-top:3px">${r.id} · ${r.batch}</small></div></div></td>${admin?`<td>${esc(r.hospital)}</td>`:''}<td>${esc(r.category)}</td><td><strong>${r.available} / ${r.quantity}</strong></td><td>${esc(r.expiry)}</td><td>${r.storage.includes('Cold-chain')?'<span class="pill approved">❄ Cold-chain</span>':esc(r.storage)}</td><td>${pill('Available')}</td></tr>`).join('')}
function requestRows(list,admin){return list.map(r=>`<tr><td><strong>${r.id}</strong></td><td>${esc(r.resource)}</td>${admin?`<td>${esc(r.hospital)}</td>`:''}<td>${r.quantity} units</td><td>${r.priority==='Urgent'?pill('Urgent'):r.priority==='High'?pill('High'):'Normal'}</td><td>${pill(r.status)}</td><td>${r.date}</td><td>${r.status==='Pending'&&admin?btn('Review',`data-review="${r.id}"`):r.status==='Approved'&&admin?btn('Allocate',`data-allocate="${r.id}"`):'—'}</td></tr>`).join('')}
// ============================================================
// 5. DASHBOARD AND PAGE RENDERERS
// ============================================================
function renderOverview(){if(currentPortal==='admin'){
 const pending=db.requests.filter(r=>r.status==='Pending').length,unverified=db.hospitals.filter(h=>h.status==='Pending').length;
 return pageHead('Good evening, Administrator','Monitor hospital participation, resource availability and exchange requests across the network.',`<button class="btn primary" data-modal="allocate">＋ New allocation</button>`)+
 `<div class="stat-grid">${stat('Registered hospitals',db.hospitals.length,'Across the exchange network','⌂','')}${stat('Available resources',db.resources.reduce((a,r)=>a+r.available,0),'Units listed by hospitals','▤','green')}${stat('Pending requests',pending,'Awaiting administrator review','◷','amber')}${stat('Successful allocations',db.allocations.length,'Recorded transfers','✓','purple')}</div>
 <div class="grid-two"><section class="panel"><div class="panel-head"><div><h2>Requests requiring review</h2><p>Administrator approval is required before resource allocation.</p></div><button class="link-btn" data-goto="requests">View all →</button></div>${table(['REQUEST','RESOURCE','HOSPITAL','QUANTITY','PRIORITY','STATUS','DATE','ACTION'],requestRows(db.requests.filter(r=>r.status==='Pending').slice(0,5),true))}</section><section class="panel"><div class="panel-head"><div><h2>Hospital verification queue</h2><p>Verify organizations before enabling exchanges.</p></div><button class="link-btn" data-goto="hospitals">View all →</button></div>${db.hospitals.filter(h=>h.status==='Pending').map(h=>`<div class="hospital-card"><div class="hospital-logo">⌂</div><div><b>${esc(h.name)}</b><small>${esc(h.email)} · ${esc(h.license)}</small></div>${pill('Pending')}</div>`).join('')||'<div class="empty">No pending hospital registrations.</div>'}</section></div>
 <section class="panel"><div class="panel-head"><div><h2>Recent resource inventory</h2><p>Resources listed by participating hospitals.</p></div><button class="link-btn" data-goto="inventory">Manage inventory →</button></div>${table(['RESOURCE / BATCH','HOSPITAL','CATEGORY','AVAILABLE / TOTAL','EXPIRY','STORAGE','STATUS'],resourceRows(db.resources.slice(0,5),true))}</section>`;
 }
 const mine=db.resources.filter(r=>r.hospital===currentUser.name),myReq=db.requests.filter(r=>r.hospital===currentUser.name);
 return pageHead(`Welcome, ${esc(currentUser.name)}`,'Your hospital resource exchange workspace. Share surplus equipment or request resources you need.',`<button class="btn outline" data-modal="resource">＋ List surplus resource</button><button class="btn primary" data-modal="request">＋ Request resource</button>`)+
 `<div class="notice"><b>Hospital account status: ${currentUser.status}.</b> You can manage your listed resources and submit requests. All allocations are reviewed and completed by a CareExchange administrator.</div>
 <div class="stat-grid">${stat('My listed resources',mine.length,'Resource batches registered','▤')}${stat('Available units',mine.reduce((a,r)=>a+r.available,0),'Ready for exchange','✓','green')}${stat('My active requests',myReq.filter(r=>r.status==='Pending').length,'Awaiting administrator review','◷','amber')}${stat('My allocations',db.allocations.filter(a=>a.to===currentUser.name||a.from===currentUser.name).length,'Incoming or outgoing transfers','⇄','purple')}</div>
 <div class="grid-two"><section class="panel"><div class="panel-head"><div><h2>My recent requests</h2><p>Track the status of your resource requests.</p></div><button class="link-btn" data-goto="myrequests">View all →</button></div>${table(['REQUEST','RESOURCE','QUANTITY','PRIORITY','STATUS','DATE'],requestRows(myReq.slice(0,5),false))}</section><section class="panel"><div class="panel-head"><div><h2>Network activity</h2><p>Recent activity related to your hospital.</p></div></div><div class="timeline">${db.audit.slice(0,4).map(a=>`<div class="timeline-row"><span class="timeline-dot">✓</span><div><b>${esc(a.title)}</b><p>${esc(a.detail)}</p><small>${a.time}</small></div></div>`).join('')}</div></section></div>
 <section class="panel"><div class="panel-head"><div><h2>My listed resources</h2><p>Resources your hospital has made available for exchange.</p></div><button class="link-btn" data-goto="myresources">Manage resources →</button></div>${table(['RESOURCE / BATCH','CATEGORY','AVAILABLE / TOTAL','EXPIRY','STORAGE','STATUS'],resourceRows(mine,false))}</section>`;
}
// ------------------------------------------------------------
// 5.1 Hospital accounts
// ------------------------------------------------------------
function renderHospitals(){return pageHead('Hospital accounts','Review organization registrations and manage verified network participants.')+`<div class="notice warning"><b>Verification rule:</b> Newly registered hospitals remain pending until an administrator verifies their organization details. Only verified hospitals should participate in resource exchange.</div><section class="panel"><div class="toolbar"><div class="search"><span>⌕</span><input id="hospitalSearch" placeholder="Search hospital, email or license ID"></div><select id="hospitalStatus"><option value="">All statuses</option><option>Pending</option><option>Verified</option><option>Rejected</option></select></div><div id="hospitalTable"></div></section>`}
function fillHospitalTable(){const q=($('#hospitalSearch')?.value||'').toLowerCase(),s=$('#hospitalStatus')?.value||'';const list=db.hospitals.filter(h=>(h.name+' '+h.email+' '+h.license).toLowerCase().includes(q)&&(!s||h.status===s));$('#hospitalTable').innerHTML=table(['HOSPITAL','TYPE','LICENSE ID','OFFICIAL EMAIL','STATUS','ACTION'],list.map(h=>`<tr><td><div class="resource-name"><span class="hospital-logo">⌂</span><strong>${esc(h.name)}</strong></div></td><td>${esc(h.type)}</td><td>${esc(h.license)}</td><td>${esc(h.email)}</td><td>${pill(h.status)}</td><td>${h.status==='Pending'?btn('Verify',`data-verify="${h.id}"`)+` `+btn('Reject',`data-reject-hospital="${h.id}"`):'—'}</td></tr>`).join(''))}
// ------------------------------------------------------------
// 5.2 Resource inventory
// ------------------------------------------------------------
function renderInventory(){const list=currentPortal==='admin'?db.resources:db.resources.filter(r=>r.hospital===currentUser.name);return pageHead(currentPortal==='admin'?'Resource inventory':'My resources',currentPortal==='admin'?'View all medical resources listed across verified hospitals.':'Manage surplus medical equipment listed by your hospital.',currentPortal==='hospital'?'<button class="btn primary" data-modal="resource">＋ List surplus resource</button>':'')+`<section class="panel"><div class="toolbar"><div class="search"><span>⌕</span><input id="resourceSearch" placeholder="Search resource, category or batch"></div><select id="resourceCategory"><option value="">All categories</option><option>Life support</option><option>Monitoring</option><option>Furniture</option><option>Consumables</option></select></div><div id="resourceTable">${table(['RESOURCE / BATCH',...(currentPortal==='admin'?['HOSPITAL']:[]),'CATEGORY','AVAILABLE / TOTAL','EXPIRY','STORAGE','STATUS'],resourceRows(list,currentPortal==='admin'))}</div></section>`}
function fillResourceTable(){const q=($('#resourceSearch')?.value||'').toLowerCase(),cat=$('#resourceCategory')?.value||'';let list=currentPortal==='admin'?db.resources:db.resources.filter(r=>r.hospital===currentUser.name);list=list.filter(r=>(r.name+' '+r.batch+' '+r.category).toLowerCase().includes(q)&&(!cat||r.category===cat));$('#resourceTable').innerHTML=table(['RESOURCE / BATCH',...(currentPortal==='admin'?['HOSPITAL']:[]),'CATEGORY','AVAILABLE / TOTAL','EXPIRY','STORAGE','STATUS'],resourceRows(list,currentPortal==='admin'))}
// ------------------------------------------------------------
// 5.3 Resource requests and allocations
// ------------------------------------------------------------
function renderRequests(){const admin=currentPortal==='admin',list=admin?db.requests:db.requests.filter(r=>r.hospital===currentUser.name);return pageHead(admin?'Resource requests':'My resource requests',admin?'Review hospital requests and approve eligible requests before allocation.':'Track requests submitted by your hospital.',admin?'':'<button class="btn primary" data-modal="request">＋ New resource request</button>')+`<section class="panel"><div class="toolbar"><div class="search"><span>⌕</span><input id="requestSearch" placeholder="Search request, resource or hospital"></div><select id="requestStatus"><option value="">All statuses</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Allocated</option></select></div><div id="requestTable"></div></section>`}
function fillRequestTable(){const admin=currentPortal==='admin',q=($('#requestSearch')?.value||'').toLowerCase(),s=$('#requestStatus')?.value||'';let list=admin?db.requests:db.requests.filter(r=>r.hospital===currentUser.name);list=list.filter(r=>(r.id+' '+r.resource+' '+r.hospital).toLowerCase().includes(q)&&(!s||r.status===s));$('#requestTable').innerHTML=table(['REQUEST ID','RESOURCE',...(admin?['REQUESTING HOSPITAL']:[]),'QUANTITY','PRIORITY','STATUS','DATE',...(admin?['ADMIN ACTION']:[])],requestRows(list,admin))}
function renderAllocations(){const admin=currentPortal==='admin',list=admin?db.allocations:db.allocations.filter(a=>a.to===currentUser.name||a.from===currentUser.name);return pageHead(admin?'Allocations':'My allocations',admin?'Administrator-controlled resource allocations and their fulfilment status.':'Incoming and outgoing resource transfers for your hospital.')+`<div class="notice"><b>Allocation control:</b> A hospital cannot allocate resources to itself or another hospital. Allocation is recorded by an administrator after checking availability.</div><section class="panel">${table(['ALLOCATION ID','RESOURCE','SOURCE HOSPITAL','RECEIVING HOSPITAL','QUANTITY','DATE','STATUS'],list.map(a=>`<tr><td><strong>${a.id}</strong></td><td>${esc(a.resource)}</td><td>${esc(a.from)}</td><td>${esc(a.to)}</td><td>${a.quantity} units</td><td>${a.date}</td><td>${pill(a.status==='Completed'?'Completed':'In transit')}</td></tr>`).join(''))}</section>`}
// ------------------------------------------------------------
// 5.4 Audit, sustainability and profile
// ------------------------------------------------------------
function renderAudit(){return pageHead('Audit trail','Chronological record of important platform events and administrator actions.')+`<section class="panel"><div class="panel-head"><div><h2>System activity</h2><p>Demo activity log for traceability.</p></div></div><div class="timeline">${db.audit.map(a=>`<div class="timeline-row"><span class="timeline-dot">✓</span><div><b>${esc(a.title)}</b><p>${esc(a.detail)}</p><small>${a.time}</small></div></div>`).join('')}</div></section>`}
function renderSustainability(){return pageHead('Sustainability impact','A view of the social and environmental value created by redistributing usable medical resources.')+`<div class="impact-banner"><div class="eyebrow" style="color:#9fd4c8">HEALTHCARE RESOURCE CIRCULARITY</div><h2>Keep useful equipment in use.</h2><p>CareExchange helps hospitals make better use of existing medical resources by connecting surplus inventory with verified demand. Impact figures below are illustrative demo data.</p></div><div class="stat-grid">${stat('Units redistributed',214,'Across the network','♧','green')}${stat('Successful exchanges',32,'Completed allocations','⇄')}${stat('Hospitals connected',db.hospitals.filter(h=>h.status==='Verified').length,'Verified participants','⌂','purple')}${stat('Estimated waste avoided','1.8 t','Illustrative estimate','✦','amber')}</div>`}
function renderProfile(){return pageHead('Hospital profile','View your organization details and verification status.')+`<section class="panel"><div class="panel-head"><div><h2>Organization information</h2><p>Details submitted during hospital registration.</p></div>${pill(currentUser.status)}</div><div class="form-grid">${[['Hospital name',currentUser.name],['Official email',currentUser.email],['Registration ID',currentUser.license||'—'],['Hospital type',currentUser.type||'—'],['Phone number',currentUser.phone||'—'],['Address',currentUser.address||'—']].map(([l,v])=>`<div class="field"><label>${l}</label><input value="${esc(v)}" readonly></div>`).join('')}</div></section>`}
function renderPage(){let html='';switch(activePage){case'overview':html=renderOverview();break;case'hospitals':html=renderHospitals();break;case'inventory':case'myresources':html=renderInventory();break;case'requests':case'myrequests':html=renderRequests();break;case'allocations':html=renderAllocations();break;case'audit':html=renderAudit();break;case'sustainability':html=renderSustainability();break;case'profile':html=renderProfile();break;case'marketplace':html=renderMarketplace();break;case'logistics':html=renderLogistics();break;default:html=renderOverview()}$('#pageContent').innerHTML=html;$('#pageCrumb').textContent=activePage[0].toUpperCase()+activePage.slice(1);bindPage()}
// ------------------------------------------------------------
// 5.5 Marketplace and logistics
// ------------------------------------------------------------
function renderMarketplace(){const others=db.resources.filter(r=>r.hospital!==currentUser.name&&r.available>0);return pageHead('Resource exchange','Explore resources listed by other hospitals in the verified network.')+`<div class="notice">This is a shared resource catalogue. Submitting a request does not reserve stock. The administrator checks current availability and performs the allocation.</div><section class="panel"><div class="toolbar"><div class="search"><span>⌕</span><input id="marketSearch" placeholder="Search available equipment"></div><select id="marketCategory"><option value="">All categories</option><option>Life support</option><option>Monitoring</option><option>Furniture</option><option>Consumables</option></select></div><div id="marketTable"></div></section>`}
function fillMarket(){const q=($('#marketSearch')?.value||'').toLowerCase(),cat=$('#marketCategory')?.value||'';const list=db.resources.filter(r=>r.hospital!==currentUser.name&&r.available>0&&(r.name+' '+r.category+' '+r.hospital).toLowerCase().includes(q)&&(!cat||r.category===cat));$('#marketTable').innerHTML=table(['RESOURCE','LISTED BY','CATEGORY','AVAILABLE UNITS','EXPIRY','ACTION'],list.map(r=>`<tr><td><strong>${esc(r.name)}</strong><small style="display:block;color:#a2adb1;font-size:8px">${r.batch}</small></td><td>${esc(r.hospital)}</td><td>${esc(r.category)}</td><td>${r.available}</td><td>${r.expiry}</td><td>${btn('Request resource',`data-request-resource="${r.id}"`)}</td></tr>`).join(''))}
function renderLogistics(){return pageHead('Logistics & custody','Track administrator-recorded resource transfers and delivery handovers.')+`<section class="panel">${table(['SHIPMENT','RESOURCE','FROM','TO','QUANTITY','STATUS'],db.allocations.map(a=>`<tr><td><strong>SHP-${a.id.split('-')[1]}</strong></td><td>${esc(a.resource)}</td><td>${esc(a.from)}</td><td>${esc(a.to)}</td><td>${a.quantity}</td><td>${pill(a.status==='Completed'?'Completed':'In transit')}</td></tr>`).join(''))}</section>`}
// ============================================================
// 6. PAGE BINDING AND NAVIGATION
// ============================================================
function bindPage(){if($('#hospitalSearch')){$('#hospitalSearch').oninput=fillHospitalTable;$('#hospitalStatus').onchange=fillHospitalTable;fillHospitalTable()}if($('#resourceSearch')){$('#resourceSearch').oninput=fillResourceTable;$('#resourceCategory').onchange=fillResourceTable}if($('#requestSearch')){$('#requestSearch').oninput=fillRequestTable;$('#requestStatus').onchange=fillRequestTable}if($('#marketSearch')){$('#marketSearch').oninput=fillMarket;$('#marketCategory').onchange=fillMarket;fillMarket()}}
function go(page){activePage=page;renderNav();renderPage();$('#sidebar').classList.remove('open')}
// ============================================================
// 7. PORTAL ACCESS AND SESSION DISPLAY
// ============================================================
function enter(portal,user){
 if(portal==='admin'){
  user={name:'Platform Administrator',email:'admin@careexchange.org'};
 }
 if(portal==='hospital'&&!user){
  user=db.hospitals.find(h=>h.status==='Verified')||seed.hospitals.find(h=>h.status==='Verified');
  if(user&&!db.hospitals.some(h=>h.id===user.id)) db.hospitals.unshift({...user});
 }
 if(!user){
  toast('No verified hospital demo account is available. Please register a hospital first.');
  return false;
 }
 if(!['admin','hospital'].includes(portal)){
  console.error('Unknown CareExchange portal:', portal);
  toast('Unknown portal selected.');
  return false;
 }

 currentPortal=portal;
 currentUser=user;
 activePage='overview';

 const authView=$('#authView');
 const landingInfo=$('#landingInfo');
 const appView=$('#appView');
 if(authView) authView.classList.add('hidden');
 if(landingInfo) landingInfo.classList.add('hidden');
 if(appView) appView.classList.remove('hidden');

 const displayName=portal==='admin'?'Platform Administrator':user.name;
 $('#userName').textContent=displayName;
 $('#userRole').textContent=portal==='admin'?'System administrator':'Hospital administrator';
 $('#userInitials').textContent=portal==='admin'?'AD':initials(displayName);
 $('#topInitials').textContent=portal==='admin'?'AD':initials(displayName);

 renderNav();
 renderPage();
 window.scrollTo({top:0,behavior:'smooth'});
 return true;
}
// ============================================================
// 8. MODALS AND FORM WORKFLOWS
// ============================================================
function openModal(type,prefill={}){let title='',fields='';if(type==='request'){title='Submit resource request';fields=`<div class="field full-field"><label>Resource required</label><input name="resource" required value="${esc(prefill.resource||'')}" placeholder="e.g. Patient monitor"></div><div class="field"><label>Quantity required</label><input name="quantity" type="number" min="1" required></div><div class="field"><label>Priority</label><select name="priority"><option>Normal</option><option>High</option><option>Urgent</option></select></div><div class="field full-field"><label>Reason / clinical need</label><textarea name="note" rows="3" placeholder="Briefly explain why this resource is required"></textarea></div>`}else if(type==='resource'){title='List surplus resource';fields=`<div class="field full-field"><label>Resource name</label><input name="name" required placeholder="e.g. Ventilator V-200"></div><div class="field"><label>Category</label><select name="category"><option>Life support</option><option>Monitoring</option><option>Furniture</option><option>Consumables</option></select></div><div class="field"><label>Quantity available</label><input name="quantity" type="number" min="1" required></div><div class="field"><label>Batch number</label><input name="batch" required placeholder="e.g. CE-2026-050"></div><div class="field"><label>Expiry date (if applicable)</label><input name="expiry" type="date"></div><div class="field full-field"><label>Storage requirements</label><select name="storage"><option>Standard</option><option>Temperature controlled</option><option>Cold-chain monitored</option></select></div>`}else if(type==='allocate'){title='Create resource allocation';fields=`<div class="field full-field"><label>Approved request</label><select name="request" required>${db.requests.filter(r=>r.status==='Approved').map(r=>`<option value="${r.id}">${r.id} · ${esc(r.resource)} · ${esc(r.hospital)} · ${r.quantity} units</option>`).join('')}</select></div><div class="field full-field"><label>Source hospital / resource batch</label><select name="resourceId" required>${db.resources.map(r=>`<option value="${r.id}">${esc(r.name)} · ${esc(r.hospital)} · ${r.available} available</option>`).join('')}</select></div><div class="field full-field"><label>Allocation quantity</label><input name="quantity" type="number" min="1" required></div><div class="notice warning full-field">The system must validate available stock and execute allocation, inventory deduction and request status update atomically on the backend.</div>`}
 $('#modalRoot').innerHTML=`<div class="modal-backdrop"><form class="modal" id="actionForm"><div class="modal-head"><div><h2>${title}</h2><p>${type==='allocate'?'Administrator-only allocation workflow.':type==='request'?'Your request will be reviewed by an administrator.':'List equipment your hospital can make available to the network.'}</p></div><button type="button" class="close" data-close>×</button></div><div class="form-grid">${fields}</div><div class="modal-actions"><button type="button" class="btn-small" data-close>Cancel</button><button class="btn primary" type="submit">${type==='allocate'?'Confirm allocation':type==='request'?'Submit request':'List resource'}</button></div></form></div>`;
 $('#modalRoot').querySelector('[data-close]').onclick=closeModal;$('#modalRoot').querySelector('.modal-backdrop').onclick=e=>{if(e.target.classList.contains('modal-backdrop'))closeModal()};$('#actionForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(type==='request'){const req={id:'REQ-'+String(85+db.requests.length).padStart(3,'0'),resource:f.get('resource'),quantity:Number(f.get('quantity')),priority:f.get('priority'),hospital:currentUser.name,status:'Pending',date:new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),note:f.get('note')};db.requests.unshift(req);db.audit.unshift({title:'Resource request submitted',detail:`${currentUser.name} requested ${req.quantity} ${req.resource}.`,time:'Just now'});save();closeModal();go('myrequests');toast('Request submitted. Await administrator review.')}else if(type==='resource'){const r={id:'RES-'+(100+db.resources.length+1),name:f.get('name'),category:f.get('category'),quantity:Number(f.get('quantity')),available:Number(f.get('quantity')),batch:f.get('batch'),expiry:f.get('expiry')||'—',storage:f.get('storage'),hospital:currentUser.name};db.resources.unshift(r);db.audit.unshift({title:'Surplus resource listed',detail:`${currentUser.name} listed ${r.quantity} units of ${r.name}.`,time:'Just now'});save();closeModal();go('myresources');toast('Resource listed in the exchange network.')}else if(type==='allocate'){const req=db.requests.find(r=>r.id===f.get('request')),res=db.resources.find(r=>r.id===f.get('resourceId')),qty=Number(f.get('quantity'));if(!req||!res){toast('Select an approved request and a resource batch.');return}if(req.status!=='Approved'){toast('Only approved requests can be allocated.');return}if(res.hospital===req.hospital){toast('Source and receiving hospital must be different.');return}if(qty<1||qty>req.quantity||qty>res.available){toast('Allocation quantity exceeds request or available stock.');return}res.available-=qty;req.status='Allocated';db.allocations.unshift({id:'ALC-'+String(33+db.allocations.length).padStart(3,'0'),request:req.id,resource:res.name,from:res.hospital,to:req.hospital,quantity:qty,status:'In transit',date:new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})});db.audit.unshift({title:'Resource allocation recorded',detail:`${qty} units of ${res.name} allocated from ${res.hospital} to ${req.hospital}.`,time:'Just now'});save();closeModal();go('allocations');toast('Demo allocation recorded. Backend transaction still required.')}}}
function closeModal(){$('#modalRoot').innerHTML=''}
// ============================================================
// 9. AUTHENTICATION AND REGISTRATION EVENTS
// ============================================================
$('#showRegister').onclick=()=>{$('#loginCard').classList.add('hidden');$('#registerCard').classList.remove('hidden');$('#registerCard').classList.remove('is-visible');requestAnimationFrame(()=>$('#registerCard').classList.add('is-visible'));};
$('#backLogin').onclick=()=>{$('#registerCard').classList.add('hidden');$('#loginCard').classList.remove('hidden');$('#loginCard').classList.remove('is-visible');requestAnimationFrame(()=>$('#loginCard').classList.add('is-visible'));};
$('#registerForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(f.get('password')!==f.get('confirm')){toast('Passwords do not match.');return}if(db.hospitals.some(h=>h.email.toLowerCase()===f.get('email').toLowerCase())){toast('An account with this email already exists.');return}const h={id:'HSP-'+String(5+db.hospitals.length).padStart(3,'0'),name:f.get('hospital'),email:f.get('email'),type:f.get('type'),license:f.get('license'),phone:f.get('phone'),address:f.get('address'),status:'Pending'};db.hospitals.push(h);db.audit.unshift({title:'Hospital registration submitted',detail:`${h.name} submitted a new hospital account for verification.`,time:'Just now'});save();e.currentTarget.reset();$('#registerCard').classList.add('hidden');$('#loginCard').classList.remove('hidden');toast('Registration submitted. Sign in after administrator verification.')}
$('#loginForm').onsubmit=e=>{e.preventDefault();const email=new FormData(e.currentTarget).get('email');const h=db.hospitals.find(x=>x.email.toLowerCase()===email.toLowerCase());if(h){if(h.status!=='Verified'){toast('Hospital account is pending administrator verification.');return}enter('hospital',h)}else if(email.toLowerCase()==='admin@careexchange.org'){enter('admin',{name:'Platform Administrator',email})}else{toast('Demo: use a registered verified hospital email or admin@careexchange.org.')}};
// ============================================================
// 10. DEMO PORTAL BUTTONS
// ============================================================
// Demo portal access: bind directly to the two visible buttons.
// This avoids relying on delegated click handling for the login/demo controls.
function openDemoPortal(portal) {
  try {
    if (portal === 'admin') {
      enter('admin', {
        name: 'Platform Administrator',
        email: 'admin@careexchange.org'
      });
      return;
    }

    if (portal === 'hospital') {
      let hospital = db.hospitals.find(item => item.status === 'Verified');

      // Restore the first verified sample hospital if old local demo data
      // no longer contains a verified account.
      if (!hospital) {
        hospital = seed.hospitals.find(item => item.status === 'Verified');
        if (hospital) {
          db.hospitals.unshift({ ...hospital });
          save();
          hospital = db.hospitals[0];
        }
      }

      enter('hospital', hospital);
    }
  } catch (error) {
    console.error('CareExchange demo portal could not be opened:', error);
    toast('Unable to open the demo portal. Refresh the page and try again.');
  }
}

const adminDemoButton = document.getElementById('adminDemoBtn');
const hospitalDemoButton = document.getElementById('hospitalDemoBtn');

if (adminDemoButton) {
  adminDemoButton.addEventListener('click', event => {
    event.preventDefault();
    openDemoPortal('admin');
  });
}

if (hospitalDemoButton) {
  hospitalDemoButton.addEventListener('click', event => {
    event.preventDefault();
    openDemoPortal('hospital');
  });
}

// ============================================================
// 11. GLOBAL UI EVENTS AND ACTION DELEGATION
// ============================================================
$('#logoutBtn').onclick=()=>{
 $('#appView').classList.add('hidden');
 $('#authView').classList.remove('hidden');
 const landingInfo=$('#landingInfo');
 if(landingInfo) landingInfo.classList.remove('hidden');
 currentUser=null;
 $('#authView').scrollIntoView({behavior:'smooth',block:'start'});
};
$('#menuToggle').onclick=()=>$('#sidebar').classList.toggle('open');$('#supportBtn').onclick=()=>toast('Support contact can be connected to a support workflow.');$('#alertsBtn').onclick=()=>toast('Check pending requests and hospital verification queue.');
document.addEventListener('click',e=>{const p=e.target.closest('[data-page]');if(p)go(p.dataset.page);const g=e.target.closest('[data-goto]');if(g)go(g.dataset.goto);const m=e.target.closest('[data-modal]');if(m)openModal(m.dataset.modal);const v=e.target.closest('[data-verify]');if(v){const h=db.hospitals.find(x=>x.id===v.dataset.verify);h.status='Verified';db.audit.unshift({title:'Hospital account verified',detail:`${h.name} was verified by the administrator.`,time:'Just now'});save();renderPage();toast('Hospital verified.')}const rj=e.target.closest('[data-reject-hospital]');if(rj){const h=db.hospitals.find(x=>x.id===rj.dataset.rejectHospital);h.status='Rejected';save();renderPage();toast('Hospital registration rejected.')}const rv=e.target.closest('[data-review]');if(rv){const r=db.requests.find(x=>x.id===rv.dataset.review);showReview(r)}const al=e.target.closest('[data-allocate]');if(al){const r=db.requests.find(x=>x.id===al.dataset.allocate);openModal('allocate');setTimeout(()=>{const s=$('#actionForm select[name=request]');if(s)s.value=r.id},0)}const rr=e.target.closest('[data-request-resource]');if(rr){const res=db.resources.find(x=>x.id===rr.dataset.requestResource);openModal('request',{resource:res.name})}});
// ============================================================
// 12. ADMIN REQUEST REVIEW
// ============================================================
function showReview(r){$('#modalRoot').innerHTML=`<div class="modal-backdrop"><div class="modal"><div class="modal-head"><div><h2>Review ${r.id}</h2><p>Review the hospital's need before approving.</p></div><button class="close" data-close>×</button></div><div class="notice"><b>${esc(r.resource)}</b><br>${esc(r.hospital)} needs ${r.quantity} units · Priority: ${esc(r.priority)}<br>${esc(r.note||'No additional notes provided.')}</div><p style="font-size:10px;color:#71858e">Approval does not allocate stock. After approval, an administrator must separately complete the allocation process.</p><div class="modal-actions"><button class="btn-small" data-decision="Rejected">Reject request</button><button class="btn primary" data-decision="Approved">Approve request</button></div></div></div>`;$('#modalRoot').querySelector('[data-close]').onclick=closeModal;$$('[data-decision]').forEach(b=>b.onclick=()=>{r.status=b.dataset.decision;db.audit.unshift({title:`Resource request ${r.status.toLowerCase()}`,detail:`${r.id} for ${r.quantity} ${r.resource} at ${r.hospital}.`,time:'Just now'});save();closeModal();renderPage();toast(`Request ${r.status.toLowerCase()}.`)})}

// ============================================================
// 13. LANDING-PAGE INTERACTIONS
// ============================================================
// Landing-page interactions: scroll reveals and subtle pointer-based 3D depth.
(
function initLandingExperience(){
  const authView=document.getElementById('authView');
  if(!authView)return;
  const revealItems=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver((entries)=>{
      entries.forEach((entry)=>{
        if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
      });
    },{threshold:0.14,rootMargin:'0px 0px -35px 0px'});
    revealItems.forEach((item,index)=>{item.style.transitionDelay=`${Math.min(index%4,3)*85}ms`;observer.observe(item);});
  }else{revealItems.forEach(item=>item.classList.add('is-visible'));}

  const tiltCards=[...document.querySelectorAll('.auth-card,.feature-card')];
  const finePointer=window.matchMedia('(pointer:fine)').matches;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(finePointer&&!reduceMotion){
    tiltCards.forEach(card=>{
      card.addEventListener('pointermove',event=>{
        if(card.classList.contains('hidden'))return;
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width;
        const y=(event.clientY-rect.top)/rect.height;
        const rotateY=(x-.5)*(card.classList.contains('auth-card')?5:7);
        const rotateX=(.5-y)*(card.classList.contains('auth-card')?4:5);
        card.style.transform=`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave',()=>{card.style.transform='';});
    });
  }
  document.querySelectorAll('a[href^="#"]').forEach(link=>{
    link.addEventListener('click',event=>{
      const target=document.querySelector(link.getAttribute('href'));
      if(target){event.preventDefault();target.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'start'});}
    });
  });
})();
