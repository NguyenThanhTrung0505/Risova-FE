import test, {beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {authApi, getToken, listAll, request, setToken} from '../src/services/api.js';
import {normalizeOrder, normalizeUser} from '../src/services/workspace.js';

const tokens = new Map();
globalThis.sessionStorage = {getItem:key=>tokens.get(key)||null,setItem:(key,value)=>tokens.set(key,value),removeItem:key=>tokens.delete(key)};
globalThis.window = new EventTarget();
beforeEach(()=>{tokens.clear(); globalThis.window = new EventTarget();});
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});

test('login normalizes email and sends no previous bearer token, preserving password',async()=>{
  setToken('old-session');
  globalThis.fetch = async (url,options)=>{
    assert.equal(url,'/api/auth/login');
    assert.equal(options.headers.Authorization,undefined);
    assert.deepEqual(JSON.parse(options.body),{email:'demo@risova.local',password:' password '});
    return json({status:'success',data:{token:'new-session',user:{id:1}}});
  };
  assert.equal((await authApi.login(' DEMO@RISOVA.LOCAL ',' password ')).token,'new-session');
});
test('protected requests expire a rejected session and expose the server error',async()=>{
  let expired = false; window.addEventListener('risova:session-expired',()=>{expired=true;});
  setToken('expired');
  globalThis.fetch = async (_url,options)=>{assert.equal(options.headers.Authorization,'Bearer expired');return json({message:'Hết phiên'},401);};
  await assert.rejects(request('/users/me'),error=>error.status===401 && error.message==='Hết phiên');
  assert.equal(getToken(),null); assert.equal(expired,true);
});
test('a rejected old request cannot clear a newer login',async()=>{
  setToken('old'); globalThis.fetch = async ()=>{setToken('new');return json({message:'Hết phiên'},401);};
  await assert.rejects(request('/users/me')); assert.equal(getToken(),'new');
});
test('lists follow all pages and preserve existing query filters',async()=>{
  const urls=[];
  globalThis.fetch = async url=>{urls.push(url);const page=Number(new URL(url,'http://localhost').searchParams.get('page'));return json({data:{items:[{id:page}],pagination:{totalPages:3}}});};
  assert.deepEqual((await listAll('/work-orders?status=OPEN')).map(item=>item.id),[1,2,3]);
  assert.ok(urls.every(url=>url.includes('status=OPEN') && url.includes('limit=100')));
});
test('connection and abort errors do not appear as successful empty data',async()=>{
  globalThis.fetch = async ()=>{throw new TypeError('fetch failed');};
  await assert.rejects(request('/assets'),error=>error.status===0);
  const abort = new DOMException('Aborted','AbortError'); globalThis.fetch=async()=>{throw abort;};
  await assert.rejects(request('/assets'),error=>error===abort);
});
test('API relationships retain numeric IDs, checklist evidence and deadlines',()=>{
  const user=normalizeUser({id:4,fullName:'Kỹ thuật viên',userSpecialties:[{specialtyId:2,skillLevel:4}]});
  assert.equal(user.specialty_id,2);assert.equal(user.skill_level,4);assert.equal(user.id,4);
  const order=normalizeOrder({id:1,scheduledEnd:'2026-11-30T10:00:00Z',checklists:[{id:2,evidenceImageUrl:'https://example.com/photo.jpg'}]});
  assert.equal(order.due_date,'2026-11-30');assert.equal(order.checklists[0].image_url,'https://example.com/photo.jpg');
});
