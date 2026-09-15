# Fuel Management System

ASP.NET 10, SQL Server and ESP32 implementation following the KASHOP reference's
PL/BLL/DAL architecture. [Reference analysis](docs/reference-analysis.md).

## Structure

```text
FuelManagement.PL/          API controllers, security, DI and browser dashboard
FuelManagement.BLL/         Management/device workflow services and interfaces
FuelManagement.DAL/         Identity/entities, scoped repository, configurations, migrations
firmware/                   Modular PlatformIO firmware: hardware, HTTPS, journal, safety
tests/FuelManagement.Tests/ Executable integration tests using actual SQL Server
docs/                       Architecture, calibration, deployment and testing
```

Browser → PL controller → BLL service → company-scoped DAL queries → SQL Server.
ESP32 → separate device authentication → device service → telemetry/transactions.
There was no frontend in the reference. PL now serves a same-origin HTML/CSS/JS
dashboard with login, companies, overview, tanks, transactions, users and devices.
All dashboard values come from APIs. No Node build is required.

## Run locally (PowerShell)

Requires .NET 10 SDK and SQL Server Express LocalDB; both were installed here.

```powershell
dotnet restore FuelManagement.slnx
dotnet build FuelManagement.slnx --no-restore
dotnet dev-certs https --trust
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:Seed__Email = Read-Host 'Initial system administrator email'
$seedSecret = Read-Host 'Initial password: 12+ chars, upper/lower/digit/symbol' -AsSecureString
$env:Seed__Password = [System.Net.NetworkCredential]::new('', $seedSecret).Password
dotnet run --project FuelManagement.PL --no-build -- --initialize
Remove-Item Env:Seed__Password
Remove-Item Env:Seed__Email
dotnet run --project FuelManagement.PL --no-build --urls https://localhost:7243
```

Open https://localhost:7243. Initialization applies migrations and seeds roles and
your system administrator. Identity stores a password hash. There is no preset
password, public registration, or sample fuel data. Existing passwords are not reset.
The MDF and log are under `FuelManagement.PL/App_Data/` (ignored by Git).

1. Sign in as system administrator and create a company with its login credentials.
2. Select a company, or sign in as its administrator, to add tanks and RFID users.
3. Keep tanks disabled until actual flow and level calibrations are entered.
4. RFID format is `26:123456` or `34:12345678`: bit count and zero-padded hex payload
   excluding parity. New operator administrators require an email and password.
5. Provision a device against a tank and copy its one-time key into private firmware
   settings. The database stores only its hash.
6. Complete [hardware commissioning](docs/hardware.md) before enabling dispensing.

## Verification

```powershell
dotnet run --project tests/FuelManagement.Tests
node --check FuelManagement.PL/wwwroot/app.js
pio run --project-dir firmware
```

The test executable creates a uniquely named LocalDB database under App_Data,
uses generated in-memory test credentials, and exits nonzero on assertion failure.
It retains the test database for inspection and does not alter existing databases.
See [testing](docs/testing.md), [device protocol](docs/device-protocol.md), and
[database/cloud deployment](docs/database-and-deployment.md).

The default firmware cannot energize outputs. Exact electrical details, GPIOs,
calibration and physical stop behavior require the actual equipment. No ESP32 was
connected or flashed, and software checks do not constitute physical commissioning.
