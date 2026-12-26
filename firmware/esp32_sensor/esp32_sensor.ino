#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
const char* SSID="YOUR_WIFI"; const char* PASS="YOUR_PASSWORD";
const String SERVER="http://192.168.1.10:7860"; const char* TOKEN="farm-demo-token";
const int PIR=27, TRIG=5, ECHO=18, BUZZER=26;   // ECHO: 5V->3.3V divider (1k + 2k)
void setup(){ Serial.begin(115200); pinMode(PIR,INPUT); pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT); pinMode(BUZZER,OUTPUT); WiFi.begin(SSID,PASS); }
void loop(){
  if(WiFi.status()!=WL_CONNECTED){ delay(500); return; }
  digitalWrite(TRIG,LOW); delayMicroseconds(2); digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  long us=pulseIn(ECHO,HIGH,30000);
  String body=String("{\"pir\":")+(digitalRead(PIR)?"true":"false")+",\"distance_cm\":"+(us?String(us/58):String("null"))+"}";
  WiFiClient plain; WiFiClientSecure sec; sec.setInsecure(); HTTPClient http;
  http.begin(SERVER.startsWith("https")?(WiFiClient&)sec:plain, SERVER+"/api/sensor");
  http.addHeader("Content-Type","application/json"); http.addHeader("X-Token",TOKEN);
  if(http.POST(body)==200) digitalWrite(BUZZER, http.getString().indexOf("true")>0);
  http.end(); delay(1000);
}
