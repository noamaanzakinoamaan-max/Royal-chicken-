const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const url=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_PUBLISHABLE_KEY;
if(!url || !key) throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required for a hosted build.');
const parsed=new URL(url);
if(parsed.protocol!=='https:' || !parsed.hostname.endsWith('.supabase.co') || parsed.username || parsed.password) throw new Error('SUPABASE_URL must be an HTTPS Supabase project URL.');
if(!key.startsWith('sb_publishable_') && !key.startsWith('eyJ')) throw new Error('Supply a Supabase publishable/anon key, never a secret or service-role key.');
// Reject JWT service-role keys even if supplied accidentally.
if(key.startsWith('eyJ')) { let payload; try {payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString())} catch {throw new Error('Invalid anon key');} if(payload.role!=='anon') throw new Error('Only an anon key is permitted in a browser build.'); }
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist',{recursive:true});
fs.cpSync('public','dist',{recursive:true});
esbuild.buildSync({entryPoints:['src/supabase-backend.js'],bundle:true,minify:true,platform:'browser',format:'iife',outfile:'dist/backend.js',define:{__SUPABASE_URL__:JSON.stringify(parsed.origin),__SUPABASE_PUBLISHABLE_KEY__:JSON.stringify(key)}});
const index=path.join('dist','index.html');
fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace('<script src="/app.js"></script>','<script src="/backend.js"></script><script src="/app.js"></script>'));
console.log('Hosted build created in dist/');
