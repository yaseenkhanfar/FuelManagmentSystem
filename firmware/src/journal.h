#pragma once
#include <Arduino.h>
struct Journal {
  uint32_t marker=0xF0E12026;
  char id[37]={};
  uint64_t pulses=0;
  uint32_t elapsed=0;
  char reason[32]={};
  bool finished=false;
};
namespace Storage {
bool begin();
bool read(Journal& value);
bool write(const Journal& value);
bool clear();
}
