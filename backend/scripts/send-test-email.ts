import { sendVerificationEmail } from '../src/services/email.service.js';

const to = process.argv[2] ?? 'you@example.com';

await sendVerificationEmail(to, '847291', {
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36 Chrome/120.0',
  requestedAt: new Date(),
});

console.log(`Test verification email sent to ${to}`);
