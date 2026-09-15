#pragma once
#include <ArduinoJson.h>
namespace Api {
void begin();
int request(const char* path, JsonDocument* body, JsonDocument& result);
}
