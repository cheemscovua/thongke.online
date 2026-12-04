'use strict';
const fs=require('node:fs'),path=require('node:path');
let v=10;try{v=JSON.parse(fs.readFileSync(path.join(__dirname,'..','release.json'),'utf8')).version||10;}catch{}
if(process.env.APP_RELEASE_VERSION)v=Number(process.env.APP_RELEASE_VERSION)||v;
const features={core:1,evidence:2,analytics:3,recurring:4,webhooks:5,kpis:6,ai:7,metrics:8,campaigns:9,production:10};
const has=x=>v>=features[x];
module.exports={version:v,features,has};
