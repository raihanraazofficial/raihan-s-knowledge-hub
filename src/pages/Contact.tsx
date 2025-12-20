import { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Mail, Phone, MapPin, Linkedin, Github, Facebook, Send, MessageCircle, GraduationCap, ExternalLink, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function Contact() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.subject.trim() || !formData.message.trim()) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke('contact-form-email', {
        body: formData,
      });

      if (error) throw error;

      toast({
        title: "Message Sent! ✅",
        description: "Thank you for reaching out. I'll get back to you soon!",
      });

      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error: any) {
      console.error("Contact form error:", error);
      toast({
        title: "Failed to Send",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const contactInfo = [
    {
      icon: Mail,
      label: "Email",
      value: "uddin.raihan@bracu.ac.bd",
      href: "mailto:uddin.raihan@bracu.ac.bd",
      secondary: "raihanraaz.official@gmail.com",
      secondaryHref: "mailto:raihanraaz.official@gmail.com",
    },
    {
      icon: Phone,
      label: "Phone",
      value: "+880 1970-736970",
      href: "tel:+8801970736970",
    },
    {
      icon: MapPin,
      label: "Location",
      value: "Dhaka, Bangladesh",
      subtext: "BRAC University",
    },
  ];

  const socialLinks = [
    {
      icon: Linkedin,
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/raihan-raaz/",
      color: "hover:bg-blue-500/10 hover:text-blue-500",
    },
    {
      icon: Github,
      label: "GitHub",
      href: "https://github.com/raihan-raaz",
      color: "hover:bg-gray-500/10 hover:text-gray-700 dark:hover:text-gray-300",
    },
    {
      icon: Facebook,
      label: "Facebook",
      href: "https://www.facebook.com/raihanraaz.raihan/",
      color: "hover:bg-blue-600/10 hover:text-blue-600",
    },
    {
      icon: GraduationCap,
      label: "Google Scholar",
      href: "https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en",
      color: "hover:bg-blue-700/10 hover:text-blue-700",
    },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-background via-background to-muted/30">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold mb-6 font-serif">
              Get In Touch
            </h1>
            <p className="text-xl text-muted-foreground max-w-xl mx-auto">
              Have a question or want to collaborate? Feel free to reach out. I'd love to hear from you.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 pb-24">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-5 gap-12">
              {/* Contact Form */}
              <div className="lg:col-span-3">
                <Card className="border-2 border-primary/10 shadow-xl">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold font-serif mb-6">Send a Message</h2>
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label htmlFor="name" className="text-sm font-medium">
                            Your Name
                          </label>
                          <Input
                            id="name"
                            name="name"
                            placeholder="John Doe"
                            value={formData.name}
                            onChange={handleChange}
                            required
                            className="bg-muted/50"
                          />
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="email" className="text-sm font-medium">
                            Email Address
                          </label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="john@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            className="bg-muted/50"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="subject" className="text-sm font-medium">
                          Subject
                        </label>
                        <Input
                          id="subject"
                          name="subject"
                          placeholder="How can I help you?"
                          value={formData.subject}
                          onChange={handleChange}
                          required
                          className="bg-muted/50"
                        />
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="message" className="text-sm font-medium">
                          Message
                        </label>
                        <Textarea
                          id="message"
                          name="message"
                          placeholder="Write your message here..."
                          rows={6}
                          value={formData.message}
                          onChange={handleChange}
                          required
                          className="bg-muted/50 resize-none"
                        />
                      </div>
                      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Send Message
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              {/* Contact Info */}
              <div className="lg:col-span-2 space-y-6">
                {/* Contact Cards */}
                {contactInfo.map((info, index) => (
                  <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-card to-muted/30">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20">
                          <info.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold mb-1">{info.label}</h3>
                          {info.href ? (
                            <a 
                              href={info.href} 
                              className="text-muted-foreground hover:text-primary transition-colors block truncate"
                            >
                              {info.value}
                            </a>
                          ) : (
                            <p className="text-muted-foreground">{info.value}</p>
                          )}
                          {info.secondary && (
                            <a 
                              href={info.secondaryHref} 
                              className="text-sm text-muted-foreground hover:text-primary transition-colors block truncate"
                            >
                              {info.secondary}
                            </a>
                          )}
                          {info.subtext && (
                            <p className="text-sm text-muted-foreground">{info.subtext}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* WhatsApp Button */}
                <Card className="border-0 shadow-md bg-gradient-to-r from-green-500/10 to-green-600/5 border-green-500/20">
                  <CardContent className="p-5">
                    <a 
                      href="https://wa.me/8801970736970"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4"
                    >
                      <div className="p-3 rounded-xl bg-green-500/20">
                        <MessageCircle className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-green-700 dark:text-green-400">WhatsApp</h3>
                        <p className="text-sm text-muted-foreground">Chat with me directly</p>
                      </div>
                      <ExternalLink className="h-4 w-4 text-green-600" />
                    </a>
                  </CardContent>
                </Card>

                {/* Social Links */}
                <Card className="border-0 shadow-md bg-gradient-to-br from-card to-muted/30">
                  <CardContent className="p-5">
                    <h3 className="font-semibold mb-4">Connect with me</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {socialLinks.map((social, index) => (
                        <a
                          key={index}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center gap-2 p-3 rounded-xl border border-border transition-all duration-300 ${social.color}`}
                        >
                          <social.icon className="h-4 w-4" />
                          <span className="text-sm font-medium">{social.label}</span>
                        </a>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Office Hours */}
                <Card className="border-0 shadow-md bg-gradient-to-br from-amber-500/5 to-amber-500/10">
                  <CardContent className="p-5">
                    <h3 className="font-semibold mb-2">Response Time</h3>
                    <p className="text-sm text-muted-foreground">
                      I typically respond within 24-48 hours. For urgent matters, please reach out via WhatsApp.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
