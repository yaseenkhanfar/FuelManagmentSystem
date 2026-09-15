using System.Security.Cryptography;
using System.Text;
using FuelManagement.DAL.Data;
using FuelManagement.DAL.Dto;
using FuelManagement.DAL.Models;
using FuelManagement.DAL.Repository;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FuelManagement.BLL.Services;

public class ManagementService(ApplicationDbContext db, IFuelRepository repository, UserManager<ApplicationUser> accounts) : IManagementService
{
    public async Task<object> Companies() => await db.Companies.AsNoTracking().OrderBy(x => x.CompanyName).ToListAsync();

    public async Task<object> CreateCompany(CompanyRequest r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        if (await db.Companies.AnyAsync(x => x.Email == email) || await accounts.FindByEmailAsync(email) != null)
            throw new DomainException("Email is already registered.", 409);
        await using var tx = await db.Database.BeginTransactionAsync();
        var company = new Company { CompanyName = r.CompanyName.Trim(), Email = email };
        db.Companies.Add(company);
        await db.SaveChangesAsync();
        var account = new ApplicationUser { Name = company.CompanyName, UserName = email, Email = email, EmailConfirmed = true, CompanyId = company.CompanyId };
        Check(await accounts.CreateAsync(account, r.Password));
        Check(await accounts.AddToRoleAsync(account, "CompanyAdmin"));
        await tx.CommitAsync();
        return new { company.CompanyId, company.CompanyName, company.Email, company.IsActive };
    }

    public async Task EditCompany(int id, CompanyEditRequest r)
    {
        var company = await db.Companies.FindAsync(id) ?? throw new DomainException("Company not found.", 404);
        company.CompanyName = r.CompanyName.Trim(); company.IsActive = r.IsActive;
        await db.SaveChangesAsync();
    }

    public async Task<object> Dashboard(int companyId) => new {
        tanks = await Tanks(companyId), users = await repository.Users(companyId).CountAsync(x => x.IsActive),
        recentTransactions = await repository.Transactions(companyId).AsNoTracking().OrderByDescending(x => x.CreatedAt).Take(8)
            .Select(x => new { x.TransactionId, user = x.User.Name, tank = x.Tank.Name, x.Quantity, x.Status, x.CreatedAt }).ToListAsync()
    };

    public async Task<object> Users(int companyId) => await repository.Users(companyId).AsNoTracking().OrderBy(x => x.Name)
        .Select(x => new { x.UserId, x.Name, x.Rfid, x.IsAdmin, x.IsActive, email = x.Account == null ? null : x.Account.Email }).ToListAsync();

    public async Task<object> SaveUser(int companyId, int? id, UserRequest r)
    {
        var rfid = r.Rfid.ToUpperInvariant();
        if (await repository.Users(companyId).AnyAsync(x => x.Rfid == rfid && x.UserId != id))
            throw new DomainException("RFID is already assigned in this company.", 409);
        await using var tx = await db.Database.BeginTransactionAsync();
        var user = id.HasValue ? await repository.Users(companyId).SingleOrDefaultAsync(x => x.UserId == id)
            ?? throw new DomainException("User not found.", 404) : new FuelUser { CompanyId = companyId };
        user.Name = r.Name.Trim(); user.Rfid = rfid; user.IsActive = r.IsActive; user.IsAdmin = r.IsAdmin;
        if (r.IsAdmin && user.AccountId == null)
        {
            if (string.IsNullOrWhiteSpace(r.Email) || string.IsNullOrWhiteSpace(r.Password)) throw new DomainException("An administrator needs an email and initial password.");
            if (await accounts.FindByEmailAsync(r.Email) != null) throw new DomainException("Email is already registered.", 409);
            var account = new ApplicationUser { Name = user.Name, UserName = r.Email, Email = r.Email, EmailConfirmed = true, CompanyId = companyId, IsActive = r.IsActive };
            Check(await accounts.CreateAsync(account, r.Password));
            Check(await accounts.AddToRoleAsync(account, "CompanyAdmin"));
            user.AccountId = account.Id;
        }
        else if (user.AccountId != null)
        {
            var account = await accounts.FindByIdAsync(user.AccountId) ?? throw new DomainException("Linked account missing.");
            account.IsActive = r.IsActive && r.IsAdmin; account.Name = user.Name;
            Check(await accounts.UpdateAsync(account));
            Check(await accounts.UpdateSecurityStampAsync(account));
        }
        if (!id.HasValue) db.FuelUsers.Add(user);
        await db.SaveChangesAsync(); await tx.CommitAsync();
        return new { user.UserId };
    }

    public async Task<object> Tanks(int companyId) => await repository.Tanks(companyId).AsNoTracking().OrderBy(x => x.Name)
        .Select(x => new { x.TankId, x.Name, x.Capacity, x.Quantity, x.LevelPercentage, x.IsEnabled, x.SensorValid,
            x.LastReadingAt, x.RawAdc, x.Voltage, x.CurrentMa, x.PulsesPerLiter, x.EmptyVoltage, x.FullVoltage,
            x.MaxDurationSeconds, x.FlowTimeoutSeconds, x.MaxTransactionLiters }).ToListAsync();

    public async Task<object> SaveTank(int companyId, int? id, TankRequest r)
    {
        if (r.IsEnabled && (r.PulsesPerLiter <= 0 || r.FullVoltage <= r.EmptyVoltage))
            throw new DomainException("Calibrate the flow meter and level sensor before enabling a tank.");
        if (r.MaxTransactionLiters > r.Capacity || r.FlowTimeoutSeconds >= r.MaxDurationSeconds)
            throw new DomainException("Check transaction and timeout limits.");
        var tank = id.HasValue ? await repository.Tanks(companyId).SingleOrDefaultAsync(x => x.TankId == id)
            ?? throw new DomainException("Tank not found.", 404) : new Tank { CompanyId = companyId };
        var active = id.HasValue && await repository.Transactions(companyId).AnyAsync(x => x.TankId == id && (x.Status == "Authorized" || x.Status == "Dispensing"));
        if (active && (r.Capacity != tank.Capacity || r.PulsesPerLiter != tank.PulsesPerLiter || r.EmptyVoltage != tank.EmptyVoltage || r.FullVoltage != tank.FullVoltage))
            throw new DomainException("Calibration cannot change during an unsettled transaction.", 409);
        tank.Name = r.Name.Trim(); tank.Capacity = r.Capacity; tank.IsEnabled = r.IsEnabled;
        tank.Quantity = Math.Min(tank.Quantity, tank.Capacity); tank.LevelPercentage = 100 * tank.Quantity / tank.Capacity;
        tank.PulsesPerLiter = r.PulsesPerLiter; tank.EmptyVoltage = r.EmptyVoltage; tank.FullVoltage = r.FullVoltage;
        tank.MaxDurationSeconds = r.MaxDurationSeconds; tank.FlowTimeoutSeconds = r.FlowTimeoutSeconds; tank.MaxTransactionLiters = r.MaxTransactionLiters;
        if (!id.HasValue) db.Tanks.Add(tank);
        await db.SaveChangesAsync(); return new { tank.TankId };
    }

    public async Task<object> Transactions(int companyId, string? search, int? tankId, DateTime? from, DateTime? to, string? sort, int page)
    {
        var query = repository.Transactions(companyId).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(x => x.User.Name.Contains(search) || x.Rfid.Contains(search));
        if (tankId.HasValue) query = query.Where(x => x.TankId == tankId);
        if (from.HasValue) query = query.Where(x => x.CreatedAt >= from);
        if (to.HasValue) query = query.Where(x => x.CreatedAt <= to);
        var count = await query.CountAsync();
        query = sort == "quantity" ? query.OrderByDescending(x => x.Quantity).ThenBy(x => x.TransactionId) : query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.TransactionId);
        page = Math.Clamp(page, 1, 100000);
        return new { total = count, page, pageSize = 20, items = await query.Skip((page - 1) * 20).Take(20)
            .Select(x => new { x.TransactionId, x.UserId, user = x.User.Name, x.Rfid, x.TankId, tank = x.Tank.Name,
                x.CompanyId, x.Quantity, x.PulseCount, x.FlowRate, x.Status, x.StopReason, x.StartTime, x.EndTime, x.CreatedAt, x.DeviceId }).ToListAsync() };
    }

    public async Task<object> Devices(int companyId) => await repository.Devices(companyId).AsNoTracking()
        .Select(x => new { x.DeviceId, x.TankId, x.IsActive, x.State, x.LastSeenAt }).ToListAsync();

    public async Task<object> ProvisionDevice(int companyId, DeviceRequest r)
    {
        if (!await repository.Tanks(companyId).AnyAsync(x => x.TankId == r.TankId)) throw new DomainException("Tank not found.", 404);
        if (await db.Devices.AnyAsync(x => x.DeviceId == r.DeviceId || x.TankId == r.TankId)) throw new DomainException("Device ID or tank is already assigned.", 409);
        var key = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        db.Devices.Add(new Device { DeviceId = r.DeviceId, CompanyId = companyId, TankId = r.TankId, KeyHash = Hash(key) });
        await db.SaveChangesAsync(); return new { r.DeviceId, key, message = "Copy this key now; it cannot be retrieved again." };
    }
    public async Task DisableDevice(int companyId, string deviceId)
    {
        var device = await repository.Devices(companyId).SingleOrDefaultAsync(x => x.DeviceId == deviceId) ?? throw new DomainException("Device not found.", 404);
        device.IsActive = false; await db.SaveChangesAsync();
    }
    public static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    private static void Check(IdentityResult result)
    {
        if (!result.Succeeded) throw new DomainException(string.Join(" ", result.Errors.Select(x => x.Description)));
    }
}
