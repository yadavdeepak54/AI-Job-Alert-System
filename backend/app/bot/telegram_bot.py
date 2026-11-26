import asyncio
import logging
from typing import Optional, List
from app.utils.config import settings
from app.database.session import SessionLocal
from app.models import User, TelegramConnection, JobMatch, Job, CandidateProfile

logger = logging.getLogger(__name__)

class TelegramBotManager:
    """Manages Telegram bot lifecycle, commands, and recommendation dispatches."""

    def __init__(self):
        self.bot_token = settings.TELEGRAM_BOT_TOKEN
        self.app = None
        self._is_running = False

    def is_configured(self) -> bool:
        return bool(self.bot_token and len(self.bot_token.strip()) > 10 and ":" in self.bot_token)

    async def send_message(self, chat_id: str, text: str, parse_mode: str = "HTML") -> bool:
        """Direct message sender using telegram bot API or requests."""
        if not self.is_configured():
            logger.info(f"[Mock Telegram Dispatch to {chat_id}]: {text[:80]}...")
            return True
        
        try:
            import httpx
            url = f"https://api.telegram.org/bot{self.bot_token}/sendMessage"
            payload = {
                "chat_id": chat_id,
                "text": text,
                "parse_mode": parse_mode,
                "disable_web_page_preview": False
            }
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(url, json=payload)
                return res.status_code == 200
        except Exception as e:
            logger.error(f"Failed to send telegram message to {chat_id}: {e}")
            return False

    def format_top_jobs_message(self, user_name: str, matches: List[JobMatch]) -> str:
        """Formats the Top 5 job recommendations for Telegram."""
        if not matches:
            return (
                "🎯 <b>Daily Job Alert</b>\n\n"
                "No new matches found today that meet your threshold. "
                "Update your profile skills and preferences in the dashboard!"
            )

        lines = [
            f"🎯 <b>Top Job Recommendations for {user_name or 'You'}</b>\n",
            "Here are your highest-ranked opportunities today:\n"
        ]

        for i, match in enumerate(matches[:5], 1):
            job = match.job
            skills_str = ", ".join([s.name for s in job.skills[:4]]) if job.skills else "Tech"
            salary_str = f" | 💰 {job.salary_range}" if job.salary_range else ""

            lines.append(
                f"<b>{i}. {job.title}</b>\n"
                f"🏢 {job.company} | 📍 {job.location}{salary_str}\n"
                f"⚡ <b>Match Score: {match.score}%</b>\n"
                f"🛠 Skills: <i>{skills_str}</i>\n"
                f"💡 <i>{match.explanation or 'Matched based on your profile & skills'}</i>\n"
                f"🔗 <a href='{job.url}'>Apply Now</a>\n"
            )

        lines.append("─────────────────\n<i>Visit your Dashboard to manage applications and preferences.</i>")
        return "\n".join(lines)

    async def handle_start(self, update, context):
        """Handler for /start [verification_code]"""
        chat_id = str(update.effective_chat.id)
        username = update.effective_user.username or update.effective_user.first_name

        # Check for verification code in args e.g. /start 987456
        args = context.args
        db = SessionLocal()
        try:
            if args:
                code = args[0].strip()
                connection = db.query(TelegramConnection).filter(TelegramConnection.verification_code == code).first()
                if connection:
                    connection.chat_id = chat_id
                    connection.telegram_username = username
                    connection.is_verified = True
                    db.commit()
                    await update.message.reply_html(
                        f"✅ <b>Successfully Connected!</b>\n\n"
                        f"Welcome, {username}! Your Telegram account is now connected to your AI Job Alert agent.\n"
                        f"You will receive daily Top 5 job matches automatically.\n\n"
                        f"Try commands:\n"
                        f"/top5 - View your latest recommendations\n"
                        f"/profile - View your synced profile summary\n"
                        f"/help - List available commands"
                    )
                    return

            # Check if chat_id already linked
            conn = db.query(TelegramConnection).filter(TelegramConnection.chat_id == chat_id).first()
            if conn:
                await update.message.reply_html(
                    f"👋 Welcome back, {username}!\nYour account is active. Use /top5 to see recommendations."
                )
            else:
                await update.message.reply_html(
                    f"👋 Hello! To link this bot to your Job Alert account:\n\n"
                    f"1. Log in to your Web Dashboard\n"
                    f"2. Go to <b>Telegram Settings</b>\n"
                    f"3. Copy your 6-digit sync code or link your Chat ID: <code>{chat_id}</code>\n"
                    f"4. Or send: <code>/connect &lt;YOUR_CODE&gt;</code>"
                )
        finally:
            db.close()

    async def handle_top5(self, update, context):
        """Handler for /top5 command"""
        chat_id = str(update.effective_chat.id)
        db = SessionLocal()
        try:
            conn = db.query(TelegramConnection).filter(
                TelegramConnection.chat_id == chat_id,
                TelegramConnection.is_verified == True
            ).first()
            
            if not conn:
                await update.message.reply_html("⚠️ Your Telegram account is not linked. Please connect via dashboard first.")
                return

            user = db.query(User).filter(User.id == conn.user_id).first()
            matches = db.query(JobMatch).filter(
                JobMatch.user_id == user.id
            ).order_by(JobMatch.score.desc()).limit(5).all()

            msg = self.format_top_jobs_message(user.full_name or "Friend", matches)
            await update.message.reply_html(msg)
        finally:
            db.close()

    async def handle_profile(self, update, context):
        """Handler for /profile command"""
        chat_id = str(update.effective_chat.id)
        db = SessionLocal()
        try:
            conn = db.query(TelegramConnection).filter(
                TelegramConnection.chat_id == chat_id,
                TelegramConnection.is_verified == True
            ).first()
            if not conn:
                await update.message.reply_html("⚠️ Account not connected.")
                return

            user = db.query(User).filter(User.id == conn.user_id).first()
            profile = user.profile
            if not profile:
                await update.message.reply_html("📋 Profile empty. Please configure in the web dashboard.")
                return

            skills_list = [s.name for s in profile.skills] if profile.skills else []
            msg = (
                f"👤 <b>Candidate Profile: {user.full_name}</b>\n\n"
                f"🎯 <b>Target Title:</b> {profile.title or 'Not specified'}\n"
                f"💼 <b>Experience:</b> {profile.experience_years} years\n"
                f"📍 <b>Locations:</b> {profile.preferred_locations or 'Remote'}\n"
                f"⚡ <b>Roles:</b> {profile.preferred_roles or 'Engineering'}\n"
                f"🛠 <b>Skills:</b> {', '.join(skills_list) if skills_list else 'None registered'}\n"
            )
            await update.message.reply_html(msg)
        finally:
            db.close()

    async def handle_help(self, update, context):
        """Handler for /help command"""
        help_text = (
            "🤖 <b>AI Job Alert Agent Commands:</b>\n\n"
            "/start - Connect or restart the bot\n"
            "/top5 - Instant top 5 AI matched jobs for your profile\n"
            "/jobs - List active recommendations\n"
            "/profile - Show current candidate preferences & skills\n"
            "/preferences - Show alert schedule and notifications\n"
            "/help - Display this command menu"
        )
        await update.message.reply_html(help_text)

    async def handle_connect(self, update, context):
        """Handler for /connect <code>"""
        chat_id = str(update.effective_chat.id)
        username = update.effective_user.username or update.effective_user.first_name
        args = context.args
        if not args:
            await update.message.reply_html("Please provide your 6-digit code. Example: <code>/connect 123456</code>")
            return

        code = args[0].strip()
        db = SessionLocal()
        try:
            connection = db.query(TelegramConnection).filter(TelegramConnection.verification_code == code).first()
            if not connection:
                await update.message.reply_html("❌ Invalid verification code. Generate a fresh one in the dashboard.")
                return

            connection.chat_id = chat_id
            connection.telegram_username = username
            connection.is_verified = True
            db.commit()
            await update.message.reply_html(
                f"✅ Connected successfully to account! You will now receive daily job alerts here."
            )
        finally:
            db.close()

telegram_bot_manager = TelegramBotManager()
