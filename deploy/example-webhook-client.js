// Mau code cho website dang bai: gui su kien sau khi noi dung duoc xuat ban THANH CONG.
// Quan trong: secret phai nam trong bien moi truong cua website nguon, khong nhung vao frontend.
'use strict';
const crypto=require('node:crypto');
async function sendPublication({url,secret,articleUrl,articleId,author}){
  const timestamp=String(Math.floor(Date.now()/1000));
  const payload=JSON.stringify({event_id:`publish-${articleId}`,kind:'article.published',external_id:String(articleId),url:articleUrl,actor:author,happened_at:new Date().toISOString()});
  const signature='sha256='+crypto.createHmac('sha256',secret).update(timestamp+'.'+payload).digest('hex');
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-thongke-timestamp':timestamp,'x-thongke-signature':signature},body:payload});
  if(!response.ok)throw Error('Thongke webhook: '+response.status);
  return response.json();
}
module.exports={sendPublication};
