'use strict';
const op=require('../src/operations');try{console.log(JSON.stringify(op.generateRecurrences(process.argv[2]||undefined),null,2));}catch(e){console.error('Không tạo được nhiệm vụ:',e.message);process.exitCode=1;}
