# AI Based Wild Animal Detection
## Easy run (Windows)
Double-click run.bat. Laptop and both ESP boards: same WiFi (2.4 GHz). Allow Python in the firewall popup.

## Manual run (Python 3.10-3.12)
    python -m venv venv
    venv\Scripts\activate        (Linux/Mac: source venv/bin/activate)
    pip install -r requirements.txt
    python app.py
Open http://localhost:7860 . First run lo yolov8m.pt download avutundi (internet kavali).
## Hardware
ESP32: PIR OUT->27, TRIG->5, ECHO->18 (voltage divider), buzzer(optional)->26.
ESP32-CAM: AI Thinker. Rendu .ino files lo WiFi, SERVER (PC IP), TOKEN marchandi.
Flow: PIR motion -> server -> ESP32-CAM capture -> YOLOv8m -> dashboard + buzzer.
## Wild boar / deer / monkey / tiger
Pretrained model lo ee classes levu. Labelled dataset (YOLO format) tho train cheyandi:
    yolo detect train model=yolov8m.pt data=data.yaml epochs=80 imgsz=640
Tarvata MODEL_PATH=runs/detect/train/weights/best.pt set cheyandi.
## Location
static/index.html lo NODE, FENCE coordinates mee farm vi pettandi.
