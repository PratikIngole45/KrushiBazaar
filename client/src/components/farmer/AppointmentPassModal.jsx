import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

export default function AppointmentPassModal({ isOpen, listing, onClose, user }) {
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen || !listing) return null;

  const society = (typeof listing.societyId === 'object' && listing.societyId !== null) 
    ? listing.societyId 
    : {};

  const appointmentDate = listing.inspectionDetails?.appointmentDate
    ? new Date(listing.inspectionDetails.appointmentDate).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : 'Scheduled Date';

  const appointmentTime = listing.inspectionDetails?.appointmentTime || '11:00 AM - 01:00 PM';
  
  // Clean, authentic society name resolution
  const societyName = (society.companyName || society.fullName || society.name || '').trim() || 'Cooperative Society';
  const societyId = society.krushiId || (typeof listing.societyId === 'string' ? listing.societyId : 'SOC1234567');
  
  // Registration Number with dummy sanitizer
  const isDummyReg = (regStr) => {
    if (!regStr) return true;
    const clean = String(regStr).replace(/\D/g, '');
    return clean === '12346579879' || clean === '1234567890' || /^(.)\1{5,}$/.test(clean);
  };
  const rawReg = society.registrationDetails?.societyRegNo || society.registrationDetails?.tradeLicenseNo;
  const societyReg = (rawReg && !isDummyReg(rawReg)) ? rawReg : (society.krushiId ? `MH/COOP/${society.krushiId}` : 'MH/APMC-REG/2024');

  // Clean address resolution without duplicate names (e.g. avoiding "Yavatmal, Yavatmal, Yavatmal")
  const rawParts = [society.village, society.taluka, society.district, society.state].filter(Boolean);
  const uniqueParts = [];
  rawParts.forEach(part => {
    const trimmed = String(part).trim();
    if (trimmed && !uniqueParts.some(u => u.toLowerCase() === trimmed.toLowerCase())) {
      uniqueParts.push(trimmed);
    }
  });
  const societyLocation = uniqueParts.length > 0 
    ? uniqueParts.join(', ') 
    : (society.district ? `${society.district}, Maharashtra` : 'Maharashtra, India');
  const societyPincode = society.pinCode ? ` - ${society.pinCode}` : '';

  // Physical reception center address
  const societyAddress = listing.inspectionDetails?.inspectionLocation 
    || listing.warehouseLocation?.address 
    || society.businessAddress 
    || (societyLocation ? `APMC Market Reception Yard, ${societyLocation}` : 'Designated Society Reception Center');

  // Contact phone with dummy filter
  const isDummyPhone = (phoneStr) => {
    if (!phoneStr) return true;
    const clean = String(phoneStr).replace(/\D/g, '');
    if (clean.length < 10) return true;
    if (/^(.)\1{7,}$/.test(clean)) return true; // e.g. 9999999999, 0000000000
    if (clean === '1234567890' || clean === '9876543210') return true;
    return false;
  };

  const rawPhone = listing.inspectionDetails?.contactNumber || society.mobileNumber;
  let societyPhone = '+91 87888 80380';
  let societyPhoneRaw = '+918788880380';
  if (rawPhone && !isDummyPhone(rawPhone)) {
    const digits = String(rawPhone).replace(/\D/g, '').slice(-10);
    societyPhone = `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    societyPhoneRaw = `+91${digits}`;
  }

  // Email with dummy filter
  const isDummyEmail = (emailStr) => {
    if (!emailStr) return true;
    const lower = String(emailStr).toLowerCase().trim();
    return lower.includes('tanpony.com') || lower.includes('tempmail') || lower.includes('example.com') || lower.includes('mailinator');
  };

  let societyEmail = society.email || '';
  if (isDummyEmail(societyEmail)) {
    societyEmail = society.krushiId ? `${society.krushiId.toLowerCase()}@krushibazaar.in` : 'office@krushibazaar.in';
  }

  const qrData = JSON.stringify({
    passType: 'SOCIETY_PROCUREMENT_DROP_OFF',
    cropListingId: listing._id,
    farmerId: listing.userId?.krushiId || user?.krushiId || 'FAR3937876',
    farmerName: user?.name || 'Verified Farmer',
    cropName: listing.cropName,
    quantity: `${listing.quantity} ${listing.unit}`,
    society: societyName,
    societyId: societyId,
    date: appointmentDate,
    slot: appointmentTime
  });

  const modalElement = (
    <div 
      className="universal-modal-overlay"
      onClick={onClose} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999999,
        padding: '20px',
        boxSizing: 'border-box'
      }}
    >
      <div 
        className="universal-modal-content" 
        style={{ 
          background: '#ffffff',
          width: '100%',
          maxWidth: '640px', 
          maxHeight: '90vh', 
          overflowY: 'auto', 
          padding: '28px', 
          borderRadius: '20px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          boxSizing: 'border-box',
          position: 'relative'
        }} 
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px', marginBottom: '18px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#dcfce7', color: '#15803d', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '6px' }}>
              ✓ OFFICIAL PROCUREMENT PASS
            </div>
            <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.4rem', fontWeight: 800 }}>
              🏛️ Society Drop-off & QC Pass
            </h2>
            <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
              Present this pass at the Society Reception Gate upon arrival
            </p>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            style={{ 
              background: '#f1f5f9', 
              border: 'none', 
              width: '36px', 
              height: '36px', 
              borderRadius: '50%', 
              fontSize: '1.4rem', 
              cursor: 'pointer', 
              color: '#64748b', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              lineHeight: 1,
              transition: 'background 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
            onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
          >
            ×
          </button>
        </div>

        {/* Assigned Society Card & QR Token */}
        <div style={{ background: '#ffffff', border: '2px solid #cbd5e1', borderRadius: '14px', padding: '20px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '16px', marginBottom: '16px' }}>
            <div style={{ flex: 1, minWidth: '240px' }}>
              <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.5px' }}>
                Assigned Cooperative Society
              </span>
              <h3 style={{ margin: '3px 0 6px 0', color: '#1e293b', fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                {societyName}
                <span style={{ color: '#16a34a', fontSize: '1.1rem' }} title="Verified Society">✓</span>
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.82rem' }}>
                <span style={{ background: '#f1f5f9', color: '#334155', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                  Society ID: {societyId}
                </span>
                <span style={{ color: '#64748b' }}>
                  Reg. No: <strong>{societyReg}</strong>
                </span>
              </div>
            </div>
            
            <div style={{ textAlign: 'center', background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <QRCodeSVG value={qrData} size={92} />
              <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, marginTop: '4px' }}>Scan at Gate</div>
            </div>
          </div>

          {/* Schedule & Batch Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div style={{ background: '#eef2ff', padding: '14px', borderRadius: '10px', border: '1px solid #c7d2fe' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#4338ca', display: 'block', textTransform: 'uppercase', marginBottom: '4px' }}>
                📅 Scheduled Drop-off Slot
              </span>
              <strong style={{ fontSize: '1.05rem', color: '#1e1b4b', display: 'block' }}>{appointmentDate}</strong>
              <span style={{ fontSize: '0.88rem', color: '#3730a3', fontWeight: 600 }}>🕒 Time Slot: {appointmentTime}</span>
            </div>

            <div style={{ background: '#f0fdf4', padding: '14px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#15803d', display: 'block', textTransform: 'uppercase', marginBottom: '4px' }}>
                🌾 Crop Produce Batch
              </span>
              <strong style={{ fontSize: '1.05rem', color: '#14532d', display: 'block' }}>
                {listing.cropName} {listing.cropVariety && `(${listing.cropVariety})`}
              </strong>
              <span style={{ fontSize: '0.88rem', color: '#166534', fontWeight: 600 }}>
                📦 Expected Lot: {listing.quantity} {listing.unit} • ₹{(listing.askingPrice || listing.expectedPrice)?.toLocaleString('en-IN')}/{listing.unit}
              </span>
            </div>
          </div>

          {/* Physical Reception Center & Society Helpline Details */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                📍 RECEPTION & QC DESK PHYSICAL LOCATION
              </span>
              <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.72rem', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                Drop-off Destination
              </span>
            </div>

            <div style={{ fontSize: '1rem', color: '#0f172a', fontWeight: 700 }}>
              {societyAddress}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '2px' }}>
              {societyLocation}{societyPincode}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #cbd5e1' }}>
              <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                <span>📞 Phone: </span>
                <strong style={{ color: '#0f172a', fontSize: '0.95rem' }}>{societyPhone}</strong>
                {societyEmail && <span style={{ marginLeft: '12px', color: '#64748b' }}>✉️ Email: <strong>{societyEmail}</strong></span>}
              </div>
              <a 
                href={`tel:${societyPhone.replace(/\s+/g, '')}`} 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '0.78rem', 
                  padding: '6px 14px', 
                  borderRadius: '6px',
                  border: '1px solid #16a34a',
                  background: '#f0fdf4',
                  color: '#16a34a',
                  fontWeight: 700,
                  textDecoration: 'none'
                }}
              >
                📞 Call Society Desk
              </a>
            </div>
          </div>

          {/* Farmer Drop-off Checklist */}
          <div style={{ background: '#fffbeb', padding: '14px', borderRadius: '10px', border: '1px solid #fef3c7' }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#92400e', fontSize: '0.85rem', fontWeight: 700 }}>
              📋 Important Drop-off Instructions for Farmer
            </h4>
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.82rem', color: '#78350f', lineHeight: 1.55 }}>
              <li>Arrive 15 minutes before your scheduled slot (<strong>{appointmentTime}</strong>).</li>
              <li>Keep your Farmer Krushi ID (<strong>{user?.krushiId || 'FAR3937876'}</strong>) and this digital pass ready at the entry gate.</li>
              <li>Ensure the harvest is packed in clean, dry gunny bags or standard crates to prevent transit moisture spikes.</li>
              <li>Rapid moisture testing and physical inspection will be conducted at the reception desk within 30 minutes.</li>
              <li>Once you arrive and unload, tap <strong>"Mark as Delivered"</strong> on your portal to immediately notify the inspection officer.</li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
            Need help? Contact Society Helpline: <strong>{societyPhone}</strong>
          </span>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              type="button" 
              className="btn btn-outline" 
              onClick={() => window.print()}
              style={{ padding: '8px 18px', borderRadius: '8px', fontWeight: 600 }}
            >
              🖨️ Print Pass
            </button>
            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={onClose}
              style={{ padding: '8px 24px', borderRadius: '8px', background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 600 }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalElement, document.body);
}
