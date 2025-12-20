import { Layout } from '@/components/layout/Layout';

export default function CookiePolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-6">Cookie Policy</h1>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          
          <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
            <h2>1. What Are Cookies?</h2>
            <p>
              Cookies are small text files that are placed on your computer or mobile device when 
              you visit a website. They are widely used to make websites work more efficiently 
              and to provide information to website owners.
            </p>

            <h2>2. How We Use Cookies</h2>
            <p>We use cookies for the following purposes:</p>

            <h3>Essential Cookies</h3>
            <p>
              These cookies are necessary for the website to function properly. They enable basic 
              functions like page navigation, secure area access, and authentication.
            </p>
            <ul>
              <li>User authentication and session management</li>
              <li>Security features</li>
              <li>Shopping cart functionality</li>
            </ul>

            <h3>Analytics Cookies</h3>
            <p>
              These cookies help us understand how visitors interact with our website by 
              collecting and reporting information anonymously.
            </p>
            <ul>
              <li>Page views and navigation paths</li>
              <li>Time spent on pages</li>
              <li>Bounce rates</li>
              <li>Traffic sources</li>
            </ul>

            <h3>Functional Cookies</h3>
            <p>
              These cookies enable enhanced functionality and personalization, such as:
            </p>
            <ul>
              <li>Remembering your preferences</li>
              <li>Language settings</li>
              <li>Theme preferences (dark/light mode)</li>
            </ul>

            <h3>Marketing Cookies</h3>
            <p>
              These cookies may be set through our site by advertising partners to build a 
              profile of your interests and show you relevant advertisements on other sites.
            </p>

            <h2>3. Types of Cookies by Duration</h2>
            <h3>Session Cookies</h3>
            <p>
              These are temporary cookies that are deleted when you close your browser. They 
              are used to maintain your session while you navigate the website.
            </p>

            <h3>Persistent Cookies</h3>
            <p>
              These cookies remain on your device for a set period or until you delete them. 
              They are used to remember your preferences for future visits.
            </p>

            <h2>4. Third-Party Cookies</h2>
            <p>
              Some cookies are placed by third-party services that appear on our pages:
            </p>
            <ul>
              <li><strong>Supabase:</strong> For authentication and database services</li>
              <li><strong>Analytics providers:</strong> For website traffic analysis</li>
              <li><strong>Payment processors:</strong> For secure transactions</li>
            </ul>

            <h2>5. Managing Cookies</h2>
            <p>
              You can control and manage cookies in various ways. Please note that removing 
              or blocking cookies may impact your user experience and some functionality may 
              not work as expected.
            </p>

            <h3>Browser Settings</h3>
            <p>
              Most browsers allow you to manage cookie preferences through their settings. 
              You can typically:
            </p>
            <ul>
              <li>Block all cookies</li>
              <li>Accept only first-party cookies</li>
              <li>Delete cookies when you close the browser</li>
              <li>Receive notifications when cookies are set</li>
            </ul>

            <h3>How to Manage Cookies in Popular Browsers</h3>
            <ul>
              <li><strong>Chrome:</strong> Settings → Privacy and Security → Cookies</li>
              <li><strong>Firefox:</strong> Settings → Privacy & Security → Cookies</li>
              <li><strong>Safari:</strong> Preferences → Privacy → Cookies</li>
              <li><strong>Edge:</strong> Settings → Cookies and Site Permissions</li>
            </ul>

            <h2>6. Changes to This Policy</h2>
            <p>
              We may update this Cookie Policy from time to time. Any changes will be posted 
              on this page with an updated revision date.
            </p>

            <h2>7. Contact Us</h2>
            <p>If you have questions about our use of cookies, please contact:</p>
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
