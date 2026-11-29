package com.aegis.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:no-reply@aegis-claims.com}")
    private String fromEmail;

    public boolean sendOtpEmail(String toEmail, String otpCode, int expiryMinutes) {
        log.info("Initiating secure OTP delivery to {}", maskEmail(toEmail));

        if (mailSender == null) {
            log.warn("JavaMailSender bean is not available. Please verify spring.mail configuration.");
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("Aegis Claims System — DBA Secure Access OTP Code");

            String htmlContent = """
                <!DOCTYPE html>
                <html>
                <head>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F7F6FA; margin: 0; padding: 24px; color: #211D2B; }
                    .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #E5E1F0; box-shadow: 0 4px 12px rgba(48, 38, 74, 0.05); overflow: hidden; }
                    .header { background: #1E192D; padding: 28px; text-align: center; }
                    .header h1 { color: #ffffff; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
                    .header p { color: #8B7CE8; margin: 6px 0 0 0; font-size: 13px; font-weight: 500; }
                    .content { padding: 32px; }
                    .otp-box { background: #F0EDFF; border: 2px dashed #5B4886; border-radius: 8px; padding: 18px; text-align: center; margin: 24px 0; }
                    .otp-code { font-family: 'SF Mono', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #30264A; margin: 0; }
                    .notice { font-size: 13px; color: #6B6280; line-height: 1.6; }
                    .footer { background: #FAF9FC; padding: 18px 32px; font-size: 12px; color: #8C849E; border-top: 1px solid #ECE8F5; text-align: center; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <div class="header">
                      <h1>AEGIS CLAIMS SYSTEM</h1>
                      <p>Database Administrator (DBA) Authentication</p>
                    </div>
                    <div class="content">
                      <p>Hello Database Administrator,</p>
                      <p>Your one-time authentication code for privileged DBA Management Console access is:</p>
                      
                      <div class="otp-box">
                        <div class="otp-code">%s</div>
                      </div>
                      
                      <p class="notice">
                        <strong>Security Information:</strong><br>
                        • Valid for <strong>%d minutes</strong> from issuance.<br>
                        • Single-use only. Invalidated after entry or 5 incorrect attempts.<br>
                        • If you did not initiate this login request, please investigate potential unauthorized access immediately.
                      </p>
                    </div>
                    <div class="footer">
                      &copy; 2026 Aegis Assurance Group &bull; Microservices Security Boundary &bull; Confidential
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(otpCode, expiryMinutes);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("OTP successfully dispatched via SMTP to {}", maskEmail(toEmail));
            return true;
        } catch (Exception ex) {
            log.warn("SMTP delivery attempt failed for {}: {}", maskEmail(toEmail), ex.getMessage());
            return false;
        }
    }

    public static String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "***";
        String[] parts = email.split("@");
        String name = parts[0];
        if (name.length() <= 2) {
            return name.charAt(0) + "***@" + parts[1];
        }
        return name.charAt(0) + "***" + name.charAt(name.length() - 1) + "@" + parts[1];
    }
}
