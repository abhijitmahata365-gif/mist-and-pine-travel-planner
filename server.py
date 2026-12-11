"""
Mist & Pine — Smart Local Travel Planner Backend (Python Flask + SQLite)
------------------------------------------------------------------------
Serves index.html and provides secure user accounts (hashed passwords)
plus SQLite-backed Saved Trips directly on your PC.

How to run:
  1. Put this file (server.py) in the SAME folder as index.html
  2. Install Flask once:   pip install flask
  3. Run the server:       python server.py
  4. Open in browser:      http://localhost:8080
"""

import contextlib
import json
import os
import secrets
import socket
import sqlite3
import threading
import urllib.error
import urllib.request
import webbrowser
from datetime import datetime
from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
IS_VERCEL = bool(os.environ.get("VERCEL"))
DB_PATH = "/tmp/travel_planner.db" if IS_VERCEL else os.path.join(BASE_DIR, "travel_planner.db")


def load_dotenv_key(key_name="GEMINI_API_KEY"):
    """Read a secret/config key from environment or a local .env file."""
    val = os.environ.get(key_name, "").strip()
    if val:
        return val
    env_path = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() == key_name:
                    return v.strip().strip('"').strip("'")
    return ""


DATABASE_URL = load_dotenv_key("DATABASE_URL") or load_dotenv_key("POSTGRES_URL")
USE_POSTGRES = bool(DATABASE_URL)

if USE_POSTGRES:
    import psycopg
    from psycopg.rows import dict_row
    INTEGRITY_ERRORS = (sqlite3.IntegrityError, psycopg.IntegrityError)
else:
    INTEGRITY_ERRORS = (sqlite3.IntegrityError,)


# Serve only the dedicated static/ folder so .env, .secret_key, and SQLite DB are never exposed
app = Flask(__name__, static_folder=STATIC_DIR, static_url_path="/static")
# Persistent secret key (uses env var on cloud/Vercel, or local .secret_key on PC)
env_secret = os.environ.get("FLASK_SECRET_KEY", "").strip()
SECRET_KEY_PATH = "/tmp/.secret_key" if IS_VERCEL else os.path.join(BASE_DIR, ".secret_key")
if env_secret:
    app.secret_key = env_secret
elif os.path.exists(SECRET_KEY_PATH):
    with open(SECRET_KEY_PATH, "r", encoding="utf-8") as f:
        app.secret_key = f.read().strip()
else:
    app.secret_key = secrets.token_hex(32)
    try:
        with open(SECRET_KEY_PATH, "w", encoding="utf-8") as f:
            f.write(app.secret_key)
    except OSError:
        pass

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


_db_init_lock = threading.Lock()
_db_initialized = False


def sql_query(query):
    """Translate '?' placeholders to '%s' when running on Postgres."""
    return query.replace("?", "%s") if USE_POSTGRES else query


@contextlib.contextmanager
def get_db():
    """Open a Postgres (Neon) or SQLite connection with dictionary-style rows and close cleanly."""
    if USE_POSTGRES:
        conn = psycopg.connect(DATABASE_URL, row_factory=dict_row)
    else:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def ensure_db_initialized():
    """Create the users and trips tables once per process if they do not exist yet."""
    global _db_initialized
    if _db_initialized:
        return
    with _db_init_lock:
        if _db_initialized:
            return
        id_col = "SERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
        with get_db() as conn:
            conn.execute(
                f"""
                CREATE TABLE IF NOT EXISTS users (
                    id {id_col},
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                f"""
                CREATE TABLE IF NOT EXISTS trips (
                    id {id_col},
                    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
                    trip_name TEXT NOT NULL,
                    start_hub TEXT NOT NULL,
                    duration_days INTEGER NOT NULL,
                    destinations TEXT NOT NULL,
                    budget TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.commit()
        _db_initialized = True


def init_db():
    """Initialize database tables explicitly."""
    ensure_db_initialized()


def insert_returning_id(conn, query, params):
    """Execute an INSERT query and return the created primary-key id."""
    if USE_POSTGRES:
        cur = conn.execute(sql_query(query + " RETURNING id"), params)
        row = cur.fetchone()
        return row["id"]
    cur = conn.execute(query, params)
    return cur.lastrowid


# ---------------------------------------------------------------------------
# FRONTEND ROUTE (Serves index.html at http://localhost:8080/)
# ---------------------------------------------------------------------------
@app.route("/", methods=["GET"])
def serve_index():
    return send_from_directory(BASE_DIR, "index.html")


# ---------------------------------------------------------------------------
# HEALTH CHECK ROUTE (Frontend uses this to detect SQLite & AI status)
# ---------------------------------------------------------------------------
@app.route("/api/health", methods=["GET"])
def api_health():
    api_key = load_dotenv_key("GEMINI_API_KEY")
    db_mode = "postgres" if USE_POSTGRES else ("browser" if IS_VERCEL else "sqlite")
    return jsonify(
        {
            "status": "ok",
            "database": db_mode,
            "ai_configured": bool(api_key),
        }
    ), 200


# ---------------------------------------------------------------------------
# AI LOCAL GUIDE ROUTE (Proxies to Gemini API safely from your PC)
# ---------------------------------------------------------------------------
@app.route("/api/ai-guide", methods=["POST"])
def api_ai_guide():
    api_key = load_dotenv_key("GEMINI_API_KEY")
    if not api_key:
        return jsonify(
            {
                "error": (
                    "**Setup Needed:** `GEMINI_API_KEY` is not configured yet.\n\n"
                    "1. Get a free API key from Google AI Studio (`aistudio.google.com`).\n"
                    "2. Create a file named `.env` in the same folder as `server.py`.\n"
                    "3. Add this line: `GEMINI_API_KEY=your_actual_key_here`\n"
                    "4. Restart `python server.py`."
                )
            }
        ), 400

    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    history = data.get("history") or []
    context = data.get("context") or {}

    if not message:
        return jsonify({"error": "Please enter a question for the AI Local Guide."}), 400

    hub = context.get("hub", "Siliguri Junction")
    days = context.get("days", 3)
    pinned_places = context.get("pinnedPlaces") or []
    pinned_str = ", ".join(pinned_places) if pinned_places else "None pinned yet"

    system_instruction = (
        "You are 'Mist & Pine Smart Hill Guide', an expert local travel planner for Siliguri, "
        "New Jalpaiguri (NJP), Bagdogra (IXB), Darjeeling, Kurseong, Mirik, Kalimpong, and offbeat North Bengal villages.\n"
        f"User's current trip context: Starting hub = {hub}; Duration = {days} day(s); Pinned places = {pinned_str}.\n"
        "Give accurate, practical local logistics, realistic INR (₹) fares, highway notes (Rohini Rd vs NH110 vs Mirik Rd), "
        "and concise bullet points."
    )

    contents = []
    for item in history[-6:]:
        role = "model" if item.get("role") == "assistant" else "user"
        text = (item.get("text") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    payload = {
        "contents": contents,
        "systemInstruction": {"parts": [{"text": system_instruction}]},
    }

    last_error = "Could not reach Gemini API."
    for model_name in ("gemini-3-flash-preview", "gemini-2.5-flash"):
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={api_key}"
        )
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                result = json.loads(resp.read().decode("utf-8"))
            reply = (
                result.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            if not reply:
                return jsonify({"error": "Gemini returned an empty response. Please try again."}), 502
            return jsonify({"reply": reply}), 200
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")
            detail = ""
            try:
                detail = json.loads(err_body).get("error", {}).get("message", "")
            except Exception:
                pass
            if e.code == 404 and model_name == "gemini-3-flash-preview":
                continue
            last_error = f"Gemini API error (HTTP {e.code}){': ' + detail if detail else '. Please verify your GEMINI_API_KEY.'}"
            break
        except Exception as e:
            last_error = f"Could not reach Gemini API: {str(e)}"
            break

    return jsonify({"error": last_error}), 502


# ---------------------------------------------------------------------------
# AUTHENTICATION ROUTES
# ---------------------------------------------------------------------------
@app.route("/api/me", methods=["GET"])
def api_me():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"user": None}), 200

    ensure_db_initialized()
    with get_db() as conn:
        row = conn.execute(
            sql_query("SELECT id, name, email FROM users WHERE id = ?"), (user_id,)
        ).fetchone()

    if not row:
        session.clear()
        return jsonify({"user": None}), 200

    return jsonify({"user": dict(row)}), 200


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name:
        return jsonify({"error": "Full name is required."}), 400
    if not email or "@" not in email:
        return jsonify({"error": "A valid email address is required."}), 400
    if len(password) < 4:
        return jsonify({"error": "Password must be at least 4 characters."}), 400

    password_hash = generate_password_hash(password)
    created_at = datetime.now().strftime("%d %b %Y, %I:%M %p")
    ensure_db_initialized()

    try:
        with get_db() as conn:
            user_id = insert_returning_id(
                conn,
                "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (name, email, password_hash, created_at),
            )
            conn.commit()
    except INTEGRITY_ERRORS:
        return jsonify({"error": "An account with this email already exists."}), 409

    session["user_id"] = user_id
    return jsonify({"user": {"id": user_id, "name": name, "email": email}}), 201


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    ensure_db_initialized()
    with get_db() as conn:
        row = conn.execute(
            sql_query("SELECT id, name, email, password_hash FROM users WHERE email = ?"),
            (email,),
        ).fetchone()

    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    session["user_id"] = row["id"]
    return jsonify(
        {"user": {"id": row["id"], "name": row["name"], "email": row["email"]}}
    ), 200


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True}), 200


# ---------------------------------------------------------------------------
# SAVED TRIPS ROUTES
# ---------------------------------------------------------------------------
@app.route("/api/trips", methods=["GET"])
def api_get_trips():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"error": "Please log in first."}), 401

    ensure_db_initialized()
    with get_db() as conn:
        rows = conn.execute(
            sql_query(
                """
                SELECT id, trip_name, start_hub, duration_days, destinations, budget, created_at
                FROM trips
                WHERE user_id = ?
                ORDER BY id DESC
                """
            ),
            (user_id,),
        ).fetchall()

    trips = []
    for r in rows:
        try:
            pinned_ids = json.loads(r["destinations"])
            if not isinstance(pinned_ids, list):
                pinned_ids = []
        except (ValueError, TypeError):
            pinned_ids = []

        try:
            budget_data = json.loads(r["budget"])
            if not isinstance(budget_data, dict):
                budget_data = {}
        except (ValueError, TypeError):
            budget_data = {}

        trips.append(
            {
                "id": r["id"],
                "title": r["trip_name"],
                "hub": r["start_hub"],
                "days": r["duration_days"],
                "pinnedIds": pinned_ids,
                "budget": budget_data,
                "createdAt": r["created_at"],
            }
        )

    return jsonify({"trips": trips}), 200


@app.route("/api/trips", methods=["POST"])
def api_create_trip():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"error": "Please log in to save trips."}), 401

    data = request.get_json(silent=True) or {}
    trip_name = (data.get("title") or data.get("trip_name") or "My Siliguri & Darjeeling Trip").strip()
    start_hub = (data.get("hub") or data.get("start_hub") or "Siliguri Junction / Hill Cart Rd").strip()
    try:
        duration_days = max(1, min(30, int(data.get("days") or data.get("duration_days") or 3)))
    except (ValueError, TypeError):
        duration_days = 3
    destinations = data.get("pinnedIds") if "pinnedIds" in data else (data.get("destinations") or [])
    if not isinstance(destinations, list):
        destinations = []
    budget = data.get("budget") if isinstance(data.get("budget"), dict) else {}
    created_at = datetime.now().strftime("%d %b %Y")

    ensure_db_initialized()
    with get_db() as conn:
        trip_id = insert_returning_id(
            conn,
            """
            INSERT INTO trips (user_id, trip_name, start_hub, duration_days, destinations, budget, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                trip_name,
                start_hub,
                duration_days,
                json.dumps(destinations),
                json.dumps(budget),
                created_at,
            ),
        )
        conn.commit()

    trip = {
        "id": trip_id,
        "title": trip_name,
        "hub": start_hub,
        "days": duration_days,
        "pinnedIds": destinations,
        "budget": budget,
        "createdAt": created_at,
    }
    return jsonify({"trip": trip}), 201


@app.route("/api/trips/<int:trip_id>", methods=["DELETE"])
def api_delete_trip(trip_id):
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"error": "Please log in first."}), 401

    ensure_db_initialized()
    with get_db() as conn:
        cur = conn.execute(
            sql_query("DELETE FROM trips WHERE id = ? AND user_id = ?"), (trip_id, user_id)
        )
        conn.commit()
        if cur.rowcount == 0:
            return jsonify({"error": "Trip not found."}), 404

    return jsonify({"ok": True}), 200


def is_port_in_use(host, port):
    """Return True if a TCP service is already listening on (host, port)."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex((host, port)) == 0


def is_our_server_running(host, port):
    """Return True if Mist & Pine is already serving /api/health on (host, port)."""
    try:
        with urllib.request.urlopen(f"http://{host}:{port}/api/health", timeout=1.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return resp.status == 200 and data.get("status") == "ok"
    except Exception:
        return False


def find_available_port(host, start_port, max_tries=10):
    """Find the first free TCP port starting at start_port."""
    for p in range(start_port, start_port + max_tries):
        if not is_port_in_use(host, p):
            return p
    return start_port


if __name__ == "__main__":
    init_db()
    ai_status = "Configured" if load_dotenv_key("GEMINI_API_KEY") else "Not set (add GEMINI_API_KEY to .env)"
    host = os.environ.get("HOST", "127.0.0.1")
    requested_port = int(os.environ.get("PORT", 8080))
    open_browser = os.environ.get("NO_BROWSER", "").strip() not in ("1", "true", "yes")

    if is_port_in_use(host, requested_port):
        if is_our_server_running(host, requested_port):
            url = f"http://localhost:{requested_port}"
            print("=" * 60)
            print(" Mist & Pine — Server is already running!")
            print(f" Local URL       : {url}")
            print("=" * 60)
            if open_browser:
                webbrowser.open(url)
            raise SystemExit(0)
        port = find_available_port(host, requested_port + 1)
        print(f"Port {requested_port} is busy with another app; switching to port {port}.")
    else:
        port = requested_port

    url = f"http://localhost:{port}"
    print("=" * 60)
    print(" Mist & Pine — Travel Planner Server Running!")
    print(f" SQLite Database : {DB_PATH}")
    print(f" Gemini AI Key   : {ai_status}")
    print(f" Local URL       : {url}")
    print("=" * 60)

    if open_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()

    app.run(host=host, port=port, debug=False)