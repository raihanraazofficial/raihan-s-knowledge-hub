import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RotateCcw, GraduationCap, FileText, Code, Package, ClipboardList, Clock, XCircle, AlertTriangle, Mail, RefreshCw, CheckCircle } from 'lucide-react';

const sections = [
  {
    icon: RotateCcw,
    title: 'Overview',
    content: `We want you to be completely satisfied with your purchase. This Refund Policy 
              outlines the terms and conditions for refunds on courses and digital products 
              purchased through our website.`
  },
  {
    icon: GraduationCap,
    title: 'Online Courses',
    highlight: '7-Day Money-Back Guarantee',
    highlightType: 'success',
    content: `We offer a 7-day money-back guarantee on all online courses. If you are not 
              satisfied with a course, you may request a full refund within 7 days of purchase.`,
    conditions: {
      title: 'Conditions for Refund',
      items: [
        'You have completed less than 30% of the course content',
        'You have not downloaded any course materials',
        'You have not received a certificate of completion',
        'The refund request is made within 7 days of purchase'
      ]
    },
    nonRefundable: {
      title: 'Non-Refundable Situations',
      items: [
        'More than 7 days have passed since purchase',
        'You have completed more than 30% of the course',
        'Course materials have been downloaded',
        'A certificate has been issued',
        'Course was purchased during a "no refund" promotional sale'
      ]
    }
  },
  {
    icon: FileText,
    title: 'Digital Products',
    subsections: [
      {
        icon: FileText,
        name: 'eBooks, Templates, and Downloads',
        content: `Due to the nature of digital products, all sales of downloadable content are 
                  final once the download link has been accessed.`,
        exceptions: [
          'Technical issues preventing access to the product',
          'Product significantly differs from the description',
          'Duplicate purchase'
        ]
      },
      {
        icon: Code,
        name: 'Software and Code',
        content: 'Refunds for code repositories and software products will be considered only if:',
        items: [
          'The product does not function as described',
          'Request is made within 48 hours of purchase',
          'The code has not been used in any project'
        ]
      }
    ]
  },
  {
    icon: Package,
    title: 'Physical Products',
    content: 'For physical products, we accept returns within 14 days of delivery if:',
    items: [
      'Unused and in original packaging',
      'Defective or damaged during shipping',
      'Significantly different from the description'
    ],
    note: 'Shipping costs for returns are the responsibility of the buyer unless the product was defective or incorrectly shipped.'
  },
  {
    icon: ClipboardList,
    title: 'How to Request a Refund',
    steps: [
      'Email us at raihanraaz.official@gmail.com with your order details',
      'Include your order number and reason for the refund',
      'Provide any relevant screenshots or documentation'
    ],
    response: 'We will review your request and respond within 3-5 business days.'
  },
  {
    icon: Clock,
    title: 'Refund Processing',
    content: 'Once approved, refunds will be processed as follows:',
    processing: [
      { label: 'Processing time', value: '5-10 business days' },
      { label: 'Method', value: 'Original payment method' },
      { label: 'Currency', value: 'Same currency as original purchase' }
    ],
    note: 'Your bank or payment provider may take additional time to reflect the refund in your account.'
  },
  {
    icon: XCircle,
    title: 'Exceptions',
    content: 'The following are not eligible for refunds:',
    items: [
      'Promotional or discounted items marked as "final sale"',
      'Free courses or products',
      'Gift purchases (refund goes to purchaser, not recipient)',
      'Subscription renewals (cancel before renewal date)'
    ],
    isWarning: true
  },
  {
    icon: AlertTriangle,
    title: 'Disputes',
    content: `If you are not satisfied with our refund decision, please contact us to discuss 
              your concerns. We are committed to finding a fair resolution for all parties.`
  },
  {
    icon: Mail,
    title: 'Contact Information',
    content: 'For refund requests or questions, please contact:',
    contacts: [
      { label: 'Email', value: 'raihanraaz.official@gmail.com' },
      { label: 'WhatsApp', value: '+880 1970-736970' }
    ]
  },
  {
    icon: RefreshCw,
    title: 'Policy Updates',
    content: `We reserve the right to modify this refund policy at any time. Changes will be 
              effective immediately upon posting to the website. The policy in effect at the 
              time of your purchase will apply to that transaction.`
  }
];

export default function RefundPolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <RotateCcw className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-4">Refund Policy</h1>
            <p className="text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          
          {/* Policy Cards */}
          <div className="max-w-4xl mx-auto space-y-6">
            {sections.map((section, index) => (
              <Card 
                key={index} 
                className={`border-border hover:border-primary/20 transition-colors ${
                  section.isWarning ? 'border-l-4 border-l-destructive' : ''
                }`}
              >
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      section.isWarning ? 'bg-destructive/10' : 'bg-primary/10'
                    }`}>
                      <section.icon className={`h-5 w-5 ${section.isWarning ? 'text-destructive' : 'text-primary'}`} />
                    </div>
                    <span>{index + 1}. {section.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Highlight Badge */}
                  {section.highlight && (
                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20 mb-2">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {section.highlight}
                    </Badge>
                  )}
                  
                  {section.content && (
                    <p className="text-muted-foreground leading-relaxed">{section.content}</p>
                  )}
                  
                  {/* Conditions and Non-Refundable */}
                  {(section.conditions || section.nonRefundable) && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {section.conditions && (
                        <div className="p-4 rounded-xl border border-green-500/20 bg-green-500/5">
                          <h4 className="font-semibold text-green-600 mb-3 flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            {section.conditions.title}
                          </h4>
                          <ul className="space-y-2">
                            {section.conditions.items.map((item, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {section.nonRefundable && (
                        <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/5">
                          <h4 className="font-semibold text-destructive mb-3 flex items-center gap-2">
                            <XCircle className="h-4 w-4" />
                            {section.nonRefundable.title}
                          </h4>
                          <ul className="space-y-2">
                            {section.nonRefundable.items.map((item, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Subsections */}
                  {section.subsections?.map((sub, subIndex) => (
                    <div key={subIndex} className="p-4 rounded-xl border border-border bg-muted/30">
                      <div className="flex items-center gap-2 mb-2">
                        <sub.icon className="h-5 w-5 text-primary" />
                        <h4 className="font-semibold">{sub.name}</h4>
                      </div>
                      {sub.content && <p className="text-muted-foreground mb-3">{sub.content}</p>}
                      {sub.exceptions && (
                        <div>
                          <p className="text-sm font-medium mb-2">Exceptions may be considered for:</p>
                          <ul className="space-y-1">
                            {sub.exceptions.map((item, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {sub.items && (
                        <ul className="space-y-1">
                          {sub.items.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                  
                  {/* Items */}
                  {section.items && !section.conditions && (
                    <ul className="space-y-2">
                      {section.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-muted-foreground">
                          <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                            section.isWarning ? 'bg-destructive' : 'bg-primary'
                          }`} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  
                  {/* Note */}
                  {section.note && (
                    <p className="text-sm text-muted-foreground italic border-l-2 border-primary/30 pl-4">
                      {section.note}
                    </p>
                  )}
                  
                  {/* Steps */}
                  {section.steps && (
                    <ol className="space-y-3">
                      {section.steps.map((step, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                            {i + 1}
                          </span>
                          <span className="text-muted-foreground pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  
                  {section.response && (
                    <p className="text-muted-foreground font-medium">{section.response}</p>
                  )}
                  
                  {/* Processing Info */}
                  {section.processing && (
                    <div className="grid sm:grid-cols-3 gap-3">
                      {section.processing.map((item, i) => (
                        <div key={i} className="p-4 rounded-lg bg-muted/50 text-center">
                          <p className="text-sm text-muted-foreground mb-1">{item.label}</p>
                          <p className="font-semibold text-primary">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Contacts */}
                  {section.contacts && (
                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      {section.contacts.map((contact, i) => (
                        <div key={i} className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Mail className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">{contact.label}</p>
                            <p className="font-medium">{contact.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
