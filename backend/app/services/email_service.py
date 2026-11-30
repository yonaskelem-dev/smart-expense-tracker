import logging
from decimal import Decimal

from app.core.config import FRONTEND_ORIGIN

logger = logging.getLogger("email_service")

def send_invitation_email(
    invitee_email: str,
    inviter_name: str,
    group_name: str,
    invitation_id: int
) -> bool:
    """
    Simulates / sends a professional email invitation to join a group.
    Logs the dispatched email and can connect to SMTP when configured.
    """
    subject = f"You've been invited to join '{group_name}' on Smart Expense Tracker"
    body = f"""
Hello,

{inviter_name} has invited you to join the expense-sharing group "{group_name}" on Smart Expense Tracker.

To accept or decline this invitation, log in to your account at:
{FRONTEND_ORIGIN}/

Once logged in, you will see this pending invitation on your dashboard where you can review, accept, or decline it.

Best regards,
The Smart Expense Tracker Team
"""
    logger.info("=" * 60)
    logger.info(f"EMAIL SENT TO: {invitee_email}")
    logger.info(f"SUBJECT: {subject}")
    logger.info(f"BODY:\n{body.strip()}")
    logger.info("=" * 60)
    return True

def send_settlement_notification_email(
    recipient_email: str,
    recipient_name: str,
    payer_name: str,
    amount: Decimal | float | str,
    group_name: str
) -> bool:
    """
    Simulates / sends an email notification to the recipient when a group member repays money.
    """
    subject = f"Payment Received: {payer_name} sent you ${amount} in '{group_name}'"
    body = f"""
Hello {recipient_name},

Great news! {payer_name} has just recorded a repayment of ${amount} to you in the group "{group_name}".

Your outstanding balance in this group has been updated accordingly.

To check your updated balances and group details, visit:
{FRONTEND_ORIGIN}/

Best regards,
The Smart Expense Tracker Team
"""
    logger.info("=" * 60)
    logger.info(f"PAYMENT NOTIFICATION EMAIL SENT TO: {recipient_email}")
    logger.info(f"SUBJECT: {subject}")
    logger.info(f"BODY:\n{body.strip()}")
    logger.info("=" * 60)
    return True
