"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, BarChart3,
  Bell, Boxes, ChevronDown, CircleHelp, ClipboardList, LayoutDashboard,
  Menu, Package, Plus, Search, Settings, ShoppingCart, Sparkles, Truck,
  Wallet, X
} from "lucide-react";

type Product = {
  id: number;
  sku: string;
  name: string;
  category: string;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
};

const starterProducts: Product[] = [
  { id: 1, sku: "SKU-1001", name: "无线蓝牙耳机", category: "数码配件", cost: 68, price: 129, stock: 86, minStock: 20 },
  { id: 2, sku: "SKU-1002", name: "便携保温杯 500ml", category: "生活用品", cost: 24, price: 59, stock: 12, minStock: 20 },
  { id: 3, sku: "SKU-1003", name: "桌面 LED 台灯", category: "家居用品", cost: 42, price: 89, stock: 34, minStock: 10 },
  { id: 4, sku: "SKU-1004", name: "Type-C 快充线", category: "数码配件", cost: 8, price: 25, stock: 7, minStock: 30 },
  { id: 5, sku: "SKU-1005", name: "帆布购物袋", category: "生活用品", cost: 9, price: 29, stock: 128, minStock: 25 },
  { id: 6, sku: "SKU-1006", name: "无线鼠标", category: "数码配件", cost: 32, price: 69, stock: 0, minStock: 10 }
];

const navItems = [
  { label: "经营总览", icon: LayoutDashboard },
  { label: "商品管理", icon: Package },
  { label: "库存管理", icon: Boxes },
  { label: "采购管理", icon: Truck },
  { label: "销售管理", icon: ShoppingCart },
  { label: "报表分析", icon: BarChart3 }
];

export default function Home() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [active, setActive] = useState("经营总览");
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [form, setForm] = useState({ name: "", sku: "", category: "其他", cost: "0", price: "0", stock: "0", minStock: "10" });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("openstock-products");
      if (saved) setProducts(JSON.parse(saved) as Product[]);
    } catch {
      // Keep the starter dataset if local storage is unavailable.
    }
  }, []);

  useEffect(() => {
    try { localStorage.setItem("openstock-products", JSON.stringify(products)); } catch { /* ignore storage errors */ }
  }, [products]);

  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStock = products.filter(p => p.stock === 0).length;
  const inventoryValue = products.reduce((sum, p) => sum + p.cost * p.stock, 0);
  const filtered = useMemo(() => products.filter(p =>
    [p.name, p.sku, p.category].some(v => v.toLowerCase().includes(query.toLowerCase()))
  ), [products, query]);

  function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return;
    const item: Product = {
      id: Date.now(), name: form.name.trim(), sku: form.sku.trim(),
      category: form.category, cost: Number(form.cost), price: Number(form.price),
      stock: Number(form.stock), minStock: Number(form.minStock)
    };
    setProducts(current => [item, ...current]);
    setForm({ name: "", sku: "", category: "其他", cost: "0", price: "0", stock: "0", minStock: "10" });
    setShowAdd(false);
  }

  function adjustStock(id: number, amount: number) {
    setProducts(current => current.map(p => p.id === id ? { ...p, stock: Math.max(0, p.stock + amount) } : p));
  }

  function exportCsv() {
    const rows = [["商品编号", "商品名称", "分类", "成本价", "销售价", "库存", "预警值"], ...products.map(p => [p.sku, p.name, p.category, String(p.cost), String(p.price), String(p.stock), String(p.minStock)])];
    const csv = "\uFEFF" + rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "openstock-products.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Boxes size={21} /></div><div><strong>OpenStock</strong><span>AI INVENTORY</span></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="关闭菜单"><X size={18}/></button></div>
        <div className="workspace"><div className="workspace-avatar">O</div><div><b>我的工作空间</b><span>免费版 · 本地演示</span></div><ChevronDown size={15}/></div>
        <div className="nav-caption">工作台</div>
        <nav>{navItems.map(item => { const Icon = item.icon; return <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => { setActive(item.label); setMobileNav(false); }}><Icon size={18}/><span>{item.label}</span>{item.label === "库存管理" && lowStock + outOfStock > 0 && <i>{lowStock + outOfStock}</i>}</button>; })}</nav>
        <div className="sidebar-bottom"><button className="nav-item"><Settings size={18}/><span>系统设置</span></button><button className="nav-item"><CircleHelp size={18}/><span>帮助中心</span></button><div className="user-card"><div className="user-avatar">L</div><div><b>项目管理员</b><span>本地演示账户</span></div><ChevronDown size={15}/></div></div>
      </aside>

      <section className="main-area">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="打开菜单"><Menu/></button><div className="crumb">工作台 <span>/</span> <b>{active}</b></div><div className="top-actions"><div className="status-pill"><span/> 所有数据保存在本机</div><button className="icon-button" aria-label="通知"><Bell size={18}/></button><div className="top-avatar">L</div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">星期一 · 经营管理</div><h1>{active}</h1><p>欢迎回来，今天也来看看店铺的经营情况。</p></div><div className="heading-actions"><button className="btn btn-secondary" onClick={exportCsv}><ArrowDownToLine size={16}/> 导出商品</button><button className="btn btn-primary" onClick={() => setShowAdd(true)}><Plus size={17}/> 新增商品</button></div></div>

          <div className="notice"><Sparkles size={17}/><span><b>OpenStock AI</b> 正在为小微企业打造简单、清晰、可靠的库存管理体验。</span><button onClick={() => setActive("报表分析")}>了解报表 <span>→</span></button></div>

          <div className="stat-grid">
            <article className="stat-card"><div className="stat-top"><span>商品种类</span><div className="stat-icon violet"><Package size={18}/></div></div><strong>{products.length}</strong><small>当前商品档案数量</small><div className="stat-foot"><span className="neutral">实时统计</span><span>件</span></div></article>
            <article className="stat-card"><div className="stat-top"><span>库存总量</span><div className="stat-icon blue"><Boxes size={18}/></div></div><strong>{products.reduce((s,p)=>s+p.stock,0).toLocaleString("zh-CN")}</strong><small>所有商品当前库存</small><div className="stat-foot"><span className="neutral">实时统计</span><span>件</span></div></article>
            <article className="stat-card"><div className="stat-top"><span>库存成本金额</span><div className="stat-icon green"><Wallet size={18}/></div></div><strong>¥{inventoryValue.toLocaleString("zh-CN", {maximumFractionDigits: 2})}</strong><small>按商品成本价估算</small><div className="stat-foot"><span className="positive">库存资产</span><span>CNY</span></div></article>
            <article className="stat-card"><div className="stat-top"><span>库存预警</span><div className="stat-icon orange"><AlertTriangle size={18}/></div></div><strong>{lowStock + outOfStock}</strong><small>{lowStock} 种低库存 · {outOfStock} 种缺货</small><div className="stat-foot"><span className={lowStock + outOfStock ? "warning" : "positive"}>{lowStock + outOfStock ? "需要关注" : "库存正常"}</span><span>种</span></div></article>
          </div>

          <div className="quick-grid">
            <button onClick={() => setShowAdd(true)}><div className="quick-icon purple"><Plus/></div><span><b>新增商品</b><small>建立商品档案</small></span></button>
            <button onClick={() => setActive("采购管理")}><div className="quick-icon blue"><ArrowDownToLine/></div><span><b>采购入库</b><small>登记采购商品</small></span></button>
            <button onClick={() => setActive("销售管理")}><div className="quick-icon green"><ArrowUpFromLine/></div><span><b>销售出库</b><small>登记销售订单</small></span></button>
            <button onClick={exportCsv}><div className="quick-icon amber"><ClipboardList/></div><span><b>导出数据</b><small>下载商品清单</small></span></button>
          </div>

          <section className="panel">
            <div className="panel-heading"><div><h2>商品库存</h2><p>查看商品信息、库存数量和预警状态</p></div><div className="table-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索商品名称或编号"/></label><button className="btn btn-secondary compact" onClick={exportCsv}>导出 CSV</button></div></div>
            <div className="table-wrap"><table><thead><tr><th>商品</th><th>商品编号</th><th>分类</th><th>成本价</th><th>销售价</th><th>当前库存</th><th>库存状态</th><th>快捷调整</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-cell"><div className="product-thumb"><Package size={17}/></div><b>{p.name}</b></div></td><td className="muted mono">{p.sku}</td><td><span className="category-tag">{p.category}</span></td><td>¥{p.cost.toFixed(2)}</td><td>¥{p.price.toFixed(2)}</td><td><b>{p.stock}</b><span className="muted"> 件</span></td><td>{p.stock === 0 ? <span className="stock-badge danger">缺货</span> : p.stock <= p.minStock ? <span className="stock-badge warning">库存偏低</span> : <span className="stock-badge good">库存充足</span>}</td><td><div className="adjust-actions"><button onClick={()=>adjustStock(p.id,-1)} aria-label="减少库存">−</button><button onClick={()=>adjustStock(p.id,1)} aria-label="增加库存">+</button></div></td></tr>)}</tbody></table>{filtered.length===0 && <div className="empty-state">没有找到匹配的商品</div>}</div>
            <div className="panel-footer">共 {filtered.length} 条商品记录 <span>提示：当前为本地演示数据，可新增商品并调整库存。</span></div>
          </section>
          <footer className="footer"><span>© 2026 OpenStock AI</span><span>开源 · 自托管 · 为小微企业而设计</span><span>v0.1.0-preview</span></footer>
        </div>
      </section>

      {showAdd && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowAdd(false);}}><section className="modal"><div className="modal-head"><div><h2>新增商品</h2><p>填写商品基本信息，建立库存档案。</p></div><button className="icon-button" onClick={()=>setShowAdd(false)} aria-label="关闭"><X/></button></div><form onSubmit={addProduct}><div className="form-grid"><label>商品名称<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="例如：无线键盘"/></label><label>商品编号<input required value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})} placeholder="例如：SKU-1007"/></label><label>商品分类<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>数码配件</option><option>生活用品</option><option>家居用品</option><option>食品饮料</option><option>其他</option></select></label><label>成本价（元）<input type="number" min="0" step="0.01" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}/></label><label>销售价（元）<input type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>初始库存<input type="number" min="0" step="1" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></label><label>库存预警值<input type="number" min="0" step="1" value={form.minStock} onChange={e=>setForm({...form,minStock:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={()=>setShowAdd(false)}>取消</button><button type="submit" className="btn btn-primary"><Plus size={16}/> 保存商品</button></div></form></section></div>}
    </main>
  );
}