#pragma once
// Copy config.local.example.h to config.local.h after electrical commissioning.
// No GPIO assignments, relay polarity or pulse calibration are guessed.
#if __has_include("config.local.h")
#include "config.local.h"
#else
#define COMMISSIONED false
#define WIFI_SSID ""
#define WIFI_PASSWORD ""
#define API_URL ""
#define DEVICE_ID ""
#define DEVICE_KEY ""
#define TLS_ROOT_CA ""
#define RELAY_PIN -1
#define VALVE_PIN -1
#define FLOW_PIN -1
#define WIEGAND_D0 -1
#define WIEGAND_D1 -1
#define LEVEL_PIN -1
#define STOP_PIN -1
#define RELAY_ACTIVE_HIGH false
#define VALVE_ACTIVE_HIGH false
#endif
constexpr unsigned API_TIMEOUT_MS = 2500;
constexpr unsigned STATUS_INTERVAL_MS = 3000;
constexpr unsigned HEARTBEAT_INTERVAL_MS = 2000;
constexpr unsigned LEASE_MS = 8000;
// 0/0 means electrical current conversion has not been calibrated. Current
// is then reported as null; voltage and calibrated level remain independent.
#ifndef CURRENT_ZERO_VOLTAGE
#define CURRENT_ZERO_VOLTAGE 0.0f
#define CURRENT_VOLTS_PER_MA 0.0f
#endif
