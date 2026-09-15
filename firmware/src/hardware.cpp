#include "hardware.h"
#include "config.h"
#include <driver/gpio.h>
namespace {
portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;
volatile uint64_t pulseCount = 0, wiegand = 0;
volatile unsigned bits = 0;
volatile uint32_t lastBit = 0;
void IRAM_ATTR pulse() { portENTER_CRITICAL_ISR(&mux); ++pulseCount; portEXIT_CRITICAL_ISR(&mux); }
void IRAM_ATTR appendWiegandBit(bool one) {
  portENTER_CRITICAL_ISR(&mux);
  if (bits < 64) wiegand = (wiegand << 1) | one;
  if (bits < 100) ++bits;
  lastBit = micros();
  portEXIT_CRITICAL_ISR(&mux);
}
void IRAM_ATTR d0() { appendWiegandBit(false); }
void IRAM_ATTR d1() { appendWiegandBit(true); }
bool validOutput(int pin) { return pin >= 0 && pin < 40 && GPIO_IS_VALID_OUTPUT_GPIO(pin); }
}
namespace Hardware {
bool begin() {
  const int pins[] = {RELAY_PIN, VALVE_PIN, FLOW_PIN, WIEGAND_D0, WIEGAND_D1, LEVEL_PIN, STOP_PIN};
  if (!COMMISSIONED) return false;
  for (unsigned i=0;i<7;i++) {
    if (!GPIO_IS_VALID_GPIO(pins[i])) return false;
    for (unsigned j=0;j<i;j++) if (pins[i]==pins[j]) return false;
  }
  if (!validOutput(RELAY_PIN) || !validOutput(VALVE_PIN) || LEVEL_PIN < 32 || LEVEL_PIN > 39) return false;
  digitalWrite(RELAY_PIN, !RELAY_ACTIVE_HIGH); digitalWrite(VALVE_PIN, !VALVE_ACTIVE_HIGH);
  pinMode(RELAY_PIN, OUTPUT); pinMode(VALVE_PIN, OUTPUT);
  pinMode(STOP_PIN, INPUT); pinMode(FLOW_PIN, INPUT);
  pinMode(WIEGAND_D0, INPUT); pinMode(WIEGAND_D1, INPUT);
  analogReadResolution(12); analogSetPinAttenuation(LEVEL_PIN, ADC_11db);
  attachInterrupt(FLOW_PIN, pulse, RISING);
  attachInterrupt(WIEGAND_D0, d0, FALLING); attachInterrupt(WIEGAND_D1, d1, FALLING);
  return true;
}
void outputs(bool on) {
  digitalWrite(VALVE_PIN, on ? VALVE_ACTIVE_HIGH : !VALVE_ACTIVE_HIGH);
  digitalWrite(RELAY_PIN, on ? RELAY_ACTIVE_HIGH : !RELAY_ACTIVE_HIGH);
}
bool stopped() { return digitalRead(STOP_PIN) != LOW; }
uint64_t pulses() { portENTER_CRITICAL(&mux); auto n=pulseCount; portEXIT_CRITICAL(&mux); return n; }
void resetPulses() { portENTER_CRITICAL(&mux); pulseCount=0; portEXIT_CRITICAL(&mux); }
int adc() { return analogRead(LEVEL_PIN); }
float voltage() { return analogReadMilliVolts(LEVEL_PIN) / 1000.0f; }
bool rfid(char* buffer, size_t capacity) {
  uint64_t frame; unsigned n;
  portENTER_CRITICAL(&mux);
  if (!bits || uint32_t(micros()-lastBit)<25000) { portEXIT_CRITICAL(&mux); return false; }
  frame=wiegand; n=bits; bits=0; wiegand=0;
  portEXIT_CRITICAL(&mux);
  // Only standard 26 and 34 bit frames are supported until reader format is confirmed.
  if (n!=26 && n!=34) return false;
  const unsigned half=n/2;
  const uint64_t mask=(1ULL<<half)-1;
  if ((__builtin_popcountll(frame >> half)&1)!=0 || (__builtin_popcountll(frame & mask)&1)!=1) return false;
  uint64_t payload=(frame>>1)&((1ULL<<(n-2))-1);
  snprintf(buffer,capacity,"%u:%0*llX",n,int((n-2+3)/4),(unsigned long long)payload);
  return true;
}
}
