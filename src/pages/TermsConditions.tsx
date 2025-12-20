import { Layout } from '@/components/layout/Layout';

export default function TermsConditions() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-6">Terms & Conditions</h1>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          
          <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing and using this website (raihanraaz.com), you accept and agree to be bound 
              by the terms and provisions of this agreement. If you do not agree to these terms, 
              please do not use this website.
            </p>

            <h2>2. Use of Website</h2>
            <h3>Permitted Use</h3>
            <p>You may use this website for lawful purposes only. You agree not to:</p>
            <ul>
              <li>Use the website in any way that violates applicable laws</li>
              <li>Attempt to gain unauthorized access to any portion of the website</li>
              <li>Interfere with the proper functioning of the website</li>
              <li>Copy, reproduce, or distribute content without permission</li>
              <li>Use automated systems to access the website</li>
            </ul>

            <h2>3. Intellectual Property</h2>
            <p>
              All content on this website, including but not limited to text, graphics, logos, 
              images, audio clips, digital downloads, and software, is the property of Raihan Raaz 
              or its content suppliers and is protected by intellectual property laws.
            </p>
            <p>
              You may not reproduce, distribute, modify, create derivative works of, publicly 
              display, or exploit any content without prior written permission.
            </p>

            <h2>4. Courses and Digital Products</h2>
            <h3>Purchase Terms</h3>
            <ul>
              <li>All purchases are subject to availability</li>
              <li>Prices are subject to change without notice</li>
              <li>Digital products are for personal use only</li>
              <li>Sharing login credentials or course materials is prohibited</li>
            </ul>

            <h3>License</h3>
            <p>
              Upon purchase, you are granted a limited, non-exclusive, non-transferable license 
              to access and use the purchased content for personal, non-commercial purposes.
            </p>

            <h2>5. User Accounts</h2>
            <p>When you create an account, you agree to:</p>
            <ul>
              <li>Provide accurate and complete information</li>
              <li>Maintain the security of your account credentials</li>
              <li>Accept responsibility for all activities under your account</li>
              <li>Notify us immediately of any unauthorized use</li>
            </ul>

            <h2>6. Disclaimer of Warranties</h2>
            <p>
              This website and its content are provided "as is" without warranties of any kind, 
              either express or implied. I do not warrant that the website will be uninterrupted, 
              error-free, or free of viruses or other harmful components.
            </p>

            <h2>7. Limitation of Liability</h2>
            <p>
              In no event shall Raihan Raaz be liable for any indirect, incidental, special, 
              consequential, or punitive damages arising out of or relating to your use of 
              the website or services.
            </p>

            <h2>8. Third-Party Links</h2>
            <p>
              This website may contain links to third-party websites. I am not responsible for 
              the content, privacy policies, or practices of any third-party sites.
            </p>

            <h2>9. Governing Law</h2>
            <p>
              These Terms and Conditions shall be governed by and construed in accordance with 
              the laws of Bangladesh, without regard to its conflict of law provisions.
            </p>

            <h2>10. Changes to Terms</h2>
            <p>
              I reserve the right to modify these terms at any time. Changes will be effective 
              immediately upon posting. Your continued use of the website constitutes acceptance 
              of the modified terms.
            </p>

            <h2>11. Contact Information</h2>
            <p>For questions about these Terms & Conditions, please contact:</p>
            <ul>
              <li>Email: raihanraaz.official@gmail.com</li>
              <li>WhatsApp: +880 1970-736970</li>
            </ul>
          </div>
        </div>
      </section>
    </Layout>
  );
}
