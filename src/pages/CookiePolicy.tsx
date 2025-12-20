import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Cookie, Settings, BarChart3, Palette, Target, Clock, Timer, Users, Sliders, Chrome, RefreshCw, Mail } from 'lucide-react';

const sections = [
  {
    icon: Cookie,
    title: 'What Are Cookies?',
    content: `Cookies are small text files that are placed on your computer or mobile device when 
              you visit a website. They are widely used to make websites work more efficiently 
              and to provide information to website owners.`
  },
  {
    icon: Settings,
    title: 'How We Use Cookies',
    content: 'We use cookies for the following purposes:',
    cookieTypes: [
      {
        icon: Settings,
        name: 'Essential Cookies',
        color: 'bg-green-500/10 text-green-500',
        description: 'Necessary for the website to function properly.',
        items: ['User authentication and session management', 'Security features', 'Shopping cart functionality']
      },
      {
        icon: BarChart3,
        name: 'Analytics Cookies',
        color: 'bg-blue-500/10 text-blue-500',
        description: 'Help us understand how visitors interact with our website.',
        items: ['Page views and navigation paths', 'Time spent on pages', 'Bounce rates', 'Traffic sources']
      },
      {
        icon: Palette,
        name: 'Functional Cookies',
        color: 'bg-purple-500/10 text-purple-500',
        description: 'Enable enhanced functionality and personalization.',
        items: ['Remembering your preferences', 'Language settings', 'Theme preferences (dark/light mode)']
      },
      {
        icon: Target,
        name: 'Marketing Cookies',
        color: 'bg-amber-500/10 text-amber-500',
        description: 'May be set by advertising partners to show relevant advertisements.'
      }
    ]
  },
  {
    icon: Clock,
    title: 'Types of Cookies by Duration',
    cookieDuration: [
      {
        icon: Timer,
        name: 'Session Cookies',
        description: 'Temporary cookies that are deleted when you close your browser. Used to maintain your session while you navigate the website.'
      },
      {
        icon: Clock,
        name: 'Persistent Cookies',
        description: 'Remain on your device for a set period or until you delete them. Used to remember your preferences for future visits.'
      }
    ]
  },
  {
    icon: Users,
    title: 'Third-Party Cookies',
    content: 'Some cookies are placed by third-party services that appear on our pages:',
    thirdParties: [
      { name: 'Supabase', purpose: 'For authentication and database services' },
      { name: 'Analytics providers', purpose: 'For website traffic analysis' },
      { name: 'Payment processors', purpose: 'For secure transactions' }
    ]
  },
  {
    icon: Sliders,
    title: 'Managing Cookies',
    content: `You can control and manage cookies in various ways. Please note that removing 
              or blocking cookies may impact your user experience and some functionality may 
              not work as expected.`,
    subsections: [
      {
        title: 'Browser Settings',
        content: 'Most browsers allow you to manage cookie preferences:',
        items: ['Block all cookies', 'Accept only first-party cookies', 'Delete cookies when you close the browser', 'Receive notifications when cookies are set']
      }
    ]
  },
  {
    icon: Chrome,
    title: 'How to Manage Cookies in Popular Browsers',
    browsers: [
      { name: 'Chrome', path: 'Settings → Privacy and Security → Cookies' },
      { name: 'Firefox', path: 'Settings → Privacy & Security → Cookies' },
      { name: 'Safari', path: 'Preferences → Privacy → Cookies' },
      { name: 'Edge', path: 'Settings → Cookies and Site Permissions' }
    ]
  },
  {
    icon: RefreshCw,
    title: 'Changes to This Policy',
    content: `We may update this Cookie Policy from time to time. Any changes will be posted 
              on this page with an updated revision date.`
  },
  {
    icon: Mail,
    title: 'Contact Us',
    content: 'If you have questions about our use of cookies, please contact:',
    contacts: [
      { label: 'Email', value: 'raihanraaz.official@gmail.com' },
      { label: 'WhatsApp', value: '+880 1970-736970' }
    ]
  }
];

export default function CookiePolicy() {
  return (
    <Layout>
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Cookie className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-serif mb-4">Cookie Policy</h1>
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
                  
                  {/* Cookie Types Grid */}
                  {section.cookieTypes && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {section.cookieTypes.map((cookie, i) => (
                        <div key={i} className="p-4 rounded-xl border border-border bg-muted/30">
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${cookie.color}`}>
                              <cookie.icon className="h-4 w-4" />
                            </div>
                            <h4 className="font-semibold">{cookie.name}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{cookie.description}</p>
                          {cookie.items && (
                            <ul className="space-y-1">
                              {cookie.items.map((item, j) => (
                                <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <span className="w-1 h-1 rounded-full bg-primary mt-2 shrink-0" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Cookie Duration */}
                  {section.cookieDuration && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {section.cookieDuration.map((duration, i) => (
                        <div key={i} className="p-4 rounded-xl border border-border bg-muted/30">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                              <duration.icon className="h-4 w-4 text-primary" />
                            </div>
                            <h4 className="font-semibold">{duration.name}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground">{duration.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Third Parties */}
                  {section.thirdParties && (
                    <div className="space-y-2">
                      {section.thirdParties.map((party, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                          <span className="font-medium text-primary min-w-[140px]">{party.name}:</span>
                          <span className="text-muted-foreground">{party.purpose}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Subsections */}
                  {section.subsections?.map((sub, subIndex) => (
                    <div key={subIndex} className="pl-4 border-l-2 border-primary/20">
                      <h4 className="font-semibold mb-2">{sub.title}</h4>
                      {sub.content && <p className="text-muted-foreground mb-2">{sub.content}</p>}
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
                  
                  {/* Browsers */}
                  {section.browsers && (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {section.browsers.map((browser, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <span className="font-medium">{browser.name}</span>
                          <span className="text-sm text-muted-foreground">{browser.path}</span>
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
