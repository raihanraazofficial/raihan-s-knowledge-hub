# Supabase Auth Email Templates

Copy these HTML templates to your Supabase Dashboard → Authentication → Email Templates

## How to Use

1. Go to https://supabase.com/dashboard/project/fwtmnqbugpqgbpetmgyg/auth/templates
2. Click on each template type
3. Copy the corresponding HTML from the files below
4. Paste into the "Body" field
5. Save changes

## Template Files

- `confirm-signup.html` - Email confirmation for new signups
- `reset-password.html` - Password reset email
- `magic-link.html` - Magic link login email
- `change-email.html` - Email change confirmation
- `invite-user.html` - User invitation email

## Variables Available

- `{{ .SiteURL }}` - Your site URL
- `{{ .ConfirmationURL }}` - The confirmation link
- `{{ .Token }}` - OTP token
- `{{ .TokenHash }}` - Token hash for links
- `{{ .Email }}` - User's email address
