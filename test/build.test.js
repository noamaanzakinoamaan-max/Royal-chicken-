const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const env={...process.env,SUPABASE_URL:'https://example.supabase.co'};
test('hosted build rejects missing and secret keys',()=>{
  for(const key of ['', 'sb_secret_not_allowed']) {
    const r=spawnSync(process.execPath,['scripts/build.js'],{env:{...env,SUPABASE_PUBLISHABLE_KEY:key}});
    assert.notEqual(r.status,0);
  }
});
test('hosted build uses publishable configuration and includes adapter',()=>{
  const r=spawnSync(process.execPath,['scripts/build.js'],{env:{...env,SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'}});
  assert.equal(r.status,0,r.stderr.toString());
  assert.match(fs.readFileSync('dist/index.html','utf8'),/backend\.js/);
  assert.ok(fs.existsSync('dist/backend.js'));
});
