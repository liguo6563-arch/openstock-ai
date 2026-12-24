"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, BarChart3,
  Bell, Boxes, ChevronDown, CircleHelp, ClipboardList, LayoutDashboard,
  Menu, Package, Plus, Search, Settings, ShoppingCart, Sparkles, Truck,
  Wallet, X, ArrowLeftRight, Pencil, Archive
} from "lucide-react";

type Product = {
  id: string; sku: string; name: string; category: string;
  cost: number; price: number; stock: number; minStock: number;
};
type Transaction = {
  id: string; kind: "采购入库" | "销售出库"; date: string;
  sku: string; productName: string; quantity: number;
  unitPrice: number; amount: number;
};



const navItems = [
  { label: "经营总览", icon: LayoutDashboard },
  { label: "商品管理", icon: Package },
  { label: "库存管理", icon: Boxes },
  { label: "采购管理", icon: Truck },
  { label: "销售管理", icon: ShoppingCart },
  { label: "库存流水", icon: ArrowLeftRight },
  { label: "报表分析", icon: BarChart3 }
];

const money = (n: number) => "¥" + n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
type ProductApiRecord = { id: string; sku: string; name: string; category: string; cost: string | number; price: string | number; stock: number; minStock: number };
type MovementApiRecord = { id: string; type: string; createdAt: string | Date; quantity: number; unitPrice: string | number; amount: string | number; product?: { sku: string; name: string } | null };
const mapProduct = (p: ProductApiRecord): Product => ({ id: String(p.id), sku: p.sku, name: p.name, category: p.category, cost: Number(p.cost), price: Number(p.price), stock: p.stock, minStock: p.minStock });
const mapMovement = (m: MovementApiRecord): Transaction => ({ id: String(m.id), kind: m.type === "PURCHASE" || m.type === "ADJUSTMENT_IN" ? "采购入库" : "销售出库", date: new Date(m.createdAt).toLocaleString("zh-CN", { hour12: false }), sku: m.product?.sku ?? "", productName: m.product?.name ?? "", quantity: m.quantity, unitPrice: Number(m.unitPrice), amount: Number(m.amount) });

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [active, setActive] = useState("经营总览");
  const [query, setQuery] = useState("");
  const [showProduct, setShowProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [transactionKind, setTransactionKind] = useState<"采购入库" | "销售出库" | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [productForm, setProductForm] = useState({ name: "", sku: "", category: "其他", cost: "0", price: "0", stock: "0", minStock: "10" });
  const [txForm, setTxForm] = useState({ productId: "", quantity: "1", unitPrice: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("我的工作空间");
  const [userLabel, setUserLabel] = useState("工作空间成员");

  useEffect(() => {
    let cancelled = false;
    async function loadWorkspace() {
      setLoading(true);
      try {
        const sessionResponse = await fetch("/api/auth/me", { credentials: "same-origin" });
        if (!sessionResponse.ok) { window.location.replace("/login"); return; }
        const session = await sessionResponse.json();
        const [productResponse, movementResponse] = await Promise.all([
          fetch("/api/products", { credentials: "same-origin", cache: "no-store" }),
          fetch("/api/transactions", { credentials: "same-origin", cache: "no-store" })
        ]);
        if (!productResponse.ok || !movementResponse.ok) throw new Error("云端数据加载失败，请刷新页面重试。");
        const [productData, movementData] = await Promise.all([productResponse.json(), movementResponse.json()]);
        if (!cancelled) {
          setProducts(productData.products.map(mapProduct));
          setTransactions(movementData.movements.map(mapMovement));
          setWorkspaceName(session.organization?.name || "我的工作空间");
          setUserLabel(session.user?.name || session.user?.email || "工作空间成员");
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "无法连接云端数据库。");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadWorkspace();
    return () => { cancelled = true; };
  }, []);

  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStock = products.filter(p => p.stock === 0).length;
  const inventoryValue = products.reduce((sum, p) => sum + p.cost * p.stock, 0);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const salesTotal = transactions.filter(t => t.kind === "销售出库").reduce((s, t) => s + t.amount, 0);
  const purchaseTotal = transactions.filter(t => t.kind === "采购入库").reduce((s, t) => s + t.amount, 0);
  const filtered = useMemo(() => products.filter(p =>
    [p.name, p.sku, p.category].some(v => v.toLowerCase().includes(query.toLowerCase()))
  ), [products, query]);
  const visibleTransactions = useMemo(() => transactions.filter(t =>
    (active === "采购管理" ? t.kind === "采购入库" : active === "销售管理" ? t.kind === "销售出库" : true)
    && [t.productName, t.sku, t.kind].some(v => v.toLowerCase().includes(query.toLowerCase()))
  ), [transactions, active, query]);

  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const payload = {
      name: productForm.name.trim(), sku: productForm.sku.trim(), category: productForm.category,
      cost: Number(productForm.cost), price: Number(productForm.price),
      stock: Number(productForm.stock), minStock: Number(productForm.minStock)
    };
    if (!payload.name || !payload.sku || ![payload.cost, payload.price].every(v => Number.isFinite(v) && v >= 0) ||
        ![payload.stock, payload.minStock].every(v => Number.isSafeInteger(v) && v >= 0)) {
      setError("请检查商品名称、编号、价格和库存数量。"); return;
    }
    setSaving(true);
    try {
      const response = await fetch(editingProduct ? "/api/products/" + editingProduct.id : "/api/products", {
        method: editingProduct ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "新增商品失败。");
      if (editingProduct) setProducts(current => current.map(p => p.id === editingProduct.id ? mapProduct(data.product) : p));
      else setProducts(current => [mapProduct(data.product), ...current]);
      const movementResponse = await fetch("/api/transactions", { credentials: "same-origin", cache: "no-store" });
      if (movementResponse.ok) {
        const movementData = await movementResponse.json();
        setTransactions(movementData.movements.map(mapMovement));
      }
      setProductForm({ name: "", sku: "", category: "其他", cost: "0", price: "0", stock: "0", minStock: "10" });
      setShowProduct(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "新增商品失败。");
    } finally { setSaving(false); }
  }

  function editProduct(product: Product) {
    setEditingProduct(product);
    setProductForm({ name: product.name, sku: product.sku, category: product.category, cost: String(product.cost), price: String(product.price), stock: String(product.stock), minStock: String(product.minStock) });
    setError("");
    setShowProduct(true);
  }

  async function archiveProduct(product: Product) {
    if (!window.confirm("确定停用商品“" + product.name + "”吗？历史库存流水会保留。")) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/products/" + product.id, { method: "DELETE", credentials: "same-origin" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "停用商品失败。");
      setProducts(current => current.filter(p => p.id !== product.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "停用商品失败。");
    } finally { setSaving(false); }
  }

  function openTransaction(kind: "采购入库" | "销售出库") {
    setTransactionKind(kind); setError("");
    const first = products[0];
    setTxForm({ productId: first ? String(first.id) : "", quantity: "1", unitPrice: first ? String(kind === "采购入库" ? first.cost : first.price) : "" });
  }

  async function saveTransaction(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const product = products.find(p => String(p.id) === txForm.productId);
    const quantity = Math.floor(Number(txForm.quantity));
    const unitPrice = Number(txForm.unitPrice);
    if (!product) { setError("请先选择商品。"); return; }
    if (!Number.isSafeInteger(quantity) || quantity < 1) { setError("数量必须是大于 0 的整数。"); return; }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) { setError("单价不能小于 0。"); return; }
    const kind = transactionKind;
    if (!kind) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/transactions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ productId: product.id, type: kind === "采购入库" ? "PURCHASE" : "SALE", quantity, unitPrice })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(response.status === 409 ? "库存不足或发生并发更新，请刷新后重试。" : data.error || "保存业务记录失败。");
      setProducts(current => current.map(p => p.id === product.id ? mapProduct(data.product) : p));
      const movementResponse = await fetch("/api/transactions", { credentials: "same-origin", cache: "no-store" });
      if (movementResponse.ok) {
        const movementData = await movementResponse.json();
        setTransactions(movementData.movements.map(mapMovement));
      }
      setTransactionKind(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存业务记录失败。");
    } finally { setSaving(false); }
  }

  async function adjustStock(id: string, amount: number) {
    const product = products.find(p => p.id === id);
    if (!product || product.stock + amount < 0 || saving) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/transactions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          productId: product.id, type: amount > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
          quantity: Math.abs(amount), unitPrice: amount > 0 ? product.cost : product.price,
          note: "管理台快捷库存调整"
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "库存调整失败。");
      setProducts(current => current.map(p => p.id === id ? mapProduct(data.product) : p));
      const movementResponse = await fetch("/api/transactions", { credentials: "same-origin", cache: "no-store" });
      if (movementResponse.ok) {
        const movementData = await movementResponse.json();
        setTransactions(movementData.movements.map(mapMovement));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "库存调整失败。");
    } finally { setSaving(false); }
  }

  async function importCsvFile(file: File) {
    if (file.size > 2_000_000) { setError("CSV 文件不能超过 2MB。"); return; }
    setImporting(true); setError("");
    try {
      const csv = await file.text();
      const response = await fetch("/api/products/import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", body: JSON.stringify({ csv })
      });
      const data = await response.json();
      if (!response.ok) {
        const details = Array.isArray(data.errors) ? data.errors.slice(0,8).map((x: {row:number;sku:string;errors:string[]}) => "第" + x.row + "行（" + x.sku + "）：" + x.errors.join("、")).join("；") : "";
        throw new Error((data.message || data.error || "导入失败。") + (details ? " " + details : ""));
      }
      const productResponse = await fetch("/api/products", { credentials: "same-origin", cache: "no-store" });
      if (productResponse.ok) { const productData = await productResponse.json(); setProducts(productData.products.map(mapProduct)); }
      setError("导入成功：" + data.imported + " 条商品。");
    } catch (e) { setError(e instanceof Error ? e.message : "导入失败。"); }
    finally { setImporting(false); }
  }

  function exportCsv() {
    const rows = [["商品编号", "商品名称", "分类", "成本价", "销售价", "库存", "预警值"], ...products.map(p => [p.sku, p.name, p.category, String(p.cost), String(p.price), String(p.stock), String(p.minStock)])];
    const csv = "\uFEFF" + rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "openstock-products.csv"; a.click(); URL.revokeObjectURL(url);
  }

  function exportTransactions() {
    const rows = [["类型", "时间", "商品编号", "商品名称", "数量", "单价", "金额"], ...transactions.map(t => [t.kind, t.date, t.sku, t.productName, String(t.quantity), String(t.unitPrice), String(t.amount)])];
    const csv = "\uFEFF" + rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "openstock-transactions.csv"; a.click(); URL.revokeObjectURL(url);
  }

  const isTransactionView = ["采购管理", "销售管理", "库存流水"].includes(active);

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Boxes size={21} /></div><div><strong>OpenStock</strong><span>AI INVENTORY</span></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="关闭菜单"><X size={18}/></button></div>
        <div className="workspace"><div className="workspace-avatar">O</div><div><b>{workspaceName}</b><span>云端工作空间</span></div><ChevronDown size={15}/></div>
        <div className="nav-caption">工作台</div>
        <nav>{navItems.map(item => { const Icon = item.icon; return <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => { setActive(item.label); setQuery(""); setMobileNav(false); }}><Icon size={18}/><span>{item.label}</span>{item.label === "库存管理" && lowStock + outOfStock > 0 && <i>{lowStock + outOfStock}</i>}</button>; })}</nav>
        <div className="sidebar-bottom"><button className="nav-item"><Settings size={18}/><span>系统设置</span></button><button className="nav-item"><CircleHelp size={18}/><span>帮助中心</span></button><div className="user-card"><div className="user-avatar">L</div><div><b>{userLabel}</b><span>已登录</span></div><ChevronDown size={15}/></div></div>
      </aside>

      <section className="main-area">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="打开菜单"><Menu/></button><div className="crumb">工作台 <span>/</span> <b>{active}</b></div><div style={{display:"flex",gap:12,marginLeft:18,fontSize:13}}><a href="/partners" style={{color:"inherit",textDecoration:"none"}}>客户与供应商</a><a href="/orders" style={{color:"inherit",textDecoration:"none"}}>订单中心</a></div><div className="top-actions"><div className="status-pill"><span/> PostgreSQL 云端数据</div><button className="icon-button" aria-label="通知"><Bell size={18}/></button><button className="top-avatar" title="退出登录" onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.assign("/login");}}>L</button></div></header>
        <div className="content">
          {error && <div className="notice error-notice"><AlertTriangle size={17}/><span>{error}</span><button onClick={()=>setError("")}>关闭</button></div>}
          {loading && <div className="notice"><Activity size={17}/><span>正在从 PostgreSQL 加载工作空间数据…</span></div>}
          <div className="page-heading"><div><div className="eyebrow">OPENSTOCK AI · INVENTORY WORKSPACE</div><h1>{active}</h1><p>{active === "经营总览" ? "欢迎回来，查看店铺商品、库存和经营动态。" : "管理商品和业务记录，让每一次库存变化都有迹可循。"}</p></div><div className="heading-actions">{active === "商品管理" && <label className="btn btn-secondary">{importing ? "正在导入…" : "导入 CSV"}<input type="file" accept=".csv,text/csv" disabled={importing} style={{display:"none"}} onChange={e=>{const file=e.target.files?.[0];if(file)void importCsvFile(file);e.currentTarget.value="";}}/></label>}{isTransactionView && <button className="btn btn-secondary" onClick={exportTransactions}><ArrowDownToLine size={16}/> 导出流水</button>}{!isTransactionView && <button className="btn btn-secondary" onClick={exportCsv}><ArrowDownToLine size={16}/> 导出商品</button>}{active !== "库存流水" && <button className="btn btn-primary" onClick={() => active === "采购管理" ? openTransaction("采购入库") : active === "销售管理" ? openTransaction("销售出库") : setShowProduct(true)}><Plus size={17}/>{active === "采购管理" ? "新增采购入库" : active === "销售管理" ? "新增销售出库" : "新增商品"}</button>}</div></div>

          {active === "经营总览" && <div className="notice"><Sparkles size={17}/><span><b>OpenStock AI</b> 已支持商品档案、采购入库、销售出库和库存流水。数据现已从云端工作空间加载。</span><button onClick={() => setActive("库存流水")}>查看流水 →</button></div>}

          {active === "经营总览" && <>
            <div className="stat-grid">
              <article className="stat-card"><div className="stat-top"><span>商品种类</span><div className="stat-icon violet"><Package size={18}/></div></div><strong>{products.length}</strong><small>当前商品档案数量</small><div className="stat-foot"><span className="neutral">实时统计</span><span>种</span></div></article>
              <article className="stat-card"><div className="stat-top"><span>库存总量</span><div className="stat-icon blue"><Boxes size={18}/></div></div><strong>{totalUnits.toLocaleString("zh-CN")}</strong><small>所有商品当前库存</small><div className="stat-foot"><span className="neutral">实时统计</span><span>件</span></div></article>
              <article className="stat-card"><div className="stat-top"><span>库存成本金额</span><div className="stat-icon green"><Wallet size={18}/></div></div><strong>{money(inventoryValue)}</strong><small>按当前商品成本价估算</small><div className="stat-foot"><span className="positive">库存资产估值</span><span>CNY</span></div></article>
              <article className="stat-card"><div className="stat-top"><span>库存预警</span><div className="stat-icon orange"><AlertTriangle size={18}/></div></div><strong>{lowStock + outOfStock}</strong><small>{lowStock} 种低库存 · {outOfStock} 种缺货</small><div className="stat-foot"><span className={lowStock + outOfStock ? "warning" : "positive"}>{lowStock + outOfStock ? "需要关注" : "库存正常"}</span><span>种</span></div></article>
            </div>
            <div className="quick-grid">
              <button onClick={() => setShowProduct(true)}><div className="quick-icon purple"><Plus/></div><span><b>新增商品</b><small>建立商品档案</small></span></button>
              <button onClick={() => openTransaction("采购入库")}><div className="quick-icon blue"><ArrowDownToLine/></div><span><b>采购入库</b><small>登记采购商品</small></span></button>
              <button onClick={() => openTransaction("销售出库")}><div className="quick-icon green"><ArrowUpFromLine/></div><span><b>销售出库</b><small>登记销售订单</small></span></button>
              <button onClick={exportCsv}><div className="quick-icon amber"><ClipboardList/></div><span><b>导出商品</b><small>下载商品清单</small></span></button>
            </div>
            <div className="summary-grid"><article className="summary-card"><span>累计采购金额（演示账本）</span><b>{money(purchaseTotal)}</b><small>{transactions.filter(t=>t.kind==="采购入库").length} 笔采购入库记录</small></article><article className="summary-card"><span>累计销售金额（演示账本）</span><b>{money(salesTotal)}</b><small>{transactions.filter(t=>t.kind==="销售出库").length} 笔销售出库记录</small></article></div>
          </>}

          {active === "报表分析" && <div className="summary-grid"><article className="summary-card"><span>累计采购金额</span><b>{money(purchaseTotal)}</b><small>根据已登记的采购入库记录统计</small></article><article className="summary-card"><span>累计销售金额</span><b>{money(salesTotal)}</b><small>根据已登记的销售出库记录统计</small></article><article className="summary-card"><span>销售毛利估算</span><b>{money(salesTotal - transactions.filter(t=>t.kind==="销售出库").reduce((s,t)=>s+t.quantity*(products.find(p=>p.sku===t.sku)?.cost ?? 0),0))}</b><small>简化估算，非正式财务报表</small></article></div>}

          {(active === "商品管理" || active === "库存管理" || active === "经营总览") && <section className="panel">
            <div className="panel-heading"><div><h2>{active === "库存管理" ? "库存状态" : "商品档案"}</h2><p>商品信息、库存数量和预警状态</p></div><div className="table-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索商品名称或编号"/></label><button className="btn btn-secondary compact" onClick={exportCsv}>导出 CSV</button></div></div>
            <div className="table-wrap"><table><thead><tr><th>商品</th><th>商品编号</th><th>分类</th><th>成本价</th><th>销售价</th><th>当前库存</th><th>库存状态</th><th>快捷调整</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-cell"><div className="product-thumb"><Package size={17}/></div><b>{p.name}</b></div></td><td className="muted mono">{p.sku}</td><td><span className="category-tag">{p.category}</span></td><td>{money(p.cost)}</td><td>{money(p.price)}</td><td><b>{p.stock}</b><span className="muted"> 件</span></td><td>{p.stock === 0 ? <span className="stock-badge danger">缺货</span> : p.stock <= p.minStock ? <span className="stock-badge warning">库存偏低</span> : <span className="stock-badge good">库存充足</span>}</td><td><div className="adjust-actions"><button onClick={()=>adjustStock(p.id,-1)} aria-label="减少库存" disabled={saving}>−</button><button onClick={()=>adjustStock(p.id,1)} aria-label="增加库存" disabled={saving}>+</button><button onClick={()=>editProduct(p)} aria-label="编辑商品" disabled={saving}><Pencil size={13}/></button><button onClick={()=>archiveProduct(p)} aria-label="停用商品" disabled={saving}><Archive size={13}/></button></div></td></tr>)}</tbody></table>{filtered.length===0 && <div className="empty-state">没有找到匹配的商品</div>}</div>
            <div className="panel-footer">共 {filtered.length} 条商品记录 <span>库存调整会写入云端库存流水。</span></div>
          </section>}

          {isTransactionView && <section className="panel">
            <div className="panel-heading"><div><h2>{active === "库存流水" ? "全部库存流水" : active === "采购管理" ? "采购入库记录" : "销售出库记录"}</h2><p>每笔业务记录都会同步更新商品库存</p></div><div className="table-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索商品或编号"/></label></div></div>
            <div className="table-wrap"><table><thead><tr><th>业务类型</th><th>发生时间</th><th>商品名称</th><th>商品编号</th><th>数量</th><th>单价</th><th>金额</th></tr></thead><tbody>{visibleTransactions.map(t=><tr key={t.id}><td><span className={t.kind==="采购入库"?"stock-badge good":"stock-badge warning"}>{t.kind}</span></td><td className="muted">{t.date}</td><td><b>{t.productName}</b></td><td className="mono muted">{t.sku}</td><td>{t.quantity} 件</td><td>{money(t.unitPrice)}</td><td><b>{money(t.amount)}</b></td></tr>)}</tbody></table>{visibleTransactions.length===0 && <div className="empty-state">暂无业务记录。可以通过页面右上角新增采购或销售记录。</div>}</div>
            <div className="panel-footer">共 {visibleTransactions.length} 笔记录 <span>业务记录保存在工作空间 PostgreSQL 数据库。</span></div>
          </section>}

          <footer className="footer"><span>© 2026 OpenStock AI</span><span>开源 · 自托管 · 为小微企业而设计</span><span>v0.5.0-preview</span></footer>
        </div>
      </section>

      {showProduct && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowProduct(false);}}><section className="modal"><div className="modal-head"><div><h2>{editingProduct ? "编辑商品" : "新增商品"}</h2><p>{editingProduct ? "修改商品档案；库存数量请通过库存业务调整。" : "填写商品基本信息，建立库存档案。"}</p></div><button className="icon-button" onClick={()=>setShowProduct(false)} aria-label="关闭"><X/></button></div><form onSubmit={addProduct}><div className="form-grid"><label>商品名称<input required value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})} placeholder="例如：无线键盘"/></label><label>商品编号<input required value={productForm.sku} onChange={e=>setProductForm({...productForm,sku:e.target.value})} placeholder="例如：SKU-1007"/></label><label>商品分类<select value={productForm.category} onChange={e=>setProductForm({...productForm,category:e.target.value})}><option>数码配件</option><option>生活用品</option><option>家居用品</option><option>食品饮料</option><option>其他</option></select></label><label>成本价（元）<input type="number" min="0" step="0.01" value={productForm.cost} onChange={e=>setProductForm({...productForm,cost:e.target.value})}/></label><label>销售价（元）<input type="number" min="0" step="0.01" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})}/></label><label>{editingProduct ? "当前库存（不可直接修改）" : "初始库存"}<input type="number" min="0" step="1" disabled={!!editingProduct} value={productForm.stock} onChange={e=>setProductForm({...productForm,stock:e.target.value})}/></label><label>库存预警值<input type="number" min="0" step="1" value={productForm.minStock} onChange={e=>setProductForm({...productForm,minStock:e.target.value})}/></label></div>{error && <p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={()=>{setShowProduct(false);setEditingProduct(null);}}>取消</button><button type="submit" className="btn btn-primary" disabled={saving}><Plus size={16}/> {saving ? "正在保存…" : editingProduct ? "保存修改" : "保存商品"}</button></div></form></section></div>}

      {transactionKind && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setTransactionKind(null);}}><section className="modal"><div className="modal-head"><div><h2>{transactionKind}</h2><p>{transactionKind==="采购入库"?"登记采购商品，系统将自动增加库存。":"登记销售商品，系统会检查库存并自动扣减。"}</p></div><button className="icon-button" onClick={()=>setTransactionKind(null)} aria-label="关闭"><X/></button></div><form onSubmit={saveTransaction}><div className="form-grid"><label className="full-field">选择商品<select required value={txForm.productId} onChange={e=>{const p=products.find(x=>String(x.id)===e.target.value);setTxForm({...txForm,productId:e.target.value,unitPrice:p?String(transactionKind==="采购入库"?p.cost:p.price):""});}}>{products.map(p=><option key={p.id} value={p.id}>{p.name}（库存 {p.stock} 件）</option>)}</select></label><label>数量（件）<input type="number" min="1" step="1" required value={txForm.quantity} onChange={e=>setTxForm({...txForm,quantity:e.target.value})}/></label><label>单价（元）<input type="number" min="0" step="0.01" required value={txForm.unitPrice} onChange={e=>setTxForm({...txForm,unitPrice:e.target.value})}/></label></div>{error && <p className="form-error">{error}</p>}<div className="transaction-total">本单金额 <b>{money(Math.max(0,Number(txForm.quantity)||0)*Math.max(0,Number(txForm.unitPrice)||0))}</b></div><div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={()=>setTransactionKind(null)}>取消</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "正在提交…" : `确认${transactionKind}`}</button></div></form></section></div>}
    </main>
  );
}