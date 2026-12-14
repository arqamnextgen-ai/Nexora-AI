import unittest
import requests
import sys
import os

API_URL = os.environ.get("NEXT_PUBLIC_API_URL", "http://localhost:8000")

class NexoraE2ETestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        print(f"Initializing NEXORA E2E Testing Suite targeting gateway: {API_URL}")
        # Logins
        cls.tokens = {}
        cls.roles = {
            "Admin": ("admin@nexora.gov.in", "nexora_admin_pass"),
            "Control Room Officer": ("control@nexora.gov.in", "nexora_control_pass"),
            "Field Officer": ("field@nexora.gov.in", "nexora_field_pass"),
            "Logistics Operator": ("operator@nexora.gov.in", "nexora_operator_pass")
        }
        for role, creds in cls.roles.items():
            try:
                res = requests.post(f"{API_URL}/api/auth/login", json={
                    "email": creds[0],
                    "password": creds[1]
                })
                if res.status_code == 200:
                    cls.tokens[role] = res.json()["access_token"]
                else:
                    print(f"Failed to authenticate role '{role}': {res.text}")
            except Exception as e:
                print(f"Connection error authenticating '{role}': {e}")

    def get_headers(self, role):
        token = self.tokens.get(role)
        return {"Authorization": f"Bearer {token}"} if token else {}

    def test_01_health_check(self):
        """Verify the health diagnostic endpoint."""
        res = requests.get(f"{API_URL}/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "healthy")
        self.assertIn("database", data["components"])
        self.assertIn("postgis_spatial_engine", data["components"])
        self.assertIn("ml_risk_predictor", data["components"])

    def test_02_rbac_protections(self):
        """Verify strict authorization (401/403) across endpoints."""
        # 1. Anonymous shipment creation fails (401)
        res = requests.post(f"{API_URL}/api/shipments", json={
            "cargo_type": "medicines",
            "quantity_kg": 100,
            "origin_node_id": 1,
            "destination_node_id": 3
        })
        self.assertEqual(res.status_code, 401)

        # 2. Field Officer creating shipment fails (403)
        res = requests.post(
            f"{API_URL}/api/shipments", 
            headers=self.get_headers("Field Officer"),
            json={
                "cargo_type": "medicines",
                "quantity_kg": 100,
                "origin_node_id": 1,
                "destination_node_id": 3
            }
        )
        self.assertEqual(res.status_code, 403)

        # 3. Logistics Operator creating shipment succeeds
        res = requests.post(
            f"{API_URL}/api/shipments", 
            headers=self.get_headers("Logistics Operator"),
            json={
                "cargo_type": "medicines",
                "quantity_kg": 100,
                "origin_node_id": 1,
                "destination_node_id": 3
            }
        )
        self.assertIn(res.status_code, [200, 201])

    def test_03_multi_agent_pipeline_incident_creation(self):
        """Verify that reporting an incident triggers the full sequential agent pipeline."""
        res = requests.post(
            f"{API_URL}/api/incidents",
            headers=self.get_headers("Field Officer"),
            json={
                "incident_type": "landslide",
                "severity": "High",
                "description": "Debris blockage NH-13 near Sela Pass",
                "longitude": 91.8594,
                "latitude": 27.5856
            }
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["status"], "REPORTED")
        self.assertIsNotNone(data["est_resolution_min_hours"])
        self.assertIsNotNone(data["est_resolution_max_hours"])
        self.assertIn("Risk Score:", data["evidence_summary"])
        self.assertTrue(len(data["response_tasks"]) > 0)
        
        # Save incident ID for subsequent tests
        self.__class__.test_incident_id = data["id"]

    def test_04_lifecycle_validation(self):
        """Verify state transitions and transition validation rules."""
        inc_id = getattr(self.__class__, "test_incident_id", None)
        if not inc_id:
            self.skipTest("No incident created to test lifecycle status")

        # 1. Invalid status jump: REPORTED -> RESPONSE_ASSIGNED (forbidden)
        res = requests.put(
            f"{API_URL}/api/incidents/{inc_id}/status",
            headers=self.get_headers("Control Room Officer"),
            json={
                "new_status": "RESPONSE_ASSIGNED",
                "notes": "Attempting illegal state transition"
            }
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Invalid state transition", res.json()["detail"])

        # 2. Valid status transition: REPORTED -> VERIFIED (allowed)
        res = requests.put(
            f"{API_URL}/api/incidents/{inc_id}/status",
            headers=self.get_headers("Control Room Officer"),
            json={
                "new_status": "VERIFIED",
                "notes": "Incident verified from drone telemetry"
            }
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "VERIFIED")
        
        # Check audit timeline log
        timeline = data["status_history"]
        self.assertTrue(any(h["new_status"] == "VERIFIED" for h in timeline))

    def test_05_disruption_simulator(self):
        """Verify the Before vs After disruption simulation calculates details correctly."""
        res = requests.post(
            f"{API_URL}/api/simulator/disruption",
            headers=self.get_headers("Control Room Officer"),
            json={
                "disruption_type": "Landslide",
                "severity": "Critical",
                "target_corridor_name": "Tezpur-Tawang Highway (NH-13)",
                "longitude": 91.8594,
                "latitude": 27.5856
            }
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["simulation_label"], "SIMULATION")
        self.assertIsNotNone(data["before_metrics"])
        self.assertIsNotNone(data["after_metrics"])
        self.assertTrue(data["after_metrics"]["delay_mins"] > 0)
        self.assertTrue(len(data["recommended_actions"]) > 0)

    def test_06_sachet_alert_connector(self):
        """Verify CAP alert connector triggers and processes sachet alarms."""
        res = requests.post(
            f"{API_URL}/api/alerts/sachet/trigger",
            headers=self.get_headers("Admin")
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["orchestration"]["orchestration_status"], "SUCCESS")

    def test_07_assistant_decision_copilot(self):
        """Verify the NEXORA Copilot structured replies and fallbacks."""
        # Query: "Which roads are blocked?"
        res = requests.post(
            f"{API_URL}/api/assistant/ask",
            json={"message": "Which roads are blocked?"}
        )
        self.assertEqual(res.status_code, 200)
        reply = res.json()["reply"]
        self.assertIn("Situation:", reply)
        self.assertIn("Impact:", reply)
        self.assertIn("Recommended Action:", reply)
        self.assertIn("Requires Approval:", reply)

if __name__ == "__main__":
    unittest.main()
