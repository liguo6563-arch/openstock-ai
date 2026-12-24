"use client";

import { useEffect, useState } from "react";
type Product={id:string;sku:string;name:string;stock:number;cost:string|number;price:string|number};
type Party={id:string;name:string};
type Line={productId:string;quantity:string;unitPrice:string};
type Order={id:string;orderNo:string;total:string|number;createdAt:string;lines:{quantity:number;unitPrice:string|number;product:{name:string;sku:string}}[];supplier?:Party|null;customer?:Party|null};
const money=(v:number|string)=>"¥"+Number(v).toLocaleString("zh-CN",{minimumFractionDigits:2,maximumFractionDigits:2});
export default function OrdersPage(){
 const [kind,setKind]=useState<"purchase"|"sales">("purchase");
 const [products,setProducts]=useState<Product[]>([]);
 const [parties,setParties]=useState<Party[]>([]);
 const [orders,setOrders]=useState<Order[]>([]);
 const [line,setLine]=useState<Line>({productId:"",quantity:"1",unitPrice:""});
 const [partyId,setPartyId]=useState("");
 const [note,setNote]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const api=kind==="purchase"?"/api/purchase-orders":"/api/sales-orders";
 async function load(){
  setLoading(true);setError("");
  try{
   const [p,o,party]=await Promise.all([
    fetch("/api/products",{credentials:"same-origin",cache:"no-store"}),
    fetch(api,{credentials:"same-origin",cache:"no-store"}),
    fetch(kind==="purchase"?"/api/suppliers":"/api/customers",{credentials:"same-origin",cache:"no-store"})
   ]);
   if([p,o,party].some(x=>x.status===401)){window.location.assign("/login");return;}
   const [pd,od,partyd]=await Promise.all([p.json(),o.json(),party.json()]);
   if(!p.ok||!o.ok||!party.ok)throw new Error("订单数据加载失败");
   setProducts(pd.products||[]);setOrders(od.orders||[]);setParties(partyd[kind==="purchase"?"suppliers":"customers"]||[]);
   if(!line.productId&&pd.products?.[0])setLine({productId:pd.products[0].id,quantity:"1",unitPrice:String(kind==="purchase"?pd.products[0].cost:pd.products[0].price)});
  }catch(e){setError(e instanceof Error?e.message:"加载失败");}finally{setLoading(false);}
 }
 useEffect(()=>{setLine({productId:"",quantity:"1",unitPrice:""});setPartyId("");void load();},[kind]);
 function chooseProduct(id:string){const p=products.find(x=>x.id===id);setLine(v=>({...v,productId:id,unitPrice:p?String(kind==="purchase"?p.cost:p.price):""}));}
 async function submit(e:React.FormEvent){
  e.preventDefault();setSaving(true);setError("");
  try{
   const response=await fetch(api,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({[kind==="purchase"?"supplierId":"customerId"]:partyId||null,lines:[{productId:line.productId,quantity:Number(line.quantity),unitPrice:Number(line.unitPrice)}],note})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"提交订单失败");
   setNote("");await load();
  }catch(e){setError(e instanceof Error?e.message:"提交失败");}finally{setSaving(false);}
 }
 return <main style={{maxWidth:1100,margin:"36px auto",padding:"0 20px",color:"#0f172a"}}>
  <a href="/" style={{color:"#475569",textDecoration:"none"}}>← 返回经营工作台</a>
  <header style={{margin:"24px 0"}}><div style={{fontSize:12,letterSpacing:2,color:"#64748b"}}>OPENSTOCK AI · ORDERS</div><h1 style={{fontSize:30,fontWeight:700,margin:"8px 0"}}>采购与销售订单</h1><p style={{color:"#64748b"}}>提交订单会同步更新库存及库存流水。</p></header>
  <div style={{display:"flex",gap:8,marginBottom:18}}>
   <button onClick={()=>setKind("purchase")} style={{padding:"10px 18px",borderRadius:8,border:"1px solid #cbd5e1",background:kind==="purchase"?"#0f172a":"white",color:kind==="purchase"?"white":"#334155"}}>采购订单</button>
   <button onClick={()=>setKind("sales")} style={{padding:"10px 18px",borderRadius:8,border:"1px solid #cbd5e1",background:kind==="sales"?"#0f172a":"white",color:kind==="sales"?"white":"#334155"}}>销售订单</button>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"minmax(260px,360px) 1fr",gap:20,alignItems:"start"}}>
   <form onSubmit={submit} style={{padding:20,border:"1px solid #e2e8f0",borderRadius:14,display:"grid",gap:13}}>
    <h2 style={{fontWeight:650,fontSize:18}}>新建{kind==="purchase"?"采购":"销售"}订单</h2>
    <label style={{display:"grid",gap:6,fontSize:13}}>往来单位<select value={partyId} onChange={e=>setPartyId(e.target.value)} style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}><option value="">不指定</option>{parties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label style={{display:"grid",gap:6,fontSize:13}}>商品<select required value={line.productId} onChange={e=>chooseProduct(e.target.value)} style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}><option value="">选择商品</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}（库存 {p.stock}）</option>)}</select></label>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
     <label style={{display:"grid",gap:6,fontSize:13}}>数量<input type="number" min="1" step="1" required value={line.quantity} onChange={e=>setLine(v=>({...v,quantity:e.target.value}))} style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}/></label>
     <label style={{display:"grid",gap:6,fontSize:13}}>单价<input type="number" min="0" step="0.01" required value={line.unitPrice} onChange={e=>setLine(v=>({...v,unitPrice:e.target.value}))} style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}/></label>
    </div>
    <label style={{display:"grid",gap:6,fontSize:13}}>备注<textarea rows={2} value={note} onChange={e=>setNote(e.target.value)} style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}/></label>
    <div style={{display:"flex",justifyContent:"space-between",padding:"12px 0",borderTop:"1px solid #e2e8f0"}}>订单金额 <b>{money(Math.max(0,Number(line.quantity)||0)*Math.max(0,Number(line.unitPrice)||0))}</b></div>
    {error&&<p style={{color:"#b91c1c",fontSize:13}}>{error}</p>}
    <button disabled={saving||!line.productId} style={{padding:11,border:0,borderRadius:8,background:"#2563eb",color:"white",fontWeight:600,opacity:saving||!line.productId?0.55:1}}>{saving?"提交中…":"确认并更新库存"}</button>
    <p style={{fontSize:12,color:"#94a3b8"}}>{kind==="purchase"?"提交后立即入库。":"提交前检查可用库存，提交后立即扣减。"}</p>
   </form>
   <section style={{border:"1px solid #e2e8f0",borderRadius:14,overflow:"hidden"}}>
    <div style={{padding:18,borderBottom:"1px solid #e2e8f0",display:"flex",justifyContent:"space-between"}}><b>最近{kind==="purchase"?"采购":"销售"}订单</b><span style={{fontSize:13,color:"#64748b"}}>{orders.length} 笔</span></div>
    {loading?<p style={{padding:20,color:"#64748b"}}>加载中…</p>:orders.length===0?<p style={{padding:24,color:"#64748b"}}>暂无订单</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr>{["订单编号","往来单位","商品明细","金额","日期"].map(x=><th key={x} style={{padding:12,textAlign:"left",background:"#f8fafc",color:"#64748b"}}>{x}</th>)}</tr></thead><tbody>{orders.map(o=><tr key={o.id}><td style={{padding:12,borderTop:"1px solid #eef2f7",whiteSpace:"nowrap"}}>{o.orderNo}</td><td style={{padding:12,borderTop:"1px solid #eef2f7"}}>{kind==="purchase"?o.supplier?.name||"—":o.customer?.name||"—"}</td><td style={{padding:12,borderTop:"1px solid #eef2f7"}}>{o.lines.map((l,i)=><div key={i}>{l.product.name} × {l.quantity}</div>)}</td><td style={{padding:12,borderTop:"1px solid #eef2f7",whiteSpace:"nowrap"}}>{money(o.total)}</td><td style={{padding:12,borderTop:"1px solid #eef2f7",whiteSpace:"nowrap"}}>{new Date(o.createdAt).toLocaleDateString("zh-CN")}</td></tr>)}</tbody></table></div>}
   </section>
  </div>
 </main>;
}
