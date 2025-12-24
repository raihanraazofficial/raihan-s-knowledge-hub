import { useMemo } from 'react';
import { Award } from 'lucide-react';

interface CertificateTemplate {
  name: string;
  description?: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  text_color: string;
  background_style: string;
  border_style: string;
  logo_url?: string | null;
  signature_name?: string | null;
  signature_title?: string | null;
  second_signature_name?: string | null;
  second_signature_title?: string | null;
  footer_text?: string | null;
  show_qr_code?: boolean;
  show_duration?: boolean;
  header_font?: string;
  body_font?: string;
  name_font?: string;
  layout?: string;
}

interface CertificatePreviewProps {
  template: Partial<CertificateTemplate>;
  scale?: number;
}

const SAMPLE_DATA = {
  studentName: 'John Smith',
  courseName: 'Advanced Web Development',
  completionDate: new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }),
  certificateNumber: 'CERT-2024-001234',
  courseDuration: '24 hours'
};

const fontFamilies: Record<string, string> = {
  cinzel: '"Cinzel", serif',
  playfair: '"Playfair Display", serif',
  cormorant: '"Cormorant Garamond", serif',
  greatVibes: '"Great Vibes", cursive',
  pinyon: '"Pinyon Script", cursive',
  inter: '"Inter", sans-serif',
  roboto: '"Roboto", sans-serif',
  lora: '"Lora", serif',
};

export function CertificatePreview({ template, scale = 0.5 }: CertificatePreviewProps) {
  const getBackgroundStyle = useMemo(() => {
    const { background_style, accent_color, primary_color, secondary_color } = template;
    
    switch (background_style) {
      case 'gradient':
        return `linear-gradient(135deg, ${accent_color || '#fef3c7'} 0%, #ffffff 50%, ${accent_color || '#fef3c7'} 100%)`;
      case 'radial':
        return `radial-gradient(ellipse at center, #ffffff 0%, ${accent_color || '#fef3c7'} 100%)`;
      case 'solid':
      default:
        return '#ffffff';
    }
  }, [template]);

  const getBorderStyle = useMemo(() => {
    const { border_style, primary_color, secondary_color } = template;
    
    switch (border_style) {
      case 'double':
        return {
          border: `4px double ${primary_color || '#d97706'}`,
          boxShadow: `inset 0 0 0 8px ${secondary_color || '#f59e0b'}20, inset 0 0 0 12px ${primary_color || '#d97706'}40`
        };
      case 'ornate':
        return {
          border: `3px solid ${primary_color || '#d97706'}`,
          boxShadow: `inset 0 0 0 6px transparent, inset 0 0 0 8px ${secondary_color || '#f59e0b'}30, 0 0 20px ${primary_color || '#d97706'}20`
        };
      case 'single':
      default:
        return {
          border: `2px solid ${primary_color || '#d97706'}`
        };
    }
  }, [template]);

  const headerFont = fontFamilies[template.header_font || 'cinzel'] || fontFamilies.cinzel;
  const bodyFont = fontFamilies[template.body_font || 'inter'] || fontFamilies.inter;
  const nameFont = fontFamilies[template.name_font || 'greatVibes'] || fontFamilies.greatVibes;
  const isVertical = template.layout === 'vertical';

  return (
    <div 
      className="relative overflow-hidden rounded-lg shadow-2xl"
      style={{
        width: isVertical ? 420 * scale : 594 * scale,
        height: isVertical ? 594 * scale : 420 * scale,
        transform: `scale(1)`,
        transformOrigin: 'top left',
      }}
    >
      <div
        style={{
          width: isVertical ? 420 : 594,
          height: isVertical ? 420 : 594,
          background: getBackgroundStyle,
          ...getBorderStyle,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          padding: '24px',
          position: 'relative',
        }}
      >
        {/* Corner Ornaments */}
        {template.border_style === 'ornate' && (
          <>
            <div 
              className="absolute top-4 left-4 text-2xl"
              style={{ color: template.primary_color || '#d97706' }}
            >
              ❧
            </div>
            <div 
              className="absolute top-4 right-4 text-2xl"
              style={{ color: template.primary_color || '#d97706', transform: 'scaleX(-1)' }}
            >
              ❧
            </div>
            <div 
              className="absolute bottom-4 left-4 text-2xl"
              style={{ color: template.primary_color || '#d97706', transform: 'scaleY(-1)' }}
            >
              ❧
            </div>
            <div 
              className="absolute bottom-4 right-4 text-2xl"
              style={{ color: template.primary_color || '#d97706', transform: 'scale(-1)' }}
            >
              ❧
            </div>
          </>
        )}

        {/* Content */}
        <div className="flex flex-col items-center justify-between h-full text-center">
          {/* Header Section */}
          <div className="space-y-2">
            {template.logo_url ? (
              <img 
                src={template.logo_url} 
                alt="Logo" 
                className="h-10 mx-auto object-contain"
              />
            ) : (
              <div 
                className="flex items-center justify-center gap-2"
                style={{ color: template.primary_color || '#d97706' }}
              >
                <Award className="h-6 w-6" />
              </div>
            )}
            <h1 
              style={{ 
                fontFamily: headerFont,
                color: template.primary_color || '#d97706',
                fontSize: '14px',
                letterSpacing: '3px',
                fontWeight: 600,
              }}
            >
              RR ACADEMY
            </h1>
            <div 
              style={{ 
                width: '80px', 
                height: '1px', 
                background: `linear-gradient(90deg, transparent, ${template.primary_color || '#d97706'}, transparent)`,
                margin: '0 auto',
              }} 
            />
            <h2 
              style={{ 
                fontFamily: headerFont,
                color: template.text_color || '#1c1917',
                fontSize: '20px',
                letterSpacing: '4px',
                fontWeight: 500,
              }}
            >
              CERTIFICATE
            </h2>
            <p 
              style={{ 
                fontFamily: bodyFont,
                color: template.text_color || '#1c1917',
                fontSize: '8px',
                letterSpacing: '1px',
                opacity: 0.8,
              }}
            >
              OF COMPLETION
            </p>
          </div>

          {/* Body Section */}
          <div className="space-y-3 py-4">
            <p 
              style={{ 
                fontFamily: bodyFont,
                color: template.text_color || '#1c1917',
                fontSize: '9px',
                opacity: 0.7,
              }}
            >
              This is to certify that
            </p>
            <h3 
              style={{ 
                fontFamily: nameFont,
                color: template.primary_color || '#d97706',
                fontSize: '28px',
              }}
            >
              {SAMPLE_DATA.studentName}
            </h3>
            <div 
              style={{ 
                width: '150px', 
                height: '1px', 
                background: template.primary_color || '#d97706',
                margin: '0 auto',
                opacity: 0.3,
              }} 
            />
            <p 
              style={{ 
                fontFamily: bodyFont,
                color: template.text_color || '#1c1917',
                fontSize: '9px',
                opacity: 0.7,
              }}
            >
              has successfully completed the course
            </p>
            <h4 
              style={{ 
                fontFamily: headerFont,
                color: template.text_color || '#1c1917',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              {SAMPLE_DATA.courseName}
            </h4>
            {template.show_duration !== false && (
              <p 
                style={{ 
                  fontFamily: bodyFont,
                  color: template.text_color || '#1c1917',
                  fontSize: '8px',
                  opacity: 0.6,
                }}
              >
                Duration: {SAMPLE_DATA.courseDuration}
              </p>
            )}
          </div>

          {/* Footer Section - Signatures & QR in 3 columns */}
          <div className="w-full">
            {/* Signatures and QR Code Row */}
            <div className="flex justify-around items-start mb-3">
              {template.signature_name && (
                <div className="text-center flex-1">
                  {/* BIG Line ABOVE signature */}
                  <div 
                    style={{ 
                      width: '70px', 
                      height: '2px', 
                      background: template.primary_color || '#d97706',
                      margin: '0 auto 4px',
                    }} 
                  />
                  {/* Signature image placeholder */}
                  <div 
                    className="h-5 flex items-center justify-center mb-1"
                    style={{ 
                      fontFamily: "'Great Vibes', cursive",
                      fontSize: '9px',
                      color: template.text_color || '#1c1917',
                      opacity: 0.4,
                    }}
                  >
                    Signature
                  </div>
                  {/* Name */}
                  <p style={{ fontFamily: bodyFont, fontSize: '7px', color: template.text_color || '#1c1917', fontWeight: 600 }}>
                    {template.signature_name}
                  </p>
                  {/* SMALL Line BELOW name */}
                  <div 
                    style={{ 
                      width: '35px', 
                      height: '1px', 
                      background: template.text_color || '#1c1917',
                      opacity: 0.3,
                      margin: '2px auto',
                    }} 
                  />
                  <p style={{ fontFamily: bodyFont, fontSize: '6px', color: template.primary_color || '#d97706' }}>
                    {template.signature_title}
                  </p>
                </div>
              )}
              {template.second_signature_name && (
                <div className="text-center flex-1">
                  {/* BIG Line ABOVE signature */}
                  <div 
                    style={{ 
                      width: '70px', 
                      height: '2px', 
                      background: template.primary_color || '#d97706',
                      margin: '0 auto 4px',
                    }} 
                  />
                  {/* Signature image placeholder */}
                  <div 
                    className="h-5 flex items-center justify-center mb-1"
                    style={{ 
                      fontFamily: "'Great Vibes', cursive",
                      fontSize: '9px',
                      color: template.text_color || '#1c1917',
                      opacity: 0.4,
                    }}
                  >
                    Signature
                  </div>
                  {/* Name */}
                  <p style={{ fontFamily: bodyFont, fontSize: '7px', color: template.text_color || '#1c1917', fontWeight: 600 }}>
                    {template.second_signature_name}
                  </p>
                  {/* SMALL Line BELOW name */}
                  <div 
                    style={{ 
                      width: '35px', 
                      height: '1px', 
                      background: template.text_color || '#1c1917',
                      opacity: 0.3,
                      margin: '2px auto',
                    }} 
                  />
                  <p style={{ fontFamily: bodyFont, fontSize: '6px', color: template.primary_color || '#d97706' }}>
                    {template.second_signature_title}
                  </p>
                </div>
              )}
              
              {/* QR Code - Right side in same row */}
              {template.show_qr_code !== false && (
                <div className="text-center flex-1 flex flex-col items-center">
                  <div 
                    className="w-10 h-10 rounded border flex items-center justify-center text-[6px]"
                    style={{ 
                      borderColor: template.primary_color || '#d97706',
                      backgroundColor: '#fff',
                    }}
                  >
                    QR
                  </div>
                  <p style={{ fontFamily: bodyFont, fontSize: '5px', color: template.text_color || '#1c1917', opacity: 0.5, marginTop: '2px' }}>
                    Scan to verify
                  </p>
                </div>
              )}
            </div>

            {/* Date and Certificate Number */}
            <div className="flex justify-center items-center gap-4 px-4">
              <p style={{ fontFamily: bodyFont, fontSize: '7px', color: template.text_color || '#1c1917', opacity: 0.6 }}>
                Date: {SAMPLE_DATA.completionDate}
              </p>
              <p style={{ fontFamily: bodyFont, fontSize: '6px', color: template.text_color || '#1c1917', opacity: 0.5 }}>
                {SAMPLE_DATA.certificateNumber}
              </p>
            </div>

            {template.footer_text && (
              <p 
                className="mt-2"
                style={{ 
                  fontFamily: bodyFont,
                  fontSize: '7px',
                  color: template.primary_color || '#d97706',
                  opacity: 0.8,
                }}
              >
                {template.footer_text}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
