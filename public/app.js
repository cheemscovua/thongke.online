'use strict';
(()=>{
/* ============================================================
   Tiện ích chung
   ============================================================ */
const $=id=>document.getElementById(id);
const csrf=document.querySelector('meta[name="csrf-token"]')?.content||'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=x=>x==null?'—':new Intl.NumberFormat('vi-VN').format(x);
const money=x=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(Number(x)||0);
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/gi,'d').toLowerCase();
const roleName={owner:'Chủ hệ thống',manager:'Quản lý',employee:'Nhân viên',collaborator:'Cộng tác viên'};
const statusName={open:'Chưa làm',progress:'Đang thực hiện',completed:'Hoàn thành',cancelled:'Đã hủy',overdue:'Quá hạn',active:'Đang chạy',paused:'Tạm dừng',draft:'Bản nháp',submitted:'Chờ duyệt',rework:'Cần sửa',approved:'Đã duyệt',rejected:'Từ chối'};
const priorityName={high:'Ưu tiên cao',normal:'Bình thường',low:'Ưu tiên thấp'};
const kpiMetricName={approved_reports:'Báo cáo được duyệt',approved_units:'Sản phẩm được duyệt',source_events:'Sự kiện webhook đã xác minh'};
const weekdayName={0:'Chủ nhật',1:'Thứ 2',2:'Thứ 3',3:'Thứ 4',4:'Thứ 5',5:'Thứ 6',6:'Thứ 7'};
const cadenceName={daily:'Mỗi ngày',weekdays:'Thứ 2–6',weekly:'Mỗi tuần'};
const auditActionName={create:'Tạo mới',update:'Cập nhật',review:'Duyệt / trả lại',submit:'Gửi báo cáo',delete:'Xóa',login:'Đăng nhập',logout:'Đăng xuất',password:'Đổi mật khẩu',generate:'Tạo việc định kỳ',sync:'Đồng bộ',proof:'Thêm bằng chứng',approve:'Duyệt',reject:'Từ chối',rework:'Yêu cầu sửa'};
const entityName={users:'Nhân viên',tasks:'Nhiệm vụ',reports:'Báo cáo',sites:'Website',proofs:'Bằng chứng',recurrences:'Việc định kỳ',integrations:'Webhook',kpis:'KPI',metrics:'Số liệu',campaigns:'Chiến dịch',session:'Phiên đăng nhập'};
const REPORT_KINDS=['Đăng bài viết','Đăng video','Đăng tin tuyển sinh','Cập nhật website','Thiết kế hình ảnh','Chăm sóc cộng đồng','Tối ưu SEO','Biên tập','Công việc khác'];

/* ---------- Ngày tháng (múi giờ Việt Nam) ---------- */
const TZ='Asia/Ho_Chi_Minh';
const isoDay=d=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const todayVN=()=>isoDay(new Date());
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return isoDay(d);};
const dayNum=s=>{const [y,m,d]=String(s).slice(0,10).split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5);};
const addDays=(s,n)=>new Date((dayNum(s)+n)*864e5).toISOString().slice(0,10);
const isIso=s=>/^\d{4}-\d{2}-\d{2}/.test(String(s||''));
function fdate(s){if(!isIso(s))return s?String(s):'—';const [y,m,d]=String(s).slice(0,10).split('-');return `${d}/${m}/${y}`;}
function fshort(s){if(!isIso(s))return '';const [,m,d]=String(s).slice(0,10).split('-');return `${d}/${m}`;}
function fdatetime(s){if(!s)return '—';const d=new Date(s);if(isNaN(d))return String(s);return new Intl.DateTimeFormat('vi-VN',{timeZone:TZ,day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d);}
const isDoneTask=t=>t.status==='completed'||t.status==='cancelled';
const isOverdue=t=>!isDoneTask(t)&&t.due_date<todayVN();
const taskStatus=t=>isOverdue(t)?'overdue':t.status;
function dueHTML(t){
 if(!isIso(t.due_date))return esc(t.due_date||'—');
 if(isDoneTask(t))return `<span class="due">${esc(fdate(t.due_date))}</span>`;
 const diff=dayNum(t.due_date)-dayNum(todayVN()),d=esc(fshort(t.due_date));
 if(diff<0)return `<span class="due late">${d} · quá hạn ${-diff} ngày</span>`;
 if(diff===0)return `<span class="due soon">${d} · hôm nay</span>`;
 if(diff<=2)return `<span class="due soon">${d} · còn ${diff} ngày</span>`;
 return `<span class="due">${d} · còn ${diff} ngày</span>`;
}

/* ---------- Biểu tượng SVG (nét 2px, theo màu chữ) ---------- */
const ICONS={
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 tasks:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
 reports:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
 analytics:'<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
 recurring:'<path d="M21 12a9 9 0 0 0-15.7-6L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.7 6L21 16"/><path d="M16 16h5v5"/>',
 webhooks:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
 kpis:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 digest:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15v5M16.5 17.5h5"/>',
 metrics:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
 campaigns:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
 manage:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
 audit:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
 account:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeOff:'<path d="M9.9 4.2A10.4 10.4 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.2M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
 copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
 download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
 send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
 refresh:'<path d="M21 12a9 9 0 0 1-15.7 6L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.7-6L21 8"/><path d="M21 3v5h-5"/>'
};
const ic=(name,cls='')=>`<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;

/* ============================================================
   Trạng thái ứng dụng & điều hướng
   ============================================================ */
const GROUPS=[['work','Công việc'],['analysis','Phân tích'],['integration','Tích hợp'],['system','Hệ thống']];
const TABS=[
 {id:'dashboard',icon:'dashboard',label:'Tổng quan',ver:1,group:'work'},
 {id:'tasks',icon:'tasks',label:'Nhiệm vụ',ver:1,group:'work'},
 {id:'reports',icon:'reports',label:'Báo cáo cuối ngày',ver:1,group:'work'},
 {id:'recurring',icon:'recurring',label:'Việc định kỳ',ver:4,group:'work',mgr:true},
 {id:'analytics',icon:'analytics',label:'Thống kê',ver:3,group:'analysis'},
 {id:'kpis',icon:'kpis',label:'KPI',ver:6,group:'analysis',mgr:true},
 {id:'metrics',icon:'metrics',label:'Số liệu nền tảng',ver:8,group:'analysis',mgr:true},
 {id:'campaigns',icon:'campaigns',label:'Chiến dịch',ver:9,group:'analysis',mgr:true},
 {id:'digest',icon:'digest',label:'Trợ lý báo cáo',ver:7,group:'analysis'},
 {id:'webhooks',icon:'webhooks',label:'Đồng bộ website',ver:5,group:'integration',mgr:true},
 {id:'manage',icon:'manage',label:'Nhân viên & website',ver:1,group:'system',mgr:true},
 {id:'audit',icon:'audit',label:'Nhật ký hệ thống',ver:10,group:'system',mgr:true},
 {id:'account',icon:'account',label:'Tài khoản của tôi',ver:1,group:'system'}
];
const S={data:null,tab:'dashboard',from:daysAgo(6),to:todayVN(),range:null,prevRange:null,adminResult:null,digestResult:null,digestDate:null,audit:null,
 f:{tasks:{status:'active',user:'',site:'',q:'',limit:20},reports:{status:'all',user:'',site:'',q:'',limit:15,init:false}}};
const isMgr=()=>['owner','manager'].includes(S.data?.user?.role);
const visibleTabs=()=>TABS.filter(t=>(S.data?.version||1)>=t.ver&&(!t.mgr||isMgr()));
const tabDef=id=>TABS.find(t=>t.id===id)||TABS[0];
const tabFromHash=()=>{const h=decodeURIComponent(location.hash.slice(1));return TABS.some(t=>t.id===h)?h:'dashboard';};

/* ---------- Gọi API ---------- */
async function reqApi(url,opt={}){
 const opts={credentials:'same-origin',...opt,headers:{'Accept':'application/json',...(opt.method&&opt.method!=='GET'?{'content-type':'application/json','x-csrf-token':csrf}:{}),...(opt.headers||{})}};
 let r;try{r=await fetch(url,opts);}catch{throw Error(navigator.onLine===false?'Mất kết nối mạng. Kiểm tra mạng rồi thử lại.':'Không kết nối được máy chủ. Vui lòng thử lại.');}
 if(r.status===401&&url!=='/api/login'&&document.getElementById('shell')){location.href='/login';throw Error('Phiên đăng nhập đã hết hạn. Đang chuyển tới trang đăng nhập…');}
 const ct=r.headers.get('content-type')||'';const data=ct.includes('json')?await r.json():await r.text();
 if(!r.ok)throw Error(data.error||`HTTP ${r.status}`);return data;
}
const sendJson=(path,data,method='POST')=>reqApi(path,{method,body:JSON.stringify(data)});
const fromForm=form=>Object.fromEntries(new FormData(form).entries());

/* ---------- Thông báo nhanh ---------- */
function toast(msg,bad=false){const e=$('toast');if(!e)return;e.innerHTML=ic(bad?'alert':'check')+`<span>${esc(msg)}</span>`;e.classList.toggle('bad',bad);e.setAttribute('role',bad?'alert':'status');
 if(e.showPopover){try{if(e.matches(':popover-open'))e.hidePopover();e.showPopover();}catch{}}
 requestAnimationFrame(()=>e.classList.add('visible'));clearTimeout(toast.timer);clearTimeout(toast.hideTimer);
 toast.timer=setTimeout(()=>{e.classList.remove('visible');toast.hideTimer=setTimeout(()=>{try{e.hidePopover?.();}catch{}},300);},bad?6500:4000);}

/* ---------- Nút "đang xử lý" chống bấm hai lần ---------- */
async function busy(btn,fn,label){
 if(btn?.disabled)return;let old;
 if(btn){old=btn.innerHTML;btn.disabled=true;btn.classList.add('is-busy');btn.innerHTML=`<span class="spinner" aria-hidden="true"></span>${esc(btn.dataset.busy||label||'Đang xử lý…')}`;}
 try{return await fn();}
 finally{if(btn&&btn.isConnected){btn.disabled=false;btn.classList.remove('is-busy');btn.innerHTML=old;}}
}

/* ---------- Gán kích thước động (CSP chặn style="" inline) ---------- */
function applyDims(root=document){
 root.querySelectorAll('[data-w]').forEach(el=>{el.style.width=Math.max(0,Math.min(100,Number(el.dataset.w)||0))+'%';});
 root.querySelectorAll('[data-h]').forEach(el=>{el.style.height=Math.max(0,Math.min(100,Number(el.dataset.h)||0))+'%';});
}

/* ============================================================
   Hộp thoại (thay cho prompt / confirm / alert)
   ============================================================ */
function dialogEl(){
 let d=$('modal');if(d)return d;
 d=document.createElement('dialog');d.id='modal';d.setAttribute('aria-labelledby','modal-title');document.body.append(d);
 /* Kết quả được trả ngay khi đóng (đồng bộ), mỗi lần mở là một phiên riêng: không phụ thuộc thứ tự sự kiện "close" */
 d.addEventListener('click',e=>{const r=d.getBoundingClientRect();const outside=e.target===d&&e.clientX&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);if(outside||e.target.closest('[data-close]'))finishModal('cancel');});
 d.addEventListener('cancel',e=>{e.preventDefault();finishModal('cancel');});
 d.addEventListener('close',()=>{if(d._session)finishModal('cancel');document.body.classList.remove('modal-open');});
 return d;
}
/* Mở hộp thoại. ask=true: trả về dữ liệu form khi bấm xác nhận, null khi hủy.
   formKey: form gửi thẳng lên API qua formHandler. */
function finishModal(rv,value=null){
 const d=$('modal');if(!d)return;const s=d._session;d._session=null;
 if(d.open)d.close(rv);document.body.classList.remove('modal-open');
 if(s)s.resolve(rv==='ok'?(value||{}):null);
}
function modal({title,body,submit='Lưu',cancel='Hủy',tone='primary',size='',formKey='',ask=true,cols=1,noSubmit=false}){
 return new Promise(resolve=>{
  const d=dialogEl();if(d._session){const old=d._session;d._session=null;old.resolve(null);}
  d.className=size;
  d.innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Đóng">${ic('close')}</button></div>
  <form class="modal-form" ${formKey?`data-form="${esc(formKey)}"`:''} ${ask&&!formKey?'data-ask':''}>
   <div class="modal-body form ${cols===2?'cols2':''}">${body}</div>
   <div class="modal-foot">${cancel?`<button type="button" class="outline" data-close>${esc(cancel)}</button>`:''}${noSubmit?'':`<button type="submit" class="${tone}">${esc(submit)}</button>`}</div>
  </form>`;
  d._session={resolve};applyDims(d);
  document.body.classList.add('modal-open');if(!d.open)d.showModal();
  const first=d.querySelector('.modal-body input:not([type=hidden]):not([readonly]),.modal-body select,.modal-body textarea');(first||d.querySelector('.modal-foot button:last-child'))?.focus();
 });
}
const closeModal=()=>finishModal('done');
async function confirmBox(message,{title='Xác nhận',ok='Đồng ý',tone='primary'}={}){
 return !!(await modal({title,body:`<p class="modal-text">${esc(message)}</p>`,submit:ok,tone}));
}

/* ============================================================
   Mảnh giao diện dùng lại
   ============================================================ */
function options(rows,selected='',emptyLabel='— Chọn —'){return (emptyLabel==null?'':`<option value="">${esc(emptyLabel)}</option>`)+rows.map(r=>`<option value="${esc(r.id)}" ${String(r.id)===String(selected)?'selected':''}>${esc(r.name||r.title||r.domain)}</option>`).join('');}
const userOpts=(selected='',label='Chọn nhân viên')=>options(S.data.users.filter(u=>u.active),selected,label);
const siteOpts=(selected='',label='Chọn website')=>options(S.data.sites.filter(s=>s.active),selected,label);
const sel=(label,name,html,required=true,cls='')=>`<label class="${cls}">${esc(label)}<select name="${esc(name)}" ${required?'required':''}>${html}</select></label>`;
const dateInput=(name,val=todayVN(),req=true)=>`<input type="date" name="${name}" value="${esc(val)}" ${req?'required':''}>`;
const numberInput=(name,val=1,min=0,max=100000)=>`<input type="number" name="${name}" value="${esc(val)}" min="${min}" max="${max}" step="1" inputmode="numeric" required>`;
const tag=s=>`<span class="tag ${esc(s)}">${esc(statusName[s]||s)}</span>`;
const empty=(msg='Chưa có dữ liệu.',sub='')=>`<div class="empty"><p>${esc(msg)}</p>${sub?`<p class="mini">${esc(sub)}</p>`:''}</div>`;
const btn=(label,action,id='',cls='outline',icon='',extra='')=>`<button type="button" class="${cls}" data-action="${esc(action)}" data-id="${esc(id)}" ${extra}>${icon?ic(icon):''}${esc(label)}</button>`;
const actions=items=>`<div class="actions">${items.join('')}</div>`;
const header=(name,extra='')=>`<div class="section-title"><h2>${esc(name)}</h2>${extra?`<div class="section-extra">${extra}</div>`:''}</div>`;
const card=(content,cls='')=>`<section class="card ${cls}">${content}</section>`;
const notice=(text,kind='info')=>`<p class="notice ${kind}">${esc(text)}</p>`;
const bar=(pct,cls='')=>`<div class="bar ${cls}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><span data-w="${pct}"></span></div>`;
/* Bảng có nhãn từng ô để chuyển thành thẻ trên điện thoại */
function tbl(heads,rows){
 if(!rows.length)return '';
 return `<div class="table-wrap"><table class="rtable"><thead><tr>${heads.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td data-label="${esc(heads[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function metricTile(icon,label,value,hint='',delta='',tone=''){
 return `<div class="card metric ${tone}"><div class="metric-top"><p class="metric-label">${esc(label)}</p><span class="metric-icon">${ic(icon)}</span></div><strong class="metric-value">${value}</strong>${delta}${hint?`<p class="hint">${hint}</p>`:''}</div>`;
}
function deltaHTML(cur,prev){
 if(prev==null||cur==null)return '';
 cur=Number(cur)||0;prev=Number(prev)||0;
 if(prev===0&&cur===0)return `<p class="delta flat">— không đổi so với kỳ trước</p>`;
 if(prev===0)return `<p class="delta up">▲ mới phát sinh so với kỳ trước (0)</p>`;
 const pct=Math.round((cur-prev)/prev*100);
 if(pct===0)return `<p class="delta flat">— không đổi so với kỳ trước</p>`;
 return `<p class="delta ${pct>0?'up':'down'}">${pct>0?'▲':'▼'} ${Math.abs(pct)}% so với kỳ trước (${fmt(prev)})</p>`;
}

/* ============================================================
   Biểu đồ (HTML + CSS, một chuỗi, có tooltip và bảng dữ liệu)
   ============================================================ */
function niceMax(v){if(!(v>0))return 4;const p=10**Math.floor(Math.log10(v)),n=v/p;const m=n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10;return Math.max(4,m*p);}
/* Biểu đồ cột theo ngày */
function columnChart(points,{unit='sản phẩm',caption=''}={}){
 if(!points.length)return empty('Chưa có dữ liệu trong khoảng này.');
 const total=points.reduce((s,p)=>s+p.value,0);
 if(!total)return empty('Chưa có sản phẩm nào được duyệt trong khoảng này.','Biểu đồ chỉ tính báo cáo đã duyệt, theo ngày thực hiện.');
 const max=niceMax(Math.max(...points.map(p=>p.value)));
 const step=points.length>21?Math.ceil(points.length/10):points.length>10?2:1;
 const ticks=[max,max/2,0];
 return `<figure class="chart">
  ${caption?`<figcaption class="mini">${esc(caption)}</figcaption>`:''}
  <div class="col-chart">
   <div class="col-axis" aria-hidden="true">${ticks.map(t=>`<span>${fmt(Math.round(t*10)/10)}</span>`).join('')}</div>
   <div class="col-plot">
    <div class="col-grid" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="col-bars">${points.map((p,i)=>`<div class="col" data-tip="${esc(p.tip||`${fdate(p.key)}: ${fmt(p.value)} ${unit}`)}" tabindex="0" role="img" aria-label="${esc(`${fdate(p.key)}: ${p.value} ${unit}`)}"><span class="col-bar ${p.value?'':'zero'}" data-h="${p.value/max*100}"></span><span class="col-x">${(points.length-1-i)%step===0?esc(p.label):''}</span></div>`).join('')}</div>
   </div>
  </div>
  <details class="table-view"><summary>Xem dạng bảng</summary>${tbl(['Ngày',`Số ${unit}`],points.map(p=>[esc(fdate(p.key)),fmt(p.value)]))}</details>
 </figure>`;
}
/* Thanh ngang xếp hạng */
function hbarList(rows,{unit='sản phẩm',emptyMsg='Chưa có dữ liệu.'}={}){
 if(!rows.length)return empty(emptyMsg);
 const max=Math.max(1,...rows.map(r=>r.value));
 return `<div class="hbars">${rows.map(r=>`<div class="hbar" data-tip="${esc(`${r.name}: ${fmt(r.value)} ${unit}${r.sub?` · ${r.sub}`:''}`)}" tabindex="0"><div class="hbar-head"><strong>${esc(r.name)}</strong><span>${fmt(r.value)} ${esc(unit)}</span></div><div class="hbar-track"><span data-w="${r.value/max*100}"></span></div>${r.sub?`<p class="mini">${esc(r.sub)}</p>`:''}</div>`).join('')}</div>`;
}
/* Sản phẩm đã duyệt theo ngày, tính từ danh sách báo cáo */
function dailyApproved(from,to,userId=null){
 const map={};
 for(const r of S.data.reports){if(r.status!=='approved'||!isIso(r.work_date))continue;if(userId!=null&&r.user_id!==userId)continue;const d=r.work_date.slice(0,10);if(d<from||d>to)continue;map[d]=(map[d]||0)+(Number(r.quantity)||0);}
 const out=[];const n=Math.min(120,dayNum(to)-dayNum(from));
 for(let i=0;i<=n;i++){const key=addDays(from,i);out.push({key,label:fshort(key),value:map[key]||0});}
 return out;
}

/* ============================================================
   Form tạo mới (mở trong hộp thoại)
   ============================================================ */
const FORMS={
 task:{title:'Giao nhiệm vụ mới',submit:'Giao việc',cols:2,html:()=>`<label class="wide">Tên nhiệm vụ<input name="title" required maxlength="200" placeholder="Ví dụ: Đăng 3 bài tuyển sinh lớp Tính Toán"></label>
  ${sel('Nhân viên','assignee_id',userOpts())}${sel('Website / kênh','site_id',siteOpts())}
  <label>Hạn hoàn thành${dateInput('due_date')}</label><label>Số lượng mục tiêu${numberInput('target_count',1,1)}</label>
  <label>Độ ưu tiên<select name="priority"><option value="normal">Bình thường</option><option value="high">Cao</option><option value="low">Thấp</option></select></label>
  ${S.data.version>=9?sel('Chiến dịch (nếu có)','campaign_id',options(S.data.campaigns||[],'','Không thuộc chiến dịch'),false):''}
  <label class="wide">Mô tả, yêu cầu nghiệm thu<textarea name="description" maxlength="2500" placeholder="Cần có link bài viết thật..."></textarea></label>`},
 report:{title:'Báo cáo sản phẩm đã làm',submit:'Lưu báo cáo nháp',cols:2,html:(o={})=>{const tasks=S.data.tasks.filter(t=>!isDoneTask(t)&&t.assignee_id===S.data.user.id);const t=tasks.find(x=>String(x.id)===String(o.task));
  return `<label class="wide">Nhiệm vụ liên quan (có thể để trống)<select name="task_id">${options(tasks,t?.id||'','Không gắn nhiệm vụ')}</select></label>
  ${sel('Website / kênh','site_id',siteOpts(t?.site_id||''))}<label>Ngày thực hiện${dateInput('work_date')}</label>
  <label>Loại công việc<select name="kind">${REPORT_KINDS.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Số sản phẩm${numberInput('quantity',1,0)}</label>
  <label class="wide">Mô tả kết quả<textarea name="note" maxlength="4000" placeholder="Hôm nay đã làm những gì? Những vướng mắc còn tồn?"></textarea></label>
  <p class="help wide">${S.data.version>=2?'Sau khi lưu, thêm liên kết hoặc ảnh/PDF làm bằng chứng, rồi bấm “Gửi báo cáo”.':'Sau khi lưu, bấm “Gửi báo cáo” để quản lý xem.'}</p>`;}},
 recurring:{title:'Giao việc tự động theo lịch',submit:'Tạo lịch lặp lại',cols:2,html:()=>`<label class="wide">Tên công việc<input name="title" required maxlength="200"></label>
  ${sel('Nhân viên','assignee_id',userOpts())}${sel('Website','site_id',siteOpts())}
  <label>Chu kỳ<select name="cadence"><option value="daily">Mỗi ngày</option><option value="weekdays">Thứ 2–6</option><option value="weekly">Mỗi tuần</option></select></label>
  <label>Ngày trong tuần (khi chọn hằng tuần)<select name="weekday">${[[-1,'Không áp dụng'],[1,'Thứ 2'],[2,'Thứ 3'],[3,'Thứ 4'],[4,'Thứ 5'],[5,'Thứ 6'],[6,'Thứ 7'],[0,'Chủ nhật']].map(([n,s])=>`<option value="${n}">${s}</option>`).join('')}</select></label>
  <label>Sản lượng kỳ vọng${numberInput('target_count',1,1)}</label><label class="wide">Ghi chú<textarea name="description" maxlength="2000"></textarea></label>`},
 kpi:{title:'Thiết lập mục tiêu KPI',submit:'Tạo KPI',cols:2,html:()=>`<label class="wide">Tên mục tiêu<input name="title" required maxlength="180" placeholder="Đăng 20 nội dung được duyệt trong tuần"></label>
  <label>Chỉ số<select name="metric">${Object.entries(kpiMetricName).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>Chỉ tiêu${numberInput('target_value',20,1)}</label>
  ${sel('Website (có thể để trống)','site_id',siteOpts('','Tất cả website'),false)}${sel('Nhân viên (có thể để trống)','user_id',userOpts('','Tất cả nhân viên'),false)}
  <label>Từ ngày${dateInput('start_date',daysAgo(6))}</label><label>Đến ngày${dateInput('end_date')}</label>`},
 campaign:{title:'Tạo chiến dịch marketing',submit:'Tạo chiến dịch',cols:2,html:()=>`<label class="wide">Tên chiến dịch<input name="name" required maxlength="200" placeholder="Tuyển sinh cờ vua tháng 12"></label>
  <label>Ngày bắt đầu${dateInput('start_date')}</label><label>Ngày kết thúc${dateInput('end_date',daysAgo(-30))}</label>
  <label>Ngân sách (VNĐ)<input name="budget" type="number" min="0" step="1000" value="0" inputmode="numeric"></label><label>Chi phí thực tế (VNĐ)<input name="actual_cost" type="number" min="0" step="1000" value="0" inputmode="numeric"></label>
  <label>Khách quan tâm<input name="leads" type="number" min="0" value="0" inputmode="numeric"></label><label class="wide">Ghi chú<textarea name="description" maxlength="1500"></textarea></label>`},
 user:{title:'Tạo tài khoản nhân viên',submit:'Thêm nhân viên',html:()=>`<label>Họ và tên<input name="name" required maxlength="100" autocomplete="off"></label><label>Email<input type="email" name="email" required autocomplete="off"></label>
  <label>Mật khẩu ban đầu (tối thiểu 12 ký tự)<input type="password" name="password" minlength="12" autocomplete="new-password" required></label>
  <label>Vai trò<select name="role"><option value="employee">Nhân viên</option><option value="collaborator">Cộng tác viên</option>${S.data.user.role==='owner'?'<option value="manager">Quản lý</option>':''}</select></label>`},
 site:{title:'Thêm website / kênh',submit:'Thêm website',html:()=>`<label>Tên hiển thị<input name="name" required maxlength="120" placeholder="Website tin tức"></label><label>Tên miền<input name="domain" required placeholder="vidu.online"></label>
  <label>Loại<select name="platform"><option value="website">Website</option><option value="social">Mạng xã hội</option></select></label>`},
 webhook:{title:'Tạo kết nối webhook',submit:'Tạo khóa webhook',html:()=>`${sel('Website kết nối','site_id',siteOpts())}<label>Tên kết nối<input name="label" required placeholder="Ví dụ: CMS thongtincovua.online"></label><p class="help">Khóa bí mật chỉ hiện một lần sau khi tạo.</p>`},
 metric:{title:'Nhập số liệu thủ công',submit:'Lưu số liệu',cols:2,html:()=>`${sel('Website / kênh','site_id',siteOpts())}<label>Ngày đo${dateInput('day')}</label><label>Chỉ số<input name="metric" required placeholder="page_views, leads, subscribers..."></label><label>Giá trị<input name="value" type="number" step="any" min="0" required></label><p class="help wide">Số liệu nhập tay luôn được gắn nguồn “manual”.</p>`}
};
const API={user:'/api/users',site:'/api/sites',task:'/api/tasks',report:'/api/reports',recurring:'/api/recurrences',webhook:'/api/integrations',kpi:'/api/kpis',metric:'/api/metrics',campaign:'/api/campaigns'};
const SAVED={user:'Đã thêm nhân viên.',site:'Đã thêm website.',task:'Đã giao nhiệm vụ.',report:'Đã lưu báo cáo nháp. Thêm bằng chứng rồi bấm “Gửi báo cáo”.',recurring:'Đã tạo lịch lặp lại.',kpi:'Đã tạo KPI.',metric:'Đã lưu số liệu.',campaign:'Đã tạo chiến dịch.'};
function openForm(key,o={}){const f=FORMS[key];if(!f)return;modal({title:f.title,body:f.html(o),submit:f.submit,formKey:key,ask:false,cols:f.cols||1,size:'drawer'});}
/* Nút hành động chính của từng trang, hiển thị trên thanh trên cùng */
function pageActions(){
 const v=S.data.version,m=isMgr(),out=[];const add=(label,key,icon='plus',cls='primary')=>out.push(`<button type="button" class="${cls}" data-action="open-form" data-id="${key}">${ic(icon)}<span>${esc(label)}</span></button>`);
 switch(S.tab){
  case 'dashboard':add('Báo cáo hôm nay','report','reports',m?'outline':'primary');if(m)add('Giao việc','task');break;
  case 'tasks':if(m)add('Giao việc','task');break;
  case 'reports':add('Báo cáo mới','report');break;
  case 'recurring':add('Lịch lặp lại','recurring');break;
  case 'kpis':add('KPI mới','kpi');break;
  case 'campaigns':if(m)add('Chiến dịch','campaign');break;
  case 'metrics':add('Nhập số liệu','metric');break;
  case 'webhooks':add('Kết nối mới','webhook');break;
  case 'manage':add('Website','site','plus','outline');add('Nhân viên','user');break;
 }
 return v?out.join(''):'';
}

/* ============================================================
   Thanh bên
   ============================================================ */
function badges(){
 const d=S.data,b={};
 const pending=d.reports.filter(r=>r.status==='submitted').length;
 const rework=d.reports.filter(r=>r.status==='rework'&&r.user_id===d.user.id).length;
 if(isMgr()&&pending)b.reports={n:pending,cls:'warn',title:`${pending} báo cáo chờ duyệt`};
 else if(rework)b.reports={n:rework,cls:'warn',title:`${rework} báo cáo cần sửa`};
 const overdue=d.tasks.filter(isOverdue).length;
 if(overdue)b.tasks={n:overdue,cls:'danger',title:`${overdue} nhiệm vụ quá hạn`};
 return b;
}
function renderNav(){
 const nav=$('nav');if(!nav)return;const vis=visibleTabs(),b=badges();
 nav.innerHTML=GROUPS.map(([g,label])=>{const items=vis.filter(t=>t.group===g);if(!items.length)return '';
  return `<div class="nav-group"><p class="nav-label">${esc(label)}</p>${items.map(t=>{const x=b[t.id];return `<a href="#${t.id}" class="nav-item ${S.tab===t.id?'active':''}" ${S.tab===t.id?'aria-current="page"':''}>${ic(t.icon)}<span class="nav-text">${esc(t.label)}</span>${x?`<span class="nav-badge ${x.cls}" title="${esc(x.title)}">${x.n>99?'99+':x.n}<span class="sr-only"> ${esc(x.title)}</span></span>`:''}</a>`;}).join('')}</div>`;}).join('');
}
const sidebar=()=>document.querySelector('.sidebar');
function setSidebar(open){sidebar()?.classList.toggle('open',open);$('scrim')?.classList.toggle('visible',open);$('mobile-menu')?.setAttribute('aria-expanded',String(open));}

/* ============================================================
   Render trang
   ============================================================ */
function render({scrollTop=false}={}){
 if(!S.data)return;
 if(!visibleTabs().some(t=>t.id===S.tab))S.tab='dashboard';
 renderNav();
 const t=tabDef(S.tab);$('page-title').textContent=t.label;document.title=`${t.label} · Thống Kê Online`;
 const tl=$('today-label');if(tl)tl.textContent='Hôm nay '+fdate(S.data.today);
 const pa=$('page-actions');if(pa)pa.innerHTML=pageActions();
 const y=window.scrollY;let h='';
 try{h=(VIEWS[S.tab]||VIEWS.dashboard)();}catch(e){console.error(e);h=card(`<div class="notice error">Lỗi hiển thị: ${esc(e.message)}</div>`);}
 toast.hideTip?.();const c=$('content');c.innerHTML=h;
 if(S.tab==='tasks')renderList('tasks');
 if(S.tab==='reports')renderList('reports');
 if(S.tab==='audit'&&!S.audit)loadAudit();
 applyDims(c);
 window.scrollTo(0,scrollTop?0:y);
}
async function reload(){
 S.data=await reqApi('/api/bootstrap');S.range=null;S.prevRange=null;S.audit=null;
 const R=S.f.reports;if(!R.init){R.init=true;R.status=isMgr()&&S.data.reports.some(r=>r.status==='submitted')?'submitted':'all';}
 if(S.tab==='analytics'&&!S.range)await loadRange();
 render();
}
async function withReload(fn,okMsg='Đã cập nhật.'){try{await fn();S.adminResult=null;await reload();if(okMsg)toast(okMsg);}catch(e){toast(e.message,true);}}
async function loadRange(){
 const len=dayNum(S.to)-dayNum(S.from)+1,pTo=addDays(S.from,-1),pFrom=addDays(S.from,-len);
 const q=(a,b)=>reqApi('/api/dashboard?from='+encodeURIComponent(a)+'&to='+encodeURIComponent(b));
 try{const [cur,prev]=await Promise.all([q(S.from,S.to),q(pFrom,pTo).catch(()=>null)]);S.range=cur;S.prevRange=prev;}catch(e){toast(e.message,true);}
}
async function go(tab){
 const changed=S.tab!==tab;S.tab=tab;setSidebar(false);
 if(!S.data)return;
 if(tab==='analytics'&&!S.range){$('content').innerHTML=skeleton();await loadRange();}
 render({scrollTop:changed});
 if(changed)$('content')?.focus({preventScroll:true});
}
const skeleton=()=>`<div class="skeleton-wrap" aria-busy="true" aria-label="Đang tải"><div class="grid cols4">${'<div class="sk sk-tile"></div>'.repeat(4)}</div><div class="sk sk-block"></div><div class="sk sk-block short"></div></div>`;

/* ---------- Tổng quan ---------- */
function dashboard(){return isMgr()?managerHome():employeeHome();}
function welcome(sub){const d=S.data;return `<div class="welcome"><div><h2>Chào ${esc(d.user.name)}!</h2><p class="muted">${esc(sub)}</p></div><span class="tag role">${esc(roleName[d.user.role]||d.user.role)}</span></div>`;}
function managerHome(){
 const d=S.data,today=d.dashboard||{};
 const live=d.tasks.filter(t=>t.status!=='cancelled'),completed=live.filter(t=>t.status==='completed').length,total=live.length;
 const pending=d.reports.filter(r=>r.status==='submitted').length,approved=d.reports.filter(r=>r.status==='approved').length,overdue=d.tasks.filter(isOverdue).length;
 const pct=total?Math.round(completed/total*100):0;
 let h=welcome('Tất cả công việc marketing ở một nơi. Số liệu dựa trên nhiệm vụ và báo cáo đã lưu.');
 if(pending||overdue)h+=`<div class="attention">${pending?`<a class="attention-item warn" href="#reports">${ic('clock')}<span><strong>${fmt(pending)} báo cáo</strong> đang chờ bạn duyệt</span><span class="go">Duyệt ngay →</span></a>`:''}${overdue?`<a class="attention-item danger" href="#tasks" data-preset="tasks:overdue">${ic('alert')}<span><strong>${fmt(overdue)} nhiệm vụ</strong> đã quá hạn</span><span class="go">Xem →</span></a>`:''}</div>`;
 h+=`<div class="grid cols4">${metricTile('tasks','Nhiệm vụ đang quản lý',fmt(total),`${fmt(completed)} đã hoàn thành`)}${metricTile('reports','Báo cáo đã gửi',fmt(d.reports.filter(x=>x.status!=='draft').length),'Gồm chờ duyệt và đã duyệt')}${metricTile('clock','Đang chờ duyệt',fmt(pending),'Chưa tính vào KPI',pending?'':'',pending?'warn':'')}${metricTile('check','Đã duyệt',fmt(approved),'Nhiệm vụ chỉ đạt khi đủ sản phẩm được duyệt')}</div>`;
 h+=`<div class="two-panel mt">${card(`${header('Sản phẩm được duyệt · 14 ngày qua','<a href="#analytics" class="link-sm">Xem thống kê →</a>')}${columnChart(dailyApproved(daysAgo(13),todayVN()))}`)}${card(`${header('Tiến độ nhiệm vụ')}<p class="big-num">${pct}%</p><p class="muted small">${fmt(completed)}/${fmt(total)} nhiệm vụ được xác nhận hoàn thành</p>${bar(pct)}<p class="details mt-sm">Báo cáo nhân viên và trạng thái duyệt là hai việc khác nhau. Hệ thống không tự chấp nhận báo cáo chưa được quản lý duyệt.</p>`)}</div>`;
 h+=`<div class="grid cols2 mt">${card(`${header('Công việc sắp đến hạn','<a href="#tasks" class="link-sm">Tất cả →</a>')}${upcomingList(d.tasks)}`)}`;
 if(d.version>=3){const person=(today.byPerson||[]).slice(0,6);h+=card(`${header('Báo cáo theo nhân viên','<span class="muted small">Dữ liệu hôm nay</span>')}<div class="list">${person.map(p=>`<div class="list-item"><div><strong>${esc(p.name)}</strong><p class="small muted">${fmt(p.approved)} báo cáo được duyệt · ${fmt(p.units)} sản phẩm</p></div>${p.pending?tag('submitted'):tag('approved')}</div>`).join('')||empty('Chưa có báo cáo của hôm nay.')}</div>`);}
 else h+='<div></div>';
 return h+'</div>';
}
function upcomingList(tasks,withReport=false){
 const rows=tasks.filter(t=>!isDoneTask(t)).sort((a,b)=>a.due_date.localeCompare(b.due_date)).slice(0,6);
 if(!rows.length)return empty('Không có việc đang chờ.');
 return `<div class="list">${rows.map(t=>`<div class="list-item"><div class="grow"><strong class="small">${esc(t.title)}</strong><p class="mini">${esc(t.site_name)}${withReport?'':` · ${esc(t.assignee_name)}`} · ${dueHTML(t)}</p>${withReport?`<div class="mini-progress">${bar(Math.min(100,(t.approved_units||0)/Math.max(1,t.target_count)*100),'thin')}<span class="mini">${fmt(t.approved_units)}/${fmt(t.target_count)} được duyệt</span></div>`:''}</div>${withReport?btn('Báo cáo','open-form','report','ghost','',`data-task="${esc(t.id)}"`):tag(taskStatus(t))}</div>`).join('')}</div>`;
}
function employeeHome(){
 const d=S.data,me=d.user.id,today=todayVN();
 const mine=d.tasks.filter(t=>t.assignee_id===me);
 const open=mine.filter(t=>!isDoneTask(t)).length,overdue=mine.filter(isOverdue).length;
 const myReports=d.reports.filter(r=>r.user_id===me);
 const rework=myReports.filter(r=>r.status==='rework').length;
 const week=dailyApproved(daysAgo(6),today,me),weekUnits=week.reduce((s,p)=>s+p.value,0);
 const todays=myReports.filter(r=>String(r.work_date).slice(0,10)===today);
 const sentToday=todays.some(r=>r.status!=='draft'),draftToday=todays.some(r=>r.status==='draft');
 let h=welcome('Đây là việc của bạn hôm nay.');
 if(sentToday)h+=`<div class="cta ok">${ic('check')}<div><strong>Bạn đã gửi báo cáo hôm nay.</strong><p class="small">Quản lý sẽ duyệt; bạn có thể gửi thêm báo cáo nếu làm thêm sản phẩm.</p></div>${btn('Báo cáo thêm','open-form','report','outline','plus')}</div>`;
 else if(draftToday)h+=`<div class="cta warn">${ic('reports')}<div><strong>Bạn có báo cáo nháp hôm nay chưa gửi.</strong><p class="small">Thêm bằng chứng rồi bấm “Gửi báo cáo” để quản lý duyệt.</p></div><a class="primary" href="#reports">Mở báo cáo</a></div>`;
 else h+=`<div class="cta">${ic('reports')}<div><strong>Bạn chưa gửi báo cáo hôm nay.</strong><p class="small">Ghi lại những gì đã làm trước khi hết ngày.</p></div>${btn('Viết báo cáo hôm nay','open-form','report','primary big','plus')}</div>`;
 h+=`<div class="grid cols4">${metricTile('tasks','Việc đang mở',fmt(open),'Nhiệm vụ được giao cho bạn')}${metricTile('alert','Quá hạn',fmt(overdue),overdue?'Cần xử lý sớm':'Không có việc trễ hạn','',overdue?'danger':'')}${metricTile('reports','Báo cáo cần sửa',fmt(rework),rework?'<a href="#reports">Xem nhận xét →</a>':'Không có yêu cầu sửa','',rework?'warn':'')}${metricTile('check','Sản phẩm được duyệt',fmt(weekUnits),'Trong 7 ngày qua')}</div>`;
 h+=`<div class="two-panel mt">${card(`${header('Việc của tôi','<a href="#tasks" class="link-sm">Tất cả →</a>')}${upcomingList(mine,true)}`)}${card(`${header('Sản phẩm được duyệt · 7 ngày')}${columnChart(week)}`)}</div>`;
 return h;
}

/* ---------- Bộ lọc danh sách ---------- */
function segBtns(list,items){
 const cur=S.f[list].status;
 return `<div class="seg" role="group" aria-label="Lọc theo trạng thái">${items.map(([v,label,n])=>`<button type="button" class="seg-btn ${cur===v?'active':''}" aria-pressed="${cur===v}" data-filter="${list}" data-key="status" data-val="${v}">${esc(label)}<span class="count">${fmt(n)}</span></button>`).join('')}</div>`;
}
function filterRow(list,placeholder){
 const F=S.f[list];
 return `<div class="filter-row"><label class="search">${ic('search')}<span class="sr-only">Tìm kiếm</span><input type="search" data-filter="${list}" data-key="q" value="${esc(F.q)}" placeholder="${esc(placeholder)}"></label>
 ${isMgr()?`<label class="sr-only" for="${list}-user">Nhân viên</label><select id="${list}-user" data-filter="${list}" data-key="user">${options(S.data.users,F.user,'Tất cả nhân viên')}</select>`:''}
 <label class="sr-only" for="${list}-site">Website</label><select id="${list}-site" data-filter="${list}" data-key="site">${options(S.data.sites,F.site,'Tất cả website')}</select></div>`;
}
const TASK_SEG=[['active','Đang mở',t=>!isDoneTask(t)],['overdue','Quá hạn',isOverdue],['completed','Hoàn thành',t=>t.status==='completed'],['cancelled','Đã hủy',t=>t.status==='cancelled'],['all','Tất cả',()=>true]];
const REPORT_SEG=[['all','Tất cả',()=>true],['submitted','Chờ duyệt'],['rework','Cần sửa'],['draft','Bản nháp'],['approved','Đã duyệt'],['rejected','Từ chối']].map(([v,l,f])=>[v,l,f||(r=>r.status===v)]);
function filtered(list){
 const F=S.f[list],q=norm(F.q).trim();
 if(list==='tasks'){const fn=(TASK_SEG.find(s=>s[0]===F.status)||TASK_SEG[0])[2];
  return S.data.tasks.filter(t=>fn(t)&&(!F.user||String(t.assignee_id)===F.user)&&(!F.site||String(t.site_id)===F.site)&&(!q||(t._q??=norm(`${t.title} ${t.description} ${t.site_name} ${t.assignee_name}`)).includes(q)))
   .sort((a,b)=>(isDoneTask(a)-isDoneTask(b))||(isDoneTask(a)?b.due_date.localeCompare(a.due_date):a.due_date.localeCompare(b.due_date)));}
 const fn=(REPORT_SEG.find(s=>s[0]===F.status)||REPORT_SEG[0])[2];
 return S.data.reports.filter(r=>fn(r)&&(!F.user||String(r.user_id)===F.user)&&(!F.site||String(r.site_id)===F.site)&&(!q||(r._q??=norm(`${r.kind} ${r.note} ${r.site_name} ${r.user_name} ${r.task_title||''}`)).includes(q)));
}
function moreBtn(list,shown,total){return total>shown?`<div class="more"><span class="mini">Đang hiện ${fmt(shown)}/${fmt(total)}</span>${btn(`Xem thêm ${fmt(Math.min(total-shown,S.f[list].limit))}`,'more',list,'outline')}</div>`:(total?`<p class="mini list-count">${fmt(total)} kết quả</p>`:'');}
function renderList(list){
 const box=$('list-'+list);if(!box)return;
 const rows=filtered(list),F=S.f[list],shown=rows.slice(0,F.limit);
 box.innerHTML=list==='tasks'?taskTable(shown,rows.length):reportCards(shown,rows.length);
 box.insertAdjacentHTML('beforeend',moreBtn(list,shown.length,rows.length));
 applyDims(box);
}

/* ---------- Nhiệm vụ ---------- */
function tasks(){
 const all=S.data.tasks;
 return card(`${header('Danh sách nhiệm vụ',`<span class="muted small">${fmt(all.length)} nhiệm vụ</span>`)}
  ${segBtns('tasks',TASK_SEG.map(([v,l,f])=>[v,l,all.filter(f).length]))}${filterRow('tasks','Tìm theo tên, mô tả, nhân viên…')}<div id="list-tasks" aria-live="polite"></div>`);
}
function taskTable(rows,total){
 if(!total)return S.data.tasks.length?empty('Không có nhiệm vụ khớp bộ lọc.','Thử đổi trạng thái hoặc xóa từ khóa tìm kiếm.'):empty('Chưa có nhiệm vụ được giao.',isMgr()?'Bấm “Giao việc” ở góc trên để bắt đầu.':'');
 const me=S.data.user.id;
 return tbl(['Nhiệm vụ','Nhân viên','Website','Hạn','Tiến độ','Trạng thái',''],rows.map(t=>{
  const pct=Math.min(100,(t.approved_units||0)/Math.max(1,t.target_count)*100);
  const acts=[];
  if(isMgr()&&!isDoneTask(t))acts.push(btn('Sửa','edit-task',t.id),btn('Hủy','cancel-task',t.id,'danger'));
  if(!isDoneTask(t)&&t.assignee_id===me)acts.push(btn('Báo cáo','open-form','report','ghost','',`data-task="${esc(t.id)}"`));
  return [`<strong>${esc(t.title)}</strong>${t.priority==='high'?` <span class="tag high">${priorityName.high}</span>`:''}${t.campaign_name?` <span class="tag">${esc(t.campaign_name)}</span>`:''}${t.description?`<div class="mini clamp">${esc(t.description)}</div>`:''}`,
   esc(t.assignee_name),esc(t.site_name),dueHTML(t),
   `<div class="cell-progress"><span class="small">${fmt(t.approved_units)}/${fmt(t.target_count)}</span>${bar(pct,'thin')}</div>`,
   tag(taskStatus(t)),acts.length?actions(acts):'<span class="mini">—</span>'];
 }));
}

/* ---------- Báo cáo ---------- */
function reports(){
 const all=S.data.reports;
 return card(`${header('Báo cáo đã lưu',`<span class="muted small">${fmt(all.length)} bản ghi</span>`)}
  ${segBtns('reports',REPORT_SEG.map(([v,l,f])=>[v,l,all.filter(f).length]))}${filterRow('reports','Tìm theo nội dung, nhân viên, website…')}<div id="list-reports" aria-live="polite"></div>`);
}
function proofHTML(r){
 const items=(r.proofs||[]).map(p=>p.type==='url'
  ?`<a target="_blank" rel="noopener noreferrer" href="${esc(p.url)}" title="${esc(p.url)}">${ic('link')}<span>${esc(p.url.replace(/^https?:\/\//,'').slice(0,48))}</span>${p.verified_source?'<span class="ok-mark">✓ Nguồn</span>':''}</a>`
  :`<a href="/api/proofs/${esc(p.id)}/file" title="${esc(p.original_name||'')}">${ic('file')}<span>${esc(p.original_name||'Tệp đính kèm')}</span></a>`).join('');
 return `<div class="proof-list">${items||'<span class="mini">Chưa đính kèm bằng chứng</span>'}</div>`;
}
function reportCards(rows,total){
 if(!total)return S.data.reports.length?empty('Không có báo cáo khớp bộ lọc.','Thử đổi trạng thái hoặc xóa từ khóa tìm kiếm.'):empty('Chưa có báo cáo nào.','Bấm “Báo cáo mới” ở góc trên để bắt đầu.');
 const d=S.data;
 return `<div class="list">${rows.map(r=>{
  const mineEditable=r.user_id===d.user.id&&['draft','rework'].includes(r.status);
  const acts=[];
  if(mineEditable){acts.push(btn('Sửa','edit-report',r.id));if(d.version>=2)acts.push(btn('Thêm link','add-proof',r.id,'outline','link'),btn('Ảnh/PDF','add-file',r.id,'outline','file'));acts.push(btn('Gửi báo cáo','submit-report',r.id,'primary','send'));}
  if(isMgr()&&d.version>=2&&r.status==='submitted')acts.push(btn('Duyệt','approve',r.id,'primary','check'),btn('Yêu cầu sửa','rework',r.id),btn('Từ chối','reject',r.id,'danger'));
  return `<article class="report ${esc(r.status)}"><div class="report-main"><div class="pillrow"><strong>${esc(r.kind)}</strong>${tag(r.status)}${r.task_title?`<span class="mini">· ${esc(r.task_title)}</span>`:''}</div>
   <p class="mini">${esc(r.user_name)} · ${esc(fdate(r.work_date))} · ${esc(r.site_name)} · <strong>${fmt(r.quantity)} sản phẩm</strong></p>
   <p class="details report-note">${esc(r.note||'Chưa có mô tả')}</p>${d.version>=2?proofHTML(r):''}
   ${r.review_note?`<p class="notice ${r.status==='rejected'?'error':''} review">${r.reviewer_name?`<strong>${esc(r.reviewer_name)}:</strong> `:'<strong>Nhận xét:</strong> '}${esc(r.review_note)}</p>`:''}</div>
   ${acts.length?actions(acts):''}</article>`;}).join('')}</div>`;
}

/* ---------- Thống kê ---------- */
function analytics(){
 const d=S.range||{},p=S.prevRange,pct=Math.min(100,Math.max(0,d.completionRate||0));
 const presets=[[6,'7 ngày'],[29,'30 ngày'],[89,'90 ngày']];
 let h=card(`${header('Thống kê theo khoảng ngày')}<form class="toolbar" data-form="date-range"><label>Từ ngày${dateInput('from',S.from)}</label><label>Đến ngày${dateInput('to',S.to)}</label><button type="submit" class="primary">Xem báo cáo</button>
  <div class="quick-range" role="group" aria-label="Chọn nhanh">${presets.map(([n,l])=>`<button type="button" class="chip ${S.from===daysAgo(n)&&S.to===todayVN()?'active':''}" data-action="range" data-id="${n}">${l}</button>`).join('')}</div>
  ${isMgr()?`<a class="outline push-right" href="/api/export-reports.csv">${ic('download')}Xuất CSV</a>`:''}</form>
  <p class="mini">Đang xem ${esc(fdate(S.from))} – ${esc(fdate(S.to))}. So sánh với khoảng liền trước có cùng số ngày.</p>`);
 h+=`<div class="grid cols4 mt">${metricTile('tasks','Nhiệm vụ',fmt(d.totalTasks||0),'',deltaHTML(d.totalTasks,p?.totalTasks))}${metricTile('check','Đã hoàn thành',fmt(d.doneTasks||0),'',deltaHTML(d.doneTasks,p?.doneTasks))}${metricTile('reports','Báo cáo đã duyệt',fmt(d.approvedReports||0),'',deltaHTML(d.approvedReports,p?.approvedReports))}${metricTile('analytics','Sản phẩm được duyệt',fmt(d.approvedUnits||0),'',deltaHTML(d.approvedUnits,p?.approvedUnits))}</div>`;
 h+=`<div class="two-panel mt">${card(`${header('Sản phẩm được duyệt theo ngày')}${columnChart(dailyApproved(S.from,S.to),{caption:'Tính theo ngày thực hiện của báo cáo đã duyệt.'})}`)}${card(`${header('Tiến độ')}<p class="big-num">${pct}%</p>${bar(pct)}<div class="stat-lines"><p><span class="dot danger"></span>${fmt(d.overdueTasks||0)} nhiệm vụ quá hạn</p><p><span class="dot warn"></span>${fmt(d.submittedReports||0)} báo cáo chờ duyệt</p></div>`)}</div>`;
 h+=`<div class="grid cols2 mt">${card(`${header('Theo nhân viên')}${hbarList((d.byPerson||[]).map(x=>({name:x.name,value:x.units||0,sub:`${fmt(x.approved)} báo cáo đã duyệt${x.pending?` · ${fmt(x.pending)} chờ duyệt`:''}`})).sort((a,b)=>b.value-a.value))}`)}${card(`${header('Theo website')}${hbarList((d.bySite||[]).map(x=>({name:x.name,value:x.units||0,sub:`${fmt(x.approved)} báo cáo đã duyệt`})).sort((a,b)=>b.value-a.value))}`)}</div>`;
 return h;
}

/* ---------- Việc định kỳ ---------- */
function recurring(){
 const d=S.data;if(!isMgr())return empty('Không có quyền truy cập.');
 const rows=(d.recurrences||[]).map(r=>[`<strong>${esc(r.title)}</strong>${r.description?`<div class="mini clamp">${esc(r.description)}</div>`:''}`,esc(r.assignee_name),esc(r.site_name),esc((cadenceName[r.cadence]||r.cadence)+(r.cadence==='weekly'&&weekdayName[r.weekday]?' · '+weekdayName[r.weekday]:'')),fmt(r.target_count)]);
 return card(`${header('Công việc định kỳ',btn('Tạo nhiệm vụ hôm nay','generate-today','','outline','refresh'))}${tbl(['Việc lặp lại','Nhân viên','Website','Chu kỳ','Số lượng'],rows)||empty('Chưa có lịch lặp lại.','Bấm “Lịch lặp lại” ở góc trên để tạo.')}<p class="help mt-sm">Chạy scripts/generate-tasks.js qua systemd timer để tự tạo nhiệm vụ; tạo lại cùng ngày sẽ không sinh trùng.</p>`);
}

/* ---------- Webhook ---------- */
function webhooks(){
 const d=S.data;let h=card(`${header('Tích hợp website bằng webhook')}<p class="details">Mỗi website nhận một khóa riêng. Khi xuất bản nội dung, website ký HMAC-SHA256 và gửi sự kiện về thongke.online. Một sự kiện nguồn không đồng nghĩa với hoàn thành KPI cho đến khi quản lý duyệt báo cáo.</p>`);
 if(S.adminResult)h+=card(`<h3>Thông tin tích hợp vừa tạo – chỉ hiện một lần</h3><p class="help">Sao chép và lưu bí mật tại website nguồn. Không gửi khóa cho người khác.</p><p class="small mt-sm">URL webhook:</p><pre>${esc(S.adminResult.hook_url)}</pre><p class="small">Khóa bí mật:</p><pre>${esc(S.adminResult.secret)}</pre>${btn('Sao chép cấu hình','copy-hook','','outline','copy')}`,'highlight');
 h+=card(`${header('Các kết nối đã cấp')}${tbl(['ID','Kết nối','Website','Trạng thái'],(d.integrations||[]).map(i=>[esc(i.id),esc(i.label),esc(i.site_name),i.active?'<span class="tag approved">Hoạt động</span>':'<span class="tag rejected">Đã khóa</span>']))||empty('Chưa có kết nối nào.')}`);
 h+=card(`${header('Hoạt động xác thực gần đây')}${tbl(['Thời gian','Website','Sự kiện','Người thực hiện','Liên kết'],(d.events||[]).map(e=>[esc(fdatetime(e.happened_at)),esc(e.site_name),esc(e.event_kind),esc(e.actor),e.content_url?`<a href="${esc(e.content_url)}" target="_blank" rel="noopener noreferrer">Mở bài đăng</a>`:'—']))||empty('Chưa nhận sự kiện từ website.')}`);
 return h;
}

/* ---------- KPI ---------- */
function kpis(){
 const list=(S.data.kpis||[]).map(k=>{const p=Math.min(100,Math.round(100*k.actual/Math.max(1,k.target_value)));const done=p>=100;
  return `<div class="kpi"><div class="kpi-head"><strong>${esc(k.title)}</strong><span class="small ${done?'ok-text':''}">${fmt(k.actual)}/${fmt(k.target_value)} · ${p}%${done?' ✓':''}</span></div><p class="mini">${esc(fdate(k.start_date))} – ${esc(fdate(k.end_date))} · ${esc(kpiMetricName[k.metric]||k.metric)}</p>${bar(p,done?'done':'')}</div>`;}).join('');
 return card(`${header('Tiến độ KPI')}<div class="list">${list||empty('Chưa thiết lập KPI.','Bấm “KPI mới” ở góc trên để tạo mục tiêu.')}</div>`);
}

/* ---------- Trợ lý báo cáo ---------- */
function digest(){
 const r=S.digestResult;
 return card(`${header('Tổng hợp báo cáo tự động')}<p class="details">Báo cáo quy tắc lấy số liệu thật từ ứng dụng và không cần khóa API. Có thể bật AI diễn giải bằng OPENAI_API_KEY; AI không được tự bịa kết quả hoặc tự duyệt công việc.</p>
  <form class="toolbar" data-form="digest"><label>Ngày cần tổng hợp${dateInput('date',S.digestDate||todayVN())}</label><button class="primary" type="submit" data-busy="Đang tổng hợp…">Tạo báo cáo</button>${isMgr()?btn('Diễn giải bằng AI (tùy chọn)','ai-digest','','outline','digest','data-busy="AI đang viết…"'):''}</form>`)
 +(r?card(`${header('Bản tổng hợp',btn('Sao chép','copy-digest','','outline','copy'))}<p class="details">${esc(r.summary||r.text||'')}</p>${r.details?.length?`<ul class="bullets">${r.details.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}`):'');
}

/* ---------- Số liệu nền tảng ---------- */
function metrics(){
 const d=S.data;
 return card(`${header('Lấy số liệu từ website và nền tảng')}<p class="details">Số liệu GA4 cần tài khoản dịch vụ được cấp quyền và property ID. YouTube cần API key và Channel ID. Những chỉ số nhập thủ công luôn được gắn nguồn “manual”, không được trình bày như số liệu đã đồng bộ.</p><div class="toolbar">${btn('Đồng bộ Google Analytics','sync-ga4','','outline','refresh','data-busy="Đang đồng bộ…"')}${btn('Đồng bộ YouTube','sync-youtube','','outline','refresh','data-busy="Đang đồng bộ…"')}</div>`)
 +card(`${header('Số liệu đã ghi nhận',`<span class="muted small">${fmt((d.metrics||[]).length)} bản ghi</span>`)}${tbl(['Ngày','Website','Nguồn','Chỉ số','Giá trị'],(d.metrics||[]).map(m=>[esc(fdate(m.day)),esc(m.site_name),`<span class="tag ${m.source==='manual'?'':'approved'}">${esc(m.source)}</span>`,esc(m.metric),`<span class="num">${fmt(m.value)}</span>`]))||empty('Chưa có số liệu.')}`);
}

/* ---------- Chiến dịch ---------- */
function campaigns(){
 const rows=(S.data.campaigns||[]).map(c=>{const used=c.budget>0?Math.round(c.actual_cost/c.budget*100):0;
  return [`<strong>${esc(c.name)}</strong>${c.description?`<p class="mini clamp">${esc(c.description)}</p>`:''}`,`${esc(fdate(c.start_date))} – ${esc(fdate(c.end_date))}`,`<span class="num">${money(c.budget)}</span>`,`<span class="num">${money(c.actual_cost)}</span>${c.budget>0?`<div class="cell-progress">${bar(used,used>100?'over thin':'thin')}<span class="mini">${used}% ngân sách</span></div>`:''}`,`<span class="num">${fmt(c.leads)}</span>`,tag(c.status)];});
 return card(`${header('Danh sách chiến dịch')}${tbl(['Chiến dịch','Thời gian','Ngân sách','Đã chi','Khách quan tâm','Trạng thái'],rows)||empty('Chưa có chiến dịch.')}`);
}

/* ---------- Nhân viên & website ---------- */
function manage(){
 if(!isMgr())return empty('Chỉ người quản lý được sử dụng.');const d=S.data;
 return card(`${header('Nhân viên',`<span class="muted small">${fmt(d.users.length)} tài khoản</span>`)}${tbl(['Họ tên','Email','Vai trò','Trạng thái',''],d.users.map(u=>[`<div class="person"><span class="avatar sm">${esc(u.name.slice(0,1).toUpperCase())}</span><strong>${esc(u.name)}</strong></div>`,esc(u.email),esc(roleName[u.role]||u.role),u.active?'<span class="tag approved">Đang hoạt động</span>':'<span class="tag rejected">Tạm khóa</span>',
   u.id!==d.user.id&&u.role!=='owner'?actions([btn(u.active?'Khóa':'Mở khóa','toggle-user',u.id,u.active?'danger':'outline'),...(d.user.role==='owner'?[btn('Đặt lại mật khẩu','reset-user-password',u.id)]:[])]):'<span class="mini">—</span>']))}`)
 +card(`${header('Danh mục website và kênh',`<span class="muted small">${fmt(d.sites.length)} kênh</span>`)}<div class="grid cols3">${d.sites.map(s=>`<div class="site-pill ${s.active?'':'off'}"><strong>${esc(s.name)}</strong><span class="mini">${esc(s.domain)} · ${s.platform==='social'?'Mạng xã hội':'Website'}</span></div>`).join('')||empty('Chưa có website.')}</div>`);
}

/* ---------- Tài khoản ---------- */
function account(){
 const u=S.data.user;
 return `<div class="two-panel">${card(`${header('Bảo mật tài khoản')}<p class="details">Nên đổi mật khẩu ngay sau lần đăng nhập đầu tiên và không dùng chung tài khoản.</p><form class="form narrow mt" data-form="password"><label>Mật khẩu hiện tại<input name="old_password" type="password" minlength="12" required autocomplete="current-password"></label><label>Mật khẩu mới (ít nhất 12 ký tự)<input name="new_password" type="password" minlength="12" required autocomplete="new-password"></label><button class="primary" type="submit">Đổi mật khẩu</button></form>`)}${card(`${header('Thông tin')}<div class="person big"><span class="avatar">${esc(u.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(u.name)}</strong><p class="mini">${esc(u.email)}</p></div></div><p class="mt-sm"><span class="tag role">${esc(roleName[u.role]||u.role)}</span></p>`)}</div>`;
}

/* ---------- Nhật ký ---------- */
function auditPanel(){
 return card(`${header('Lịch sử thay đổi hệ thống',btn('Tải lại','load-audit','','outline','refresh'))}<p class="details">Ghi nhận ai đã tạo, sửa, duyệt và thực hiện thao tác quản trị. Chỉ người quản lý mới có quyền xem.</p><div id="audit-content" class="mt">${S.audit?auditTable(S.audit):skeleton()}</div>`);
}
function auditTable(records){return tbl(['Thời gian','Người thực hiện','Hành động','Đối tượng'],records.map(a=>[esc(fdatetime(a.at)),esc(a.actor||'Hệ thống'),esc(auditActionName[a.action]||a.action),`${esc(entityName[a.entity]||a.entity)}${a.entity_id?` #${esc(a.entity_id)}`:''}`]))||empty('Chưa có bản ghi.');}
async function loadAudit(){try{S.audit=await reqApi('/api/audit');const t=$('audit-content');if(t)t.innerHTML=auditTable(S.audit);}catch(e){const t=$('audit-content');if(t)t.innerHTML=`<div class="notice error">${esc(e.message)}</div>`;}}

const VIEWS={dashboard,tasks,reports,analytics,recurring,webhooks,kpis,digest,metrics,campaigns,manage,audit:auditPanel,account};

/* ============================================================
   Xử lý form & hành động
   ============================================================ */
async function formHandler(e){
 const f=e.target;
 if(f.matches('form[data-ask]')){e.preventDefault();finishModal('ok',fromForm(f));return;}
 if(!f.matches('form[data-form]'))return;
 e.preventDefault();const type=f.dataset.form,o=fromForm(f),button=e.submitter||f.querySelector('[type=submit]');
 await busy(button,async()=>{try{
  if(type==='date-range'){if(o.from>o.to)throw Error('Ngày bắt đầu phải trước ngày kết thúc');S.from=o.from;S.to=o.to;await loadRange();render();return;}
  if(type==='digest'){S.digestDate=o.date;S.digestResult=await reqApi('/api/digest?date='+encodeURIComponent(o.date));render();toast('Đã tổng hợp số liệu từ hệ thống.');return;}
  if(type==='password'){await sendJson('/api/change-password',o);f.reset();toast('Đã đổi mật khẩu.');return;}
  if(API[type]){
   const r=await sendJson(API[type],o);
   if(f.closest('dialog'))closeModal();
   if(type==='webhook'){S.adminResult=r;S.data=await reqApi('/api/bootstrap');if(S.tab!=='webhooks')location.hash='#webhooks';else render();toast('Khóa webhook chỉ được hiển thị một lần.');return;}
   if(type==='report'){S.f.reports.status='all';S.f.reports.q='';if(S.tab!=='reports'){S.data=await reqApi('/api/bootstrap');location.hash='#reports';toast(SAVED.report);return;}}
   if(type==='task')S.f.tasks.status='active';
   await reload();toast(SAVED[type]||'Đã lưu thành công.');
  }
 }catch(ex){toast(ex.message,true);}},'Đang lưu…');
}
function b64(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Không đọc được file'));r.readAsDataURL(file);});}
async function copyText(text,ok='Đã sao chép.'){try{let done=false;if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(text);done=true;}catch{}}if(!done){const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.className='sr-only';(document.querySelector('dialog[open]')||document.body).append(ta);ta.select();const done=document.execCommand('copy');ta.remove();if(!done)throw Error();}toast(ok);}catch{toast('Không sao chép được tự động. Hãy chọn nội dung và sao chép thủ công.',true);}}

async function clickAction(el){
 const action=el.dataset.action,id=el.dataset.id,d=S.data;
 const task=()=>d.tasks.find(x=>String(x.id)===String(id)),report=()=>d.reports.find(x=>String(x.id)===String(id));
 switch(action){
  case 'open-form':return openForm(id,{task:el.dataset.task});
  case 'more':S.f[id].limit+=id==='tasks'?20:15;return renderList(id);
  case 'range':{const n=Number(id);S.from=daysAgo(n);S.to=todayVN();return busy(el,async()=>{await loadRange();render();},'…');}
  case 'edit-task':{const t=task();if(!t)return;
   const o=await modal({title:'Sửa nhiệm vụ',cols:2,size:'drawer',body:`<label class="wide">Tên nhiệm vụ<input name="title" required maxlength="200" value="${esc(t.title)}"></label>
    ${sel('Nhân viên','assignee_id',options(d.users.filter(u=>u.active||u.id===t.assignee_id),t.assignee_id,null))}<label>Hạn hoàn thành${dateInput('due_date',t.due_date)}</label>
    <label>Trạng thái<select name="status"><option value="open" ${t.status==='open'?'selected':''}>Chưa làm</option><option value="progress" ${t.status==='progress'?'selected':''}>Đang thực hiện</option></select></label>
    <label class="wide">Mô tả, yêu cầu nghiệm thu<textarea name="description" maxlength="2500">${esc(t.description)}</textarea></label>`});
   if(!o)return;return withReload(()=>sendJson(`/api/tasks/${id}`,{...o,assignee_id:Number(o.assignee_id)},'PATCH'),'Đã cập nhật nhiệm vụ.');}
  case 'cancel-task':{const t=task();if(!await confirmBox(`Hủy nhiệm vụ “${t?.title||''}”? Nhiệm vụ đã hủy không thể mở lại.`,{title:'Hủy nhiệm vụ',ok:'Hủy nhiệm vụ',tone:'danger'}))return;
   return busy(el,()=>withReload(()=>sendJson(`/api/tasks/${id}`,{status:'cancelled'},'PATCH'),'Đã hủy nhiệm vụ.'));}
  case 'edit-report':{const r=report();if(!r)return;
   const o=await modal({title:'Sửa báo cáo',cols:2,size:'drawer',body:`<label>Ngày thực hiện${dateInput('work_date',String(r.work_date).slice(0,10))}</label>
    <label>Loại công việc<select name="kind">${[...new Set([r.kind,...REPORT_KINDS])].map(s=>`<option ${s===r.kind?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
    <label>Số sản phẩm${numberInput('quantity',r.quantity,0)}</label><label class="wide">Mô tả kết quả<textarea name="note" maxlength="4000" rows="6">${esc(r.note)}</textarea></label>`});
   if(!o)return;return withReload(()=>sendJson(`/api/reports/${id}`,{...o,quantity:Number(o.quantity)},'PATCH'),'Đã cập nhật báo cáo.');}
  case 'submit-report':{const r=report();if(d.version>=2&&r&&!(r.proofs||[]).length&&!await confirmBox('Báo cáo này chưa có bằng chứng (link hoặc ảnh/PDF). Vẫn gửi cho quản lý?',{title:'Gửi báo cáo',ok:'Vẫn gửi'}))return;
   return busy(el,()=>withReload(()=>sendJson(`/api/reports/${id}/submit`,{}),'Đã gửi báo cáo cho quản lý.'),'Đang gửi…');}
  case 'approve':return busy(el,()=>withReload(()=>sendJson(`/api/reports/${id}/review`,{decision:'approved',note:''}),'Đã duyệt báo cáo.'),'Đang duyệt…');
  case 'rework':case 'reject':{const r=report();const isRework=action==='rework';
   const o=await modal({title:isRework?'Yêu cầu sửa báo cáo':'Từ chối báo cáo',submit:isRework?'Gửi yêu cầu sửa':'Từ chối',tone:isRework?'primary':'danger',
    body:`${r?`<p class="modal-text"><strong>${esc(r.kind)}</strong> · ${esc(r.user_name)} · ${esc(fdate(r.work_date))}</p>`:''}<label>${isRework?'Nhân viên cần sửa gì?':'Lý do từ chối'}<textarea name="note" required maxlength="1600" rows="5" placeholder="${isRework?'Ví dụ: Link thứ 2 không mở được, bổ sung ảnh chụp bài đăng.':'Nêu rõ lý do để nhân viên biết.'}"></textarea></label>`});
   if(!o)return;return withReload(()=>sendJson(`/api/reports/${id}/review`,{decision:isRework?'rework':'rejected',note:o.note}),isRework?'Đã trả báo cáo để sửa.':'Đã từ chối báo cáo.');}
  case 'add-proof':{const o=await modal({title:'Thêm liên kết bằng chứng',submit:'Thêm liên kết',body:`<label>Liên kết bài đã đăng<input name="url" type="url" required placeholder="https://..." inputmode="url"></label><p class="help">Dán đường dẫn trực tiếp tới bài viết, video hoặc trang đã cập nhật.</p>`});
   if(!o)return;return withReload(()=>sendJson(`/api/reports/${id}/proofs`,{type:'url',url:o.url.trim()}),'Đã thêm liên kết.');}
  case 'add-file':{const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,application/pdf';input.hidden=true;document.body.append(input);setTimeout(()=>input.remove(),60000);
   input.onchange=async()=>{const file=input.files?.[0];input.remove();if(!file)return;if(file.size>3*1024*1024)return toast('Giới hạn 3 MB mỗi file.',true);
    await busy(el,async()=>{try{const data=await b64(file);await withReload(()=>sendJson(`/api/reports/${id}/proofs`,{type:'file',name:file.name,data}),'Đã tải tệp lên.');}catch(e){toast(e.message,true);}},'Đang tải lên…');};
   input.click();return;}
  case 'reset-user-password':{const u=d.users.find(x=>String(x.id)===String(id));
   if(!await confirmBox(`Tạo mật khẩu mới cho ${u?.name||'tài khoản này'}? Mật khẩu cũ sẽ bị vô hiệu hóa ngay.`,{title:'Đặt lại mật khẩu',ok:'Tạo mật khẩu mới',tone:'danger'}))return;
   try{const r=await sendJson(`/api/users/${id}/password`,{});
    modal({title:'Mật khẩu mới',cancel:'',submit:'Tôi đã lưu, đóng lại',body:`<p class="modal-text">Mật khẩu mới chỉ hiện <strong>một lần</strong>. Hãy gửi riêng cho nhân viên và yêu cầu họ đổi mật khẩu sau khi đăng nhập.</p><div class="secret"><code id="new-pw">${esc(r.password)}</code>${btn('Sao chép','copy-el','new-pw','outline','copy')}</div>`});
    await reload();}catch(e){toast(e.message,true);}return;}
  case 'toggle-user':{const t=d.users.find(u=>String(u.id)===String(id));if(!t)return;
   if(!await confirmBox(t.active?`Khóa tài khoản ${t.name}? Người này sẽ bị đăng xuất ngay và không thể đăng nhập.`:`Mở khóa tài khoản ${t.name}?`,{title:t.active?'Khóa tài khoản':'Mở khóa tài khoản',ok:t.active?'Khóa':'Mở khóa',tone:t.active?'danger':'primary'}))return;
   return withReload(()=>sendJson(`/api/users/${id}`,{active:!t.active},'PATCH'),t.active?'Đã khóa tài khoản.':'Đã mở khóa tài khoản.');}
  case 'generate-today':return busy(el,()=>withReload(()=>sendJson('/api/recurrences/generate',{date:todayVN()}),'Đã tạo nhiệm vụ định kỳ cho hôm nay.'));
  case 'copy-hook':return copyText('Webhook: '+S.adminResult.hook_url+'\nSecret: '+S.adminResult.secret,'Đã sao chép cấu hình.');
  case 'copy-el':return copyText($(id)?.textContent||'');
  case 'copy-digest':{const x=S.digestResult;if(!x)return;return copyText([x.summary||x.text,...(x.details||[])].join('\n'),'Đã sao chép báo cáo.');}
  case 'ai-digest':return busy(el,async()=>{try{S.digestResult=await sendJson('/api/ai-digest',{date:S.digestDate||todayVN()});render();toast('AI đã diễn giải xong.');}catch(e){toast(e.message,true);}});
  case 'sync-ga4':case 'sync-youtube':return busy(el,async()=>{try{const r=await sendJson('/api/metrics/sync',{provider:action==='sync-ga4'?'ga4':'youtube'});await reload();toast('Đã nhập '+r.imported+' chỉ số.');}catch(e){toast(e.message,true);}});
  case 'load-audit':return busy(el,loadAudit,'Đang tải…');
 }
}

/* ---------- Tooltip biểu đồ ---------- */
function initTooltip(){
 const tip=document.createElement('div');tip.id='chart-tip';tip.setAttribute('role','tooltip');document.body.append(tip);
 const show=el=>{tip.textContent=el.dataset.tip;tip.classList.add('visible');const r=el.getBoundingClientRect(),w=tip.offsetWidth;let x=r.left+r.width/2-w/2;x=Math.max(8,Math.min(window.innerWidth-w-8,x));tip.style.left=x+'px';tip.style.top=Math.max(8,r.top-tip.offsetHeight-8)+'px';};
 const hide=()=>tip.classList.remove('visible');
 document.addEventListener('mouseover',e=>{const el=e.target.closest('[data-tip]');el?show(el):hide();});
 document.addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');el?show(el):hide();});
 window.addEventListener('scroll',hide,{passive:true});document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-tip]'))hide();},{passive:true});toast.hideTip=hide;
}

/* ============================================================
   Khởi động
   ============================================================ */
function initLogin(){
 const form=$('login-form');if(!form)return;
 const pw=$('login-password'),tg=$('pw-toggle'),caps=$('caps-hint');
 if(tg&&pw){tg.innerHTML=ic('eye');tg.addEventListener('click',()=>{const show=pw.type==='password';pw.type=show?'text':'password';tg.innerHTML=ic(show?'eyeOff':'eye');tg.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu');tg.setAttribute('aria-pressed',String(show));pw.focus();});}
 const capsCheck=e=>{if(caps&&e.getModifierState)caps.hidden=!e.getModifierState('CapsLock');};
 pw?.addEventListener('keydown',capsCheck);pw?.addEventListener('keyup',capsCheck);pw?.addEventListener('blur',()=>{if(caps)caps.hidden=true;});
 form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button[type=submit]');$('login-error').textContent='';
  await busy(b,async()=>{try{await sendJson('/api/login',fromForm(form));window.location.href='/app';}catch(ex){$('login-error').textContent=ex.message;}},'Đang đăng nhập…');});
}
function initApp(){
 if(!$('shell'))return;
 S.tab=tabFromHash();
 reload().catch(e=>{toast(e.message,true);$('content').innerHTML=card(`<div class="notice error">Không tải được dữ liệu: ${esc(e.message)}</div>${btn('Thử lại','retry','','outline','refresh')}`);});
 window.addEventListener('hashchange',()=>go(tabFromHash()));
 document.addEventListener('click',async e=>{
  const pre=e.target.closest('[data-preset]');if(pre){const [list,status]=pre.dataset.preset.split(':');S.f[list].status=status;}
  const tabLink=e.target.closest('a[href^="#"]');
  if(tabLink&&tabFromHash()===tabLink.getAttribute('href').slice(1)&&TABS.some(t=>'#'+t.id===tabLink.getAttribute('href'))){e.preventDefault();go(tabFromHash());return;}
  const seg=e.target.closest('button[data-filter]');
  if(seg){const L=seg.dataset.filter;S.f[L][seg.dataset.key]=seg.dataset.val;S.f[L].limit=L==='tasks'?20:15;seg.parentElement.querySelectorAll('.seg-btn').forEach(b=>{const on=b===seg;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});renderList(L);return;}
  const act=e.target.closest('[data-action]');
  if(act){if(act.dataset.action==='retry'){location.reload();return;}e.preventDefault();await clickAction(act);return;}
  if(sidebar()?.classList.contains('open')&&!e.target.closest('.sidebar')&&!e.target.closest('#mobile-menu'))setSidebar(false);
 });
 let filterTimer;const onFilter=e=>{const el=e.target.closest('input[data-filter],select[data-filter]');if(!el)return;const L=el.dataset.filter;if(S.f[L][el.dataset.key]===el.value)return;S.f[L][el.dataset.key]=el.value;S.f[L].limit=L==='tasks'?20:15;clearTimeout(filterTimer);if(el.tagName==='INPUT')filterTimer=setTimeout(()=>renderList(L),120);else renderList(L);};
 document.addEventListener('input',onFilter);
 document.addEventListener('submit',formHandler);
 document.addEventListener('change',e=>{
  if(e.target.matches('select[data-filter]'))return onFilter(e);
  if(e.target.matches('form[data-form=report] select[name=task_id]')){const t=S.data.tasks.find(x=>String(x.id)===e.target.value);if(t){const s=e.target.closest('form').querySelector('select[name=site_id]');if(s)s.value=String(t.site_id);}}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar()?.classList.contains('open'))setSidebar(false);});
 $('logout')?.addEventListener('click',async e=>{await busy(e.currentTarget,async()=>{try{await sendJson('/api/logout',{});location.href='/login';}catch(ex){toast(ex.message,true);}},'Đang thoát…');});
 $('mobile-menu')?.addEventListener('click',()=>setSidebar(!sidebar()?.classList.contains('open')));
 $('scrim')?.addEventListener('click',()=>setSidebar(false));
 initTooltip();
 if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
}
initLogin();initApp();
})();
