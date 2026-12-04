'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'thongke-test-'));
process.env.DATA_DIR=temp;process.env.SESSION_SECRET='Th0ngKe-UnitTest-Secret-32bytes-0123456789';process.env.NODE_ENV='development';
const {db,now}=require('../src/db'),sec=require('../src/security'),{handler}=require('../server'),rel=require('../src/release');
const rootUrl={url:''};
let server;
function csrfFrom(s){return s.match(/<meta name="csrf-token" content="([^"]+)"/)?.[1]||'';}
function getCookie(r,key){return (r.headers.getSetCookie?.()||[r.headers.get('set-cookie')||'']).join('; ').match(new RegExp(key+'=([^;]+)'))?.[1]||'';}
async function request(endpoint,{method='GET',body=null,cookie='',csrf='',headers={}}={}){const r=await fetch(rootUrl.url+endpoint,{method,headers:{...body?{'content-type':'application/json'}:{},...cookie?{cookie}:{},...csrf?{'x-csrf-token':csrf}:{},...headers},body:body==null?undefined:JSON.stringify(body),redirect:'manual'});let value;const typ=r.headers.get('content-type')||'';if(typ.includes('json'))value=await r.json();else value=await r.text();return {status:r.status,data:value,headers:r.headers};}
async function login(email,pass){const page=await request('/login');assert.equal(page.status,200);const lcsrf=csrfFrom(page.data),c=`thongke_login_csrf=${getCookie(page,lcsrf?'thongke_login_csrf':'')}`;assert(lcsrf);const result=await request('/api/login',{method:'POST',body:{email,password:pass},cookie:c,csrf:lcsrf});assert.equal(result.status,200,JSON.stringify(result.data));const cookie=`thongke_session=${getCookie(result,'thongke_session')}`;assert(cookie.length>30);const app=await request('/app',{cookie});assert.equal(app.status,200);return {cookie,csrf:csrfFrom(app.data)};}
async function use(path,method='GET',body=null,loginUser=owner){return request(path,{method,body,cookie:loginUser.cookie,csrf:loginUser.csrf});}
let owner,employee,siteId,taskId,reportId;

test('Hoạt động ứng dụng, bảo mật và chức năng V'+rel.version,{timeout:40000},async t=>{
 const hashSalt=sec.rand(16),password='Testing-StrongPass-2026!',hash=await sec.hashPassword(password,hashSalt);
 db.prepare("INSERT INTO users(name,email,hash,salt,role,created_at) VALUES(?,?,?,?,?,?)").run('Chủ hệ thống','owner@example.com',hash,hashSalt,'owner',now());
 server=http.createServer(handler);await new Promise(ok=>server.listen(0,'127.0.0.1',ok));rootUrl.url='http://127.0.0.1:'+server.address().port;
 try{
 await t.test('health, static và login CSRF',async()=>{
  assert.equal((await request('/api/health')).status,200);assert.equal((await request('/site.css')).status,200);assert.equal((await request('/api/bootstrap')).status,401);
  assert.equal((await request('/api/login',{method:'POST',body:{email:'owner@example.com',password}})).status,403);
  owner=await login('owner@example.com',password);const d=await use('/api/bootstrap');assert.equal(d.status,200);assert.equal(d.data.user.role,'owner');assert.equal(d.data.version,rel.version);
  assert.equal((await request('/api/sites',{method:'POST',body:{name:'Test',domain:'new.example'},cookie:owner.cookie})).status,403);
 });
 await t.test('Tạo nhân viên, website và nhiệm vụ',async()=>{
  let x=await use('/api/users','POST',{name:'Nhân viên Lan',email:'lan@example.com',password:'EmployeeStrong-2026!',role:'employee'});assert.equal(x.status,201,JSON.stringify(x.data));employeeId=x.data.id;
  x=await use('/api/sites','POST',{name:'Trang thử',domain:'marketing-test.online'});assert.equal(x.status,201);siteId=x.data.id;
  x=await use('/api/tasks','POST',{title:'Đăng 3 bài mới',site_id:siteId,assignee_id:employeeId,due_date:'2026-11-12',target_count:3});assert.equal(x.status,201);taskId=x.data.id;
  employee=await login('lan@example.com','EmployeeStrong-2026!');const d=await use('/api/bootstrap','GET',null,employee);assert.equal(d.data.tasks.length,1);assert.equal(d.data.users.length,1);
  assert.equal((await use('/api/tasks','POST',{title:'Hacking',site_id:siteId,assignee_id:employeeId,due_date:'2026-11-12'},employee)).status,403);
 });
 await t.test('Báo cáo bản nháp và nộp cuối ngày',async()=>{
  let x=await use('/api/reports','POST',{task_id:taskId,site_id:siteId,kind:'Đăng bài viết',quantity:3,note:'Đã đăng lên website',work_date:'2026-11-12'},employee);assert.equal(x.status,201,JSON.stringify(x.data));reportId=x.data.id;
  const ownData=await use('/api/bootstrap','GET',null,employee);assert.equal(ownData.data.reports.length,1);assert.equal(ownData.data.reports[0].status,'draft');
  assert.equal((await use(`/api/reports/${reportId}/submit`,'POST',{},employee)).status,200);assert.equal((await use(`/api/reports/${reportId}/submit`,'POST',{},employee)).status,400);
  const d=await use('/api/bootstrap');assert.equal(d.data.reports[0].status,'submitted');assert.equal(d.data.tasks.find(z=>z.id===taskId).status,'open');
 });
 await t.test('Phân quyền review và bằng chứng V2',async()=>{
  const unpriv=await use(`/api/reports/${reportId}/review`,'POST',{decision:'approved'},employee);assert([403,404].includes(unpriv.status));
  if(rel.version>=2){
   const x=await use(`/api/reports/${reportId}/review`,'POST',{decision:'approved'});assert.equal(x.status,200,JSON.stringify(x.data));const dash=await use('/api/bootstrap');assert.equal(dash.data.tasks.find(z=>z.id===taskId).status,'completed');
   const x2=await use('/api/reports','POST',{site_id:siteId,kind:'Chăm sóc nhóm',quantity:1},employee);assert.equal(x2.status,201);
   const proof=await use(`/api/reports/${x2.data.id}/proofs`,'POST',{type:'url',url:'https://marketing-test.online/post/123'},employee);assert.equal(proof.status,201);
   const fake='data:application/pdf;base64,'+Buffer.from('This is not a PDF','utf8').toString('base64');assert.equal((await use(`/api/reports/${x2.data.id}/proofs`,'POST',{type:'file',name:'not-pdf.pdf',data:fake},employee)).status,400);
  }else assert.equal((await use(`/api/reports/${reportId}/review`,'POST',{decision:'approved'})).status,404);
 });
 await t.test('Analytics V3',async()=>{
  const d=await use('/api/dashboard?from=2026-11-12&to=2026-11-12');if(rel.version>=3){assert.equal(d.status,200);assert.equal(d.data.totalTasks,1);assert.equal(d.data.approvedUnits,3);}else assert.equal(d.status,404);
 });
 await t.test('Việc lặp lại V4 không nhân bản',async()=>{
  const data={title:'Kiểm tra nội dung mỗi ngày',site_id:siteId,assignee_id:employeeId,cadence:'daily',weekday:-1,target_count:2};const r=await use('/api/recurrences','POST',data);if(rel.version>=4){assert.equal(r.status,201);const x=await use('/api/recurrences/generate','POST',{date:'2026-11-12'});assert.equal(x.status,200);assert.equal(x.data.added,1);const y=await use('/api/recurrences/generate','POST',{date:'2026-11-12'});assert.equal(y.data.added,0);}else assert.equal(r.status,404);
 });
 await t.test('Webhook HMAC và chống trùng V5',async()=>{
  const r=await use('/api/integrations','POST',{site_id:siteId,label:'CMS thử nghiệm'});if(rel.version<5)return assert.equal(r.status,404);
  assert.equal(r.status,201);const payload={event_id:'article-42',kind:'article.published',url:'https://marketing-test.online/post/123',actor:'Lan',happened_at:'2026-11-12T06:00:00.000Z'};const str=JSON.stringify(payload),timestamp=String(Math.floor(Date.now()/1000)),sign='sha256='+crypto.createHmac('sha256',r.data.secret).update(timestamp+'.'+str).digest('hex');
  const httpReq=async(signature)=>{const response=await fetch(rootUrl.url+'/api/webhooks/'+r.data.id,{method:'POST',headers:{'content-type':'application/json','x-thongke-timestamp':timestamp,'x-thongke-signature':signature},body:str});return {code:response.status,data:await response.json()};};
  assert.equal((await httpReq('sha256='+'0'.repeat(64))).code,401);const first=await httpReq(sign);assert.equal(first.code,201,JSON.stringify(first.data));const second=await httpReq(sign);assert.equal(second.code,200);assert.equal(second.data.duplicate,true);
  const data=await use('/api/bootstrap');assert.equal(data.data.events.length,1);
 });
 await t.test('KPI V6, digest V7',async()=>{
  const r=await use('/api/kpis','POST',{title:'Mục tiêu tháng',metric:'approved_units',target_value:20,site_id:siteId,user_id:employeeId,start_date:'2026-11-01',end_date:'2026-11-30'});assert.equal(r.status,rel.version>=6?201:404);if(rel.version>=6){const d=await use('/api/bootstrap');assert.equal(d.data.kpis[0].actual,3);}
  const d=await use('/api/digest?date=2026-11-12');assert.equal(d.status,rel.version>=7?200:404);if(rel.version>=7)assert(d.data.summary.includes('báo cáo'));
 });
 await t.test('Số liệu V8 và chiến dịch V9',async()=>{
  let r=await use('/api/metrics','POST',{site_id:siteId,day:'2026-11-12',source:'manual',metric:'page_views',value:210});assert.equal(r.status,rel.version>=8?200:404);
  r=await use('/api/campaigns','POST',{name:'Khai giảng',start_date:'2026-11-01',end_date:'2026-11-30',budget:200000,actual_cost:50000,leads:8});assert.equal(r.status,rel.version>=9?201:404);
 });
 await t.test('Nhật ký V10 và bảo vệ tài nguyên',async()=>{
  const r=await use('/api/audit');assert.equal(r.status,rel.version>=10?200:404);assert.equal((await request('/secret.env')).status,404);assert.equal((await use('/api/proofs/999/file')).status,404);
  assert.equal((await use('/api/logout','POST',{})).status,200);assert.equal((await use('/api/bootstrap')).status,401);
 });
 }finally{await new Promise(ok=>server.close(ok));db.close();fs.rmSync(temp,{recursive:true,force:true});}
});
let employeeId;
