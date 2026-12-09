import { Resend } from 'resend';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const resend = config.resend.apiKey ? new Resend(config.resend.apiKey) : null;

if (!resend) logger.warn('Resend is not configured — emails disabled');

// Names and titles come from users and admins; they must not be able to inject markup.
export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const templates = {
  welcome: (name) => ({
    subject: 'Welcome to SNKR — Your Sneaker Destination',
    html: `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px;">
        <h1 style="font-size: 32px; font-weight: 800; letter-spacing: -1px; background: linear-gradient(135deg, #fff 0%, #a0a0a0 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Welcome, ${escapeHtml(name)}</h1>
        <p style="color: #888; font-size: 16px; line-height: 1.6;">You've joined the most exclusive sneaker community. Discover limited drops, rare finds, and premium releases.</p>
        <a href="${config.clientUrl}" style="display: inline-block; margin-top: 24px; padding: 14px 32px; background: linear-gradient(135deg, #fff 0%, #e0e0e0 100%); color: #000; font-weight: 700; text-decoration: none; border-radius: 8px;">Explore Now</a>
      </div>
    `,
  }),

  orderConfirmation: (orderNumber, items, total) => ({
    subject: `Order Confirmed — ${orderNumber}`,
    html: `
      <div style="font-family: 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 40px;">
        <h1 style="font-size: 28px; font-weight: 800;">Order Confirmed ✓</h1>
        <p style="color: #888;">Order #${escapeHtml(orderNumber)} is confirmed and being processed.</p>
        <div style="margin: 24px 0; border: 1px solid #222; border-radius: 12px; overflow: hidden;">
          ${items.map(item => `
            <div style="padding: 16px; border-bottom: 1px solid #222; display: flex; justify-content: space-between;">
              <span>${escapeHtml(item.title)} (${escapeHtml(item.size)}) × ${Number(item.quantity)}</span>
              <span>$${Number(item.totalPrice).toFixed(2)}</span>
            </div>
          `).join('')}
          <div style="padding: 16px; font-weight: 800; font-size: 18px;">Total: $${Number(total).toFixed(2)}</div>
        </div>
      </div>
    `,
  }),

  passwordReset: (code) => ({
    subject: 'Reset Your SNKR Password',
    html: `
      <div style="font-family: 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 40px;">
        <h1 style="font-size: 28px; font-weight: 800;">Reset Password</h1>
        <p style="color: #888;">Open the SNKR app, choose "Forgot password?" then "Enter reset code", and paste this code. It expires in 1 hour.</p>
        <p style="margin-top: 24px; padding: 16px; background: #161616; border: 1px solid #222; border-radius: 8px; font-family: monospace; font-size: 14px; word-break: break-all;">${escapeHtml(code)}</p>
        <p style="color: #888;">If you did not ask for this, you can ignore this email.</p>
      </div>
    `,
  }),
};

export const emailService = {
  async send(to, templateKey, data) {
    const template = templates[templateKey]?.(...data);
    if (!template) {
      logger.warn(`Email template "${templateKey}" not found`);
      return;
    }

    if (!resend) return;

    try {
      await resend.emails.send({
        from: config.resend.fromEmail,
        to,
        subject: template.subject,
        html: template.html,
      });
      logger.info(`Email sent to ${to}: ${templateKey}`);
    } catch (err) {
      logger.error(`Failed to send email to ${to}:`, err);
    }
  },

  sendWelcome: (to, name) => emailService.send(to, 'welcome', [name]),
  sendPasswordReset: (to, code) => emailService.send(to, 'passwordReset', [code]),
  sendOrderConfirmation: (to, orderNumber, items, total) =>
    emailService.send(to, 'orderConfirmation', [orderNumber, items, total]),
};
