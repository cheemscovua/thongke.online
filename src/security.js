'use strict';
const crypto=require('node:crypto'),{db}=require('./db'),cfg=require('./config');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const rand=(n=24)=>crypto.randomBytes(n).toString('hex');
function hashPassword(pass,salt){return new Promise((resolve,reject)=>crypto.scrypt(pass,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1},(e,b)=>e?reject(e):resolve(b.toString('hex'))));}
function equal(a,b){let aa=Buffer.from(String(a||'')),bb=Buffer.from(String(b||''));return aa.length===bb.length&&crypto.timingSafeEqual(aa,bb);}
function getCookies(req){let out={};for(let el of (req.headers.cookie||'').split(';')){let p=el.indexOf('=');if(p>0){try{out[el.slice(0,p).trim()]=decodeURIComponent(el.slice(p+1).trim());}catch{}}}return out;}
function cookie(k,v,age,strict=false){return `${k}=${encodeURIComponent(v)}; Path=/; HttpOnly; SameSite=${strict?'Strict':'Lax'}${cfg.isProd?'; Secure':''}; Max-Age=${age}`;}
function publicCsrf(){const nonce=rand(18);return nonce+'.'+crypto.createHmac('sha256',cfg.secret).update(nonce).digest('hex');}
function checkPublicCsrf(token){if(typeof token!=='string'||!/^[a-f0-9]{36}\.[a-f0-9]{64}$/.test(token))return false;const [n,m]=token.split('.');return equal(m,crypto.createHmac('sha256',cfg.secret).update(n).digest('hex'));}
function getSession(req){const tok=getCookies(req).thongke_session;if(!tok||!/^[a-f0-9]{64}$/.test(tok))return null;const s=db.prepare('SELECT s.hash,s.csrf,s.expires_at,u.id,u.name,u.email,u.role,u.active FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=?').get(sha(tok));return s&&s.active&&s.expires_at>Date.now()?s:null;}
function createSession(user){const token=rand(32),csrf=rand(20);db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());db.prepare('INSERT INTO sessions(hash,user_id,csrf,expires_at) VALUES(?,?,?,?)').run(sha(token),user.id,csrf,Date.now()+7*24*3600*1000);return {token,csrf};}
function destroySession(req){const tok=getCookies(req).thongke_session;if(tok)db.prepare('DELETE FROM sessions WHERE hash=?').run(sha(tok));}
const attempts=new Map();function limit(key,max,windowMs){const t=Date.now();let x=attempts.get(key);if(!x||x.until<t)x={until:t+windowMs,count:0};x.count++;attempts.set(key,x);if(attempts.size>3000){for(const [k,v] of attempts)if(v.until<t)attempts.delete(k);}return x.count<=max;}
function enc(v){const key=crypto.createHash('sha256').update(cfg.secret).digest(),iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv),z=Buffer.concat([c.update(v,'utf8'),c.final()]);return [iv.toString('hex'),c.getAuthTag().toString('hex'),z.toString('hex')].join('.');}
function dec(s){const [v,t,z]=s.split('.'),key=crypto.createHash('sha256').update(cfg.secret).digest(),c=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(v,'hex'));c.setAuthTag(Buffer.from(t,'hex'));return Buffer.concat([c.update(Buffer.from(z,'hex')),c.final()]).toString('utf8');}
module.exports={sha,rand,hashPassword,equal,getCookies,cookie,publicCsrf,checkPublicCsrf,getSession,createSession,destroySession,limit,enc,dec};
