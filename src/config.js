'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
function loadDotenv(){const f=path.join(root,'.env');if(!fs.existsSync(f))return;for(const ln of fs.readFileSync(f,'utf8').split(/\r?\n/)){const x=ln.trim();if(!x||x.startsWith('#'))continue;const at=x.indexOf('=');if(at<1)continue;let k=x.slice(0,at).trim(),v=x.slice(at+1).trim();if(v.startsWith('"')&&v.endsWith('"'))v=v.slice(1,-1);if(!(k in process.env))process.env[k]=v;}}
loadDotenv();
const env=process.env;const isProd=env.NODE_ENV==='production';
const dataDir=path.resolve(env.DATA_DIR||path.join(root,'storage'));fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
for(const name of ['evidence','backups'])fs.mkdirSync(path.join(dataDir,name),{recursive:true,mode:0o700});
let secret=env.SESSION_SECRET||'';
if(!secret&&!isProd){const f=path.join(dataDir,'.session-secret');if(fs.existsSync(f))secret=fs.readFileSync(f,'utf8').trim();else{secret=crypto.randomBytes(48).toString('hex');fs.writeFileSync(f,secret,{mode:0o600});}}
if(secret.length<32)throw Error('SESSION_SECRET phai >= 32 ky tu (production)');
module.exports={root,dataDir,secret,isProd,host:env.HOST||'127.0.0.1',port:Number(env.PORT||3126),publicUrl:(env.PUBLIC_URL||'http://localhost:3126').replace(/\/$/,''),aiKey:env.OPENAI_API_KEY||'',aiModel:env.OPENAI_MODEL||'gpt-4.1-mini',ga4Property:env.GA4_PROPERTY_ID||'',googleCredential:env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH||'',youtubeKey:env.YOUTUBE_API_KEY||'',youtubeChannel:env.YOUTUBE_CHANNEL_ID||''};
