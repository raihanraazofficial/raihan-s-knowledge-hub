import { Layout } from '@/components/layout/Layout';

export default function RefundPolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-6">Refund Policy</h1>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
          
          <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
            <h2>1. Overview</h2>
            <p>
              We want you to be completely satisfied with your purchase. This Refund Policy 
              outlines the terms and conditions for refunds on courses and digital products 
              purchased through our website.
            </p>

            <h2>2. Online Courses</h2>
            <h3>7-Day Money-Back Guarantee</h3>
            <p>
              We offer a 7-day money-back guarantee on all online courses. If you are not 
              satisfied with a course, you may request a full refund within 7 days of purchase, 
              subject to the following conditions:
            </p>
            <ul>
              <li>You have completed less than 30% of the course content</li>
              <li>You have not downloaded any course materials</li>
              <li>You have not received a certificate of completion</li>
              <li>The refund request is made within 7 days of purchase</li>
            </ul>

            <h3>Non-Refundable Situations</h3>
            <p>Refunds will not be granted if:</p>
            <ul>
              <li>More than 7 days have passed since purchase</li>
              <li>You have completed more than 30% of the course</li>
              <li>Course materials have been downloaded</li>
              <li>A certificate has been issued</li>
              <li>The course was purchased during a promotional sale with stated "no refund" terms</li>
            </ul>

            <h2>3. Digital Products</h2>
            <h3>eBooks, Templates, and Downloads</h3>
            <p>
              Due to the nature of digital products, all sales of downloadable content are 
              final once the download link has been accessed. However, we may consider refunds 
              in the following cases:
            </p>
            <ul>
              <li>Technical issues preventing access to the product</li>
              <li>Product significantly differs from the description</li>
              <li>Duplicate purchase</li>
            </ul>

            <h3>Software and Code</h3>
            <p>
              Refunds for code repositories and software products will be considered only if:
            </p>
            <ul>
              <li>The product does not function as described</li>
              <li>Request is made within 48 hours of purchase</li>
              <li>The code has not been used in any project</li>
            </ul>

            <h2>4. Physical Products</h2>
            <p>
              For physical products (if applicable), we accept returns within 14 days of 
              delivery if the product is:
            </p>
            <ul>
              <li>Unused and in original packaging</li>
              <li>Defective or damaged during shipping</li>
              <li>Significantly different from the description</li>
            </ul>
            <p>
              Shipping costs for returns are the responsibility of the buyer unless the 
              product was defective or incorrectly shipped.
            </p>

            <h2>5. How to Request a Refund</h2>
            <p>To request a refund, please:</p>
            <ol>
              <li>Email us at raihanraaz.official@gmail.com with your order details</li>
              <li>Include your order number and reason for the refund</li>
              <li>Provide any relevant screenshots or documentation</li>
            </ol>
            <p>
              We will review your request and respond within 3-5 business days.
            </p>

            <h2>6. Refund Processing</h2>
            <p>Once approved, refunds will be processed as follows:</p>
            <ul>
              <li><strong>Processing time:</strong> 5-10 business days</li>
              <li><strong>Method:</strong> Original payment method</li>
              <li><strong>Currency:</strong> Same currency as original purchase</li>
            </ul>
            <p>
              Please note that your bank or payment provider may take additional time to 
              reflect the refund in your account.
            </p>

            <h2>7. Exceptions</h2>
            <p>The following are not eligible for refunds:</p>
            <ul>
              <li>Promotional or discounted items marked as "final sale"</li>
              <li>Free courses or products</li>
              <li>Gift purchases (refund goes to purchaser, not recipient)</li>
              <li>Subscription renewals (cancel before renewal date)</li>
            </ul>

            <h2>8. Disputes</h2>
            <p>
              If you are not satisfied with our refund decision, please contact us to discuss 
              your concerns. We are committed to finding a fair resolution for all parties.
            </p>

            <h2>9. Contact Information</h2>
            <p>For refund requests or questions, please contact:</p>
            <ul>
              <li>Email: raihanraaz.official@gmail.com</li>
              <li>WhatsApp: +880 1970-736970</li>
            </ul>

            <h2>10. Policy Updates</h2>
            <p>
              We reserve the right to modify this refund policy at any time. Changes will be 
              effective immediately upon posting to the website. The policy in effect at the 
              time of your purchase will apply to that transaction.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
