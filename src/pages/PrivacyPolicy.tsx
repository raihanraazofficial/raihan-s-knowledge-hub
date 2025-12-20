import { Layout } from '@/components/layout/Layout';

export default function PrivacyPolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-6">Privacy Policy</h1>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          
          <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
            <h2>1. Introduction</h2>
            <p>
              Welcome to Raihan Raaz's website. I am committed to protecting your personal information 
              and your right to privacy. This Privacy Policy explains how I collect, use, disclose, 
              and safeguard your information when you visit my website.
            </p>

            <h2>2. Information We Collect</h2>
            <h3>Personal Information</h3>
            <p>I may collect personal information that you voluntarily provide, including:</p>
            <ul>
              <li>Name and email address (when you subscribe or contact me)</li>
              <li>Phone number (when you reach out via WhatsApp or contact forms)</li>
              <li>Payment information (when purchasing courses or products)</li>
              <li>Account credentials (when you create an account)</li>
            </ul>

            <h3>Automatically Collected Information</h3>
            <p>When you visit the website, I automatically collect certain information:</p>
            <ul>
              <li>IP address and browser type</li>
              <li>Device information</li>
              <li>Pages visited and time spent</li>
              <li>Referring website</li>
            </ul>

            <h2>3. How We Use Your Information</h2>
            <p>I use your information for the following purposes:</p>
            <ul>
              <li>To provide and maintain the website and services</li>
              <li>To process transactions and send related information</li>
              <li>To send newsletters and updates (with your consent)</li>
              <li>To respond to inquiries and provide customer support</li>
              <li>To improve the website and user experience</li>
              <li>To comply with legal obligations</li>
            </ul>

            <h2>4. Information Sharing</h2>
            <p>
              I do not sell your personal information. I may share your information only in the 
              following situations:
            </p>
            <ul>
              <li>With service providers who assist in operating the website</li>
              <li>To comply with legal requirements</li>
              <li>To protect rights and safety</li>
              <li>With your consent</li>
            </ul>

            <h2>5. Data Security</h2>
            <p>
              I implement appropriate technical and organizational security measures to protect 
              your personal information. However, no method of transmission over the Internet 
              is 100% secure.
            </p>

            <h2>6. Your Rights</h2>
            <p>You have the right to:</p>
            <ul>
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Withdraw consent at any time</li>
              <li>Unsubscribe from communications</li>
            </ul>

            <h2>7. Contact Information</h2>
            <p>
              If you have questions about this Privacy Policy, please contact me at:
            </p>
            <ul>
              <li>Email: raihanraaz.official@gmail.com</li>
              <li>WhatsApp: +880 1970-736970</li>
            </ul>

            <h2>8. Changes to This Policy</h2>
            <p>
              I may update this Privacy Policy from time to time. The updated version will be 
              indicated by an updated "Last updated" date at the top of this page.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
