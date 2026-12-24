"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "登录失败，请检查邮箱和密码。");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("无法连接登录服务，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand"><div className="brand-mark"><Boxes size={22}/></div><div><strong>OpenStock</strong><span>AI INVENTORY</span></div></div>
        <div className="login-intro"><div className="eyebrow">WELCOME BACK</div><h1>登录工作空间</h1><p>使用管理员提供的账户访问库存管理系统。</p></div>
        <form onSubmit={submit} className="login-form">
          <label>电子邮箱<div className="login-input"><Mail size={17}/><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></div></label>
          <label>密码<div className="login-input"><LockKeyhole size={17}/><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="请输入密码"/><button type="button" aria-label={showPassword ? "隐藏密码" : "显示密码"} onClick={()=>setShowPassword(v=>!v)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="btn btn-primary login-submit" type="submit" disabled={loading}>{loading ? "正在登录…" : "登录"}</button>
        </form>
        <p className="login-foot">账户由工作空间所有者创建。当前版本暂不开放自助注册。</p>
      </section>
    </main>
  );
}
