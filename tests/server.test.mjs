import test from 'node:test';
import assert from 'node:assert/strict';
import { createStaticServer } from '../server/static.mjs';
test('Servidor entrega interface, assets e health check do Render',async()=>{
 const server=createStaticServer(); await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`;
 try {
  const page=await fetch(base); assert.equal(page.status,200);
  const html=await page.text(); assert.ok(html.includes('id="root"'));
  const asset=html.match(/src="([^"]+\.js)"/)[1]; assert.equal((await fetch(base+asset)).status,200);
  assert.equal((await (await fetch(base+'/api/health')).json()).engine,'typescript');
  assert.equal((await fetch(base+'/api/pipes',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/requirements.txt')).status,404);
 } finally {await new Promise(r=>server.close(r));}
});
