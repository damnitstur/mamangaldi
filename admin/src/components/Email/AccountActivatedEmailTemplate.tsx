import React from 'react';

interface AccountActivatedEmailTemplateProps {
  name: string;
  loginUrl: string;
}

export const AccountActivatedEmailTemplate: React.FC<AccountActivatedEmailTemplateProps> = ({
  name,
  loginUrl,
}) => {
  // Styles
  const styles = {
    body: {
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
      backgroundColor: '#f3f4f6', 
      color: '#0c0a09',
      lineHeight: '1.6',
      margin: 0,
      padding: '20px',
    },
    container: {
      maxWidth: '600px',
      margin: '0 auto',
      backgroundColor: '#ffffff',
      borderRadius: '8px',
      overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    },
    header: {
      backgroundColor: '#0C2C27', 
      color: 'white',
      padding: '30px 40px',
      textAlign: 'center' as const,
    },
    headerH1: {
      margin: 0,
      fontSize: '24px',
      fontWeight: '700',
    },
    emailBody: {
      padding: '40px',
    },
    greetingH1: {
      color: '#1e2939',
      margin: '0 0 16px 0',
      fontSize: '24px',
      fontWeight: '700',
    },
    textP: {
      color: '#4a5565',
      margin: '0 0 24px 0',
      fontSize: '16px',
      lineHeight: '1.6',
    },
    button: {
      display: 'inline-block',
      padding: '12px 24px',
      backgroundColor: '#0C2C27', 
      color: 'white',
      textDecoration: 'none',
      borderRadius: '6px',
      fontWeight: 'bold' as const,
      marginTop: '20px',
    },
    footerContainer: {
      marginTop: '40px',
      paddingTop: '24px',
      borderTop: '1px solid #e5e7eb',
      textAlign: 'center' as const,
    },
    footerP: {
      color: '#6a7282',
      fontSize: '14px',
      margin: '0 0 8px 0',
      lineHeight: '1.6',
    },
  };

  return (
    <html>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Account Activated</title>
      </head>
      <body style={styles.body}>
        <div style={styles.container}>
          <div style={styles.header}>
            <h1 style={styles.headerH1}>Kuy Village</h1>
          </div>
          <div style={styles.emailBody}>
            <h1 style={styles.greetingH1}>Account Activated</h1>
            
            <p style={styles.textP}>Hello, {name}!</p>
            
            <p style={styles.textP}>
              Great news! Your account has been approved and activated by our administrator.
              You can now access the Admin Dashboard with full features enabled for your role.
            </p>
            
            <div style={{ textAlign: 'center' }}>
              <a href={loginUrl} style={styles.button}>
                Login to Dashboard
              </a>
            </div>
            
            <p style={{...styles.textP, fontSize: '14px', marginTop: '30px', color: '#6b7280'}}>
                If the button doesn't work, copy and paste this link into your browser:<br/>
                <a href={loginUrl} style={{color: '#2563eb'}}>{loginUrl}</a>
            </p>

            <div style={styles.footerContainer}>
              <p style={styles.footerP}>
                © {new Date().getFullYear()} Kuy Village. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
};

export default AccountActivatedEmailTemplate;
