import os
import smtplib
from email.message import EmailMessage


def sendmail(text, recipient):
    host = os.environ.get("SMTP_HOST")
    username = os.environ.get("SMTP_USERNAME")
    password = os.environ.get("SMTP_PASSWORD")
    sender = os.environ.get("SMTP_FROM_EMAIL", username)
    if not all((host, username, password, sender)):
        raise RuntimeError("Configure SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD, and SMTP_FROM_EMAIL.")

    message = EmailMessage()
    message["Subject"] = "MyBudget notification"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(text)

    port = int(os.environ.get("SMTP_PORT", "587"))
    with smtplib.SMTP(host, port, timeout=15) as server:
        server.starttls()
        server.login(username, password)
        server.send_message(message)


def sendgridmail(recipient, text):
    api_key = os.environ.get("SENDGRID_API_KEY")
    sender = os.environ.get("SENDGRID_FROM_EMAIL")
    if not api_key or not sender:
        raise RuntimeError("Configure SENDGRID_API_KEY and SENDGRID_FROM_EMAIL.")

    from sendgrid import SendGridAPIClient
    from sendgrid.helpers.mail import Content, Email, Mail, To

    message = Mail(
        from_email=Email(sender),
        to_emails=To(recipient),
        subject="MyBudget notification",
        plain_text_content=Content("text/plain", text),
    )
    response = SendGridAPIClient(api_key).send(message)
    if response.status_code >= 400:
        raise RuntimeError(f"SendGrid rejected the email with status {response.status_code}.")
    return response.status_code
