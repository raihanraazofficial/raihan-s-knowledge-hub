-- Create email templates table
CREATE TABLE public.email_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  subject VARCHAR(255) NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT,
  description TEXT,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access only
CREATE POLICY "Admins can manage email templates"
ON public.email_templates
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Insert default templates
INSERT INTO public.email_templates (name, subject, body_html, body_text, description, variables) VALUES
(
  'course_access_granted',
  'Welcome to {{course_title}}!',
  '<h1>Welcome, {{student_name}}!</h1><p>You now have access to <strong>{{course_title}}</strong>.</p><p>Start learning now and unlock your potential!</p><p>Your access expires on: {{access_expires_at}}</p><p>Best regards,<br>The Learning Team</p>',
  'Welcome, {{student_name}}! You now have access to {{course_title}}. Your access expires on: {{access_expires_at}}',
  'Sent when a student is granted access to a course',
  '["student_name", "course_title", "access_expires_at"]'
),
(
  'access_expiring_reminder',
  'Your access to {{course_title}} is expiring soon',
  '<h1>Reminder: Access Expiring</h1><p>Hi {{student_name}},</p><p>Your access to <strong>{{course_title}}</strong> will expire on <strong>{{expiry_date}}</strong>.</p><p>Make sure to complete your lessons before the deadline!</p><p>Best regards,<br>The Learning Team</p>',
  'Hi {{student_name}}, Your access to {{course_title}} will expire on {{expiry_date}}. Make sure to complete your lessons!',
  'Sent when course access is about to expire',
  '["student_name", "course_title", "expiry_date"]'
),
(
  'certificate_issued',
  'Congratulations! Your Certificate for {{course_title}}',
  '<h1>Congratulations, {{student_name}}! 🎉</h1><p>You have successfully completed <strong>{{course_title}}</strong>.</p><p>Your certificate number is: <strong>{{certificate_number}}</strong></p><p>View and download your certificate: <a href="{{certificate_url}}">Click here</a></p><p>Best regards,<br>The Learning Team</p>',
  'Congratulations, {{student_name}}! You completed {{course_title}}. Certificate: {{certificate_number}}. View at: {{certificate_url}}',
  'Sent when a certificate is issued to a student',
  '["student_name", "course_title", "certificate_number", "certificate_url"]'
),
(
  'order_confirmed',
  'Order Confirmed - {{product_title}}',
  '<h1>Order Confirmed!</h1><p>Hi {{customer_name}},</p><p>Your order for <strong>{{product_title}}</strong> has been confirmed.</p><p>Order Number: {{order_number}}</p><p>Amount: {{amount}}</p><p>Best regards,<br>The Team</p>',
  'Hi {{customer_name}}, Your order for {{product_title}} (Order #{{order_number}}) has been confirmed. Amount: {{amount}}',
  'Sent when an order is confirmed',
  '["customer_name", "product_title", "order_number", "amount"]'
);

-- Create trigger for updated_at
CREATE TRIGGER update_email_templates_updated_at
BEFORE UPDATE ON public.email_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();