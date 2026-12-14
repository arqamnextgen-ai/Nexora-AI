import json
import requests
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Edge, Incident, Shipment, Vehicle, District, Node, User, Alert, ResponseTask
from app.schemas import ChatRequest, ChatResponse
from app.auth.security import get_optional_current_user, normalize_role
from app.services.routing_engine import routing_engine
from config import settings

router = APIRouter(prefix="/assistant", tags=["NEXORA Decision Copilot"])

# Known Regional NER Hub Coordinates for instant GIS auto-focus
LOCATION_COORDINATES: Dict[str, Dict[str, Any]] = {
    "tawang": {"name": "Tawang Depot", "node_id": 3, "coords": [91.8594, 27.5856], "state": "Arunachal Pradesh"},
    "तवांग": {"name": "Tawang Depot", "node_id": 3, "coords": [91.8594, 27.5856], "state": "Arunachal Pradesh"},
    "guwahati": {"name": "Guwahati Hub", "node_id": 1, "coords": [91.7362, 26.1445], "state": "Assam"},
    "गुवाहाटी": {"name": "Guwahati Hub", "node_id": 1, "coords": [91.7362, 26.1445], "state": "Assam"},
    "shillong": {"name": "Shillong Point", "node_id": 2, "coords": [91.8833, 25.5788], "state": "Meghalaya"},
    "शिलांग": {"name": "Shillong Point", "node_id": 2, "coords": [91.8833, 25.5788], "state": "Meghalaya"},
    "itanagar": {"name": "Itanagar Hub", "node_id": 4, "coords": [93.6053, 27.0844], "state": "Arunachal Pradesh"},
    "ईटानगर": {"name": "Itanagar Hub", "node_id": 4, "coords": [93.6053, 27.0844], "state": "Arunachal Pradesh"},
    "imphal": {"name": "Imphal Hub", "node_id": 5, "coords": [93.9368, 24.8170], "state": "Manipur"},
    "इम्फाल": {"name": "Imphal Hub", "node_id": 5, "coords": [93.9368, 24.8170], "state": "Manipur"},
    "kohima": {"name": "Kohima Point", "node_id": 6, "coords": [94.1086, 25.6751], "state": "Nagaland"},
    "कोहिमा": {"name": "Kohima Point", "node_id": 6, "coords": [94.1086, 25.6751], "state": "Nagaland"},
    "aizawl": {"name": "Aizawl Depot", "node_id": 7, "coords": [92.7176, 23.7271], "state": "Mizoram"},
    "आइजोल": {"name": "Aizawl Depot", "node_id": 7, "coords": [92.7176, 23.7271], "state": "Mizoram"},
    "agartala": {"name": "Agartala Depot", "node_id": 8, "coords": [91.2868, 23.8315], "state": "Tripura"},
    "अगरतला": {"name": "Agartala Depot", "node_id": 8, "coords": [91.2868, 23.8315], "state": "Tripura"},
    "gangtok": {"name": "Gangtok Point", "node_id": 9, "coords": [88.6138, 27.3314], "state": "Sikkim"},
    "गंगटोक": {"name": "Gangtok Point", "node_id": 9, "coords": [88.6138, 27.3314], "state": "Sikkim"},
    "silchar": {"name": "Silchar Junction", "node_id": 10, "coords": [92.7789, 24.8333], "state": "Assam"},
    "सिलचर": {"name": "Silchar Junction", "node_id": 10, "coords": [92.7789, 24.8333], "state": "Assam"},
    "tezpur": {"name": "Tezpur Junction", "node_id": 11, "coords": [92.7926, 26.6528], "state": "Assam"},
    "तेजपुर": {"name": "Tezpur Junction", "node_id": 11, "coords": [92.7926, 26.6528], "state": "Assam"},
    "dibrugarh": {"name": "Dibrugarh Hub", "node_id": 12, "coords": [94.9120, 27.4728], "state": "Assam"},
    "डिब्रूगढ़": {"name": "Dibrugarh Hub", "node_id": 12, "coords": [94.9120, 27.4728], "state": "Assam"},
}

def is_hindi_or_hinglish(query: str, language_pref: Optional[str] = None) -> bool:
    """Detects whether user query is in Hindi (Devanagari) or Hinglish (Roman Hindi)."""
    if language_pref and (language_pref.startswith("hi") or language_pref.lower() in ["hi", "hi-in", "hinglish"]):
        return True
    
    # Check for Devanagari Unicode characters
    if any("\u0900" <= c <= "\u097f" for c in query):
        return True
    
    # Common Hinglish operational tokens
    hinglish_tokens = {
        "kya", "hai", "hain", "h", "kahan", "kaha", "kidhar", "kaise", "band", "khula",
        "rasta", "raasta", "marg", "gadi", "gaadi", "gaddi", "truck", "dikhao", "batao",
        "bataiye", "boliye", "bolo", "chal", "raha", "rahi", "rahe", "hoga", "hogi",
        "kitne", "kitna", "dawai", "dawa", "dawaiyon", "madad", "surakshit", "bhejo",
        "konsa", "kaunsa", "konsi", "kaunsi", "sunao", "shuru", "rok", "aage", "mein",
        "me", "se", "ko", "par", "pe", "kro", "karo", "nhirha", "nahin", "nahi", "bhi",
        "bata", "batao", "ka", "ki", "ke", "hua", "hue", "chal"
    }
    words = [w.strip().lower() for w in query.replace("?", " ").replace(".", " ").replace(",", " ").split()]
    matches = sum(1 for w in words if w in hinglish_tokens)
    return matches >= 1

def extract_node_coords(db: Session, node_id: int) -> Optional[List[float]]:
    node = db.query(Node).filter(Node.id == node_id).first()
    if not node:
        return None
    try:
        geom_json = db.query(func.ST_AsGeoJSON(node.geom)).scalar()
        if geom_json:
            coords = json.loads(geom_json)["coordinates"]
            return [float(coords[0]), float(coords[1])]
    except Exception:
        pass
    for loc in LOCATION_COORDINATES.values():
        if loc["node_id"] == node_id:
            return loc["coords"]
    return None

def extract_incident_coords(db: Session, inc: Incident) -> Optional[List[float]]:
    try:
        geom_json = db.query(func.ST_AsGeoJSON(inc.geom)).scalar()
        if geom_json:
            coords = json.loads(geom_json)["coordinates"]
            return [float(coords[0]), float(coords[1])]
    except Exception:
        pass
    return [91.8594, 27.5856]

def extract_vehicle_coords(db: Session, veh: Vehicle) -> List[float]:
    try:
        geom_json = db.query(func.ST_AsGeoJSON(veh.current_geom)).scalar()
        if geom_json:
            coords = json.loads(geom_json)["coordinates"]
            return [float(coords[0]), float(coords[1])]
    except Exception:
        pass
    return [92.2500, 26.4000]

def get_system_context_data(db: Session, current_user: Optional[User] = None) -> dict:
    """Extracts structured deterministic operational state details from DB."""
    blocked_edges = db.query(Edge).filter(Edge.is_blocked == True).all()
    active_incidents = db.query(Incident).filter(
        Incident.status.in_(["REPORTED", "VERIFICATION_PENDING", "VERIFIED", "RESPONSE_ASSIGNED", "IN_PROGRESS", "PARTIALLY_RESTORED"])
    ).order_by(Incident.created_at.desc()).all()
    delayed_shipments = db.query(Shipment).filter(Shipment.status.in_(["Delayed", "In Transit"])).all()
    active_vehicles = db.query(Vehicle).filter(Vehicle.status.in_(["EnRoute", "Delayed"])).all()
    all_vehicles = db.query(Vehicle).all()
    districts = db.query(District).all()
    active_alerts = db.query(Alert).filter(Alert.is_active == True).all()
    pending_tasks = db.query(ResponseTask).filter(ResponseTask.status.in_(["Pending", "In Progress"])).all()
    low_conn_districts = [d.name for d in districts if d.connectivity_score < 75.0]

    blocked_names = [e.road_name for e in blocked_edges]
    incidents_details = [
        f"{i.incident_type.upper()} ({i.severity}, Status: {i.status}) - {i.description or 'No description'} [Evidence: {i.evidence_summary or 'None'}]"
        for i in active_incidents
    ]
    delays_details = [
        f"{s.cargo_type.upper()} ({s.quantity_kg}kg, Delay: {s.delay_minutes}m, Status: {s.status})"
        for s in delayed_shipments
    ]

    latest_inc = active_incidents[0] if active_incidents else None

    # User's fleet if Logistics Operator
    user_vehicles = []
    if current_user and normalize_role(current_user.role) in ["logistics operator", "admin", "control room officer"]:
        user_vehicles = [
            v for v in all_vehicles
            if current_user.full_name.lower() in v.operator_name.lower() or normalize_role(current_user.role) in ["admin", "control room officer"]
        ]
        if not user_vehicles and all_vehicles:
            user_vehicles = [all_vehicles[0]]

    return {
        "blocked_edges": blocked_names,
        "blocked_edge_objs": blocked_edges,
        "active_incidents": incidents_details,
        "active_incident_objs": active_incidents,
        "delayed_shipments": delays_details,
        "delayed_shipment_objs": delayed_shipments,
        "active_fleet_count": len(active_vehicles),
        "all_vehicles": all_vehicles,
        "user_vehicles": user_vehicles,
        "low_connectivity_districts": low_conn_districts,
        "active_alerts_count": len(active_alerts),
        "pending_tasks_count": len(pending_tasks),
        "latest_incident": {
            "id": str(latest_inc.id) if latest_inc else None,
            "type": latest_inc.incident_type if latest_inc else None,
            "severity": latest_inc.severity if latest_inc else None,
            "status": latest_inc.status if latest_inc else None,
            "desc": latest_inc.description if latest_inc else None,
            "evidence": latest_inc.evidence_summary if latest_inc else None
        } if latest_inc else None,
        "current_user_role": current_user.role if current_user else "User",
        "current_user_name": current_user.full_name if current_user else "Citizen"
    }

def format_system_context(data: dict) -> str:
    return (
        f"NEXORA REAL-TIME OPERATIONAL STATE:\n"
        f"- Active Incidents ({len(data['active_incidents'])}): {'; '.join(data['active_incidents']) if data['active_incidents'] else 'No active incidents'}\n"
        f"- Blocked Corridors ({len(data['blocked_edges'])}): {', '.join(data['blocked_edges']) if data['blocked_edges'] else 'All primary corridors open'}\n"
        f"- Delayed / In-Transit Supplies ({len(data['delayed_shipments'])}): {', '.join(data['delayed_shipments']) if data['delayed_shipments'] else 'None'}\n"
        f"- Total Active Fleet: {data['active_fleet_count']} vehicles.\n"
        f"- Distressed / Low-Connectivity Districts: {', '.join(data['low_connectivity_districts']) if data['low_connectivity_districts'] else 'None'}\n"
        f"- Active Critical Alerts: {data['active_alerts_count']}\n"
        f"- Authenticated User Role: {data['current_user_role']}\n"
    )

@router.post("/ask", response_model=ChatResponse)
def ask_decision_copilot(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    data = get_system_context_data(db, current_user)
    context_str = format_system_context(data)
    user_query = request.message.strip()
    is_hindi = is_hindi_or_hinglish(user_query, request.language)

    # 1. Process query with Grounded Knowledge Engine & extract allowed structured actions
    structured_result = process_grounded_intent(db, user_query, data, current_user, is_hindi)

    # If Gemini API key is configured and not a sensitive check, optionally enrich reply text
    if settings.GEMINI_API_KEY and not structured_result.get("confirmation_required"):
        try:
            primary_model = getattr(settings, "GEMINI_MODEL", "gemini-3.6-flash")
            candidate_models = [primary_model, "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.7-flash"]
            # Deduplicate preserving order
            models_to_try = list(dict.fromkeys(candidate_models))
            
            headers = {"Content-Type": "application/json"}
            if is_hindi:
                format_template = (
                    "FORMAT YOUR RESPONSE EXACTLY AS FOLLOWS (in Hindi):\n"
                    "स्थिति:\n<संक्षिप्त स्थिति>\n\n"
                    "प्रभाव:\n<प्रभावित मार्ग और शिपमेंट>\n\n"
                    "अनुशंसित कार्रवाई:\n<स्पष्ट परिचालन कदम>\n\n"
                    "कारण:\n<भौगोलिक और परिचालन कारण>\n\n"
                    "स्वीकृति आवश्यक:\n<हाँ या नहीं>"
                )
                lang_instruction = "Respond in fluent Hindi (Devanagari script with English keywords in brackets)"
            else:
                format_template = (
                    "FORMAT YOUR RESPONSE EXACTLY AS FOLLOWS:\n"
                    "Situation:\n<concise operational situation>\n\n"
                    "Impact:\n<affected corridors, shipments, districts>\n\n"
                    "Recommended Action:\n<clear tactical step>\n\n"
                    "Reason:\n<operational and terrain rationale>\n\n"
                    "Requires Approval:\n<YES or NO>"
                )
                lang_instruction = "Respond in English"

            prompt = (
                f"You are NEXORA DECISION COPILOT, the operational emergency logistics intelligence assistant for North Eastern Region (India).\n"
                f"Answer the command officer's query using ONLY the following real-time database state. Do NOT hallucinate incident IDs, road blockages, vehicle positions, or facts.\n"
                f"Language: {lang_instruction}\n\n"
                f"{context_str}\n\n"
                f"Operator Query: {user_query}\n\n"
                f"{format_template}"
            )
            payload = {"contents": [{"parts": [{"text": prompt}]}]}
            
            model_name = getattr(settings, "GEMINI_MODEL", "gemini-3.6-flash") or "gemini-3.6-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={settings.GEMINI_API_KEY}"
            response = requests.post(url, headers=headers, json=payload, timeout=6)
            if response.status_code == 200:
                resp_json = response.json()
                candidates = resp_json.get("candidates", [])
                if candidates and "content" in candidates[0]:
                    parts = candidates[0]["content"].get("parts", [])
                    if parts and "text" in parts[0]:
                        structured_result["reply"] = parts[0]["text"].strip()
        except Exception as e:
            print(f"Gemini API fallback to deterministic engine: {e}")

    return ChatResponse(
        reply=structured_result["reply"],
        response_text=structured_result.get("response_text") or structured_result["reply"],
        action=structured_result.get("action"),
        target_type=structured_result.get("target_type"),
        target_id=structured_result.get("target_id"),
        data=structured_result.get("data"),
        confirmation_required=structured_result.get("confirmation_required", False),
        confirmation_prompt=structured_result.get("confirmation_prompt"),
        sensitive_action=structured_result.get("sensitive_action"),
        language="hi" if is_hindi else "en"
    )

def process_grounded_intent(
    db: Session,
    query: str,
    data: dict,
    current_user: Optional[User],
    is_hindi: bool = False
) -> Dict[str, Any]:
    q = query.lower()
    blocked = data["blocked_edges"]
    incidents = data["active_incidents"]
    incident_objs = data["active_incident_objs"]
    shipments = data["delayed_shipments"]
    districts = data["low_connectivity_districts"]
    latest = data["latest_incident"]
    user_role = normalize_role(current_user.role) if current_user else "user"

    # --- SENSITIVE MUTATION PROTECTION ---
    sensitive_keywords = ["delete user", "remove user", "change role", "approve vehicle", "reject vehicle", "dispatch response", "close incident", "modify data", "override status", "हटाओ", "डिलीट", "बंद करो"]
    for sk in sensitive_keywords:
        if sk in q:
            if is_hindi:
                reply = (
                    f"**स्थिति (Situation):** संवेदनशील कमांड दर्ज किया गया: '{query}'।\n\n"
                    f"**प्रभाव (Impact):** सुरक्षा नीति के अनुसार लाइव ऑपरेशनल डेटा में सीधे बदलाव के लिए नियंत्रण कक्ष अधिकारी की स्वीकृति अनिवार्य है।\n\n"
                    f"**अनुशंसित कार्रवाई (Recommended Action):** इस कार्रवाई को अनुमोदन कतार में भेजने के लिए पुष्टि करें।\n\n"
                    f"**स्वीकृति आवश्यक (Requires Approval):** YES"
                )
                prompt_msg = "मैं इस कार्रवाई को अनुमोदन के लिए सबमिट कर सकता हूँ। क्या आप आगे बढ़ना चाहते हैं?"
            else:
                reply = (
                    f"Situation:\nSensitive command detected: '{query}'.\n\n"
                    f"Impact:\nOperational security policy prevents direct automated execution of state mutations without confirmation.\n\n"
                    f"Recommended Action:\nProvide explicit user confirmation and role authorization to submit this action.\n\n"
                    f"Requires Approval:\nYES"
                )
                prompt_msg = "I can submit this action for approval. Do you want to proceed?"

            return {
                "reply": reply,
                "response_text": prompt_msg,
                "action": None,
                "target_type": "security",
                "target_id": None,
                "data": {"requested_command": query, "user_role": user_role},
                "confirmation_required": True,
                "confirmation_prompt": prompt_msg,
                "sensitive_action": sk.upper().replace(" ", "_")
            }

    # --- 1. VEHICLE TRACKING QUERIES ---
    # e.g. "Where is my vehicle?", "meri gadi kahan h", "gadi dikhao", "truck kahan hai"
    if "vehicle" in q or "truck" in q or "fleet" in q or "where is my" in q or "gadi" in q or "gaadi" in q or "gaddi" in q or "गाड़ी" in q or "वाहन" in q:
        if user_role in ["logistics operator", "admin", "control room officer"]:
            user_vehs = data["user_vehicles"]
            if user_vehs:
                v = user_vehs[0]
                coords = extract_vehicle_coords(db, v)
                if is_hindi:
                    reply = (
                        f"**स्थिति (Situation):** आपका पंजीकृत वाहन {v.license_plate} (चालक: {v.operator_name}) वर्तमान में {v.status} स्थिति में है।\n\n"
                        f"**प्रभाव (Impact):** वाहन गति {v.speed} किमी/घंटा है। जीपीएस निर्देशांक: {coords[1]:.4f}°N, {coords[0]:.4f}°E।\n\n"
                        f"**अनुशंसित कार्रवाई (Action):** मार्ग में मौसम और भूस्खलन की चेतावनियों की निगरानी रखें।\n\n"
                        f"**स्वीकृति आवश्यक (Requires Approval):** NO"
                    )
                    spoken_text = f"आपकी गाड़ी {v.license_plate} {v.speed} किलोमीटर प्रति घंटे की गति से मार्ग पर है। मैप पर वाहन की लाइव लोकेशन दिखा दी गई है।"
                else:
                    reply = (
                        f"Situation:\nRegistered vehicle {v.license_plate} (Operator: {v.operator_name}) is currently {v.status}.\n\n"
                        f"Impact:\nSpeed: {v.speed} km/h. Coordinates: {coords[1]:.4f}°N, {coords[0]:.4f}°E. Connected to live GPS stream.\n\n"
                        f"Recommended Action:\nTrack corridor transit and observe any severe weather alerts along the path.\n\n"
                        f"Reason:\nVehicle telemetry is transmitting active pings to central command.\n\n"
                        f"Requires Approval:\nNO"
                    )
                    spoken_text = f"Vehicle {v.license_plate} is {v.status} at {coords[1]:.3f}N, {coords[0]:.3f}E moving at {v.speed} km/h."
                return {
                    "reply": reply,
                    "response_text": spoken_text,
                    "action": "FOCUS_VEHICLE",
                    "target_type": "vehicle",
                    "target_id": str(v.id),
                    "data": {
                        "license_plate": v.license_plate,
                        "operator_name": v.operator_name,
                        "speed": v.speed,
                        "status": v.status,
                        "coordinates": coords,
                        "zoom": 10.5
                    },
                    "confirmation_required": False
                }
            else:
                if is_hindi:
                    reply = "**स्थिति (Situation):** आपके खाते से कोई सक्रिय वाहन जुड़ा नहीं है।\n\n**प्रभाव (Impact):** टेलीमेट्री उपलब्ध नहीं है।\n\n**अनुशंसित कार्रवाई:** लॉजिस्टिक्स कमांड में वाहन पंजीकृत करें।"
                    spoken_text = "आपके खाते में कोई पंजीकृत वाहन नहीं मिला।"
                else:
                    reply = "Situation:\nNo vehicles are currently assigned to your operator account.\n\nImpact:\nFleet tracking unavailable.\n\nRecommended Action:\nRegister a vehicle via Logistics Command.\n\nRequires Approval:\nNO"
                    spoken_text = "No vehicles are currently assigned to your operator account."
                return {"reply": reply, "response_text": spoken_text, "action": "OPEN_VEHICLE_PANEL", "target_type": "vehicle", "confirmation_required": False}
        else:
            if is_hindi:
                reply = (
                    "**स्थिति (Situation):** निजी वाहन ट्रैकिंग डेटा केवल अधिकृत लॉजिस्टिक्स ऑपरेटरों और नियंत्रण कक्ष अधिकारियों के लिए उपलब्ध है।\n\n"
                    "**प्रभाव (Impact):** सुरक्षा नीति के अनुसार सार्वजनिक खातों में व्यक्तिगत वाहन जीपीएस नहीं दिखाया जाता।\n\n"
                    "**अनुशंसित कार्रवाई:** ऑपरेटर खाते से लॉग इन करें।"
                )
                spoken_text = "वाहन ट्रैकिंग केवल अधिकृत लॉजिस्टिक्स ऑपरेटरों के लिए उपलब्ध है।"
            else:
                reply = (
                    "Situation:\nPrivate fleet tracking telemetry is restricted to authenticated Logistics Operators and Control Room Officers.\n\n"
                    "Impact:\nIndividual vehicle GPS coordinates cannot be exposed to public accounts.\n\n"
                    "Recommended Action:\nLog in with a certified Logistics Operator or Command Officer account.\n\n"
                    "Requires Approval:\nNO"
                )
                spoken_text = "Vehicle tracking telemetry is restricted to authenticated logistics operators."
            return {"reply": reply, "response_text": spoken_text, "action": None, "confirmation_required": False}

    # --- 2. LOCATION / INCIDENT QUERIES ---
    # e.g. "What is happening near Tawang?", "tawang me kya ho rha h", "tawang incident"
    for loc_key, loc_info in LOCATION_COORDINATES.items():
        if loc_key in q:
            matched_inc = None
            for inc in incident_objs:
                desc = (inc.description or "").lower()
                evidence = (inc.evidence_summary or "").lower()
                if loc_key in desc or loc_key in evidence or "tawang" in desc or "tawang" in evidence:
                    matched_inc = inc
                    break
            
            coords = loc_info["coords"]
            loc_name = loc_info["name"]
            
            if matched_inc:
                if is_hindi:
                    reply = (
                        f"**स्थिति (Situation):** {loc_name} ({loc_info['state']}) के पास सक्रिय घटना: {matched_inc.incident_type.upper()} ({matched_inc.severity}, स्थिति: {matched_inc.status})।\n\n"
                        f"**प्रभाव (Impact):** विवरण: {matched_inc.description or 'भूस्खलन के कारण मार्ग अवरुद्ध'}। मुख्य राष्ट्रीय राजमार्ग NH-13 बाधित है।\n\n"
                        f"**अनुशंसित कार्रवाई (Recommended Action):** आपातकालीन राहत दल तैनात करें और आवश्यक आपूर्ति को सुरक्षित NH-27/NH-15 घाटी मार्ग से डायवर्ट करें।\n\n"
                        f"**स्वीकृति आवश्यक (Requires Approval):** YES"
                    )
                    spoken_text = f"{loc_name} के पास {matched_inc.incident_type} के कारण NH-13 मार्ग बंद है। मैप पर घटना स्थल और बाईपास दिखा दिया गया है।"
                else:
                    reply = (
                        f"Situation:\nActive incident near {loc_name} ({loc_info['state']}): {matched_inc.incident_type.upper()} ({matched_inc.severity}, Status: {matched_inc.status}).\n\n"
                        f"Impact:\nDescription: {matched_inc.description or 'Disruption reported'}. Traffic along this corridor is obstructed.\n\n"
                        f"Recommended Action:\nDeploy emergency response unit and re-route approaching freight convoys via lowest risk bypass.\n\n"
                        f"Reason:\nTerrain vulnerability and obstruction telemetry confirm active road blockage.\n\n"
                        f"Requires Approval:\nYES"
                    )
                    spoken_text = f"Active {matched_inc.incident_type} near {loc_name}. Corridor traffic is disrupted."
                return {
                    "reply": reply,
                    "response_text": spoken_text,
                    "action": "FOCUS_INCIDENT",
                    "target_type": "incident",
                    "target_id": str(matched_inc.id),
                    "data": {
                        "location_name": loc_name,
                        "incident_type": matched_inc.incident_type,
                        "severity": matched_inc.severity,
                        "coordinates": coords,
                        "zoom": 9.5
                    },
                    "confirmation_required": False
                }
            else:
                if is_hindi:
                    reply = (
                        f"**स्थिति (Situation):** {loc_name} ({loc_info['state']}) के पास वर्तमान में कोई गंभीर व्यवधान नहीं है।\n\n"
                        f"**प्रभाव (Impact):** क्षेत्रीय संपर्क सामान्य है।\n\n"
                        f"**अनुशंसित कार्रवाई:** उपग्रह और मौसम अलर्ट की नियमित निगरानी रखें।\n\n"
                        f"**स्वीकृति आवश्यक:** NO"
                    )
                    spoken_text = f"{loc_name} के पास सभी मार्ग सामान्य रूप से खुले हैं।"
                else:
                    reply = (
                        f"Situation:\nNo critical geo-hazard incidents currently recorded near {loc_name} ({loc_info['state']}).\n\n"
                        f"Impact:\nRegional corridors around {loc_name} are operating under standard conditions.\n\n"
                        f"Recommended Action:\nContinue standard telemetry and weather monitoring.\n\n"
                        f"Reason:\nSensor and citizen hazard feeds report no active blockages in this hub.\n\n"
                        f"Requires Approval:\nNO"
                    )
                    spoken_text = f"No critical incidents near {loc_name}. Corridors are operating normally."
                return {
                    "reply": reply,
                    "response_text": spoken_text,
                    "action": "FOCUS_LOCATION",
                    "target_type": "location",
                    "target_id": loc_info["node_id"],
                    "data": {
                        "location_name": loc_name,
                        "coordinates": coords,
                        "zoom": 9.0
                    },
                    "confirmation_required": False
                }

    # --- 3. BLOCKED ROADS QUERY ---
    # "Which roads are blocked?", "konsi road band h", "rasta band hai kya", "blocked roads dikhao"
    if "road" in q or "blocked" in q or "corridor" in q or "highway" in q or "rasta" in q or "raasta" in q or "sadak" in q or "band" in q or "रास्ता" in q or "सड़क" in q:
        if blocked:
            if is_hindi:
                reply = (
                    f"**स्थिति (Situation):** {len(blocked)} प्रमुख राजमार्ग अवरुद्ध हैं: {', '.join(blocked)}।\n\n"
                    f"**प्रभाव (Impact):** मलबा गिरने के कारण सीधा संपर्क टूट गया है। वाहनों को सुरक्षित बाईपास (NH-27 / NH-15) पर डायवर्ट किया जा रहा है।\n\n"
                    f"**अनुशंसित कार्रवाई (Recommended Action):** रूटिंग इंजन में ब्लॉकेज सक्रिय रखें और ड्राइवरों को अलर्ट भेजें।\n\n"
                    f"**स्वीकृति आवश्यक (Requires Approval):** YES"
                )
                spoken_text = f"{len(blocked)} प्रमुख मार्ग बंद हैं, जिसमें {blocked[0]} शामिल है। मैप पर अवरुद्ध हिस्से लाल रंग में चिन्हित हैं।"
            else:
                reply = (
                    f"Situation:\n{len(blocked)} primary corridor(s) currently BLOCKED: {', '.join(blocked)}.\n\n"
                    f"Impact:\nDirect transit severed; approaching vehicles must divert to alternative valley links (NH-27 / NH-15).\n\n"
                    f"Recommended Action:\nMaintain blockage flags in dynamic Dijkstra routing engine and broadcast regional alert advisory.\n\n"
                    f"Reason:\nDebris accumulation and slope instability make traversing unsafe.\n\n"
                    f"Requires Approval:\nYES"
                )
                spoken_text = f"{len(blocked)} corridors blocked: {', '.join(blocked)}. Diverting traffic."
            return {
                "reply": reply,
                "response_text": spoken_text,
                "action": "SHOW_BLOCKED_ROADS",
                "target_type": "route",
                "target_id": None,
                "data": {
                    "blocked_roads": blocked,
                    "count": len(blocked),
                    "coordinates": [91.8594, 27.5856],
                    "zoom": 7.5
                },
                "confirmation_required": False
            }
        else:
            if is_hindi:
                reply = "**स्थिति (Situation):** सभी राष्ट्रीय राजमार्ग (NH-6, NH-13, NH-27, NH-37) पूरी तरह खुले हैं।\n\n**प्रभाव:** सामान्य यातायात जारी है।\n\n**स्वीकृति आवश्यक:** NO"
                spoken_text = "सभी प्रमुख राष्ट्रीय राजमार्ग खुले हैं और यातायात सामान्य है।"
            else:
                reply = (
                    "Situation:\nAll primary national highways (NH-6, NH-13, NH-27, NH-37) are CLEAR.\n\n"
                    "Impact:\nFull connectivity available between regional hubs.\n\n"
                    "Recommended Action:\nProceed with standard logistical routes.\n\n"
                    "Reason:\nNo active blockage pings reported.\n\n"
                    "Requires Approval:\nNO"
                )
                spoken_text = "All primary corridors are clear with no active blockages."
            return {
                "reply": reply,
                "response_text": spoken_text,
                "action": "SHOW_BLOCKED_ROADS",
                "target_type": "route",
                "target_id": None,
                "data": {"blocked_roads": [], "count": 0},
                "confirmation_required": False
            }

    # --- 4. ROUTE PLANNING & MEDICINE REROUTING ---
    # "Show me the safest alternate route", "safest route dikhao", "dawaiyon ke liye rasta", "route"
    if "medicine" in q or "safest route" in q or "alternate route" in q or "route" in q or "dawai" in q or "dawa" in q or "surakshit" in q or "rasta" in q or "मार्ग" in q:
        try:
            route_plan = routing_engine.plan_route(db, origin_id=1, destination_id=3, cargo_type="medicines")
            primary = route_plan["primary_route"]
            alternate = route_plan.get("alternative_route")
            
            highlight_nodes = alternate["node_ids"] if alternate else primary["node_ids"]

            if blocked:
                if is_hindi:
                    reply = (
                        f"**स्थिति (Situation):** गुवाहाटी से तवांग का प्राथमिक मार्ग (NH-13) भूस्खलन के कारण बंद है।\n\n"
                        f"**प्रभाव (Impact):** सीधी पहाड़ी कनेक्टिविटी बाधित है। दवाओं के काफिले को सुरक्षित घाटी मार्ग की आवश्यकता है।\n\n"
                        f"**अनुशंसित कार्रवाई (Recommendation):** काफिले को NH-27 -> NH-15 -> ईटानगर सुरक्षित बाईपास से भेजें (+45 मिनट सुरक्षित यात्रा)।\n\n"
                        f"**स्वीकृति आवश्यक (Requires Approval):** YES"
                    )
                    spoken_text = "दवाइयों के काफिले के लिए NH-27 और NH-15 का सुरक्षित वैकल्पिक मार्ग तैयार है। मैप पर ग्रीन कॉरिडोर मार्क कर दिया गया है।"
                else:
                    reply = (
                        f"Situation:\nPrimary alpine corridor (NH-13 to Tawang) is BLOCKED by severe landslide debris.\n\n"
                        f"Impact:\nMedicine cargo cannot traverse high-risk mountain passes directly.\n\n"
                        f"Recommended Action:\nReroute medical convoy via lowest impedance valley detour (NH-27 -> NH-15 -> Foothills Corridor).\n\n"
                        f"Reason:\nGuarantees cargo integrity and eliminates entrapment hazards (+45 min safe travel time).\n\n"
                        f"Requires Approval:\nYES"
                    )
                    spoken_text = "Safest route calculated via NH-27/NH-15 detour. Map updated with safe corridor."
            else:
                if is_hindi:
                    reply = "**स्थिति:** सभी प्रत्यक्ष कॉरिडोर खुले हैं।\n\n**अनुशंसित कार्रवाई:** प्राथमिक एक्सप्रेस मार्ग (NH-27) से प्रेषित करें।\n\n**स्वीकृति आवश्यक:** NO"
                    spoken_text = "प्राथमिक एक्सप्रेस मार्ग पूरी तरह साफ है और काफिला सीधे जा सकता है।"
                else:
                    reply = (
                        "Situation:\nDirect highway corridors to destination are clear.\n\n"
                        "Impact:\nZero delay on standard transit routes.\n\n"
                        "Recommended Action:\nDispatch shipment via primary express corridor (NH-27 / NH-13).\n\n"
                        "Reason:\nOptimal pavement condition and lowest travel duration.\n\n"
                        "Requires Approval:\nNO"
                    )
                    spoken_text = "Direct express route is clear with optimal pavement conditions."

            return {
                "reply": reply,
                "response_text": spoken_text,
                "action": "SHOW_ALTERNATE_ROUTE",
                "target_type": "route",
                "target_id": None,
                "data": {
                    "highlighted_path_node_ids": highlight_nodes,
                    "primary_nodes": primary["node_ids"],
                    "alternate_nodes": alternate["node_ids"] if alternate else primary["node_ids"],
                    "estimated_time_mins": alternate["estimated_time_mins"] if alternate else primary["estimated_time_mins"],
                    "delay_mins": alternate["delay_mins"] if alternate else primary["delay_mins"],
                    "reasons": alternate["reasons"] if alternate else primary["reasons"]
                },
                "confirmation_required": False
            }
        except Exception as e:
            print("Routing evaluation error:", e)

    # --- 5. SHIPMENTS & SUPPLY CHAIN ---
    if "shipment" in q or "cargo" in q or "supply" in q or "maal" in q or "सप्लाई" in q or "माल" in q:
        if shipments:
            if is_hindi:
                reply = (
                    f"**स्थिति (Situation):** {len(shipments)} सक्रिय आपातकालीन शिपमेंट निगरानी में हैं।\n\n"
                    f"**प्रभाव (Impact):** सक्रिय आपूर्ति: {'; '.join(shipments[:3])}।\n\n"
                    f"**अनुशंसित कार्रवाई:** जीवन रक्षक दवाओं और खाद्य आपूर्ति को प्राथमिकता से पुनः रूट करें।\n\n"
                    f"**स्वीकृति आवश्यक:** YES"
                )
                spoken_text = f"{len(shipments)} आपातकालीन शिपमेंट ट्रैक किए जा रहे हैं। दवाओं को प्राथमिकता दी गई है।"
            else:
                reply = (
                    f"Situation:\n{len(shipments)} active shipments under emergency transit monitoring.\n\n"
                    f"Impact:\nActive loads: {'; '.join(shipments[:3])}.\n\n"
                    f"Recommended Action:\nPrioritize medicine and perishable food convoys for priority route re-assignment.\n\n"
                    f"Reason:\nCargo Urgency Hierarchy mandates life-saving supplies receive immediate detour priority.\n\n"
                    f"Requires Approval:\nYES"
                )
                spoken_text = f"{len(shipments)} shipments monitored. Priority dispatch assigned."
        else:
            if is_hindi:
                reply = "**स्थिति:** कोई भी शिपमेंट विलंबित नहीं है। सभी निर्धारित समय पर चल रहे हैं।\n\n**स्वीकृति आवश्यक:** NO"
                spoken_text = "सभी पंजीकृत शिपमेंट निर्धारित समय पर चल रहे हैं।"
            else:
                reply = (
                    "Situation:\nNo shipments experiencing critical disruption delays.\n\n"
                    "Impact:\nAll registered freight moving according to base schedule.\n\n"
                    "Recommended Action:\nContinue standard transit ping logging.\n\n"
                    "Reason:\nCorridors open with nominal delay index.\n\n"
                    "Requires Approval:\nNO"
                )
                spoken_text = "All shipments moving according to schedule."
        return {
            "reply": reply,
            "response_text": spoken_text,
            "action": "OPEN_SHIPMENT_PANEL",
            "target_type": "shipment",
            "target_id": None,
            "data": {"count": len(shipments)},
            "confirmation_required": False
        }

    # --- 6. CONTROL ROOM NEXT ACTIONS ---
    if "next" in q or "action" in q or "what should" in q or "kya karna" in q or "karein" in q or "क्या करना" in q:
        if incidents:
            if is_hindi:
                reply = (
                    f"**स्थिति (Situation):** सक्रिय घटना ({incidents[0]}) पर कार्रवाई लंबित है।\n\n"
                    f"**अनुशंसित कार्रवाई:**\n1. नियंत्रण कक्ष में लंबित कार्यों को मंजूरी दें।\n2. स्थिति को RESPONSE_ASSIGNED में बदलें।\n3. ड्राइवरों को अलर्ट भेजें।\n\n"
                    f"**स्वीकृति आवश्यक:** YES"
                )
                spoken_text = "आपातकालीन नियंत्रण कक्ष में लंबित कार्यों की समीक्षा करें और फील्ड यूनिट को तैनात करें।"
            else:
                reply = (
                    f"Situation:\nUnresolved active incident ({incidents[0]}).\n\n"
                    f"Impact:\nPending response tasks require Control Room Officer authorization.\n\n"
                    f"Recommended Action:\n1. Review & approve pending response tasks in Emergency Control.\n2. Transition incident lifecycle to RESPONSE_ASSIGNED / IN_PROGRESS.\n3. Dispatch multilingual alerts to approaching logistics operators.\n\n"
                    f"Reason:\nHuman-in-the-loop validation required before dispatching emergency field units.\n\n"
                    f"Requires Approval:\nYES"
                )
                spoken_text = "Review pending response tasks in Emergency Control and dispatch field units."
        else:
            if is_hindi:
                reply = "**स्थिति:** प्रणाली सामान्य निगरानी मोड में है। कोई आपातकालीन स्वीकृति लंबित नहीं है।\n\n**स्वीकृति आवश्यक:** NO"
                spoken_text = "सिस्टम सामान्य स्थिति में है। कोई आपातकालीन कार्रवाई लंबित नहीं है।"
            else:
                reply = (
                    "Situation:\nSystem operating in nominal monitoring state.\n\n"
                    "Impact:\nNo pending emergency approvals.\n\n"
                    "Recommended Action:\nMonitor regional SACHET weather alert feed and GPS telemetry pings.\n\n"
                    "Reason:\nAll operational corridors stable.\n\n"
                    "Requires Approval:\nNO"
                )
                spoken_text = "System is operating in nominal monitoring state."
        return {
            "reply": reply,
            "response_text": spoken_text,
            "action": "OPEN_INCIDENT_PANEL",
            "target_type": "incident",
            "target_id": latest["id"] if latest else None,
            "data": {"pending_tasks": data["pending_tasks_count"]},
            "confirmation_required": False
        }

    # --- 7. DISTRICT CONNECTIVITY & AFFECTED AREAS ---
    if "district" in q or "affected" in q or "jila" in q or "kila" in q or "जिला" in q:
        if is_hindi:
            reply = (
                f"**स्थिति (Situation):** पूर्वोत्तर क्षेत्र के 12 जिलों की निगरानी जारी है।\n\n"
                f"**प्रभाव:** {len(districts)} जिले वर्तमान में कम कनेक्टिविटी स्कोर (<75%) पर हैं: {', '.join(districts) if districts else 'कोई नहीं'}।\n\n"
                f"**अनुशंसित कार्रवाई:** निकटतम हब (गुवाहाटी और ईटानगर) पर बफर राहत सामग्री सुरक्षित रखें।\n\n"
                f"**स्वीकृति आवश्यक:** NO"
            )
            spoken_text = f"{len(districts)} कम कनेक्टिविटी वाले जिलों की निगरानी की जा रही है। बफर सामग्री तैयार है।"
        else:
            reply = (
                f"Situation:\nMonitoring 12 regional NER districts across Assam, Meghalaya, Arunachal Pradesh, Manipur, and Tripura.\n\n"
                f"Impact:\n{len(districts)} district(s) currently exhibiting reduced connectivity scores (<75%): {', '.join(districts) if districts else 'None (all >75%)'}.\n\n"
                f"Recommended Action:\nPre-position buffer emergency supplies at nearest regional hubs (Guwahati Hub & Itanagar Hub).\n\n"
                f"Reason:\nCompounding terrain and monsoon vulnerability increases isolation risk.\n\n"
                f"Requires Approval:\nNO"
            )
            spoken_text = f"Monitoring {len(districts)} low-connectivity districts. Pre-positioning supplies."
        return {
            "reply": reply,
            "response_text": spoken_text,
            "action": "SHOW_AFFECTED_AREA",
            "target_type": "district",
            "target_id": None,
            "data": {"districts": districts, "count": len(districts)},
            "confirmation_required": False
        }

    # --- 8. ACTIVE ALERTS ---
    if "alert" in q or "chetavni" in q or "suchna" in q or "चेतावनी" in q or "सूचना" in q:
        if is_hindi:
            reply = (
                f"**स्थिति (Situation):** {data['active_alerts_count']} सक्रिय क्षेत्रीय आपातकालीन अलर्ट दर्ज हैं।\n\n"
                f"**प्रभाव:** संवेदनशील पहाड़ी गलियारों के लिए सचेत (SACHET) मौसम चेतावनियां सक्रिय हैं।\n\n"
                f"**अनुशंसित कार्रवाई:** वाहनों को डायवर्जन सूचनाएं प्रसारित करें।\n\n"
                f"**स्वीकृति आवश्यक:** NO"
            )
            spoken_text = f"{data['active_alerts_count']} सक्रिय अलर्ट हैं। ड्राइवरों को सूचना भेजी जा रही है।"
        else:
            reply = (
                f"Situation:\n{data['active_alerts_count']} active regional emergency alert(s) logged.\n\n"
                f"Impact:\nSACHET CAP weather alerts active for vulnerable hill corridors.\n\n"
                f"Recommended Action:\nBroadcast real-time detour advisories to fleet operators.\n\n"
                f"Requires Approval:\nNO"
            )
            spoken_text = f"{data['active_alerts_count']} active alerts. Broadcasting advisories."
        return {
            "reply": reply,
            "response_text": spoken_text,
            "action": "SHOW_ACTIVE_ALERTS",
            "target_type": "alert",
            "target_id": None,
            "data": {"count": data["active_alerts_count"]},
            "confirmation_required": False
        }

    # --- 9. DEFAULT GROUNDED SUMMARY ---
    if is_hindi:
        reply = (
            f"**स्थिति (Situation):** NEXORA डिसीजन कोपायलट सक्रिय है। {len(incidents)} सक्रिय घटनाओं और {len(blocked)} अवरुद्ध राजमार्गों की निगरानी कर रहा है।\n\n"
            f"**प्रभाव (Impact):** लाइव पोस्टजीआईएस (PostGIS) डेटाबेस और वाहन टेलीमेट्री से जुड़ा हुआ है।\n\n"
            f"**अनुशंसित कार्रवाई (Recommended Action):** आप मुझसे अवरुद्ध राजमार्गों, सुरक्षित वैकल्पिक मार्गों, या नियंत्रण कक्ष के लंबित कार्यों के बारे में पूछ सकते हैं।\n\n"
            f"**स्वीकृति आवश्यक (Requires Approval):** NO"
        )
        resp_text = f"नेक्सोरा कोपायलट सक्रिय है। {len(incidents)} घटनाओं और {len(blocked)} अवरुद्ध मार्गों की निगरानी जारी है। आप मुझसे सुरक्षित मार्गों के बारे में पूछ सकते हैं।"
    else:
        reply = (
            f"Situation:\nNEXORA Decision Copilot active. Monitoring {len(incidents)} incident(s) and {len(blocked)} blocked highway(s).\n\n"
            f"Impact:\n{format_system_context(data)}\n\n"
            f"Recommended Action:\nQuery me regarding highest-risk disruptions, blocked highways, medicine rerouting, or pending control room actions.\n\n"
            f"Reason:\nReal-time decision support for emergency logistics management.\n\n"
            f"Requires Approval:\nNO"
        )
        resp_text = f"NEXORA Copilot active. Monitoring {len(incidents)} active incidents and {len(blocked)} blocked highways."

    return {
        "reply": reply,
        "response_text": resp_text,
        "action": None,
        "target_type": None,
        "target_id": None,
        "data": {},
        "confirmation_required": False
    }
