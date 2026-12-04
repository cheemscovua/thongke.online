'use strict';
const fs=require('node:fs'),path=require('node:path'),{backup}=require('node:sqlite'),{db}=require('../src/db'),cfg=require('../src/config');
async function main(){const date=new Date().toISOString().replace(/[:.]/g,'-'),destination=path.join(cfg.dataDir,'backups','thongke-'+date+'.sqlite');// node:sqlite backup() co tu Node 22.16; ban cu hon dung VACUUM INTO (ban sao nhat quan)
 if(typeof backup==='function')await backup(db,destination);else db.exec(`VACUUM INTO '${destination.replace(/'/g,"''")}'`);fs.chmodSync(destination,0o600);
 // Proofs luu rieng: ban sao de dang nén cho di chuyen, khong copy cac file .env.
 const src=path.join(cfg.dataDir,'evidence');const images=path.join(cfg.dataDir,'backups','evidence-'+date);fs.cpSync(src,images,{recursive:true});
 const files=fs.readdirSync(path.join(cfg.dataDir,'backups')).filter(x=>x.startsWith('thongke-')&&x.endsWith('.sqlite')).sort().reverse();for(const old of files.slice(14)){const suffix=old.slice('thongke-'.length,-'.sqlite'.length);fs.rmSync(path.join(cfg.dataDir,'backups',old),{force:true});fs.rmSync(path.join(cfg.dataDir,'backups','evidence-'+suffix),{recursive:true,force:true});}
 console.log('Da sao luu SQLite:',destination,'\nVa thu muc chung minh:',images,'\nChi giu 14 ban gan nhat.');}
main().catch(e=>{console.error(e);process.exitCode=1;});
