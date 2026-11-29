package com.aegis.otp.service;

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

    public boolean sendTestEmail(String toEmail) {
        log.info("Dispatching SMTP connectivity test email to {}", maskEmail(toEmail));

        if (mailSender == null) {
            log.warn("JavaMailSender not available. Check mail config.");
            throw new IllegalStateException("JavaMailSender is not configured or unavailable.");
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("AEGIS — DBA OTP Email Delivery Test");

            String timestamp = java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Kolkata"))
                    .format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss z"));

            String html = """
                <!DOCTYPE html>
                <html>
                <body style="font-family: Arial, sans-serif; background-color: #F7F6FA; padding: 24px; color: #211D2B;">
                  <div style="max-width: 500px; margin: 0 auto; background: #fff; border-radius: 12px; border: 1px solid #E5E1F0; padding: 32px;">
                    <h2 style="color: #30264A; margin-top: 0;">AEGIS CLAIMS SYSTEM</h2>
                    <div style="background: #E8F5E9; border-left: 4px solid #2E7D32; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px;">
                      <strong style="color: #1B5E20;">SMTP Connectivity &amp; Delivery Verification</strong>
                    </div>
                    <p>This is an automated confirmation verifying that the Aegis Claims System SMTP email subsystem is operational.</p>
                    <table style="width: 100%%; border-collapse: collapse; margin: 20px 0; font-size: 13px;">
                      <tr>
                        <td style="padding: 8px 0; color: #6B6280; border-bottom: 1px solid #ECE8F5;">Status:</td>
                        <td style="padding: 8px 0; font-weight: bold; color: #2E7D32; border-bottom: 1px solid #ECE8F5;">SMTP Accepted</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #6B6280; border-bottom: 1px solid #ECE8F5;">Timestamp:</td>
                        <td style="padding: 8px 0; font-family: monospace; border-bottom: 1px solid #ECE8F5;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #6B6280; border-bottom: 1px solid #ECE8F5;">Sender:</td>
                        <td style="padding: 8px 0; font-family: monospace; border-bottom: 1px solid #ECE8F5;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #6B6280;">Target Recipient:</td>
                        <td style="padding: 8px 0; font-family: monospace;">%s</td>
                      </tr>
                    </table>
                    <div style="background: #FFF8E1; border: 1px solid #FFE082; border-radius: 6px; padding: 12px; font-size: 12px; color: #7F5F00;">
                      <strong>Note:</strong> This message is a connectivity test only and does <em>not</em> contain an authentication OTP.
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(timestamp, fromEmail, toEmail);

            helper.setText(html, true);
            mailSender.send(message);
            log.info("SMTP test email accepted by server for {}", maskEmail(toEmail));
            return true;
        } catch (Exception ex) {
            log.warn("SMTP test email send failed for {}: {}", maskEmail(toEmail), ex.getMessage());
            throw new RuntimeException("SMTP delivery failed: " + ex.getMessage(), ex);
        }
    }

    public boolean sendOtpEmail(String toEmail, String otpCode, int expiryMinutes) {
        log.info("Dispatching email OTP to {}", maskEmail(toEmail));

        if (mailSender == null) {
            log.warn("JavaMailSender not available. Check mail config.");
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("Aegis Claims System — DBA Secure Access OTP Code");

            String html = """
                <!DOCTYPE html>
                <html>
                <body style="font-family: Arial, sans-serif; background-color: #F7F6FA; padding: 24px; color: #211D2B;">
                  <div style="max-width: 500px; margin: 0 auto; background: #fff; border-radius: 12px; border: 1px solid #E5E1F0; padding: 32px;">
                    <h2 style="color: #30264A; margin-top: 0;">AEGIS CLAIMS SYSTEM</h2>
                    <p style="color: #5B4886; font-weight: bold;">Database Administrator (DBA) Authentication</p>
                    <p>Your one-time authentication code for privileged DBA Management Console access is:</p>
                    <div style="background: #F0EDFF; border: 2px dashed #5B4886; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
                      <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #30264A;">%s</span>
                    </div>
                    <p style="font-size: 13px; color: #6B6280;">Valid for <strong>%d minutes</strong>. Single-use only.</p>
                  </div>
                </body>
                </html>
                """.formatted(otpCode, expiryMinutes);

            helper.setText(html, true);
            mailSender.send(message);
            log.info("Email OTP dispatched successfully to {}", maskEmail(toEmail));
            return true;
        } catch (Exception ex) {
            log.warn("SMTP send failed for {}: {}", maskEmail(toEmail), ex.getMessage());
            return false;
        }
    }

    public static String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "***";
        String[] parts = email.split("@");
        String name = parts[0];
        if (name.length() <= 2) return name.charAt(0) + "***@" + parts[1];
        return name.charAt(0) + "***" + name.charAt(name.length() - 1) + "@" + parts[1];
    }
}
