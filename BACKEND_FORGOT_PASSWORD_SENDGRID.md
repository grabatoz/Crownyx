# Backend: Forgot Password with SendGrid Dynamic Template

## Summary

Implement forgot password email delivery using **SendGrid** and a **dynamic template**. The backend should send password reset emails via SendGrid when a user requests a reset at `POST /auth/forgot-password`.

---

## Flow

1. User submits email on CMS Login page → `POST /auth/forgot-password` with `{ email: "user@example.com" }`
2. Backend looks up user by email, creates a reset token (e.g. JWT with short expiry or random token stored in DB)
3. Backend sends email via SendGrid using a dynamic template, passing `resetUrl` (or `token`) as template data
4. User clicks link in email → lands on Reset Password page (`/reset-password?token=...`)
5. User submits new password → `POST /auth/reset-password` with `{ token, password }`

---

## SendGrid Setup

### 1. Create API Key

- [SendGrid Dashboard](https://app.sendgrid.com/) → Settings → API Keys → Create API Key
- Permissions: **Mail Send** (or full access for development)
- Store in backend env: `SENDGRID_API_KEY`

### 2. Create Dynamic Template

- Go to [Dynamic Templates](https://mc.sendgrid.com/dynamic-templates)
- Click **Create a Dynamic Template**
- Name: e.g. `Password Reset`
- Add a version (Design or Code Editor)

### 3. Template Variables (Handlebars)

Use these variables in your template. They will be filled via `dynamic_template_data`:

| Variable   | Type   | Description                                      |
|------------|--------|--------------------------------------------------|
| `resetUrl` | string | Full URL to reset page, e.g. `https://cms.example.com/reset-password?token=abc123` |
| `userName` | string | User's name or email (optional)                  |
| `expiryMinutes` | number | Minutes until link expires (optional)       |

**Example template subject:**
```
Reset your password - Crown Excel CMS
```

**Example template body (Code Editor – HTML):**
```html
<p>Hello{{#if userName}} {{userName}}{{else}},{{/if}}</p>
<p>You requested a password reset. Click the button below to set a new password:</p>
<p><a href="{{resetUrl}}" style="...">Reset Password</a></p>
<p>This link expires in {{expiryMinutes}} minutes.</p>
<p>If you did not request this, you can safely ignore this email.</p>
```

### 4. Template ID

After saving the template, note the **Template ID** (format: `d-` followed by hex). Add to backend env: `SENDGRID_PASSWORD_RESET_TEMPLATE_ID`

---

## Backend Environment Variables

Add to your backend `.env`:

```env
SENDGRID_API_KEY=SG.xxxxx
SENDGRID_PASSWORD_RESET_TEMPLATE_ID=d-xxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
SENDGRID_FROM_NAME=Crown Excel CMS
FRONTEND_RESET_URL=https://cms.crownyx.com/reset-password
```

- `FRONTEND_RESET_URL`: Full URL of the reset page. The backend appends `?token=...` automatically. See configuration note below.

### Configuration note for CMS team

Ensure `FRONTEND_RESET_URL` in the backend `.env` matches your CMS reset page URL:

| Environment | URL |
|-------------|-----|
| Local       | `http://localhost:3001/reset-password` |
| Production  | `https://dev-cms.crownyx.com/reset-password` |

Users receive an email with a link to this page; the backend appends `?token=...` automatically.

---

## NestJS Implementation

### 1. Install SendGrid

```bash
npm install @sendgrid/mail
```

### 2. Mail Module / Service

Create a mail service that wraps SendGrid:

```typescript
// mail/mail.service.ts
import { Injectable } from '@nestjs/common';
import * as sgMail from '@sendgrid/mail';

@Injectable()
export class MailService {
  constructor() {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');
  }

  async sendPasswordResetEmail(to: string, data: {
    resetUrl: string;
    userName?: string;
    expiryMinutes?: number;
  }) {
    const templateId = process.env.SENDGRID_PASSWORD_RESET_TEMPLATE_ID;
    if (!templateId) {
      throw new Error('SENDGRID_PASSWORD_RESET_TEMPLATE_ID is not configured');
    }

    await sgMail.send({
      to,
      from: {
        email: process.env.SENDGRID_FROM_EMAIL || 'noreply@example.com',
        name: process.env.SENDGRID_FROM_NAME || 'Crown Excel CMS',
      },
      templateId,
      dynamicTemplateData: {
        resetUrl: data.resetUrl,
        userName: data.userName,
        expiryMinutes: data.expiryMinutes ?? 60,
      },
    });
  }
}
```

### 3. Auth Controller – Forgot Password

In your auth/forgot-password handler:

```typescript
// auth.controller.ts (forgot-password handler)
async forgotPassword(@Body('email') email: string) {
  const user = await this.userService.findByEmail(email);
  // Always return success to avoid email enumeration
  if (!user) {
    return { message: 'If the email exists, a reset link has been sent.' };
  }

  const token = await this.authService.createPasswordResetToken(user.id);
  const baseUrl = process.env.FRONTEND_RESET_URL || 'http://localhost:3001';
  const resetUrl = `${baseUrl}?token=${token}`;

  await this.mailService.sendPasswordResetEmail(email, {
    resetUrl,
    userName: user.name || user.email,
    expiryMinutes: 60,
  });

  return { message: 'If the email exists, a reset link has been sent.' };
}
```

### 4. Create Password Reset Token

Ensure you have logic to create a short-lived token (e.g. JWT with 1h expiry, or a random string stored in DB with `expiresAt`). The token is used when the user lands on `/reset-password?token=...` and submits the new password.

---

## API Contract (unchanged)

The CMS already calls:

- `POST /auth/forgot-password` with `{ email: string }`
- Response: `{ message: string }`

No changes required in the CMS frontend. The backend only needs to switch from a placeholder/mock email to SendGrid.

---

## SendGrid Sample Templates

SendGrid provides sample templates including password reset:

- [SendGrid email-templates repo](https://github.com/sendgrid/email-templates/tree/master/dynamic-templates)
- Use as inspiration or clone and adjust for your branding

---

## Notes

- **Sender authentication**: Verify your domain in SendGrid (Settings → Sender Authentication) so emails are not marked as spam.
- **Rate limiting**: Respect SendGrid limits; consider queuing if volume is high.
- **Security**: Always return the same message whether the email exists or not to prevent email enumeration.
