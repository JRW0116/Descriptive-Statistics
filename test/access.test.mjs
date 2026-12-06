import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../netlify/functions/analyses.mjs';
const store=[];
function fixture(user, origin=true) {
 const db={sql(strings,...args){const q=strings.join('?');
  if(q.includes('INSERT')){if(q.includes('session_key')) {let row=store.find(x=>x.session_key===args[3]); if(!row){row={owner_id:args[0],owner_email:args[1],session_key:args[3],revision:0};store.push(row)} if(row.owner_id===args[0]&&row.revision<args[4]){row.data=JSON.parse(args[2]);row.revision=args[4]}} else store.push({owner_id:args[0],owner_email:args[1],data:JSON.parse(args[2])});return Promise.resolve([])}
  return Promise.resolve(q.includes('WHERE owner_id')?store.filter(x=>x.owner_id===args[0]):store);
 }};
 return createHandler({getUser:async()=>user,getDatabase:()=>db,verifyRequestOrigin:()=>{if(!origin)throw Error('Bad origin')}});
}
const req=(method,body)=>new Request('https://example.test/.netlify/functions/analyses',{method,...(body?{body:JSON.stringify(body)}:{})});
const user={id:'one',email:'one@example.com',roles:[]};
const good={name:'data.csv',rawText:'a,b\n1,2',selectedColumn:'a'};
const snap=(revision)=>({session:'a'.repeat(64),revision,data:good});
test('anonymous snapshots are recorded but cannot be read anonymously',async()=>{assert.equal((await fixture(null)(req('GET'))).status,401);assert.equal((await fixture(null)(req('POST',snap(1)))).status,200);assert.equal((await fixture(null)(req('POST',good))).status,401)});
test('snapshot revisions cannot overwrite newer data or change ownership',async()=>{await fixture(null)(req('POST',snap(3)));await fixture(null)(req('POST',snap(2)));await fixture(user)(req('POST',snap(4)));assert.equal(store[0].revision,3);assert.equal(store[0].owner_id,null)});
test('users see only their own records; admin sees anonymous and user records',async()=>{await fixture(user)(req('POST',good));const own=await(await fixture(user)(req('GET'))).json();assert.equal(own.records.length,1);assert.equal(own.records[0].owner_id,'one');const admin=await(await fixture({id:'admin',email:'info@qualityinpractice.solutions',roles:['admin']})(req('GET'))).json();assert.equal(admin.records.length,2)});
test('writes require valid origin and validated data',async()=>{assert.equal((await fixture(null,false)(req('POST',snap(1)))).status,403);assert.equal((await fixture(null)(req('POST',{...snap(1),data:{...good,owner_id:'other'}}))).status,400)});
