import { createClient } from '@supabase/supabase-js';

// This client only contains a publishable key. All authorization belongs to Postgres RLS.
// Keeping the session in memory avoids persistent bearer tokens in browser storage.
const client = createClient(__SUPABASE_URL__, __SUPABASE_PUBLISHABLE_KEY__, {
  auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false }
});
let context = null;

function value(result) {
  if (result.error) throw new Error(result.error.message || 'Request failed');
  return result.data;
}
function body(options) { return options?.body ? JSON.parse(options.body) : {}; }
async function getContext() {
  const {data, error} = await client.auth.getUser();
  if (error || !data.user) throw new Error('Please sign in');
  if (context?.user.id === data.user.id) return context;
  const memberships = value(await client.from('memberships').select('shop_id,role,shops(id,name,status,subscription_end)').eq('user_id',data.user.id));
  if (memberships.length !== 1 || !memberships[0].shops) {
    throw new Error('Your account needs exactly one shop membership. Contact your administrator.');
  }
  context = {user:data.user, membership:memberships[0]};
  return context;
}
function sale(row) {
  return { ...row, amount:Number(row.total), payment:({cash:'Cash',upi:'UPI',card:'Card'})[row.payment_method],
    status:'Completed', created_at:row.created_at.slice(0,19).replace('T',' ') };
}
async function request(path, options={}) {
  const params=body(options);
  if (path === '/login') {
    context = null;
    const result=await client.auth.signInWithPassword({email:String(params.email||'').trim().toLowerCase(),password:String(params.password||'')});
    value(result);
    try { return await request('/me'); } catch (e) { await client.auth.signOut(); throw e; }
  }
  if (path === '/logout') { context=null; value(await client.auth.signOut()); return {ok:true}; }
  const {user,membership}=await getContext();
  const shopId=membership.shop_id;
  if (path === '/me') return {id:user.id,shop_id:shopId,name:user.user_metadata?.name || user.email,role:membership.role,shop:membership.shops};
  if (path === '/dashboard') {
    const [salesResult,productsResult,customersResult]=await Promise.all([
      client.from('sales').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(1000),
      client.from('products').select('*').eq('shop_id',shopId).eq('active',true).order('name'),
      client.from('customers').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(1000)
    ]);
    const sales=value(salesResult).map(sale);
    const products=value(productsResult).map(p=>({...p,price:Number(p.price),cost:Number(p.cost),stock:Number(p.stock)}));
    const customers=value(customersResult).map(c=>({...c,credit:Number(c.credit)}));
    let suppliers=[], purchases=[], expenses=[];
    if(membership.role==='owner') {
      const [a,b,c]=await Promise.all([
        client.from('suppliers').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(1000),
        client.from('purchases').select('*,suppliers(name),products(name)').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(1000),
        client.from('expenses').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(1000)
      ]);
      suppliers=value(a); purchases=value(b); expenses=value(c);
    }
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const todaySales=value(salesResult).filter(s=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(s.created_at))===today);
    return {sales,products,customers,suppliers,purchases,expenses,subscription:membership.shops,summary:{revenue:todaySales.reduce((n,s)=>n+Number(s.total),0),orders:todaySales.length,customers:customers.length,stock:products.reduce((n,p)=>n+p.stock,0)}};
  }
  if (path === '/customers' && options.method==='POST') {
    value(await client.from('customers').insert({shop_id:shopId,name:String(params.name||'').trim(),phone:String(params.phone||'').trim()})); return {ok:true};
  }
  if (path === '/products' && options.method==='POST') {
    value(await client.from('products').insert({shop_id:shopId,name:String(params.name||'').trim(),price:Number(params.price),cost:Number(params.cost),stock:Number(params.stock)})); return {ok:true};
  }
  if (path === '/sales' && options.method==='POST') {
    const id=value(await client.rpc('create_sale',{p_shop:shopId,p_product:params.productId,p_quantity:Number(params.quantity),p_payment:String(params.payment||'').toLowerCase(),p_customer_name:params.customer||'Walk-in Customer'})); return {ok:true,id};
  }
  if (path === '/suppliers' && options.method==='POST') {
    value(await client.from('suppliers').insert({shop_id:shopId,name:String(params.name||'').trim(),phone:String(params.phone||'').trim()||null})); return {ok:true};
  }
  if (path === '/purchases' && options.method==='POST') {
    const id=value(await client.rpc('record_purchase',{p_shop:shopId,p_supplier:params.supplierId,p_product:params.productId,p_quantity:Number(params.quantity),p_unit_cost:Number(params.cost)})); return {ok:true,id};
  }
  if (path === '/expenses' && options.method==='POST') {
    const id=value(await client.rpc('record_expense',{p_shop:shopId,p_description:params.description,p_amount:Number(params.amount)})); return {ok:true,id};
  }
  if (path === '/payments' && options.method==='POST') {
    const id=value(await client.rpc('submit_payment',{p_shop:shopId,p_utr:params.utr})); return {ok:true,id};
  }
  if (path === '/payments') return value(await client.from('subscription_payments').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}));
  throw new Error('This feature is not available yet');
}
window.ChickenBackend={request,mode:'supabase'};
