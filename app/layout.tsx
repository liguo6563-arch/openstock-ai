import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenStock AI — 智能进销存",
  description: "面向小微企业的开源智能进销存管理系统"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}