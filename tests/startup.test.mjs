import test from 'node:test';
import assert from 'node:assert/strict';

test('changing a hearing URL before the initial fetch completes does not render missing data', async () => {
  const saved = Object.fromEntries(['document','window','location','localStorage','fetch'].map(k=>[k,globalThis[k]]));
  const handlers = new Map(), started = Promise.withResolvers(), pending = Promise.withResolvers();
  const node = { innerHTML:'', textContent:'' };
  const oldError=console.error;
  globalThis.document={querySelector:()=>node,querySelectorAll:()=>[],addEventListener:()=>{},documentElement:{lang:'en'}};
  globalThis.window={addEventListener:(name,callback)=>handlers.set(name,callback)};
  globalThis.location={hash:'#briefing?hearing=huang-ai-exports-2026-12-03&lang=en',pathname:'/'};
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
  globalThis.fetch=()=>{started.resolve();return pending.promise;};
  console.error=()=>{};
  const app=import('../src/app.js');
  try {
    await started.promise;
    assert.equal(typeof handlers.get('hashchange'),'function');
    assert.doesNotThrow(()=>handlers.get('hashchange')());
  } finally {
    pending.reject(new Error('End controlled loading test'));
    await app;
    console.error=oldError;
    for(const [key,value] of Object.entries(saved)) {
      if(value===undefined) delete globalThis[key]; else globalThis[key]=value;
    }
  }
});
