import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Bus,
  Ticket,
  BarChart3,
  Users,
  ArrowRight,
} from 'lucide-react';
import { BrandLogo } from '../../components/admin/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export default function AdminLogin() {
  const [email, setEmail] = useState('admin@lazybus.in');
  const [password, setPassword] = useState('Admin@2026');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    login(email);
    navigate('/admin/dashboard');
  };

  const features = [
    { icon: Ticket, title: 'Live Bookings', desc: 'Monitor PNRs, cancellations & instant refunds' },
    { icon: Bus, title: 'Fleet & Routes', desc: 'Manage 450+ buses, stations & schedules' },
    { icon: BarChart3, title: 'Smart Pricing', desc: 'Dynamic surge & rule-based fare control' },
    { icon: Users, title: 'Operators & Staff', desc: 'Drivers, conductors & operator payouts' },
  ];

  return (
    <div className="login-page">
      <div className="login-hero">
        <div>
          <BrandLogo />
          <h1 style={{ fontSize: 34, fontWeight: 800, marginTop: 34, lineHeight: 1.2 }}>
            Welcome to LazyBus
            <br />
            Admin Control Center
          </h1>
          <p style={{ color: '#dbeafe', fontSize: 15, marginTop: 12, maxWidth: 460, lineHeight: 1.6 }}>
            Manage bookings, bus operators, live seat inventory, dynamic pricing rules, and real-time revenue analytics from one unified dashboard.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 14,
              marginTop: 28,
            }}
          >
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  style={{
                    background: 'rgba(255, 255, 255, 0.11)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    borderRadius: 14,
                    padding: 15,
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: 'rgba(251, 191, 36, 0.2)',
                      color: '#fbbf24',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: '#dbeafe', marginTop: 3 }}>{f.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '14px 18px',
            border: '1px solid rgba(255,255,255,0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/logo.jpeg"
              alt="LazyBus Coach"
              style={{ width: 54, height: 42, borderRadius: 10, objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Cognivox Technology Pvt. Ltd.</div>
              <div style={{ fontSize: 12, color: '#bfdbfe' }}>Enterprise Bus Operations Suite v2.4</div>
            </div>
          </div>
          <span
            style={{
              background: '#22c55e',
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 99,
            }}
          >
            System Online
          </span>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: '#eaf1ff',
                color: '#1458e8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <ShieldCheck size={28} />
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Admin Login</h2>
            <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
              Sign in with your administrator credentials
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-field">
              <label>Email Address or Username</label>
              <div className="filter-input-wrap" style={{ height: 44 }}>
                <Mail size={16} color="#64748b" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@lazybus.in"
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label>Password</label>
              <div className="filter-input-wrap" style={{ height: 44 }}>
                <Lock size={16} color="#64748b" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: '#334155' }}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => alert('Password reset link sent to admin@lazybus.in')}
                style={{ border: 'none', background: 'transparent', color: '#1458e8', fontWeight: 600, cursor: 'pointer' }}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="btn btn-primary" style={{ height: 45, fontSize: 15, marginTop: 4 }}>
              <span>Login to Dashboard</span>
              <ArrowRight size={17} />
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              padding: '10px 14px',
              borderRadius: 10,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600,
              color: '#475569',
            }}
          >
            <ShieldCheck size={15} color="#16a34a" />
            <span>Authorized Admin Access Only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
