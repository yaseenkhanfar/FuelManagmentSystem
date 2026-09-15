using Microsoft.AspNetCore.Identity;

namespace FuelManagement.DAL.Models;

public class Company
{
    public int CompanyId { get; set; }
    public string CompanyName { get; set; } = "";
    public string Email { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ApplicationUser : IdentityUser
{
    public string Name { get; set; } = "";
    public int? CompanyId { get; set; }
    public Company? Company { get; set; }
    public bool IsActive { get; set; } = true;
}

public class FuelUser
{
    public int UserId { get; set; }
    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;
    public string Name { get; set; } = "";
    public string Rfid { get; set; } = "";
    public bool IsAdmin { get; set; }
    public string? AccountId { get; set; }
    public ApplicationUser? Account { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Tank
{
    public int TankId { get; set; }
    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;
    public string Name { get; set; } = "";
    public decimal Capacity { get; set; }
    public decimal Quantity { get; set; }
    public decimal LevelPercentage { get; set; }
    public bool IsEnabled { get; set; }
    public DateTime? LastReadingAt { get; set; }
    public int? RawAdc { get; set; }
    public double? Voltage { get; set; }
    public double? CurrentMa { get; set; }
    public bool SensorValid { get; set; }
    public decimal PulsesPerLiter { get; set; }
    public double EmptyVoltage { get; set; }
    public double FullVoltage { get; set; }
    public int MaxDurationSeconds { get; set; } = 300;
    public int FlowTimeoutSeconds { get; set; } = 10;
    public decimal MaxTransactionLiters { get; set; } = 50;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public byte[] Version { get; set; } = [];
}

public class Device
{
    public string DeviceId { get; set; } = "";
    public int CompanyId { get; set; }
    public int TankId { get; set; }
    public Tank Tank { get; set; } = null!;
    public string KeyHash { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime? LastSeenAt { get; set; }
    public string State { get; set; } = "OFFLINE";
}

public class DispensingTransaction
{
    public Guid TransactionId { get; set; }
    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;
    public int UserId { get; set; }
    public FuelUser User { get; set; } = null!;
    public int TankId { get; set; }
    public Tank Tank { get; set; } = null!;
    public string DeviceId { get; set; } = "";
    public Device Device { get; set; } = null!;
    public string Rfid { get; set; } = "";
    public decimal PulsesPerLiter { get; set; }
    public decimal Quantity { get; set; }
    public long PulseCount { get; set; }
    public decimal FlowRate { get; set; }
    public string Status { get; set; } = "Authorized";
    public string? StopReason { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime AuthorizationExpiresAt { get; set; }
    public DateTime? StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public DateTime? LeaseExpiresAt { get; set; }
    public decimal LimitLiters { get; set; }
    public int MaxDurationSeconds { get; set; }
    public int FlowTimeoutSeconds { get; set; }
    public byte[] Version { get; set; } = [];
}

public class SecurityEvent
{
    public long Id { get; set; }
    public int CompanyId { get; set; }
    public string DeviceId { get; set; } = "";
    public string Reason { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
