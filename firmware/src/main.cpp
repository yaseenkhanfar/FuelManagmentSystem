#include <Arduino.h>
#include <WiFi.h>
#include <esp_system.h>
#include <esp_task_wdt.h>
#include "config.h"
#include "api.h"
#include "hardware.h"
#include "journal.h"

enum class State { SYSTEM_DISABLED, WAITING_FOR_RFID, AUTHORIZING, DISPENSING, STOPPING, ERROR };
struct Shared {
  State state=State::SYSTEM_DISABLED;
  bool configured=false, enabled=false, sensorValid=false, startGranted=false, abort=false;
  double empty=0,full=0,ppl=0,limit=0;
  uint32_t duration=0,flowTimeout=0,leaseAt=0,elapsed=0;
  uint64_t pulses=0;
  int raw=0; float voltage=0;
  char rfid[32]={}; char reason[32]={};
} shared;
SemaphoreHandle_t lock;
Journal journal;
bool journalPresent=false;
void uuid(char* out){uint8_t b[16];esp_fill_random(b,16);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;snprintf(out,37,"%02x%02x%02x%02x-%02x%02x-%02x%02x-%02x%02x-%02x%02x%02x%02x%02x%02x",b[0],b[1],b[2],b[3],b[4],b[5],b[6],b[7],b[8],b[9],b[10],b[11],b[12],b[13],b[14],b[15]);}
Shared snapshot(){xSemaphoreTake(lock,portMAX_DELAY);auto copy=shared;xSemaphoreGive(lock);return copy;}
void fail(const char* reason){xSemaphoreTake(lock,portMAX_DELAY);shared.abort=true;strlcpy(shared.reason,reason,sizeof(shared.reason));xSemaphoreGive(lock);}

void networkTask(void*) {
  Api::begin(); uint32_t lastStatus=0,lastHeartbeat=0,lastConfig=0,lastCheckpoint=0;
  for(;;){
    auto s=snapshot(); auto now=millis();
    if(journalPresent && (s.state==State::STOPPING || s.state==State::ERROR)) {
      if(!journal.finished){journal.pulses=s.pulses;journal.elapsed=s.elapsed;strlcpy(journal.reason,s.reason,sizeof(journal.reason));journal.finished=true;}
      if(!Storage::write(journal)){fail("StorageError");vTaskDelay(pdMS_TO_TICKS(1000));continue;}
      JsonDocument body,result;body["transactionId"]=journal.id;body["pulseCount"]=journal.pulses;body["elapsedMilliseconds"]=journal.elapsed;body["stopReason"]=journal.reason;
      int code=Api::request("/api/device/dispensing/transaction",&body,result);
      // 404 is safe only for a session that never opened; a restart journal
      // must stay available for operator investigation.
      if(code==200 || (code==404 && !strcmp(journal.reason,"AuthorizationFailed"))) {
        if(Storage::clear()){journalPresent=false;xSemaphoreTake(lock,portMAX_DELAY);shared.state=State::SYSTEM_DISABLED;shared.abort=false;shared.startGranted=false;xSemaphoreGive(lock);}
      }
      vTaskDelay(pdMS_TO_TICKS(1000));continue;
    }
    if(s.state==State::AUTHORIZING && !journalPresent){
      journal=Journal{};uuid(journal.id);journalPresent=true;
      if(!Storage::write(journal)){fail("StorageError");continue;}
      JsonDocument body,result;body["transactionId"]=journal.id;body["rfid"]=s.rfid;
      if(Api::request("/api/device/authenticate-rfid",&body,result)!=200){fail("AuthorizationFailed");continue;}
      body.clear();result.clear();body["transactionId"]=journal.id;auto sent=millis();
      if(Api::request("/api/device/dispensing/start",&body,result)!=200 || millis()-sent>=LEASE_MS){fail("StartFailed");continue;}
      double ppl=result["pulsesPerLiter"]|0.0,limit=result["limitLiters"]|0.0;
      unsigned duration=result["maxDurationSeconds"]|0,timeout=result["flowTimeoutSeconds"]|0;
      if(!isfinite(ppl)||!isfinite(limit)||ppl<=0||limit<=0||duration<10||duration>3600||timeout<2||timeout>=duration){fail("InvalidConfiguration");continue;}
      xSemaphoreTake(lock,portMAX_DELAY);shared.ppl=ppl;shared.limit=limit;shared.duration=duration*1000;shared.flowTimeout=timeout*1000;shared.leaseAt=sent;shared.startGranted=true;xSemaphoreGive(lock);
      lastHeartbeat=sent;
    }
    if(s.state==State::DISPENSING && now-lastCheckpoint>=1000){
      journal.pulses=s.pulses;journal.elapsed=s.elapsed;
      if(!Storage::write(journal))fail("StorageError");
      lastCheckpoint=now;
    }
    if(s.state==State::DISPENSING && now-lastHeartbeat>=HEARTBEAT_INTERVAL_MS){
      JsonDocument body,result;body["transactionId"]=journal.id;auto sent=millis();
      int code=Api::request("/api/device/dispensing/heartbeat",&body,result);
      if(code==200 && result["allowed"]==true && millis()-sent<LEASE_MS){xSemaphoreTake(lock,portMAX_DELAY);shared.leaseAt=sent;xSemaphoreGive(lock);}else fail("LeaseLost");
      lastHeartbeat=sent;
    }
    if(now-lastConfig>=5000 && s.state!=State::DISPENSING && s.state!=State::AUTHORIZING){
      JsonDocument result;int code=Api::request("/api/device/configuration",nullptr,result);
      xSemaphoreTake(lock,portMAX_DELAY);shared.configured=code==200;shared.enabled=code==200 && result["enabled"]==true;shared.empty=result["emptyVoltage"]|0.0;shared.full=result["fullVoltage"]|0.0;xSemaphoreGive(lock);lastConfig=now;
    }
    if(now-lastStatus>=STATUS_INTERVAL_MS){
      JsonDocument body,result;body["state"]=s.state==State::DISPENSING?"DISPENSING":"WAITING_FOR_RFID";body["rawAdc"]=s.raw;body["voltage"]=s.voltage;body["sensorValid"]=s.sensorValid;
      if(CURRENT_VOLTS_PER_MA>0)body["currentMa"]=(s.voltage-CURRENT_ZERO_VOLTAGE)/CURRENT_VOLTS_PER_MA;else body["currentMa"]=nullptr;
      int code=Api::request("/api/device/status",&body,result);
      if(code!=200 || !result["enabled"].as<bool>()){if(s.state==State::DISPENSING)fail("SystemDisabled");xSemaphoreTake(lock,portMAX_DELAY);shared.enabled=false;xSemaphoreGive(lock);}lastStatus=now;
    }
    vTaskDelay(pdMS_TO_TICKS(20));
  }
}

void setup(){
  Serial.begin(115200);
  if(!Hardware::begin()){Serial.println("SYSTEM_DISABLED: electrical commissioning required.");for(;;)delay(1000);}
  Hardware::outputs(false);lock=xSemaphoreCreateMutex();
  if(!lock||!Storage::begin()){Serial.println("ERROR: storage initialization failed");for(;;)delay(1000);}
  journalPresent=Storage::read(journal);
  if(journalPresent){
    if(!journal.finished){journal.finished=true;strlcpy(journal.reason,"Restart",sizeof(journal.reason));}
    shared.state=State::ERROR;shared.pulses=journal.pulses;shared.elapsed=journal.elapsed;strlcpy(shared.reason,journal.reason,sizeof(shared.reason));
  }
  esp_task_wdt_init(2,true);
  esp_task_wdt_add(nullptr);
  if(xTaskCreatePinnedToCore(networkTask,"network",12288,nullptr,1,nullptr,0)!=pdPASS){for(;;)delay(1000);}
}

void loop(){
  esp_task_wdt_reset();
  static uint32_t started=0,lastPulse=0,lastSample=0;static uint64_t previous=0;
  auto now=millis();auto s=snapshot();
  if(now-lastSample>=100){float v=Hardware::voltage();int raw=Hardware::adc();bool valid=isfinite(v)&&s.full>s.empty&&v>=s.empty-.05&&v<=s.full+.05;xSemaphoreTake(lock,portMAX_DELAY);shared.voltage=v;shared.raw=raw;shared.sensorValid=valid;xSemaphoreGive(lock);lastSample=now;s.sensorValid=valid;}
  if(s.state==State::DISPENSING){
    auto count=Hardware::pulses();if(count!=previous){lastPulse=now;previous=count;}
    const char* stop=nullptr;
    if(Hardware::stopped())stop="EmergencyStop";
    else if(s.abort)stop=s.reason;
    else if(!s.sensorValid)stop="SensorError";
    else if(WiFi.status()!=WL_CONNECTED || now-s.leaseAt>=LEASE_MS)stop="LeaseLost";
    else if(now-started>=s.duration)stop="DurationLimit";
    else if(count/s.ppl>=s.limit)stop="QuantityLimit";
    else if(now-lastPulse>=s.flowTimeout)stop="FlowTimeout";
    if(stop)Hardware::outputs(false);
    xSemaphoreTake(lock,portMAX_DELAY);shared.pulses=count;shared.elapsed=now-started;
    if(stop){shared.state=State::STOPPING;strlcpy(shared.reason,stop,sizeof(shared.reason));}
    xSemaphoreGive(lock);
  }else if(s.state==State::AUTHORIZING){
    if(s.abort||Hardware::stopped()){Hardware::outputs(false);xSemaphoreTake(lock,portMAX_DELAY);shared.state=State::STOPPING;if(!s.abort)strlcpy(shared.reason,"EmergencyStop",sizeof(shared.reason));xSemaphoreGive(lock);}
    else if(s.startGranted){
      if(!s.sensorValid||now-s.leaseAt>=LEASE_MS)fail("StartFailed");
      else{Hardware::resetPulses();previous=0;started=lastPulse=now;Hardware::outputs(true);xSemaphoreTake(lock,portMAX_DELAY);shared.state=State::DISPENSING;xSemaphoreGive(lock);}
    }
  }else if(s.state==State::WAITING_FOR_RFID||s.state==State::SYSTEM_DISABLED){
    Hardware::outputs(false);
    bool ready=s.configured&&s.enabled&&s.sensorValid&&!Hardware::stopped()&&WiFi.status()==WL_CONNECTED;
    char tag[32];bool scanned=Hardware::rfid(tag,sizeof(tag));
    xSemaphoreTake(lock,portMAX_DELAY);shared.state=ready?State::WAITING_FOR_RFID:State::SYSTEM_DISABLED;
    if(ready&&scanned){shared.state=State::AUTHORIZING;shared.abort=false;shared.startGranted=false;shared.pulses=0;shared.elapsed=0;strlcpy(shared.rfid,tag,sizeof(shared.rfid));}
    xSemaphoreGive(lock);
  }else Hardware::outputs(false);
  if(s.state!=State::WAITING_FOR_RFID && s.state!=State::SYSTEM_DISABLED){char ignored[32];Hardware::rfid(ignored,sizeof(ignored));}
  delay(5);
}
