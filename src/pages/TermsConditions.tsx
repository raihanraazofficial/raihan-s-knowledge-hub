import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, AlertCircle, Copyright, ShoppingBag, UserCog, AlertTriangle, Scale, ExternalLink, Gavel, RefreshCw, Mail } from 'lucide-react';

const sections = [
  {
    icon: FileText,
    title: 'Acceptance of Terms',
    content: `By accessing and using this website (www.raihanraaz.me), you accept and agree to be bound 
              by the terms and provisions of this agreement. If you do not agree to these terms, 
              please do not use this website.`
  },
  {
    icon: AlertCircle,
    title: 'Use of Website',
    content: 'You may use this website for lawful purposes only. You agree not to:',
    items: [
      'Use the website in any way that violates applicable laws',
      'Attempt to gain unauthorized access to any portion of the website',
      'Interfere with the proper functioning of the website',
      'Copy, reproduce, or distribute content without permission',
      'Use automated systems to access the website'
    ]
  },
  {
    icon: Copyright,
    title: 'Intellectual Property',
    content: `All content on this website, including but not limited to text, graphics, logos, 
              images, audio clips, digital downloads, and software, is the property of Raihan Raaz 
              or its content suppliers and is protected by intellectual property laws.`,
    note: `You may not reproduce, distribute, modify, create derivative works of, publicly 
           display, or exploit any content without prior written permission.`
  },
  {
    icon: ShoppingBag,
    title: 'Courses and Digital Products',
    subsections: [
      {
        title: 'Purchase Terms',
        items: [
          'All purchases are subject to availability',
          'Prices are subject to change without notice',
          'Digital products are for personal use only',
          'Sharing login credentials or course materials is prohibited'
        ]
      },
      {
        title: 'License',
        content: `Upon purchase, you are granted a limited, non-exclusive, non-transferable license 
                  to access and use the purchased content for personal, non-commercial purposes.`
      }
    ]
  },
  {
    icon: UserCog,
    title: 'User Accounts',
    content: 'When you create an account, you agree to:',
    items: [
      'Provide accurate and complete information',
      'Maintain the security of your account credentials',
      'Accept responsibility for all activities under your account',
      'Notify us immediately of any unauthorized use'
    ]
  },
  {
    icon: AlertTriangle,
    title: 'Disclaimer of Warranties',
    content: `This website and its content are provided "as is" without warranties of any kind, 
              either express or implied. I do not warrant that the website will be uninterrupted, 
              error-free, or free of viruses or other harmful components.`,
    isWarning: true
  },
  {
    icon: Scale,
    title: 'Limitation of Liability',
    content: `In no event shall Raihan Raaz be liable for any indirect, incidental, special, 
              consequential, or punitive damages arising out of or relating to your use of 
              the website or services.`,
    isWarning: true
  },
  {
    icon: ExternalLink,
    title: 'Third-Party Links',
    content: `This website may contain links to third-party websites. I am not responsible for 
              the content, privacy policies, or practices of any third-party sites.`
  },
  {
    icon: Gavel,
    title: 'Governing Law',
    content: `These Terms and Conditions shall be governed by and construed in accordance with 
              the laws of Bangladesh, without regard to its conflict of law provisions.`
  },
  {
    icon: RefreshCw,
    title: 'Changes to Terms',
    content: `I reserve the right to modify these terms at any time. Changes will be effective 
              immediately upon posting. Your continued use of the website constitutes acceptance 
              of the modified terms.`
  },
  {
    icon: Mail,
    title: 'Contact Information',
    content: 'For questions about these Terms & Conditions, please contact:',
    contacts: [
      { label: 'Email', value: 'raihanraaz.official@gmail.com' },
      { label: 'WhatsApp', value: '+880 1970-736970' }
    ]
  }
];

export default function TermsConditions() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-4">Terms & Conditions</h1>
            <p className="text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          
          {/* Terms Cards */}
          <div className="max-w-4xl mx-auto space-y-6">
            {sections.map((section, index) => (
              <Card 
                key={index} 
                className={`border-border hover:border-primary/20 transition-colors ${
                  section.isWarning ? 'border-l-4 border-l-amber-500' : ''
                }`}
              >
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      section.isWarning ? 'bg-amber-500/10' : 'bg-primary/10'
                    }`}>
                      <section.icon className={`h-5 w-5 ${section.isWarning ? 'text-amber-500' : 'text-primary'}`} />
                    </div>
                    <span>{index + 1}. {section.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.content && (
                    <p className="text-muted-foreground leading-relaxed">{section.content}</p>
                  )}
                  
                  {section.note && (
                    <p className="text-muted-foreground leading-relaxed italic border-l-2 border-primary/30 pl-4">
                      {section.note}
                    </p>
                  )}
                  
                  {section.subsections?.map((sub, subIndex) => (
                    <div key={subIndex} className="pl-4 border-l-2 border-primary/20">
                      <h4 className="font-semibold mb-2">{sub.title}</h4>
                      {sub.content && <p className="text-muted-foreground">{sub.content}</p>}
                      {sub.items && (
                        <ul className="space-y-2">
                          {sub.items.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-muted-foreground">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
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
