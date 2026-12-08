import React from 'react';

interface NewUserRegistrationEmailTemplateProps {
  name: string;
  email: string;
  date: string;
  approveUrl: string;
}

export const NewUserRegistrationEmailTemplate: React.FC<NewUserRegistrationEmailTemplateProps> = ({
  name,
  email,
  date,
  approveUrl,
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
      backgroundColor: '#0C2C27', // Brand Color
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
    infoBox: {
      backgroundColor: '#f8fafc', // Slate 50
      borderLeft: '4px solid #0C2C27', // Brand Color
      padding: '16px',
      borderRadius: '4px',
      margin: '24px 0',
    },
    infoItem: {
      margin: '8px 0',
      fontSize: '15px',
      color: '#334155',
    },
    button: {
      display: 'inline-block',
      padding: '12px 24px',
      backgroundColor: '#0C2C27', // Brand Color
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
        <title>New User Registration</title>
      </head>
      <body style={styles.body}>
        <div style={styles.container}>
          <div style={styles.header}>
            <h1 style={styles.headerH1}>Kuy Village</h1>
          </div>
          <div style={styles.emailBody}>
            <h1 style={styles.greetingH1}>New Registration Pending</h1>
            
            <p style={styles.textP}>Hello Admin,</p>
            
            <p style={styles.textP}>
              A new user has registered and is waiting for your approval.
            </p>
            
            <div style={styles.infoBox}>
              <div style={styles.infoItem}>
                <strong>Name:</strong> {name}
              </div>
              <div style={styles.infoItem}>
                <strong>Email:</strong> {email}
              </div>
              <div style={styles.infoItem}>
                <strong>Date:</strong> {date}
              </div>
            </div>
            
            <p style={styles.textP}>
              Please review this user in the User Management dashboard.
            </p>
            
            <div style={{ textAlign: 'center' }}>
              <a href={approveUrl} style={styles.button}>
                Go to User Management
              </a>
            </div>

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

export default NewUserRegistrationEmailTemplate;
