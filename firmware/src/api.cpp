#include "api.h"
#include "config.h"
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <time.h>
namespace Api {
void begin() { WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true); WiFi.begin(WIFI_SSID,WIFI_PASSWORD); configTime(0,0,"pool.ntp.org","time.google.com"); }
int request(const char* path, JsonDocument* body, JsonDocument& result) {
  if (WiFi.status()!=WL_CONNECTED || time(nullptr)<1700000000 || !String(API_URL).startsWith("https://")) return -1;
  WiFiClientSecure client; client.setCACert(TLS_ROOT_CA); client.setHandshakeTimeout(3);
  HTTPClient http; http.setConnectTimeout(API_TIMEOUT_MS); http.setTimeout(API_TIMEOUT_MS);
  if (!http.begin(client,String(API_URL)+path)) return -1;
  http.addHeader("X-Device-ID",DEVICE_ID); http.addHeader("X-Device-Key",DEVICE_KEY); http.addHeader("Content-Type","application/json");
  String payload; if(body) serializeJson(*body,payload);
  int code=body?http.POST(payload):http.GET();
  if(code>0) { auto error=deserializeJson(result,http.getString()); if(error && code==200) code=-2; }
  http.end(); return code;
}
}
