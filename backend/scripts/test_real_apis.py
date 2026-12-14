import sys
import os
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal
from app.models import User, Node
from app.schemas import ChatRequest, RoutePlanRequest
from app.routers.assistant import ask_decision_copilot
from app.services.weather_service import weather_service
from app.services.ors_service import ors_service
from app.services.routing_engine import routing_engine

class TestRealAPIIntegrations(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        cls.admin_user = cls.db.query(User).filter_by(role="Admin").first()
        cls.operator_user = cls.db.query(User).filter_by(role="Logistics Operator").first()

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_01_gemini_api_decision_copilot(self):
        """Verify Google Gemini LLM API returns intelligent grounded responses."""
        req = ChatRequest(message="What is the current operational situation near Tawang corridor?", language="en")
        res = ask_decision_copilot(req, db=self.db, current_user=self.admin_user)
        self.assertIsNotNone(res.reply)
        self.assertTrue(len(res.reply) > 20)
        print(f"\n[OK] Gemini AI Decision Copilot Response Preview:\n{res.reply[:200]}...")

    def test_02_openweather_live_telemetry(self):
        """Verify OpenWeatherMap API returns live real-time weather and rainfall."""
        # Test coordinates for Guwahati Hub
        weather = weather_service.get_live_weather(26.1445, 91.7362)
        self.assertEqual(weather["source"], "OpenWeatherMap Live Telemetry")
        self.assertTrue(weather["is_live"])
        self.assertIn("temperature_c", weather)
        self.assertIn("rainfall_1h_mm", weather)
        print(f"\n[OK] OpenWeatherMap Live Telemetry: Temp={weather['temperature_c']}°C, Condition={weather['condition']}, Rain={weather['rainfall_1h_mm']} mm/h")

        # Test regional weather
        regional = weather_service.get_regional_weather()
        self.assertEqual(len(regional), 9)
        print(f"[OK] Regional Weather fetched for {len(regional)} North Eastern hubs.")

    def test_03_openrouteservice_commercial_routing(self):
        """Verify OpenRouteService API returns accurate driving routes & turn-by-turn geometry."""
        coords = [[91.7362, 26.1445], [91.8833, 25.5788]] # Guwahati -> Shillong
        directions = ors_service.get_directions(coords)
        self.assertIsNotNone(directions)
        self.assertIsNotNone(directions.get("primary"))
        primary = directions["primary"]
        self.assertTrue(primary["distance_km"] > 50)
        self.assertTrue(len(primary["coordinates"]) > 10)
        print(f"\n[OK] OpenRouteService Commercial GPS Route: Distance={primary['distance_km']} km, Duration={primary['duration_mins']} mins, Coordinates={len(primary['coordinates'])}")

    def test_04_nexora_integrated_route_planner(self):
        """Verify Nexora route planner integrates ORS commercial geometry, mountain risk, and weather."""
        plan = routing_engine.plan_route(self.db, origin_id=1, destination_id=2, cargo_type="medicines")
        self.assertIsNotNone(plan["primary_route"])
        primary = plan["primary_route"]
        self.assertTrue(primary["total_distance_km"] > 0)
        self.assertIn("live_weather", primary)
        print(f"\n[OK] Nexora Unified Route Plan: Distance={primary['total_distance_km']} km, ETA={primary['estimated_time_mins']} mins, Reasons={len(primary['reasons'])}")

if __name__ == "__main__":
    unittest.main()
