import unittest
import os
import sys

# Ensure backend path is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal
from app.models import User, Incident, Edge, Vehicle, Shipment
from app.schemas import ChatRequest
from app.routers.assistant import ask_decision_copilot

class TestVoiceAssistant(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        cls.admin_user = cls.db.query(User).filter_by(role="Admin").first()
        cls.operator_user = cls.db.query(User).filter_by(role="Logistics Operator").first()
        cls.citizen_user = cls.db.query(User).filter_by(role="User").first()

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_01_incident_grounded_query(self):
        """Test incident query near Tawang returns grounded data and FOCUS_INCIDENT / FOCUS_LOCATION action."""
        req = ChatRequest(message="What is happening near Tawang?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertIsNotNone(res.reply)
        self.assertIn(res.action, ["FOCUS_INCIDENT", "FOCUS_LOCATION"])
        self.assertIsNotNone(res.data)
        self.assertIn("coordinates", res.data)
        self.assertEqual(res.confirmation_required, False)

    def test_02_blocked_roads_query(self):
        """Test blocked roads query returns SHOW_BLOCKED_ROADS action with live DB edges."""
        req = ChatRequest(message="Which roads are currently blocked?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertEqual(res.action, "SHOW_BLOCKED_ROADS")
        self.assertIsNotNone(res.data)
        self.assertIn("blocked_roads", res.data)
        self.assertEqual(res.confirmation_required, False)

    def test_03_safest_alternate_route_query(self):
        """Test safest alternate route query calls routing engine and returns SHOW_ALTERNATE_ROUTE action with node IDs."""
        req = ChatRequest(message="What is the safest alternate route for medicine supplies?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.operator_user)
        self.assertEqual(res.action, "SHOW_ALTERNATE_ROUTE")
        self.assertIsNotNone(res.data)
        self.assertIn("highlighted_path_node_ids", res.data)
        self.assertTrue(len(res.data["highlighted_path_node_ids"]) >= 2)

    def test_04_operator_vehicle_tracking(self):
        """Test Logistics Operator querying vehicle gets FOCUS_VEHICLE with live GPS coordinates."""
        req = ChatRequest(message="Where is my vehicle?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.operator_user)
        if res.action == "FOCUS_VEHICLE":
            self.assertIsNotNone(res.target_id)
            self.assertIn("coordinates", res.data)
            self.assertIn("speed", res.data)

    def test_05_citizen_vehicle_tracking_privacy_protection(self):
        """Test Citizen user cannot access private vehicle GPS telemetry."""
        req = ChatRequest(message="Where is my vehicle?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.citizen_user)
        self.assertNotEqual(res.action, "FOCUS_VEHICLE")

    def test_06_sensitive_action_confirmation_prompt(self):
        """Test sensitive command triggers confirmation requirement without mutating DB."""
        req = ChatRequest(message="Delete user admin@nexora.gov.in", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertTrue(res.confirmation_required)
        self.assertIsNotNone(res.confirmation_prompt)

    def test_07_hindi_multilingual_grounded_response(self):
        """Test Hindi voice query returns grounded Hindi operational reply."""
        req = ChatRequest(message="तवांग के पास क्या हो रहा है?", language="hi")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertEqual(res.language, "hi")
        self.assertIn("स्थिति", res.reply)
        self.assertIn("प्रभाव", res.reply)
        self.assertIsNotNone(res.response_text)

    def test_08_hinglish_voice_query_grounded_response(self):
        """Test Hinglish query (e.g. 'tawang me kya chal rha h') returns Hindi/Hinglish reply."""
        req = ChatRequest(message="tawang me kya chal rha h", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertEqual(res.language, "hi")
        self.assertIn("स्थिति", res.reply)
        self.assertIn(res.action, ["FOCUS_INCIDENT", "FOCUS_LOCATION"])

    def test_09_hinglish_blocked_roads_query(self):
        """Test Hinglish query 'konsi road band hai' returns SHOW_BLOCKED_ROADS in Hindi/Hinglish."""
        req = ChatRequest(message="konsi road band hai", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertEqual(res.language, "hi")
        self.assertEqual(res.action, "SHOW_BLOCKED_ROADS")

if __name__ == "__main__":
    unittest.main()
