import io, os, time, threading
from flask import Flask, request, jsonify, send_from_directory, Response, abort
from PIL import Image
from ultralytics import YOLO

TOKEN = os.getenv("DEVICE_TOKEN", "farm-demo-token")
model = YOLO(os.getenv("MODEL_PATH", "yolov8m.pt"))
app = Flask(__name__, static_folder="static")
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
lock = threading.Lock()
state = {"sensor": None, "latest": None, "frame": None, "trigger": 0, "alarm_until": 0, "cam_seen": 0}
# COCO lo unna animals + person/vehicles. Custom model aithe anni classes chupistundi.
COCO_KEEP = {"person","bird","cat","dog","horse","sheep","cow","elephant","bear","zebra","giraffe","car","truck","motorcycle"}
HARMLESS = {"person","car","truck","motorcycle"}

def auth():
    if request.headers.get("X-Token") != TOKEN: abort(401)

@app.get("/")
def home(): return send_from_directory("static", "index.html")

@app.post("/api/detect")
def detect():
    auth()
    f = request.files.get("image")
    raw = f.read() if f else request.get_data()
    try: img = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception: return jsonify(error="invalid image"), 400
    conf = min(max(request.args.get("conf", 0.5, float), 0.1), 0.95)
    with lock:
        r = model.predict(img, conf=conf, verbose=False)[0]
        out = []
        for b in r.boxes:
            name = r.names[int(b.cls)]
            if len(r.names) == 80 and name not in COCO_KEEP: continue
            out.append({"species": name, "conf": float(b.conf), "box": b.xyxy[0].tolist()})
        res = {"id": time.time_ns() // 1000000, "width": img.width, "height": img.height, "detections": out}
        if not f:  # ESP32-CAM frame
            buf = io.BytesIO(); img.save(buf, "JPEG")
            s = state["sensor"]
            res["distance_cm"] = s["distance_cm"] if s and time.time() - s["time"] < 10 else None
            state.update(frame=buf.getvalue(), latest=res)
            if any(d["species"].lower() not in HARMLESS for d in out):
                state["alarm_until"] = time.time() + 8
    return jsonify(res)

@app.post("/api/sensor")
def sensor():
    auth()
    d = request.get_json(silent=True) or {}
    state["sensor"] = {"pir": bool(d.get("pir")), "distance_cm": d.get("distance_cm"), "time": time.time()}
    if d.get("pir"): state["trigger"] = time.time()
    return jsonify(alarm=time.time() < state["alarm_until"])

@app.get("/api/trigger")
def trigger():
    auth()
    state["cam_seen"] = time.time()
    go = time.time() - state["trigger"] < 5
    if go: state["trigger"] = 0
    return jsonify(capture=go)

@app.get("/api/latest")
def latest():
    s = state["sensor"]
    return jsonify(cam=time.time() - state["cam_seen"] < 40, alarm=time.time() < state["alarm_until"], latest=state["latest"], sensor=s and {**s, "age": time.time() - s["time"]})

@app.get("/api/frame.jpg")
def frame():
    if not state["frame"]: abort(404)
    return Response(state["frame"], mimetype="image/jpeg")

if __name__ == "__main__":
    import socket, webbrowser
    sk = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: sk.connect(("10.255.255.255", 1)); ip = sk.getsockname()[0]
    except OSError: ip = "127.0.0.1"
    port = int(os.getenv("PORT", 7860))
    print(f"\n>>> Put this in both .ino files: SERVER=\"http://{ip}:{port}\"\n")
    threading.Timer(1.5, webbrowser.open, [f"http://localhost:{port}"]).start()
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 7860)), threaded=True)
