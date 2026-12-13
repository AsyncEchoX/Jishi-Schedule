const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../app/read.js','utf8');
const course={KCM:'物理',SKXQ:'2',KSJC:'3',JSJC:'4',JASMC:'A',SKJS:'陈老师/123,张老师/456',SKZC:'101011',KBID:'c1'};
const change={...course,SKZC:'001000',XSKZC:'000100',XSKXQ:'1',XKSJC:'1',XJSJC:'2',XJASMC:'B'};
const base={dqxnxq:[{DM:'2026-2027-1'}],cxxljc:[{XQKSRQ:'2026-09-07 00:00:00',ZZC:'19'}],cxxszhxqkb:[course],xsdkkc:[change],xswpkc:[]};
async function run(override={},term='',origin='https://iedu.jlu.edu.cn'){
 const data={...base,...override},window={},calls=[];
 const fetch=async(url,opt)=>{
   const k=url.split('/').at(-1).split('.')[0];
   calls.push([url,opt.body]);assert.equal(opt.credentials,'same-origin');assert.match(url,/^\/jwapp\/sys\/wdkb\/modules\//);
   if(!data[k])throw Error();
   return {ok:true,json:async()=>({code:0,datas:{[k]:{rows:data[k],totalSize:override.truncated&&k==='cxxszhxqkb'?8:-1}}})};
 };
 const active=vm.runInNewContext(code.replace('__TERM__',term),{window,fetch,AbortController,setTimeout,clearTimeout,URLSearchParams,location:{origin,pathname:'/jwapp/sys/wdkb/*default/index.do'},TextEncoder,btoa});
 if(!active){assert.equal(calls.length,0);return null}
 await new Promise(r=>setTimeout(r,15));
 const result=JSON.parse(Buffer.from(window.__jishiResult,'base64').toString('utf8'));
 if(term){assert.ok(!calls.some(c=>c[0].includes('dqxnxq')));assert.ok(calls.some(c=>c[1]==='XNXQDM='+term))}
 return result;
}
(async()=>{
 let a=await run();
 assert.equal(a.start,'2026-09-07');assert.equal(a.courses.length,2);assert.deepEqual(a.courses[0].weeks,[1,5,6]);assert.equal(a.courses[0].teacher,'陈老师、张老师');
 assert.deepEqual(a.courses[1].weeks,[4]);assert.equal(a.courses[1].room,'B');assert.equal(a.courses[1].d,1);
 assert.ok(!JSON.stringify(a).includes('123'));
 a=await run({xsdkkc:[{...course,SKZC:'100000',TKLXDM_DISPLAY:'停课'}]},'2025-2026-2');
 assert.deepEqual(a.courses[0].weeks,[3,5,6]);assert.equal(a.term,'2025-2026-2');
 a=await run({xsdkkc:[{...course,SKZC:'000010',XJASMC:'C'}]});
 assert.equal(a.courses[1].room,'C');assert.deepEqual(a.courses[1].weeks,[5]);
 a=await run({cxxljc:null,cxjcs:base.cxxljc,xsdkkc:null,xswpkc:[{}]});
 assert.equal(a.start,'2026-09-07');assert.equal(a.notes.length,2);
 assert.ok((await run({truncated:true})).error);assert.ok((await run({cxxszhxqkb:[]})).error);
 assert.ok((await run({cxxszhxqkb:[{...course,SKZC:'xxx'}]})).error);
 assert.equal(await run({},'','https://cas.jlu.edu.cn'),null);
 console.log('PASS: JLU sample responses, term selection, calendar fallback, masks, move, cancellation, room change, partial response, empty result and origin restriction');
})().catch(e=>{console.error(e);process.exitCode=1});
