from sqlalchemy.orm import Session
from app.models import Alert
from typing import Optional

class NotificationDispatcher:
    def dispatch_alert(self, db: Session, alert_type: str, message_en: str, severity: str, 
                       geom_wkt: Optional[str] = None) -> Alert:
        """
        Creates a new alert in the database, automatically generating translations
        for Hindi and North Eastern regional languages (Assamese, Bengali, Manipuri).
        """
        # Dictionary-based translation mapping for mock-up validation
        # Translates common phrases to show translation pipeline
        hindi_translation = self._translate_to_hindi(message_en)
        assamese_translation = self._translate_to_assamese(message_en)
        bengali_translation = self._translate_to_bengali(message_en)
        manipuri_translation = self._translate_to_manipuri(message_en)
        
        new_alert = Alert(
            alert_type=alert_type,
            message_en=message_en,
            message_hi=hindi_translation,
            message_as=assamese_translation,
            message_bn=bengali_translation,
            message_mn=manipuri_translation,
            severity=severity,
            geom=geom_wkt,
            is_active=True
        )
        
        db.add(new_alert)
        db.commit()
        db.refresh(new_alert)
        return new_alert

    def _translate_to_hindi(self, text: str) -> str:
        # Check standard alerts
        if "landslide" in text.lower():
            return "भूस्खलन के कारण यातायात मार्ग बंद है। वैकल्पिक मार्ग का उपयोग करें।"
        if "flood" in text.lower():
            return "बाढ़ के कारण जलभराव की समस्या। कृपया सावधानी से आगे बढ़ें।"
        if "blockage" in text.lower():
            return "सड़क अवरोध के कारण मार्ग परिवर्तन। अधिकारियों के निर्देशों का पालन करें।"
        return f"[हिंदी अनुवाद]: {text}"

    def _translate_to_assamese(self, text: str) -> str:
        if "landslide" in text.lower():
            return "ভূমিস্খলনৰ বাবে পথ বন্ধ হৈ আছে। বিকল্প পথ ব্যৱহাৰ কৰক।"
        if "flood" in text.lower():
            return "বানপানীৰ বাবে পানী জমা হৈছে। অনুগ্ৰহ কৰি সাৱধানে আগবাঢ়ক।"
        if "blockage" in text.lower():
            return "পথ অৱৰোধৰ বাবে যাতায়ত ডাইভাৰ্ট কৰা হৈছে।"
        return f"[অসমীয়া অনুবাদ]: {text}"

    def _translate_to_bengali(self, text: str) -> str:
        if "landslide" in text.lower():
            return "ধস নামার কারণে রাস্তা বন্ধ। বিকল্প পথ ব্যবহার করুন।"
        if "flood" in text.lower():
            return "বন্যার কারণে জলমগ্ন রাস্তা। সাবধানে গাড়ি চালান।"
        if "blockage" in text.lower():
            return "রাস্তা বন্ধের কারণে পথ পরিবর্তন করা হয়েছে।"
        return f"[বাংলা অনুবাদ]: {text}"

    def _translate_to_manipuri(self, text: str) -> str:
        if "landslide" in text.lower():
            return "লৈচিল তাবা মরম্না লম্বী থিংজিনখ্রে। অতোপ্পা লম্বী শীজিন্নবীউ।"
        if "flood" in text.lower():
            return "ঈশিং ইচাও থোক্লকপদগী লম্বী থিংজিল্লে। চেকশিন্না চত্পীউ।"
        return f"[মণিপুরী অনুবাদ]: {text}"

# Instantiated dispatcher singleton
notification_dispatcher = NotificationDispatcher()
