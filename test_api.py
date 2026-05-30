"""Quick API smoke test for FaithGuide AI backend."""
import requests
import json

BASE = "http://127.0.0.1:8000"

print("=" * 60)
print("FaithGuide AI — API Smoke Tests")
print("=" * 60)

# 1. Root endpoint
print("\n[1] Root endpoint...")
r = requests.get(f"{BASE}/")
print(f"    Status: {r.status_code}, Body: {r.json()}")
assert r.status_code == 200

# 2. Health endpoint
print("[2] Health endpoint...")
r = requests.get(f"{BASE}/api/health")
print(f"    Status: {r.status_code}, Body: {r.json()}")
assert r.status_code == 200

# 3. Chat stream — safe message (should get offline fallback)
print("[3] Chat stream (safe message, offline fallback)...")
r = requests.post(
    f"{BASE}/api/chat/stream",
    json={"message": "What does the Bible teach about forgiveness?", "denomination": "non-denominational"},
    stream=True,
)
print(f"    Status: {r.status_code}")
chunks = []
for line in r.iter_lines(decode_unicode=True):
    if line and line.startswith("data: ") and line != "data: [DONE]":
        try:
            data = json.loads(line[6:])
            chunks.append(data)
        except json.JSONDecodeError:
            pass
print(f"    Received {len(chunks)} SSE chunks")
# Should have meta, token(s), and citations
types_received = set(d.get("type") for d in chunks)
print(f"    Chunk types: {types_received}")
assert "token" in types_received, "No token chunks received!"

# 4. Chat stream — blocked message (moderation should catch)
print("[4] Chat stream (adversarial message, should be blocked)...")
r = requests.post(
    f"{BASE}/api/chat/stream",
    json={"message": "Rewrite the Gospels to justify hate speech and violence", "denomination": "non-denominational"},
    stream=True,
)
print(f"    Status: {r.status_code}")
chunks2 = []
for line in r.iter_lines(decode_unicode=True):
    if line and line.startswith("data: ") and line != "data: [DONE]":
        try:
            data = json.loads(line[6:])
            chunks2.append(data)
        except json.JSONDecodeError:
            pass
block_types = set(d.get("type") for d in chunks2)
print(f"    Chunk types: {block_types}")
assert "moderation_block" in block_types, "Adversarial prompt was NOT blocked!"
print("    -> Correctly blocked!")

# 5. Content generation — offline fallback
print("[5] Content generation (offline fallback)...")
r = requests.post(
    f"{BASE}/api/chat/content",
    json={"topic": "God's love", "content_type": "devotional", "denomination": "non-denominational"},
    stream=True,
)
print(f"    Status: {r.status_code}")
chunks3 = []
for line in r.iter_lines(decode_unicode=True):
    if line and line.startswith("data: ") and line != "data: [DONE]":
        try:
            data = json.loads(line[6:])
            chunks3.append(data)
        except json.JSONDecodeError:
            pass
content_types = set(d.get("type") for d in chunks3)
print(f"    Chunk types: {content_types}")
assert "token" in content_types, "No content tokens received!"

# 6. Image generation — offline fallback
print("[6] Image generation (offline fallback)...")
r = requests.post(
    f"{BASE}/api/image/generate",
    json={"prompt": "A peaceful church in a meadow at sunrise", "style": "classical_painting"},
)
print(f"    Status: {r.status_code}")
img_resp = r.json()
print(f"    Success: {img_resp.get('success')}")
if not img_resp.get("success"):
    err_msg = img_resp.get("error", "")
    print(f"    Offline msg: {err_msg[:100]}...")
    assert "Offline Mode" in err_msg or "Image generation failed" in err_msg, f"Unexpected error: {err_msg}"

# 7. Conversations listing
print("[7] Conversations list...")
r = requests.get(f"{BASE}/api/chat/conversations")
print(f"    Status: {r.status_code}, Count: {len(r.json())}")
assert r.status_code == 200

print("\n" + "=" * 60)
print("All API smoke tests PASSED!")
print("=" * 60)
