import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Mail, Phone, LifeBuoy } from 'lucide-react';
import CmsPage from './CmsPage';

export default function ContactUs() {
  const { settings } = useOutletContext();
  return (
    <CmsPage slug="contact" title="Contact us" emptyText="Reach us using the details above. We usually reply within a day.">
      <div className="contact-grid" style={{ marginTop: -24, position: 'relative' }}>
        {settings.supportPhone && (
          <a className="site-card contact-card" href={`tel:${settings.supportPhone}`}>
            <span className="icon"><Phone size={20} /></span>
            <div><strong>Call us</strong><span>{settings.supportPhone}</span></div>
          </a>
        )}
        {settings.supportEmail && (
          <a className="site-card contact-card" href={`mailto:${settings.supportEmail}`}>
            <span className="icon"><Mail size={20} /></span>
            <div><strong>Email us</strong><span>{settings.supportEmail}</span></div>
          </a>
        )}
        <Link className="site-card contact-card" to="/help">
          <span className="icon"><LifeBuoy size={20} /></span>
          <div><strong>Help centre</strong><span>Answers to common questions</span></div>
        </Link>
      </div>
    </CmsPage>
  );
}
