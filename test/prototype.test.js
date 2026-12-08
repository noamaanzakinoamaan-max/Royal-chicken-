const {test,after,before}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const dbPath=path.join(__dirname,`test-${process.pid}.db`);
const port=36000+Math.floor(Math.random()*10000);let server,cookie;
async function request(path,options={}) {let r=await fetch(`http://127.0.0.1:${port}${path}`,{...options,headers:{'Content-Type':'application/json',...(cookie?{cookie}:{}),...(options.headers||{})}}); return r;}
before(async()=>{server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(port),DB_PATH:dbPath,DEMO_MODE:'true'},stdio:'ignore'});for(let i=0;i<100;i++){try{await request('/api/dashboard');return}catch{await new Promise(r=>setTimeout(r,50))}}throw Error('server failed to start')});
after(async()=>{server?.kill();await new Promise(r=>server?.once('exit',r));for(const suffix of ['','-wal','-shm'])try{fs.unlinkSync(dbPath+suffix)}catch{}});
test('unauthenticated requests are rejected',async()=>{assert.equal((await request('/api/dashboard')).status,401)});
test('login rejects invalid credentials and creates a session',async()=>{let r=await request('/api/login',{method:'POST',body:JSON.stringify({email:'owner@chickenos.demo',password:'wrong'})});assert.equal(r.status,401);r=await request('/api/login',{method:'POST',body:JSON.stringify({email:'owner@chickenos.demo',password:'chickenos123'})});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0]});
test('sale decrements stock and rejects invalid quantities',async()=>{let d=await (await request('/api/dashboard')).json();let product=d.products[0];let r=await request('/api/sales',{method:'POST',body:JSON.stringify({productId:product.id,quantity:1,payment:'Cash'})});assert.equal(r.status,200);d=await (await request('/api/dashboard')).json();assert.equal(d.products[0].stock,product.stock-1);r=await request('/api/sales',{method:'POST',body:JSON.stringify({productId:product.id,quantity:-1,payment:'Cash'})});assert.equal(r.status,400)});
test('expired subscription blocks sale while renewal screen stays available',async()=>{const db=new DatabaseSync(dbPath);db.prepare("UPDATE shops SET subscription_end='2000-01-01' WHERE id=1").run();db.close();let r=await request('/api/sales',{method:'POST',body:JSON.stringify({productId:1,quantity:1,payment:'Cash'})});assert.equal(r.status,403);assert.equal((await request('/api/payments')).status,200)});
