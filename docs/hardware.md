# Hardware commissioning

The ZIP supplies software, not electrical specifications. Default firmware remains
SYSTEM_DISABLED. Required information: exact ESP32 board pinout (CP2102 is its USB
bridge), RFID voltage/format, flow output type/voltage/pulse width, converter mapping,
relay polarity, solenoid rating/closing time and emergency circuit.

## Wiring and configuration

Copy `firmware/include/config.local.example.h` to `config.local.h` in the same folder.
Enter verified pins, polarities, WiFi, HTTPS host, device ID/key and root CA. This file
is ignored by Git. Set COMMISSIONED only after safe bench tests.

Use ADC1 with WiFi on classic ESP32. Provide appropriate external pull resistors,
including on input-only pins, and avoid boot strap/flash GPIOs. Confirm boot/reset
leaves the normally-closed valve de-energized. This firmware expects separate master
relay and valve outputs. Verify suppression and power conversion on the real circuit.

STOP_PIN expects an externally pulled-up normally-closed loop to ground: open/high
means stop. A hardwired emergency circuit must independently remove actuator power.
No relay position feedback was provided; GPIO commands cannot detect welded contacts
or a mechanically stuck valve. Add feedback/interlocks appropriate to the equipment.

## Level calibration

1. Verify the converter cannot exceed allowable GPIO voltage, including faults.
2. Compare raw ADC and analogReadMilliVolts values to a meter across the range.
3. Measure converted voltage at known empty and full levels and enter these in the
   tank settings. FullVoltage must exceed EmptyVoltage.
4. Percentage = clamp((voltage − empty)/(full − empty) × 100, 0, 100).
5. Liters = capacity × percentage/100. This assumes volume is linear with height.
   Horizontal cylinders/irregular tanks require a geometry or strapping table first.
6. Out-of-range tolerance is 0.05 V beyond each endpoint; verify against actual noise.
7. Current is optional: mA = (voltage − CURRENT_ZERO_VOLTAGE)/CURRENT_VOLTS_PER_MA.
   Leave scale zero to report null until the converter mapping is measured.

Raw ADC, measured voltage, current (if calibrated), level % and liters stay separate.
The nominal 4–20 mA specification does not establish the converter's voltage mapping.

## Flow calibration

Collect an independently measured volume at several expected flow rates. Set
PulsesPerLiter = counted pulses / measured liters. Repeat over 0.5–30 L/min; verify
input conditioning and pulse widths. An interrupt cannot correct bounce/noise.
Measure valve closure overshoot and choose limits accounting for it.

Pulses/L, capacity, voltages and time/volume limits come from backend configuration;
zero calibration never permits dispensing. The task watchdog resets a stalled
safety loop. Flash checkpoints are not a hardware totalizer. EM4100/TK4100 identifiers
are not cryptographic credentials and may be cloned; account for that in site access.

Perform the acceptance tests with safe bench equipment, then supervised installation
tests. No physical wiring, flashing, fuel dispensing or safety certification was done.

## Windows build paths

The ESP32 GCC toolchain can exceed Windows command length limits when dependencies
are installed below a long repository path. During verification a temporary `subst`
drive mapping shortened this repository path and allowed compilation. If you hit
`CreateProcess: No such file or directory` despite compiler binaries being present,
use a short checkout/toolchain path or an unused temporary drive mapping; remove
that mapping after building. No source files need to move or be deleted.
