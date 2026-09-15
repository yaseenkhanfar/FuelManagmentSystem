using FuelManagement.DAL.Data;
using FuelManagement.DAL.Dto;
using FuelManagement.DAL.Models;
using Microsoft.EntityFrameworkCore;

namespace FuelManagement.BLL.Services;

public class DeviceService(ApplicationDbContext db) : IDeviceService
{
    private const int LeaseSeconds = 8;
    private async Task<Device> Device(string id) => await db.Devices.Include(x => x.Tank).ThenInclude(x => x.Company)
        .SingleAsync(x => x.DeviceId == id);

    private static bool Ready(Device d) => d.IsActive && d.Tank.Company.IsActive && d.Tank.IsEnabled
        && d.Tank.SensorValid && d.Tank.LastReadingAt > DateTime.UtcNow.AddSeconds(-20)
        && d.Tank.PulsesPerLiter > 0 && d.Tank.FullVoltage > d.Tank.EmptyVoltage && d.Tank.Quantity > 0;

    public async Task<object> Configuration(string deviceId)
    {
        var d = await Device(deviceId);
        return new { d.DeviceId, d.TankId, enabled = d.IsActive && d.Tank.Company.IsActive && d.Tank.IsEnabled,
            d.Tank.Capacity, d.Tank.PulsesPerLiter, d.Tank.EmptyVoltage, d.Tank.FullVoltage,
            d.Tank.MaxDurationSeconds, d.Tank.FlowTimeoutSeconds, d.Tank.MaxTransactionLiters, leaseSeconds = LeaseSeconds };
    }

    public async Task<object> Authorize(string deviceId, RfidRequest r)
    {
        if (r.TransactionId == Guid.Empty) throw new DomainException("Transaction ID is required.");
        var d = await Device(deviceId);
        var rfid = r.Rfid.ToUpperInvariant();
        var existing = await db.Transactions.SingleOrDefaultAsync(x => x.TransactionId == r.TransactionId);
        if (existing != null)
        {
            if (existing.DeviceId != deviceId || existing.Rfid != rfid || existing.Status != "Authorized" || existing.AuthorizationExpiresAt <= DateTime.UtcNow || !Ready(d))
                throw new DomainException("Authorization cannot be reused.", 409);
            return new { existing.TransactionId, authorized = true };
        }
        var user = await db.FuelUsers.SingleOrDefaultAsync(x => x.CompanyId == d.CompanyId && x.Rfid == rfid && x.IsActive);
        if (user == null || !Ready(d))
        {
            db.SecurityEvents.Add(new SecurityEvent { CompanyId = d.CompanyId, DeviceId = deviceId, Reason = user == null ? "Unknown or disabled RFID" : "Tank unavailable" });
            await db.SaveChangesAsync();
            throw new DomainException("Dispensing is not authorized.", 403);
        }
        // Expired, never-started authorizations are safe to close. Started sessions
        // remain locked until their durable final pulse count is received.
        var expired = await db.Transactions.Where(x => x.TankId == d.TankId && x.Status == "Authorized" && x.AuthorizationExpiresAt < DateTime.UtcNow).ToListAsync();
        foreach (var item in expired) item.Status = "Expired";
        await db.SaveChangesAsync();
        if (await db.Transactions.AnyAsync(x => x.TankId == d.TankId && (x.Status == "Authorized" || x.Status == "Dispensing")))
            throw new DomainException("Tank has an unsettled transaction.", 409);
        var transaction = new DispensingTransaction { TransactionId = r.TransactionId, CompanyId = d.CompanyId, TankId = d.TankId,
            DeviceId = deviceId, UserId = user.UserId, Rfid = rfid, PulsesPerLiter = d.Tank.PulsesPerLiter,
            AuthorizationExpiresAt = DateTime.UtcNow.AddSeconds(15), LimitLiters = Math.Min(d.Tank.Quantity, d.Tank.MaxTransactionLiters),
            MaxDurationSeconds = d.Tank.MaxDurationSeconds, FlowTimeoutSeconds = d.Tank.FlowTimeoutSeconds };
        db.Transactions.Add(transaction); await db.SaveChangesAsync();
        return new { transaction.TransactionId, authorized = true };
    }

    private async Task<DispensingTransaction> Session(string deviceId, Guid id) =>
        await db.Transactions.Include(x => x.User).SingleOrDefaultAsync(x => x.TransactionId == id && x.DeviceId == deviceId)
        ?? throw new DomainException("Session not found.", 404);

    public async Task<object> Start(string deviceId, SessionRequest r)
    {
        var d = await Device(deviceId); var s = await Session(deviceId, r.TransactionId);
        if (!Ready(d) || !s.User.IsActive) throw new DomainException("Dispensing is disabled.", 403);
        // A lost start response is deliberately not replayable: firmware closes
        // and settles the transaction instead of opening against an old lease.
        if (s.Status != "Authorized" || s.AuthorizationExpiresAt <= DateTime.UtcNow) throw new DomainException("Authorization expired or already used.", 409);
        s.StartTime = DateTime.UtcNow; s.Status = "Dispensing"; s.LeaseExpiresAt = DateTime.UtcNow.AddSeconds(LeaseSeconds);
        await db.SaveChangesAsync();
        return new { s.TransactionId, s.PulsesPerLiter, s.LimitLiters, s.MaxDurationSeconds, s.FlowTimeoutSeconds, leaseSeconds = LeaseSeconds };
    }

    public async Task<object> Heartbeat(string deviceId, SessionRequest r)
    {
        var d = await Device(deviceId); var s = await Session(deviceId, r.TransactionId);
        if (!Ready(d) || !s.User.IsActive || s.Status != "Dispensing" || s.LeaseExpiresAt <= DateTime.UtcNow || s.StartTime?.AddSeconds(s.MaxDurationSeconds) <= DateTime.UtcNow)
            throw new DomainException("Stop dispensing.", 403);
        s.LeaseExpiresAt = DateTime.UtcNow.AddSeconds(LeaseSeconds); d.LastSeenAt = DateTime.UtcNow;
        await db.SaveChangesAsync(); return new { allowed = true, leaseSeconds = LeaseSeconds };
    }

    public async Task<object> Complete(string deviceId, CompletionRequest r)
    {
        var s = await Session(deviceId, r.TransactionId);
        if (s.Status == "Completed" || s.Status == "Interrupted" || s.Status == "ReviewRequired")
        {
            if (s.PulseCount != r.PulseCount || s.StopReason != r.StopReason) throw new DomainException("Conflicting transaction retry.", 409);
            return new { s.TransactionId, s.Quantity, s.Status };
        }
        if (s.Status != "Dispensing" && s.Status != "Authorized") throw new DomainException("Session cannot be completed.", 409);
        if (s.Status == "Authorized" && r.PulseCount != 0) throw new DomainException("Session never started.");
        var quantity = Math.Round(r.PulseCount / s.PulsesPerLiter, 3);
        s.PulseCount = r.PulseCount; s.Quantity = quantity; s.EndTime = (s.StartTime ?? s.CreatedAt).AddMilliseconds(r.ElapsedMilliseconds);
        s.FlowRate = r.ElapsedMilliseconds > 0 ? Math.Round(quantity * 60000 / r.ElapsedMilliseconds, 3) : 0;
        s.StopReason = r.StopReason;
        s.Status = r.StopReason == "Restart" || quantity > s.LimitLiters || r.ElapsedMilliseconds > s.MaxDurationSeconds * 1000L
            ? "ReviewRequired" : r.StopReason == "FlowTimeout" || r.StopReason == "UserStop" ? "Completed" : "Interrupted";
        if (s.Status == "ReviewRequired")
        {
            var device = await Device(deviceId);
            device.Tank.IsEnabled = false;
        }
        // Quantity is a current absolute sensor estimate. Do not also subtract
        // flow here; a level sample may already include the dispensed fuel.
        await db.SaveChangesAsync(); return new { s.TransactionId, s.Quantity, s.Status };
    }

    public async Task<object> Status(string deviceId, StatusRequest r)
    {
        var d = await Device(deviceId); var t = d.Tank;
        d.State = r.State; d.LastSeenAt = DateTime.UtcNow;
        t.RawAdc = r.RawAdc; t.Voltage = r.Voltage; t.CurrentMa = r.CurrentMa; t.LastReadingAt = DateTime.UtcNow;
        t.SensorValid = r.SensorValid && double.IsFinite(r.Voltage) && t.FullVoltage > t.EmptyVoltage
            && r.Voltage >= t.EmptyVoltage - 0.05 && r.Voltage <= t.FullVoltage + 0.05;
        if (t.SensorValid)
        {
            t.LevelPercentage = (decimal)Math.Clamp((r.Voltage - t.EmptyVoltage) / (t.FullVoltage - t.EmptyVoltage) * 100, 0, 100);
            t.Quantity = Math.Round(t.Capacity * t.LevelPercentage / 100, 3);
        }
        await db.SaveChangesAsync(); return new { enabled = Ready(d), t.SensorValid, t.Quantity, t.LevelPercentage };
    }
}
