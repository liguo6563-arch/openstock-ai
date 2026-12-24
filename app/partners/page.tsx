"use client";

import { useEffect, useState } from "react";

type Partner = { id:string; name:string; contactName?:string|null; phone?:string|null; email?:string|null; address?:string|null; notes?:string|null };
type Kind = "suppliers" | "customers";
const blank = { name:"", contactName:"", phone:"", email:"", address:"", notes:"" };

export default function PartnersPage() {
  const [kind,setKind] = useState<Kind>("suppliers");
  const [items,setItems] = useState<Partner[]>([]);
  const [form,setForm] = useState(blank);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  async function load(selected:Kind) {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/"+selected,{credentials:"same-origin",cache:"no-store"});
      if(response.status===401){window.location.assign("/login");return;}
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"加载失败");
      setItems(data[selected]||[]);
    } catch(e) { setError(e instanceof Error?e.message:"加载失败"); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void load(kind);},[kind]);

  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response=await fetch("/api/"+kind,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"保存失败");
      setForm(blank); setMessage("保存成功"); await load(kind);
    } catch(e) {setError(e instanceof Error?e.message:"保存失败");}
    finally {setSaving(false);}
  }
  const field=(label:keyof typeof blank,title:string,type="text")=><label style={{display:"grid",gap:6,fontSize:13,color:"#475569"}}>{title}<input type={type} value={form[label]} onChange={e=>setForm(v=>({...v,[label]:e.target.value}))} style={{padding:"10px 12px",border:"1px solid #dbe2ea",borderRadius:8,color:"#0f172a"}} /></label>;

  return <main style={{maxWidth:1100,margin:"36px auto",padding:"0 20px",color:"#0f172a"}}>
    <a href="/" style={{color:"#475569",textDecoration:"none"}}>← 返回经营工作台</a>
    <header style={{margin:"24px 0"}}><div style={{fontSize:12,letterSpacing:2,color:"#64748b"}}>OPENSTOCK AI · PARTNERS</div><h1 style={{fontSize:30,fontWeight:700,margin:"8px 0"}}>客户与供应商</h1><p style={{color:"#64748b"}}>按工作空间隔离管理往来单位信息。</p></header>
    <div style={{display:"flex",gap:8,marginBottom:18}}>
      <button onClick={()=>setKind("suppliers")} style={{padding:"10px 18px",borderRadius:8,border:"1px solid #cbd5e1",background:kind==="suppliers"?"#0f172a":"white",color:kind==="suppliers"?"white":"#334155"}}>供应商</button>
      <button onClick={()=>setKind("customers")} style={{padding:"10px 18px",borderRadius:8,border:"1px solid #cbd5e1",background:kind==="customers"?"#0f172a":"white",color:kind==="customers"?"white":"#334155"}}>客户</button>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"minmax(260px,340px) 1fr",gap:20,alignItems:"start"}}>
      <form onSubmit={submit} style={{padding:20,border:"1px solid #e2e8f0",borderRadius:14,display:"grid",gap:13}}>
        <h2 style={{fontWeight:650,fontSize:18}}>新增{kind==="suppliers"?"供应商":"客户"}</h2>
        {field("name","单位名称")} {field("contactName","联系人")} {field("phone","联系电话","tel")} {field("email","电子邮箱","email")} {field("address","地址")}
        <label style={{display:"grid",gap:6,fontSize:13,color:"#475569"}}>备注<textarea value={form.notes} onChange={e=>setForm(v=>({...v,notes:e.target.value}))} rows={3} style={{padding:10,border:"1px solid #dbe2ea",borderRadius:8}}/></label>
        <button disabled={saving||!form.name.trim()} style={{padding:11,border:0,borderRadius:8,background:"#2563eb",color:"white",fontWeight:600,opacity:saving||!form.name.trim()?0.55:1}}>{saving?"保存中…":"保存资料"}</button>
      </form>
      <section style={{border:"1px solid #e2e8f0",borderRadius:14,overflow:"hidden"}}>
        <div style={{padding:18,borderBottom:"1px solid #e2e8f0",display:"flex",justifyContent:"space-between"}}><b>{kind==="suppliers"?"供应商档案":"客户档案"}</b><span style={{color:"#64748b",fontSize:13}}>{items.length} 条</span></div>
        {error&&<p style={{padding:14,color:"#b91c1c"}}>{error}</p>}{message&&<p style={{padding:"0 14px",color:"#15803d"}}>{message}</p>}
        {loading?<p style={{padding:20,color:"#64748b"}}>加载中…</p>:items.length===0?<p style={{padding:24,color:"#64748b"}}>暂无资料，请先新增。</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:14}}><thead><tr>{["单位名称","联系人","电话","邮箱","地址"].map(x=><th key={x} style={{textAlign:"left",padding:12,background:"#f8fafc",color:"#64748b"}}>{x}</th>)}</tr></thead><tbody>{items.map(p=><tr key={p.id}>{[p.name,p.contactName||"—",p.phone||"—",p.email||"—",p.address||"—"].map((x,i)=><td key={i} style={{padding:12,borderTop:"1px solid #eef2f7",whiteSpace:"nowrap"}}>{x}</td>)}</tr>)}</tbody></table></div>}
      </section>
    </div>
    <p style={{marginTop:20,color:"#94a3b8",fontSize:12}}>此版本支持新增和查询；编辑、停用及导入功能仍在开发中。</p>
  </main>;
}
