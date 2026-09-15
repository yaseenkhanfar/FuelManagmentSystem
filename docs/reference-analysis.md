# Reference analysis: Projects.zip / KASHOP

## Inspected structure

The archive contains one solution, KASHOP.slnx, with three .NET 9 projects:

```text
KASHOP.PL/                     ASP.NET REST API host
  Controllers/                 Account, Categories, Products, WeatherForecast
  Extenstions/                 Database, Identity, JWT, DI, localization
  Utilities/                   Role seeders
  Resources/                   English/Arabic resources
  Program.cs, appsettings.json
KASHOP.BLL/
  Services/                    Interfaces and implementations
  Common/                      SMTP email abstraction
  Mapping/                     Mapster configuration
KASHOP.DAL/
  Models/                      Identity user, categories, products, audit fields
  Dto/                         Request/response classes and Result<T>
  Data/                        IdentityDbContext<ApplicationUser>
  Configurations/              IEntityTypeConfiguration implementations
  Repository/                  Generic and entity-specific repositories
  Migrations/                  Six migrations and model snapshot
```

PL references BLL and DAL; BLL references DAL. Controllers use constructor-injected
services, services use repositories, and repositories execute async EF Core queries.
Controllers return JSON Result<T> envelopes. Mapster maps entities to DTOs.
There are no Razor views, JavaScript application, or frontend build configuration
in the supplied source. Frontend communication can only be inferred from the REST
endpoints; no existing browser implementation is present.

## Persistence and identity

SQL Server is configured with UseSqlServer and a local server connection, not an
in-project database file. Models and Fluent API configurations live in DAL.
SaveChangesAsync populates audit fields using the current HTTP principal.
Identity UserManager hashes passwords. Public registration emails a confirmation
link; login creates a JWT. Role seeding defines SuperAdmin, Admin and User.
JWT settings and SMTP secrets referenced by code are absent from appsettings.

## Improvements required for fuel management

- Keep PL/BLL/DAL, interfaces, DTOs, Fluent API configuration and EF migrations.
- Use .NET 10 LTS, installed on the development machine; align package versions.
- Correct Extensions spelling and avoid obsolete Http.Abstractions dependencies.
- Replace public registration with system-admin company/account provisioning.
- Add company scope to all resource access and composite foreign keys to prevent
  cross-company transactions. RFID operators and web login accounts are distinct.
- Browser authentication uses Identity secure cookies plus antiforgery; devices
  use their own revocable hashed credentials. No browser token storage is needed.
- Do not reproduce the reference's 20-day JWT, role names joined into one claim,
  secret reused as issuer/audience, or raw InnerException.Message responses.
- Use explicit authentication middleware, validation, lockout and structured logs.
- Preserve transaction history by disabling records instead of destructive deletes.
- Repositories must support tenant predicates and atomic multi-entity operations;
  saving independently after every repository operation is unsuitable for dispensing.
- Flow-derived transactions and sensor-derived tank estimates have separate
  semantics; absolute level readings must not be subtracted twice.

## Local database choice

Use SQL Server LocalDB with an MDF under FuelManagement.PL/App_Data. The host has
MSSQLLocalDB installed. This preserves the reference SQL Server provider and
migrations for Azure SQL. 400 operators, 10 companies and about 20 transactions/day
do not require a distributed database. LocalDB is for Windows development; use
SQL Server/Azure SQL for a deployed server.

Sources: https://learn.microsoft.com/en-us/ef/core/providers/sql-server/ and
https://dotnet.microsoft.com/en-us/platform/support/policy.

## Visual reference

PIUSI B.SMART: https://www.piusi.com/products/b-smart and
https://bsmart.piusi.com/. The public JavaScript login was subsequently inspected
in a browser: centered dark split panel, input fields on the left, product branding
on the right, and a rounded blue login button. The implementation follows that
composition using original branding, gradients and text, without PIUSI assets.
It omits Site ID because the authenticated account determines the company. Private
dashboard screens were not available; dashboard design is original.
