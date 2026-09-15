#pragma once
// Installation must verify 3.3V GPIO interfaces, normally-closed valve,
// de-energized stop behavior and a hardwired stop independent of this program.
#define COMMISSIONED false
#define WIFI_SSID "SET_ME"
#define WIFI_PASSWORD "SET_ME"
#define API_URL "https://your-backend-host"
#define DEVICE_ID "SET_ME"
#define DEVICE_KEY "SET_ME"
#define TLS_ROOT_CA "-----BEGIN CERTIFICATE-----\nSET_ME\n-----END CERTIFICATE-----\n"
#define RELAY_PIN -1
#define VALVE_PIN -1
#define FLOW_PIN -1
#define WIEGAND_D0 -1
#define WIEGAND_D1 -1
#define LEVEL_PIN -1
#define STOP_PIN -1
#define RELAY_ACTIVE_HIGH false
#define VALVE_ACTIVE_HIGH false
// STOP_PIN: externally pulled up, normally-closed safety loop to ground.
// Open circuit / pressed stop -> HIGH. External interlock must also remove
// actuator power directly. ADC must use an ADC1 pin on classic ESP32.
#define CURRENT_ZERO_VOLTAGE 0.0f
#define CURRENT_VOLTS_PER_MA 0.0f
