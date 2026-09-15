# Database and deployment

SQL Server LocalDB preserves the reference's EF SQL Server provider and migrations
for Azure SQL. 10 companies, 400 users and about 7,300 transactions/year are modest.
Latest tank telemetry overwrites a snapshot rather than inserting every sample.
LocalDB is Windows development infrastructure; use SQL Server/Azure SQL in deployment.

The host builds the development connection with Windows integrated authentication,
`Server=(localdb)\MSSQLLocalDB`, database FuelManagement and AttachDbFilename pointing
to `FuelManagement.PL/App_Data/FuelManagement.mdf`. TrustServerCertificate is enabled
only for this generated local connection. Production requires an explicit connection.

## EF Core migrations

IdentityDbContext and Fluent configurations live in DAL. InitialCreate includes
Identity tables, company composite foreign keys, unique RFID/email indexes,
decimal precision, rowversions, and one open session per tank.

```powershell
dotnet tool install dotnet-ef --tool-path .tools --version 10.0.12
$env:ASPNETCORE_ENVIRONMENT = 'Development'
.\.tools\dotnet-ef database update --project FuelManagement.DAL --startup-project FuelManagement.PL
.\.tools\dotnet-ef migrations has-pending-model-changes --project FuelManagement.DAL --startup-project FuelManagement.PL
```

For future changes:

```powershell
.\.tools\dotnet-ef migrations add DescribeChange --project FuelManagement.DAL --startup-project FuelManagement.PL
.\.tools\dotnet-ef migrations script --idempotent --project FuelManagement.DAL --startup-project FuelManagement.PL --output migration.sql
```

Review SQL and back up before applying production migrations. Normal startup does
not migrate automatically. README's explicit --initialize command migrates and seeds
roles/admin; it requires an email/password from environment variables.

## Move to Azure SQL

1. Provision Azure SQL and ASP.NET hosting, with network access limited appropriately.
2. Back up LocalDB, stop dispensing and settle all device journals before transfer.
3. For an empty target, apply the idempotent migration script. To transfer existing
   data, use SQL Server tooling to export/import a BACPAC including Identity tables
   and __EFMigrationsHistory; do not first create duplicate schema on the target.
4. Verify companies, Identity logins, mappings, transaction counts/totals and backups.
5. Set `ConnectionStrings__DefaultConnection`, for example:
   `Server=tcp:<server>.database.windows.net,1433;Database=<database>;Authentication=Active Directory Default;Encrypt=True;TrustServerCertificate=False;`.
   Grant the application's managed identity database access; use a separate identity
   for schema deployment. The connection-string change does not transfer data itself.
6. Set `ASPNETCORE_ENVIRONMENT=Production`, `Database__UseLocalDb=false` and
   `AllowedHosts` to the deployed hostname. Configure TLS and trusted proxy forwarding
   for the actual host; do not trust arbitrary forwarded headers.
7. Persist and protect ASP.NET Data Protection keys using durable platform storage,
   sharing them if multiple instances serve browser cookies.
8. Change device API_URL and trusted root CA. Keep certificate validation enabled
   and verify device time synchronization. Never use setInsecure().
9. Verify sign-in, tenant isolation, telemetry and a supervised transaction before
   switching traffic. Establish backups, retention, monitoring and rollback.

Use environment variables/.NET user secrets for development and managed identity or
Azure Key Vault for deployment. Never commit credentials. Device flash contains its
credential, so evaluate secure boot/flash encryption for the installation.

Provider documentation: https://learn.microsoft.com/en-us/ef/core/providers/sql-server/.
