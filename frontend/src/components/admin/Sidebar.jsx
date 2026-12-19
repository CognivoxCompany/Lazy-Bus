import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  Bus,
  MapPin,
  Building2,
  Users,
  Tag,
  Wallet,
  BarChart3,
  Bell,
  FileText,
  Settings,
  IndianRupee,
  ChevronDown,
  ChevronRight,
  Headphones,
  Plus,
  RotateCcw,
  RefreshCw,
  CalendarClock,
  Sparkles,
  Layers,
  Navigation,
  ShieldCheck,
  LifeBuoy,
  Star,
  Gift,
  Settings2,
  Share2,
  Inbox,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const NAV_GROUPS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/admin/dashboard',
  },
  {
    key: 'bookings',
    label: 'Bookings',
    icon: Ticket,
    matchPrefix: '/admin/bookings',
    children: [
      { label: 'All Bookings', path: '/admin/bookings', icon: Plus },
      { label: 'Add New Booking', path: '/admin/bookings/new', icon: Plus },
      { label: 'Trips & Chart', path: '/admin/bookings/trips', icon: CalendarClock },
      { label: 'Cancel Requests', path: '/admin/bookings/cancel-requests', icon: Inbox },
      { label: 'Cancellations', path: '/admin/bookings/cancellations', icon: RotateCcw },
      { label: 'Refunds', path: '/admin/bookings/refunds', icon: Wallet },
      { label: 'Reschedules', path: '/admin/bookings/reschedules', icon: RefreshCw },
    ],
  },
  {
    key: 'buses',
    label: 'Buses',
    icon: Bus,
    matchPrefix: '/admin/buses',
    children: [
      { label: 'All Buses', path: '/admin/buses', icon: Bus },
      { label: 'Add New Bus', path: '/admin/buses/editor', icon: Plus },
      { label: 'Bus Types', path: '/admin/buses/types', icon: Layers },
      { label: 'Amenities', path: '/admin/buses/amenities', icon: Sparkles },
    ],
  },
  {
    key: 'routes',
    label: 'Routes',
    icon: MapPin,
    matchPrefix: '/admin/routes',
    children: [
      { label: 'All Routes', path: '/admin/routes', icon: MapPin },
      { label: 'Route Stations', path: '/admin/routes/stations', icon: Navigation },
      { label: 'Boarding & Dropping', path: '/admin/routes/points', icon: MapPin },
      { label: 'Schedules', path: '/admin/schedules', icon: CalendarClock },
    ],
  },
  {
    key: 'operators',
    label: 'Operators',
    icon: Building2,
    matchPrefix: '/admin/operators',
    children: [
      { label: 'All Operators', path: '/admin/operators', icon: Building2 },
      { label: 'Drivers', path: '/admin/drivers', icon: ShieldCheck },
      { label: 'Conductors', path: '/admin/conductors', icon: Users },
    ],
  },
  {
    key: 'pricing',
    label: 'Pricing & Fares',
    icon: IndianRupee,
    matchPrefix: '/admin/pricing',
    children: [
      { label: 'Ticket Pricing', path: '/admin/pricing', icon: IndianRupee },
      { label: 'Fare Rules', path: '/admin/pricing/rules', icon: Tag },
      { label: 'Price Update History', path: '/admin/pricing/history', icon: RefreshCw },
    ],
  },
  {
    key: 'users',
    label: 'Users',
    icon: Users,
    path: '/admin/users',
  },
  {
    key: 'coupons',
    label: 'Coupons & Offers',
    icon: Tag,
    matchPrefix: '/admin/coupons',
    children: [
      { label: 'All Coupons', path: '/admin/coupons', icon: Tag },
      { label: 'Usage Reports', path: '/admin/coupons/reports', icon: BarChart3 },
    ],
  },
  {
    key: 'referral',
    label: 'Refer & Earn',
    icon: Gift,
    matchPrefix: '/admin/referral',
    children: [
      { label: 'Program Settings', path: '/admin/referral', icon: Settings2 },
      { label: 'Referral Codes', path: '/admin/referral/codes', icon: Tag },
      { label: 'All Referrals', path: '/admin/referral/list', icon: Share2 },
    ],
  },
  {
    key: 'payments',
    label: 'Payments & Wallet',
    icon: Wallet,
    path: '/admin/payments',
  },
  {
    key: 'analytics',
    label: 'Reports & Analytics',
    icon: BarChart3,
    path: '/admin/analytics',
  },
  {
    key: 'support',
    label: 'Support & Reviews',
    icon: LifeBuoy,
    matchPrefix: '/admin/support',
    children: [
      { label: 'Support Requests', path: '/admin/support', icon: LifeBuoy },
      { label: 'Ratings & Reviews', path: '/admin/support/ratings', icon: Star },
    ],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    icon: Bell,
    path: '/admin/notifications',
  },
  {
    key: 'content',
    label: 'Content Management',
    icon: FileText,
    path: '/admin/content',
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: Settings,
    path: '/admin/settings',
  },
];

export function Sidebar({ collapsed, onSupportClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const getActiveGroup = (pathname) => {
    if (pathname.startsWith('/admin/bookings')) return 'bookings';
    if (pathname.startsWith('/admin/buses')) return 'buses';
    if (pathname.startsWith('/admin/routes') || pathname.startsWith('/admin/schedules')) return 'routes';
    if (pathname.startsWith('/admin/operators') || pathname.startsWith('/admin/drivers') || pathname.startsWith('/admin/conductors')) return 'operators';
    if (pathname.startsWith('/admin/pricing')) return 'pricing';
    if (pathname.startsWith('/admin/coupons')) return 'coupons';
    return null;
  };

  const [openGroup, setOpenGroup] = useState(() => getActiveGroup(location.pathname));

  useEffect(() => {
    const matched = getActiveGroup(location.pathname);
    if (matched) setOpenGroup(matched);
  }, [location.pathname]);

  const handleGroupClick = (item) => {
    if (item.children) {
      if (collapsed) {
        navigate(item.children[0].path);
        return;
      }
      setOpenGroup((prev) => (prev === item.key ? null : item.key));
    } else if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <BrandLogo compact={collapsed} />
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_GROUPS.map((item) => {
          const Icon = item.icon;
          const isGroupActive = item.path
            ? location.pathname === item.path
            : item.children?.some((c) => location.pathname === c.path);
          const isOpen = !collapsed && openGroup === item.key;

          return (
            <div key={item.key}>
              <button
                className={`nav-item-btn ${isGroupActive ? 'active' : ''}`}
                onClick={() => handleGroupClick(item)}
                title={item.label}
              >
                <span className="nav-item-left">
                  <Icon size={17} strokeWidth={2.1} />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.children && (
                  isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                )}
              </button>

              {isOpen && item.children && (
                <div className="nav-submenu">
                  {item.children.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = location.pathname === sub.path;
                    return (
                      <button
                        key={sub.path}
                        className={`nav-sub-btn ${active ? 'active' : ''}`}
                        onClick={() => navigate(sub.path)}
                      >
                        <SubIcon size={14} />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="sidebar-footer">
          <div className="support-card" onClick={onSupportClick}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'rgba(255,255,255,0.18)',
                marginBottom: 6,
              }}
            >
              <Headphones size={18} color="#ffffff" />
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#ffffff' }}>
              Need Help?
            </div>
            <div style={{ fontSize: 12, color: '#dbeafe', marginTop: 2 }}>
              Contact Support
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
