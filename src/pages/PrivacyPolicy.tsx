import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Database, Lock, Eye, UserCheck, Mail, RefreshCw, HelpCircle } from 'lucide-react';

const sections = [
  {
    icon: Shield,
    title: 'Introduction',
    content: `Welcome to Raihan Raaz's website. I am committed to protecting your personal information 
              and your right to privacy. This Privacy Policy explains how I collect, use, disclose, 
              and safeguard your information when you visit my website.`
  },
  {
    icon: Database,
    title: 'Information We Collect',
    subsections: [
      {
        title: 'Personal Information',
        items: [
          'Name and email address (when you subscribe or contact me)',
          'Phone number (when you reach out via WhatsApp or contact forms)',
          'Payment information (when purchasing courses or products)',
          'Account credentials (when you create an account)'
        ]
      },
      {
        title: 'Automatically Collected Information',
        items: [
          'IP address and browser type',
          'Device information',
          'Pages visited and time spent',
          'Referring website'
        ]
      }
    ]
  },
  {
    icon: Eye,
    title: 'How We Use Your Information',
    items: [
      'To provide and maintain the website and services',
      'To process transactions and send related information',
      'To send newsletters and updates (with your consent)',
      'To respond to inquiries and provide customer support',
      'To improve the website and user experience',
      'To comply with legal obligations'
    ]
  },
  {
    icon: Lock,
    title: 'Information Sharing',
    content: `I do not sell your personal information. I may share your information only in the following situations:`,
    items: [
      'With service providers who assist in operating the website',
      'To comply with legal requirements',
      'To protect rights and safety',
      'With your consent'
    ]
  },
  {
    icon: Shield,
    title: 'Data Security',
    content: `I implement appropriate technical and organizational security measures to protect 
              your personal information. However, no method of transmission over the Internet 
              is 100% secure.`
  },
  {
    icon: UserCheck,
    title: 'Your Rights',
    items: [
      'Access your personal data',
      'Correct inaccurate data',
      'Request deletion of your data',
      'Withdraw consent at any time',
      'Unsubscribe from communications'
    ]
  },
  {
    icon: Mail,
    title: 'Contact Information',
    content: `If you have questions about this Privacy Policy, please contact me at:`,
    contacts: [
      { label: 'Email', value: 'raihanraaz.official@gmail.com' },
      { label: 'WhatsApp', value: '+880 1970-736970' }
    ]
  },
  {
    icon: RefreshCw,
    title: 'Changes to This Policy',
    content: `I may update this Privacy Policy from time to time. The updated version will be 
              indicated by an updated "Last updated" date at the top of this page.`
  }
];

export default function PrivacyPolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-4">Privacy Policy</h1>
            <p className="text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          
          {/* Policy Cards */}
          <div className="max-w-4xl mx-auto space-y-6">
            {sections.map((section, index) => (
              <Card key={index} className="border-border hover:border-primary/20 transition-colors">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <section.icon className="h-5 w-5 text-primary" />
                    </div>
                    <span>{index + 1}. {section.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.content && (
                    <p className="text-muted-foreground leading-relaxed">{section.content}</p>
                  )}
                  
                  {section.subsections?.map((sub, subIndex) => (
                    <div key={subIndex} className="pl-4 border-l-2 border-primary/20">
                      <h4 className="font-semibold mb-2">{sub.title}</h4>
                      <ul className="space-y-2">
                        {sub.items.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-muted-foreground">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  
                  {section.items && (
                    <ul className="space-y-2">
                      {section.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-muted-foreground">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  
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
