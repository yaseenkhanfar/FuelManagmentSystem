#pragma once
#include <Arduino.h>
namespace Hardware {
bool begin();
void outputs(bool on);
bool stopped();
uint64_t pulses();
void resetPulses();
bool rfid(char* buffer, size_t capacity);
int adc();
float voltage();
}
