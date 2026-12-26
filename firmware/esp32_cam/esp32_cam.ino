// Board: AI Thinker ESP32-CAM
#include "esp_camera.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
const char* SSID="YOUR_WIFI"; const char* PASS="YOUR_PASSWORD";
const String SERVER="http://192.168.1.10:7860"; const char* TOKEN="farm-demo-token";
WiFiClient plain; WiFiClientSecure sec;
void begin(HTTPClient& h,String path){ h.begin(SERVER.startsWith("https")?(WiFiClient&)sec:plain, SERVER+path); h.addHeader("X-Token",TOKEN); h.setTimeout(30000); }
void setup(){
  Serial.begin(115200);
  camera_config_t c={};
  c.pin_pwdn=32; c.pin_reset=-1; c.pin_xclk=0; c.pin_sccb_sda=26; c.pin_sccb_scl=27;
  c.pin_d7=35; c.pin_d6=34; c.pin_d5=39; c.pin_d4=36; c.pin_d3=21; c.pin_d2=19; c.pin_d1=18; c.pin_d0=5;
  c.pin_vsync=25; c.pin_href=23; c.pin_pclk=22;
  c.xclk_freq_hz=20000000; c.ledc_timer=LEDC_TIMER_0; c.ledc_channel=LEDC_CHANNEL_0;
  c.pixel_format=PIXFORMAT_JPEG; c.frame_size=FRAMESIZE_VGA; c.jpeg_quality=12; c.fb_count=1;
  if(esp_camera_init(&c)!=ESP_OK){ Serial.println("Camera failed"); delay(3000); ESP.restart(); }
  sec.setInsecure(); WiFi.begin(SSID,PASS);
}
void loop(){
  delay(1000);
  if(WiFi.status()!=WL_CONNECTED) return;
  HTTPClient t; begin(t,"/api/trigger");
  bool go = t.GET()==200 && t.getString().indexOf("true")>0; t.end();
  if(!go) return;
  camera_fb_t* fb=esp_camera_fb_get(); if(fb) esp_camera_fb_return(fb);  // old frame discard
  fb=esp_camera_fb_get(); if(!fb) return;
  HTTPClient h; begin(h,"/api/detect"); h.addHeader("Content-Type","image/jpeg");
  Serial.println(h.POST(fb->buf,fb->len)); h.end(); esp_camera_fb_return(fb);
}
