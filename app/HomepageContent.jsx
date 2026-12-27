'use client'

import { useState } from 'react'
import Link from 'next/link'
import Logo from '../components/Logo'
import { SITE_CONFIG } from '../lib/siteConfig'

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    suffix: 'forever',
    badge: null,
    cta: 'Start free',
    features: [
      'Up to 25 customers',
      'Up to 50 orders',
      '3 tracking links per month',
      '10 WhatsApp reminders per month',
      'Basic order and payment tracking',
      'Customer measurements (Fashion)',
      'Production tracking',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 3500,
    suffix: '/month',
    badge: 'Popular',
    cta: 'Start with Starter',
    features: [
      'Everything in Free',
      'Unlimited customers and orders',
      'Unlimited tracking links',
      '100 WhatsApp reminders per month',
      'Group orders (Aso-Ebi) up to 30 members',
      'Basic analytics',
      'Custom brand name on tracking page',
      '2 staff accounts',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 9500,
    suffix: '/month',
    badge: 'Best Value',
    cta: 'Start with Pro',
    features: [
      'Everything in Starter',
      'Up to 500 WhatsApp reminders per month',
      'Group orders up to 50 members',
      'Advanced analytics',
      'Bulk actions',
      'Custom branding (colors and logo)',
      'Data export (Excel and PDF)',
      '10 staff accounts',
      'Priority support',
    ],
  },
]

const CONTACT_EMAIL =
  SITE_CONFIG?.contact?.email ?? SITE_CONFIG?.email ?? 'taiwoabraham640@gmail.com'
const CONTACT_PHONE =
  SITE_CONFIG?.contact?.phone ?? SITE_CONFIG?.phone ?? '09164971382'
const WHATSAPP_URL =
  SITE_CONFIG?.contact?.whatsapp ??
  SITE_CONFIG?.whatsapp ??
  'https://wa.me/2349164971382'

export default function HomepageContent() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <main className="page">
      <style jsx global>{`
        :root {
          --bg: #ffffff;
          --surface: #f6f8fb;
          --app-bg: #f8fafc;
          --navy: #081b36;
          --navy-2: #0d2a4f;
          --navy-deep: #071931;
          --text: #0f172a;
          --muted: #526075;
          --muted-2: #8b9ab0;
          --border: #e3e8f0;
          --border-soft: #eef2f7;
          --gold: #d99b1e;
          --gold-bright: #e5b84b;
          --gold-bg: #fdf6e7;
          --green: #16a34a;
          --green-bg: #dcfce7;
          --blue: #2563eb;
          --blue-bg: #dbeafe;
          --red: #dc2626;
          --red-bg: #fee2e2;
          --amber: #d97706;
          --amber-bg: #fef3c7;
          --purple: #7c3aed;
          --purple-bg: #ede9fe;
        }

        html { scroll-behavior: smooth; }

        .page {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          -webkit-font-smoothing: antialiased;
          line-height: 1.5;
          overflow-x: hidden;
        }
        .page a { text-decoration: none; color: inherit; }
        .page button { font-family: inherit; cursor: pointer; border: none; background: none; }
        .page * { box-sizing: border-box; }
        .num { font-variant-numeric: tabular-nums; }

        .shell { max-width: 1120px; margin: 0 auto; padding: 0 20px; }

        /* Logo wrapper — keeps header/footer sizing consistent around <Logo /> */
        .brand {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .brand :global(img),
        .brand :global(svg) {
          height: 28px;
          width: auto;
          display: block;
        }
        .brand-sm :global(img),
        .brand-sm :global(svg) {
          height: 22px;
          width: auto;
          display: block;
        }

        /* Header */
        .navbar {
          position: sticky; top: 0; z-index: 50;
          background: rgba(255,255,255,0.94);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
        }
        .navbar-inner {
          max-width: 1120px; margin: 0 auto; height: 62px; padding: 0 20px;
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
        }
        .nav-links { display: flex; align-items: center; gap: 2px; }
        .nav-link {
          padding: 7px 12px; border-radius: 7px; font-size: 14px; font-weight: 500;
          color: var(--muted); transition: color 0.15s, background 0.15s;
        }
        .nav-link:hover { color: var(--navy); background: var(--surface); }
        .nav-actions { display: flex; align-items: center; gap: 8px; }
        .login-link { font-size: 14px; font-weight: 500; color: var(--muted); padding: 7px 10px; }
        .login-link:hover { color: var(--navy); }
        .nav-cta {
          display: inline-flex; align-items: center; justify-content: center;
          background: var(--navy); color: #fff; padding: 8px 14px; border-radius: 999px;
          font-size: 13.5px; font-weight: 600; white-space: nowrap;
        }
        .nav-cta:hover { background: var(--navy-2); }
        .hamburger { display: none; padding: 6px; color: var(--navy); }

        /* Mobile drawer */
        .mobile-overlay {
          position: fixed; inset: 0; background: rgba(8, 27, 54, 0.45); z-index: 98;
          opacity: 0; pointer-events: none; transition: opacity 0.2s;
        }
        .mobile-overlay.open { opacity: 1; pointer-events: auto; }
        .mobile-drawer {
          position: fixed; top: 0; right: 0; bottom: 0; width: min(290px, 84vw);
          background: #fff; border-left: 1px solid var(--border); padding: 18px; z-index: 99;
          transform: translateX(100%); transition: transform 0.25s cubic-bezier(0.16,1,0.3,1);
          display: flex; flex-direction: column; gap: 2px; overflow-y: auto;
        }
        .mobile-drawer.open { transform: translateX(0); }
        .drawer-close { align-self: flex-end; padding: 6px; color: var(--navy); margin-bottom: 6px; }
        .drawer-link {
          padding: 11px 10px; border-radius: 8px; font-size: 15px; font-weight: 500; color: var(--text);
        }
        .drawer-link:hover { background: var(--surface); }
        .drawer-divider { height: 1px; background: var(--border); margin: 8px 0; }
        .drawer-label {
          font-size: 11px; font-weight: 600; color: var(--muted-2);
          padding: 4px 10px; text-transform: uppercase; letter-spacing: 0.05em;
        }

        /* Hero */
        .hero {
          padding: 52px 0 56px;
          background: radial-gradient(800px 380px at 50% 0%, rgba(8,27,54,0.045), transparent 70%), #fff;
        }
        .hero-grid {
          display: grid; grid-template-columns: 1.02fr 0.98fr; gap: 44px; align-items: center;
        }
        .status-pill {
          display: inline-flex; align-items: center; gap: 7px;
          font-size: 12px; font-weight: 600; color: var(--navy);
          background: var(--surface); border: 1px solid var(--border);
          padding: 5px 11px; border-radius: 999px; margin-bottom: 16px;
        }
        .live-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); flex-shrink: 0; }
        .hero h1 {
          font-size: clamp(32px, 4.6vw, 48px);
          line-height: 1.07; font-weight: 700; letter-spacing: -0.035em; color: var(--navy);
          margin: 0;
        }
        .hero-sub {
          margin: 15px 0 0; font-size: 16.5px; line-height: 1.62; color: var(--muted); max-width: 540px;
        }
        .hero-ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
        .btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          background: var(--navy); color: #fff; padding: 12px 22px; border-radius: 999px;
          font-size: 14.5px; font-weight: 600;
        }
        .btn-primary:hover { background: var(--navy-2); }
        .btn-secondary {
          display: inline-flex; align-items: center; justify-content: center;
          background: #fff; color: var(--navy); padding: 12px 20px; border-radius: 999px;
          font-size: 14.5px; font-weight: 600; border: 1px solid var(--border);
        }
        .btn-secondary:hover { background: var(--surface); border-color: #cbd5e1; }

        /* Phone Mockup */
        .phone-wrap { display: flex; justify-content: center; }
        .phone {
          width: 340px;
          background: #fff;
          border: 8px solid #081b36;
          border-radius: 40px;
          box-shadow: 0 30px 70px -28px rgba(8, 27, 54, 0.38);
          overflow: hidden;
        }
        .phone-screen {
          background: var(--app-bg);
          height: 650px;
          position: relative;
          overflow: hidden;
          border-radius: 32px;
        }
        .app-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 16px 8px;
        }
        .app-topbar-left { display: flex; align-items: center; gap: 10px; color: var(--navy); }
        .app-topbar-right { display: flex; align-items: center; gap: 10px; }
        .app-avatar {
          width: 28px; height: 28px; border-radius: 50%;
          background: var(--navy); color: #fff; font-size: 11px; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
        }
        .app-content { padding: 0 14px 80px; }
        .app-greeting {
          font-size: 21px; font-weight: 800; color: var(--navy); letter-spacing: -0.03em;
          line-height: 1.15;
        }
        .app-industry {
          font-size: 11.5px; color: var(--muted); font-weight: 500; margin-top: 3px;
          display: flex; align-items: center; gap: 4px;
        }
        .sales-card {
          margin-top: 14px;
          background: linear-gradient(145deg, #0d2a4f 0%, #071931 100%);
          border-radius: 22px;
          padding: 15px 16px 14px;
          color: #fff;
          box-shadow: 0 12px 26px -14px rgba(8,27,54,0.45);
        }
        .sales-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .sales-pill {
          background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.12);
          font-size: 9.5px; font-weight: 500; padding: 3px 9px; border-radius: 99px;
          display: inline-flex; align-items: center; gap: 4px;
        }
        .sales-ticks { display: flex; gap: 3px; }
        .sales-ticks span { width: 8px; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.22); }
        .sales-label {
          font-size: 9px; letter-spacing: 0.08em; text-transform: uppercase;
          color: #94a3b8; font-weight: 600;
        }
        .sales-amount {
          font-size: 29px; font-weight: 800; letter-spacing: -0.03em; margin: 2px 0 7px;
        }
        .sales-trend { display: flex; align-items: center; gap: 6px; font-size: 9.5px; color: #94a3b8; margin-bottom: 12px; }
        .trend-pill {
          background: #16a34a; color: #fff; font-weight: 700;
          padding: 2px 6px; border-radius: 4px; font-size: 8.5px;
        }
        .sales-bottom {
          display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
          border-top: 1px solid rgba(255,255,255,0.09); padding-top: 10px;
        }
        .sales-metric { display: flex; align-items: center; gap: 8px; }
        .sales-icon {
          width: 26px; height: 26px; border-radius: 8px;
          background: rgba(255,255,255,0.08);
          display: flex; align-items: center; justify-content: center; color: #cbd5e1;
        }
        .sales-metric small {
          display: block; font-size: 8px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;
        }
        .sales-metric strong { font-size: 12px; font-weight: 700; }

        .app-section-head {
          display: flex; justify-content: space-between; align-items: center; margin: 16px 2px 9px;
        }
        .app-section-head h5 { font-size: 13px; font-weight: 700; color: var(--navy); margin: 0; }
        .app-link { font-size: 10px; color: var(--muted); font-weight: 500; }

        .quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
        .quick-item {
          background: #fff; border: 1px solid var(--border-soft); border-radius: 15px;
          padding: 10px 4px 8px; display: flex; flex-direction: column; align-items: center; gap: 5px;
          box-shadow: 0 4px 12px rgba(8,27,54,0.03);
        }
        .quick-icon {
          width: 28px; height: 28px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
        }
        .quick-item span { font-size: 9px; font-weight: 600; color: var(--navy); text-align: center; line-height: 1.15; }

        .app-card {
          background: #fff; border: 1px solid var(--border-soft); border-radius: 20px;
          padding: 14px 13px; margin-top: 12px;
          box-shadow: 0 4px 14px rgba(8,27,54,0.035);
        }
        .app-card-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        .app-card-title { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: var(--navy); }
        .app-card-sub { font-size: 9.5px; color: var(--muted); margin-top: 1px; }

        .att-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 8px 0; border-top: 1px solid #f1f5f9;
        }
        .att-row:first-of-type { border-top: none; }
        .att-left { display: flex; align-items: center; gap: 9px; }
        .att-icon {
          width: 28px; height: 28px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .att-left strong { display: block; font-size: 10.5px; color: var(--navy); font-weight: 600; }
        .att-left span { font-size: 9px; color: var(--muted); }
        .att-count {
          font-size: 9px; font-weight: 700; padding: 2px 7px; border-radius: 99px;
        }

        .mini-order {
          display: flex; align-items: center; justify-content: space-between;
          background: #f8fafc; border: 1px solid #edf1f6; border-radius: 12px; padding: 9px;
        }
        .mini-order-left { display: flex; align-items: center; gap: 9px; }
        .mini-order strong { display: block; font-size: 11px; color: var(--navy); }
        .mini-order small { font-size: 8.5px; color: var(--muted); }
        .status-pill {
          font-size: 8.5px; font-weight: 700; padding: 3px 7px; border-radius: 6px; white-space: nowrap;
        }

        .tessa-float {
          position: absolute; right: 12px; bottom: 66px;
          display: flex; flex-direction: column; align-items: center; gap: 4px; z-index: 5;
        }
        .tessa-orb {
          width: 38px; height: 38px; border-radius: 50%;
          background: var(--navy); border: 2px solid var(--gold-bright);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 6px 14px rgba(8,27,54,0.28);
        }
        .tessa-label {
          background: var(--navy); color: #fff; font-size: 8px; font-weight: 700;
          padding: 2px 6px; border-radius: 4px; white-space: nowrap;
        }

        .app-bottom-nav {
          position: absolute; left: 14px; right: 14px; bottom: 12px;
          background: #fff; border: 1px solid var(--border); border-radius: 999px;
          padding: 6px 8px;
          display: flex; align-items: center; justify-content: space-between;
          box-shadow: 0 10px 24px -10px rgba(8,27,54,0.22);
          z-index: 4;
        }
        .bnav-item {
          display: flex; flex-direction: column; align-items: center; gap: 2px;
          font-size: 8px; color: var(--muted); font-weight: 500; padding: 4px 9px;
        }
        .bnav-item.active {
          background: var(--navy); color: #fff; border-radius: 999px; padding: 7px 13px;
        }

        .phone-header {
          display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 8px;
        }
        .phone-title h4 { font-size: 21px; font-weight: 800; color: var(--navy); letter-spacing: -0.03em; margin: 0; }
        .phone-title p { font-size: 10.5px; color: var(--muted); margin: 0; }
        .pill-btn-navy {
          background: var(--navy); color: #fff; font-size: 10px; font-weight: 700;
          padding: 7px 12px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px;
          white-space: nowrap;
        }
        .search-box {
          background: #fff; border: 1px solid var(--border); border-radius: 12px;
          padding: 9px 11px; font-size: 10.5px; color: var(--muted-2);
          display: flex; align-items: center; gap: 7px; margin: 10px 0;
        }
        .stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
        .stat-card {
          background: #fff; border: 1px solid var(--border-soft); border-radius: 14px;
          padding: 10px 6px; text-align: center;
        }
        .stat-card .ic {
          width: 24px; height: 24px; border-radius: 50%; margin: 0 auto 4px;
          display: flex; align-items: center; justify-content: center;
        }
        .stat-card strong { display: block; font-size: 13px; font-weight: 800; color: var(--navy); }
        .stat-card span { font-size: 7.5px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.03em; }

        .filter-row { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
        .filter-pill {
          font-size: 9.5px; font-weight: 600; padding: 6px 11px; border-radius: 999px;
          background: #fff; border: 1px solid var(--border); color: var(--muted);
        }
        .filter-pill.active { background: var(--navy); color: #fff; border-color: var(--navy); }

        .order-card {
          background: #fff; border: 1px solid var(--border-soft); border-radius: 18px;
          padding: 12px 12px 10px; margin-bottom: 9px;
          box-shadow: 0 4px 12px rgba(8,27,54,0.03);
        }
        .order-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px; }
        .order-card-left { display: flex; gap: 9px; align-items: flex-start; }
        .order-ic {
          width: 30px; height: 30px; border-radius: 9px; background: var(--blue-bg); color: var(--blue);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .order-name { font-size: 11.5px; font-weight: 700; color: var(--navy); }
        .order-meta { font-size: 9px; color: var(--muted); margin-top: 1px; }
        .order-balance-row {
          display: flex; justify-content: space-between; align-items: flex-end;
          border-top: 1px solid #f1f5f9; padding-top: 8px;
        }
        .order-balance-row small {
          display: block; font-size: 7.5px; color: var(--muted); text-transform: uppercase; font-weight: 600; letter-spacing: 0.03em;
        }
        .order-balance-row strong { font-size: 12.5px; font-weight: 800; color: var(--navy); }
        .order-balance-row strong.paid { color: var(--green); }
        .progress-meta { font-size: 8px; color: var(--muted); text-align: right; }
        .paid-full { font-size: 8.5px; color: var(--green); font-weight: 700; }

        .step-card {
          background: #fff; border-bottom: 1px solid var(--border-soft);
          border-radius: 0 0 18px 18px; padding: 12px 16px 10px; margin: -14px -14px 10px;
        }
        .step-top { display: flex; justify-content: space-between; font-size: 9.5px; color: var(--muted); margin-bottom: 6px; }
        .step-top strong { color: var(--navy); }
           .step-bar { display: flex; gap: 4px; margin-bottom: 7px; }
        .step-bar span { height: 3px; flex: 1; border-radius: 99px; background: #e2e8f0; }
        .step-bar span.active { background: var(--gold); }
        .step-label { font-size: 12px; font-weight: 700; color: var(--navy); }
        .step-title { font-size: 19px; font-weight: 800; color: var(--navy); letter-spacing: -0.03em; margin-top: 8px; }
        .step-sub { font-size: 10px; color: var(--muted); margin-top: 3px; margin-bottom: 10px; }
        .cust-row {
          background: #fff; border: 1px solid var(--border-soft); border-radius: 12px;
          padding: 9px 11px; display: flex; align-items: center; gap: 9px; margin-bottom: 7px;
        }
        .cust-avatar {
          width: 26px; height: 26px; border-radius: 50%; background: var(--blue-bg);
          color: var(--blue); font-size: 10px; font-weight: 700;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .cust-row strong { display: block; font-size: 10.5px; color: var(--navy); font-weight: 600; }
        .cust-row span { font-size: 9px; color: var(--muted); }
        .continue-btn {
          position: absolute; bottom: 16px; left: 16px; right: 16px;
          background: var(--navy); color: #fff; text-align: center;
          font-size: 13px; font-weight: 700; padding: 13px; border-radius: 999px;
          box-shadow: 0 10px 20px -10px rgba(8,27,54,0.4);
        }

        .drawer-screen { background: #fff; height: 650px; position: relative; }
        .drawer-top {
          background: var(--navy); color: #fff; padding: 16px 16px 18px;
          border-radius: 0 0 28px 28px;
        }
        .drawer-top-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .drawer-brand { display: flex; align-items: center; gap: 8px; }
        .drawer-brand :global(img),
        .drawer-brand :global(svg) {
          height: 22px;
          width: auto;
          display: block;
        }
        .drawer-biz {
          background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.12);
          border-radius: 12px; padding: 9px 11px; display: flex; align-items: center; justify-content: space-between;
        }
        .drawer-biz-left { display: flex; align-items: center; gap: 9px; }
        .drawer-biz-icon {
          width: 30px; height: 30px; border-radius: 50%; background: #fff; color: var(--navy);
          display: flex; align-items: center; justify-content: center;
        }
        .drawer-biz strong { display: block; font-size: 11.5px; }
        .drawer-biz small { font-size: 9.5px; color: #94a3b8; }
        .drawer-list { padding: 12px 10px 0; }
        .drawer-item {
          display: flex; align-items: center; gap: 11px;
          padding: 9px 10px; border-radius: 9px;
          font-size: 12.5px; font-weight: 500; color: var(--text);
        }
        .drawer-item.active { background: var(--surface); color: var(--navy); font-weight: 700; }
        .drawer-item svg { color: var(--muted); }
        .drawer-item.active svg { color: var(--navy); }
        .drawer-divider { height: 1px; background: var(--border-soft); margin: 8px 10px; }
        .drawer-logout { color: var(--red); }
        .drawer-logout svg { color: var(--red); }
        .drawer-pro {
          position: absolute; left: 12px; right: 12px; bottom: 12px;
          background: var(--surface); border: 1px solid var(--border-soft);
          border-radius: 14px; padding: 10px 12px;
          display: flex; align-items: center; justify-content: space-between;
        }
        .drawer-pro-left { display: flex; align-items: center; gap: 9px; }
        .drawer-pro strong { display: block; font-size: 10.5px; color: var(--navy); }
        .drawer-pro span { font-size: 8.5px; color: var(--muted); }

        /* Industries strip */
        .industries-strip {
          border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
          background: var(--surface); padding: 12px 0;
        }
        .industries-row {
          display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 28px; font-size: 13.5px;
        }
        .ind-item { display: inline-flex; align-items: center; gap: 7px; color: var(--muted); }
        .ind-item strong { color: var(--navy); font-weight: 600; }
        .dot-gray { width: 7px; height: 7px; border-radius: 50%; background: #cbd5e1; }

        .section { padding: 68px 0; }
        .section-alt { background: var(--surface); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
        .section-head { max-width: 640px; margin-bottom: 32px; }
        .section-head h2 {
          font-size: clamp(24px, 3vw, 34px); line-height: 1.15; font-weight: 700;
          letter-spacing: -0.03em; color: var(--navy); margin: 0;
        }
        .section-head p { margin: 9px 0 0; color: var(--muted); font-size: 15.5px; line-height: 1.6; }

        .phone-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; align-items: start;
        }
        .phone-item { display: flex; flex-direction: column; align-items: center; }
        .phone-item .phone { width: 318px; }
        .phone-item .phone-screen, .phone-item .drawer-screen { height: 620px; }
        .phone-caption { margin-top: 14px; text-align: center; max-width: 300px; }
        .phone-caption strong { display: block; font-size: 14.5px; color: var(--navy); font-weight: 700; }
        .phone-caption span { font-size: 13px; color: var(--muted); line-height: 1.5; }

        .cap-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
        .cap-item {
          background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 18px;
        }
        .cap-item h3 { font-size: 14.5px; font-weight: 600; color: var(--navy); margin: 0 0 5px; }
        .cap-item p { font-size: 13.5px; color: var(--muted); line-height: 1.5; margin: 0; }

        .tessa-section {
          background: var(--navy); color: #fff; border-radius: 22px; padding: 30px 32px;
          display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 28px; align-items: center;
        }
        .tessa-tag {
          font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
          color: var(--gold-bright); margin-bottom: 8px;
        }
        .tessa-section h2 {
          font-size: clamp(21px, 2.4vw, 27px); line-height: 1.25; letter-spacing: -0.02em; margin: 0 0 10px;
        }
        .tessa-section p { font-size: 14.5px; color: rgba(255,255,255,0.78); line-height: 1.6; margin: 0; }
        .tessa-list { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
        .tessa-list li { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: #e2e8f0; }
        .tessa-list li svg { color: var(--gold-bright); flex-shrink: 0; }
        .tessa-visual {
          background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 16px; padding: 18px; display: flex; flex-direction: column; align-items: center; gap: 12px;
        }
        .tessa-big-orb {
          width: 56px; height: 56px; border-radius: 50%; background: var(--navy);
          border: 3px solid var(--gold-bright);
          display: flex; align-items: center; justify-content: center;
        }
        .tessa-big-label {
          background: rgba(255,255,255,0.1); border-radius: 8px; padding: 6px 12px;
          font-size: 11.5px; color: #e2e8f0; text-align: center; line-height: 1.4;
        }

        .pricing-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; align-items: stretch; }
        .price-card {
          position: relative; background: #fff; border: 1px solid var(--border);
          border-radius: 16px; padding: 24px 22px; display: flex; flex-direction: column;
        }
        .price-card.popular { border-color: var(--navy); box-shadow: 0 12px 30px -22px rgba(8,27,54,0.32); }
        .plan-badge {
          position: absolute; top: -10px; left: 22px; font-size: 10px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0.05em; padding: 3px 9px;
          border-radius: 999px; background: var(--navy); color: #fff;
        }
        .plan-badge.gold { background: var(--gold); color: #fff; }
        .plan-name { font-size: 15px; font-weight: 600; color: var(--navy); margin: 0; }
        .plan-price { display: flex; align-items: baseline; gap: 5px; margin: 8px 0 16px; }
        .plan-price .amount { font-size: 32px; font-weight: 700; letter-spacing: -0.035em; color: var(--navy); }
        .plan-price .suffix { font-size: 13px; color: var(--muted); }
        .plan-list { list-style: none; margin: 0 0 22px; padding: 0; flex: 1; display: flex; flex-direction: column; gap: 8px; }
        .plan-list li { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; line-height: 1.4; color: var(--text); }
        .plan-list li svg { color: var(--gold); flex-shrink: 0; margin-top: 2px; }
        .plan-btn {
          display: inline-flex; align-items: center; justify-content: center; width: 100%;
          padding: 10px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600;
          border: 1px solid var(--border); color: var(--navy); background: #fff;
        }
        .plan-btn:hover { background: var(--surface); border-color: #cbd5e1; }
        .price-card.popular .plan-btn { background: var(--navy); color: #fff; border-color: var(--navy); }
        .price-card.popular .plan-btn:hover { background: var(--navy-2); }

        .footer { border-top: 1px solid var(--border); background: #fff; padding: 32px 0 26px; color: var(--muted); font-size: 13px; }
        .footer-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 18px; padding-bottom: 18px; border-bottom: 1px solid var(--border); }
        .footer-links { display: flex; flex-wrap: wrap; gap: 6px 16px; }
        .footer-links a { color: var(--muted); }
        .footer-links a:hover { color: var(--navy); }
        .footer-bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; padding-top: 16px; font-size: 12.5px; }
        .footer-contact { display: flex; flex-wrap: wrap; gap: 6px 14px; }
        .footer-contact a { color: var(--muted); }
        .footer-contact a:hover { color: var(--navy); }
        .footer-credit a {
          color: var(--muted);
          font-weight: 500;
        }
        .footer-credit a:hover { color: var(--navy); }

        @media (max-width: 1020px) {
          .phone-grid { grid-template-columns: 1fr; gap: 36px; }
          .cap-grid { grid-template-columns: repeat(2, 1fr); }
          .pricing-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 900px) {
          .hero-grid { grid-template-columns: 1fr; gap: 32px; text-align: center; }
          .hero-sub { margin-left: auto; margin-right: auto; }
          .hero-ctas { justify-content: center; }
          .tessa-section { grid-template-columns: 1fr; padding: 24px; }
        }
        @media (max-width: 780px) {
          .nav-links, .login-link { display: none; }
          .hamburger { display: inline-flex; align-items: center; }
          .hero { padding: 34px 0 40px; }
          .section { padding: 48px 0; }
          .cap-grid { grid-template-columns: 1fr; }
          .phone { width: 320px; }
          .phone-screen, .drawer-screen { height: 620px; }
        }
      `}</style>

      {/* HEADER */}
      <header className="navbar">
        <div className="navbar-inner">
          <Link href="/" className="brand" aria-label="Cresoa home">
            <Logo variant="primary" size="large" />
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <Link href="/" className="nav-link">Home</Link>
            <Link href="/fashion" className="nav-link">Fashion</Link>
            <Link href="/pricing" className="nav-link">Pricing</Link>
            <Link href="/blog" className="nav-link">Blog</Link>
            <Link href="/support" className="nav-link">Support</Link>
          </nav>

          <div className="nav-actions">
            <Link href="/login" className="login-link">Log in</Link>
            <Link href="/login" className="nav-cta">Start free</Link>
            <button
              className="hamburger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              type="button"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      <div
        className={`mobile-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={closeMobileMenu}
      />
      <aside
        className={`mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}
        aria-label="Mobile menu"
      >
        <button
          className="drawer-close"
          onClick={closeMobileMenu}
          aria-label="Close menu"
          type="button"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <Link href="/" className="drawer-link" onClick={closeMobileMenu}>Home</Link>
        <Link href="/fashion" className="drawer-link" onClick={closeMobileMenu}>Fashion</Link>
        <Link href="/pricing" className="drawer-link" onClick={closeMobileMenu}>Pricing</Link>
        <Link href="/blog" className="drawer-link" onClick={closeMobileMenu}>Blog</Link>
        <Link href="/support" className="drawer-link" onClick={closeMobileMenu}>Support</Link>
        <Link href="/faq" className="drawer-link" onClick={closeMobileMenu}>FAQ</Link>
        <Link href="/login" className="drawer-link" onClick={closeMobileMenu}>Log in</Link>
        <div className="drawer-divider" />
        <span className="drawer-label">Coming soon</span>
        <Link href="/repairs" className="drawer-link" onClick={closeMobileMenu}>Repairs &amp; Technical</Link>
        <Link href="/printing" className="drawer-link" onClick={closeMobileMenu}>Printing &amp; Signage</Link>
        <Link href="/login" className="nav-cta" style={{ marginTop: 12, width: '100%', padding: 10 }} onClick={closeMobileMenu}>
          Start free
        </Link>
      </aside>

      {/* HERO */}
      <section className="hero">
        <div className="shell">
          <div className="hero-grid">
            <div>
              <span className="status-pill">
                <span className="live-dot" />
                Live for Fashion &amp; Tailoring
              </span>
              <h1>Run your fashion business from one screen.</h1>
              <p className="hero-sub">
                Track orders, payments, measurements, and Aso-Ebi group orders in one place. Send WhatsApp updates and tracking links without retyping details.
              </p>
              <div className="hero-ctas">
                <Link href="/login" className="btn-primary">
                  Start free
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
                <Link href="/pricing" className="btn-secondary">See pricing</Link>
              </div>
            </div>

            {/* HERO PHONE: ACTUAL HOME SCREEN */}
            <div className="phone-wrap">
              <div className="phone">
                <div className="phone-screen">
                  <div className="app-topbar">
                    <div className="app-topbar-left">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <line x1="3" y1="6" x2="21" y2="6" />
                        <line x1="3" y1="12" x2="21" y2="12" />
                        <line x1="3" y1="18" x2="21" y2="18" />
                      </svg>
                    </div>
                    <div className="app-topbar-right">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#081B36" strokeWidth="2" strokeLinecap="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                      <div className="app-avatar">A</div>
                    </div>
                  </div>

                  <div className="app-content">
                    <div className="app-greeting">Good morning, Adaeze!</div>
                    <div className="app-industry">Fashion &amp; Tailoring ▾</div>

                    <div className="sales-card">
                      <div className="sales-top">
                        <span className="sales-pill">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          This month ▾
                        </span>
                        <div className="sales-ticks">
                          <span /><span /><span /><span /><span />
                        </div>
                      </div>
                      <div className="sales-label">Sales Collected</div>
                      <div className="sales-amount num">₦1,850,000</div>
                      <div className="sales-trend">
                        <span className="trend-pill">↑ 18%</span>
                        <span>vs last month</span>
                      </div>
                      <div className="sales-bottom">
                        <div className="sales-metric">
                          <div className="sales-icon">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="2" y="5" width="20" height="14" rx="2" />
                              <line x1="2" y1="10" x2="22" y2="10" />
                            </svg>
                          </div>
                          <div>
                            <small>Outstanding</small>
                            <strong className="num">₦1,240,000</strong>
                          </div>
                        </div>
                        <div className="sales-metric">
                          <div className="sales-icon">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                              <rect x="8" y="2" width="8" height="4" rx="1" />
                            </svg>
                          </div>
                          <div>
                            <small>Orders</small>
                            <strong className="num">28</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="app-section-head">
                      <h5>Quick actions</h5>
                      <span className="app-link">See all →</span>
                    </div>
                    <div className="quick-grid">
                      <div className="quick-item">
                        <div className="quick-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                        </div>
                        <span>New<br />Order</span>
                      </div>
                      <div className="quick-item">
                        <div className="quick-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="2" y="5" width="20" height="14" rx="2" />
                            <line x1="2" y1="10" x2="22" y2="10" />
                          </svg>
                        </div>
                        <span>Payment</span>
                      </div>
                      <div className="quick-item">
                        <div className="quick-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                        </div>
                        <span>Customer</span>
                      </div>
                      <div className="quick-item">
                        <div className="quick-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                          </svg>
                        </div>
                        <span>Add<br />Item</span>
                      </div>
                    </div>

                    <div className="app-card">
                      <div className="app-card-head">
                        <div>
                          <div className="app-card-title">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#081b36" strokeWidth="2">
                              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            </svg>
                            Needs your attention
                          </div>
                          <div className="app-card-sub">Keep important tasks moving.</div>
                        </div>
                        <span className="app-link">View all →</span>
                      </div>
                      <div className="att-row">
                        <div className="att-left">
                          <div className="att-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="2" y="5" width="20" height="14" rx="2" />
                              <line x1="2" y1="10" x2="22" y2="10" />
                            </svg>
                          </div>
                          <div>
                            <strong>Overdue payments</strong>
                            <span>Follow up on outstanding balances</span>
                          </div>
                        </div>
                        <span className="att-count" style={{ background: '#fee2e2', color: '#dc2626' }}>2</span>
                      </div>
                      <div className="att-row">
                        <div className="att-left">
                          <div className="att-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="6" cy="6" r="3" />
                              <circle cx="6" cy="18" r="3" />
                              <line x1="20" y1="4" x2="8.12" y2="15.88" />
                              <line x1="14.47" y1="14.48" x2="20" y2="20" />
                              <line x1="8.12" y1="8.12" x2="12" y2="12" />
                            </svg>
                          </div>
                          <div>
                            <strong>Production updates</strong>
                            <span>6 orders ready for next stage</span>
                          </div>
                        </div>
                        <span className="att-count" style={{ background: '#dbeafe', color: '#2563eb' }}>6</span>
                      </div>
                      <div className="att-row">
                        <div className="att-left">
                          <div className="att-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            </svg>
                          </div>
                          <div>
                            <strong>Low-stock materials</strong>
                            <span>Check supplies that need replenishing</span>
                          </div>
                        </div>
                        <span className="att-count" style={{ background: '#f1f5f9', color: '#64748b' }}>1</span>
                      </div>
                    </div>

                    <div className="app-card" style={{ marginBottom: 0 }}>
                      <div className="app-card-head">
                        <div>
                          <div className="app-card-title">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#081b36" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                              <rect x="8" y="2" width="8" height="4" rx="1" />
                            </svg>
                            Orders in progress
                          </div>
                          <div className="app-card-sub">Track ongoing orders.</div>
                        </div>
                        <span className="app-link">View all →</span>
                      </div>
                      <div className="mini-order">
                        <div className="mini-order-left">
                          <div className="order-ic" style={{ width: 28, height: 28 }}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                            </svg>
                          </div>
                          <div>
                            <strong>Ivory French Lace Gown</strong>
                            <small>CR-2041 • Funmilayo Adeyemi</small>
                          </div>
                        </div>
                        <span className="status-pill" style={{ background: '#fef3c7', color: '#b45309' }}>Finishing</span>
                      </div>
                    </div>
                  </div>

                  <div className="tessa-float">
                    <div className="tessa-orb">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path d="M16.5 13.5A6 6 0 0 1 10.5 7.5a6 6 0 1 1 6 6z" fill="#fff" />
                      </svg>
                    </div>
                    <span className="tessa-label">Tessa AI</span>
                  </div>

                  <div className="app-bottom-nav">
                    <div className="bnav-item active">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      </svg>
                      Home
                    </div>
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      </svg>
                      Orders
                    </div>
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      Customers
                    </div>
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="1.5" />
                        <circle cx="19" cy="12" r="1.5" />
                        <circle cx="5" cy="12" r="1.5" />
                      </svg>
                      More
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INDUSTRIES STRIP */}
      <div className="industries-strip">
        <div className="shell industries-row">
          <span className="ind-item">
            <span className="live-dot" />
            <strong>Fashion &amp; Tailoring</strong> · Live now
          </span>
          <span className="ind-item">
            <span className="dot-gray" />
            Repairs &amp; Technical · Coming soon
          </span>
          <span className="ind-item">
            <span className="dot-gray" />
            Printing &amp; Signage · Coming soon
          </span>
        </div>
      </div>

      {/* SCREEN SHOWCASE */}
      <section className="section">
        <div className="shell">
          <div className="section-head">
            <h2>Inside the actual app.</h2>
            <p>Every screen is built mobile-first for how Nigerian tailors and designers work daily.</p>
          </div>

          <div className="phone-grid">
            {/* ORDERS SCREEN */}
            <div className="phone-item">
              <div className="phone">
                <div className="phone-screen">
                  <div className="phone-header">
                    <div className="phone-title">
                      <h4>Orders</h4>
                      <p>Manage your business orders</p>
                    </div>
                    <span className="pill-btn-navy">+ New Order</span>
                  </div>
                  <div style={{ padding: '0 14px' }}>
                    <div className="search-box">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      Search orders or customers
                    </div>
                    <div className="stat-row">
                      <div className="stat-card">
                        <div className="ic" style={{ background: '#dbeafe', color: '#2563eb' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                          </svg>
                        </div>
                        <strong>28</strong>
                        <span>Total Orders</span>
                      </div>
                      <div className="stat-card">
                        <div className="ic" style={{ background: '#dcfce7', color: '#16a34a' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                        </div>
                        <strong>18</strong>
                        <span>In Progress</span>
                      </div>
                      <div className="stat-card">
                        <div className="ic" style={{ background: '#fee2e2', color: '#dc2626' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                        </div>
                        <strong>2</strong>
                        <span>Overdue</span>
                      </div>
                    </div>

                    <div className="filter-row">
                      <span className="filter-pill active">All Orders</span>
                      <span className="filter-pill">In Progress</span>
                      <span className="filter-pill">Ready</span>
                      <span className="filter-pill">Completed</span>
                    </div>

                    <div className="order-card">
                      <div className="order-card-top">
                        <div className="order-card-left">
                          <div className="order-ic">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                            </svg>
                          </div>
                          <div>
                            <div className="order-name">Ivory French Lace Gown</div>
                            <div className="order-meta">CR-2041 • Funmilayo Adeyemi</div>
                          </div>
                        </div>
                        <span className="status-pill" style={{ background: '#fef3c7', color: '#b45309' }}>Finishing</span>
                      </div>
                      <div className="order-balance-row">
                        <div>
                          <small>Outstanding Balance</small>
                          <strong className="num">₦250,000</strong>
                        </div>
                        <span className="progress-meta">60% Complete</span>
                      </div>
                    </div>

                    <div className="order-card">
                      <div className="order-card-top">
                        <div className="order-card-left">
                          <div className="order-ic">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                            </svg>
                          </div>
                          <div>
                            <div className="order-name">Navy Senator Kaftan (2 sets)</div>
                            <div className="order-meta">CR-2042 • Chinedu Okafor</div>
                          </div>
                        </div>
                        <span className="status-pill" style={{ background: '#dcfce7', color: '#16a34a' }}>Ready</span>
                      </div>
                      <div className="order-balance-row">
                        <div>
                          <small>Outstanding Balance</small>
                          <strong className="paid num">₦0</strong>
                        </div>
                        <span className="paid-full">✓ Paid in full</span>
                      </div>
                    </div>

                    <div className="order-card">
                      <div className="order-card-top">
                        <div className="order-card-left">
                          <div className="order-ic">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                            </svg>
                          </div>
                          <div>
                            <div className="order-name">Burgundy Aso-Oke Owambe</div>
                            <div className="order-meta">CR-2043 • 14 members</div>
                          </div>
                        </div>
                        <span className="status-pill" style={{ background: '#dbeafe', color: '#2563eb' }}>Sewing</span>
                      </div>
                      <div className="order-balance-row">
                        <div>
                          <small>Outstanding Balance</small>
                          <strong className="num">₦490,000</strong>
                        </div>
                        <span className="progress-meta">71% Collected</span>
                      </div>
                    </div>
                  </div>

                  <div className="tessa-float">
                    <div className="tessa-orb">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                        <path d="M16.5 13.5A6 6 0 0 1 10.5 7.5a6 6 0 1 1 6 6z" fill="#fff" />
                      </svg>
                    </div>
                    <span className="tessa-label">Tessa AI</span>
                  </div>

                  <div className="app-bottom-nav">
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      </svg>
                      Home
                    </div>
                    <div className="bnav-item active">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      </svg>
                      Orders
                    </div>
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      Customers
                    </div>
                    <div className="bnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="1.5" />
                        <circle cx="19" cy="12" r="1.5" />
                        <circle cx="5" cy="12" r="1.5" />
                      </svg>
                      More
                    </div>
                  </div>
                </div>
              </div>
              <div className="phone-caption">
                <strong>Orders &amp; balances</strong>
                <span>Filter by stage, see what each customer still owes, and send updates.</span>
              </div>
            </div>

            {/* STEP 1 NEW ORDER SCREEN */}
            <div className="phone-item">
              <div className="phone">
                <div className="phone-screen" style={{ paddingTop: 14 }}>
                  <div style={{ padding: '0 14px' }}>
                    <div className="step-card">
                      <div className="step-top">
                        <span>← Cancel</span>
                        <strong>Step 1 of 5</strong>
                      </div>
                      <div className="step-bar">
                        <span className="active" /><span /><span /><span /><span />
                      </div>
                      <div className="step-label">Customer</div>
                    </div>

                    <div className="step-title">Who is this order for?</div>
                    <div className="step-sub">Select an existing customer or add a new one.</div>

                    <div className="search-box">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      Search by name or phone
                    </div>

                    <div className="cust-row">
                      <div className="cust-avatar">F</div>
                      <div>
                        <strong>Funmilayo Adeyemi</strong>
                        <span>0703 442 8810</span>
                      </div>
                    </div>
                    <div className="cust-row">
                      <div className="cust-avatar">C</div>
                      <div>
                        <strong>Chinedu Okafor</strong>
                        <span>0809 215 6634</span>
                      </div>
                    </div>
                    <div className="cust-row">
                      <div className="cust-avatar">B</div>
                      <div>
                        <strong>Bisola Ogunbanjo</strong>
                        <span>0812 660 4402</span>
                      </div>
                    </div>
                    <div className="cust-row">
                      <div className="cust-avatar">H</div>
                      <div>
                        <strong>Hajia Amina Bello</strong>
                        <span>0906 883 1195</span>
                      </div>
                    </div>
                    <div className="cust-row">
                      <div className="cust-avatar">K</div>
                      <div>
                        <strong>Kemi Alade</strong>
                        <span>0701 223 3445</span>
                      </div>
                    </div>
                  </div>

                  <div className="continue-btn">Continue</div>
                </div>
              </div>
              <div className="phone-caption">
                <strong>5-step order creation</strong>
                <span>Pick customer, measurements, items, deposit, and balance in under a minute.</span>
              </div>
            </div>

            {/* SIDEBAR DRAWER SCREEN */}
            <div className="phone-item">
              <div className="phone">
                <div className="drawer-screen">
                  <div className="drawer-top">
                    <div className="drawer-top-row">
                      <div className="drawer-brand">
                        <Logo variant="primary" size="large" />
                      </div>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </div>
                    <div className="drawer-biz">
                      <div className="drawer-biz-left">
                        <div className="drawer-biz-icon">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                          </svg>
                        </div>
                        <div>
                          <strong>Adaeze Couture</strong>
                          <small>Fashion</small>
                        </div>
                      </div>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  </div>

                  <div className="drawer-list">
                    <div className="drawer-item active">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      </svg>
                      Home
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      </svg>
                      Orders
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 2 7 12 12 22 7 12 2" />
                        <polyline points="2 17 12 22 22 17" />
                        <polyline points="2 12 12 17 22 12" />
                      </svg>
                      Group Orders
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                      Customers
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      </svg>
                      Inventory
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                      Payments
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                      Analytics
                    </div>
                    <div className="drawer-divider" />
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                      Settings
                    </div>
                    <div className="drawer-item">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                      </svg>
                      Help &amp; Support
                    </div>
                    <div className="drawer-item drawer-logout">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      Log Out
                    </div>
                  </div>

                  <div className="drawer-pro">
                    <div className="drawer-pro-left">
                      <div style={{ color: '#d99b1e' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="2 20 6 8 12 14 18 4 22 20 2 20" />
                        </svg>
                      </div>
                      <div>
                        <strong>Cresoa Pro</strong>
                        <span>Grow your business further</span>
                      </div>
                    </div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#081b36" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="phone-caption">
                <strong>Sidebar with Home first</strong>
                <span>Home, Orders, Group Orders, Customers, Inventory, Payments, and Analytics.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section className="section section-alt">
        <div className="shell">
          <div className="section-head">
            <h2>Built for daily tailoring operations.</h2>
          </div>
          <div className="cap-grid">
            <div className="cap-item">
              <h3>Tracking links</h3>
              <p>Send a live link per order so customers check their stage themselves.</p>
            </div>
            <div className="cap-item">
              <h3>WhatsApp updates</h3>
              <p>Send receipts, balances, and pickup alerts in one tap.</p>
            </div>
            <div className="cap-item">
              <h3>Measurements saved</h3>
              <p>Client sizes stored once on their profile for repeat orders.</p>
            </div>
            <div className="cap-item">
              <h3>Aso-Ebi group orders</h3>
              <p>Track member sizes, deposits, and balances under one master order.</p>
            </div>
          </div>
        </div>
      </section>

      {/* TESSA AI */}
      <section className="section">
        <div className="shell">
          <div className="tessa-section">
            <div>
              <div className="tessa-tag">Tessa AI · Live for Fashion</div>
              <h2>An assistant inside your dashboard.</h2>
              <p>
                Tessa answers questions about Cresoa and helps you run your workspace. Ask her to create an order, add a customer, or check outstanding balances. Available to all users, with limits per business.
              </p>
              <ul className="tessa-list">
                <li>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Answers questions about how Cresoa works
                </li>
                <li>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Creates orders and customers from a prompt
                </li>
                <li>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Controls dashboard actions for business owners
                </li>
              </ul>
            </div>
            <div className="tessa-visual">
              <div className="tessa-big-orb">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M16.5 13.5A6 6 0 0 1 10.5 7.5a6 6 0 1 1 6 6z" fill="#fff" />
                </svg>
              </div>
              <div className="tessa-big-label">
                &ldquo;Create order for Hajia Amina Bello — Emerald Silk Kaftan&rdquo;
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="section section-alt" id="pricing">
        <div className="shell">
          <div className="section-head">
            <h2>Simple pricing.</h2>
            <p>Start free. Upgrade when you are ready.</p>
          </div>

          <div className="pricing-grid">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`price-card ${plan.badge === 'Popular' ? 'popular' : ''}`}
              >
                {plan.badge && (
                  <span className={`plan-badge ${plan.badge === 'Best Value' ? 'gold' : ''}`}>
                    {plan.badge}
                  </span>
                )}
                <p className="plan-name">{plan.name}</p>
                <div className="plan-price">
                  <span className="amount num">
                    {plan.price === 0 ? '₦0' : `₦${plan.price.toLocaleString('en-US')}`}
                  </span>
                  <span className="suffix">{plan.suffix}</span>
                </div>
                <ul className="plan-list">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="plan-btn">
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="shell">
          <div className="footer-top">
            <Link href="/" className="brand brand-sm" aria-label="Cresoa home">
              <Logo variant="primary" size="large" />
            </Link>
            <nav className="footer-links" aria-label="Footer">
              <Link href="/">Home</Link>
              <Link href="/fashion">Fashion</Link>
              <Link href="/repairs">Repairs</Link>
              <Link href="/printing">Printing</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/support">Support</Link>
              <Link href="/faq">FAQ</Link>
              <Link href="/login">Log in</Link>
            </nav>
          </div>
          <div className="footer-bottom">
            <div className="footer-contact">
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{CONTACT_PHONE}</a>
            </div>
            <p className="footer-credit" style={{ margin: 0 }}>
              Built by{' '}
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                Taiwo Abraham Feranmi
              </a>
              .
            </p>
          </div>
        </div>
      </footer>
    </main>
  )
}
