using System.ComponentModel.DataAnnotations;

namespace FuelManagement.DAL.Dto;

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record CompanyRequest([Required, StringLength(120)] string CompanyName,
    [Required, EmailAddress] string Email, [Required, MinLength(12)] string Password);
public record CompanyEditRequest([Required, StringLength(120)] string CompanyName, bool IsActive);
public record UserRequest([Required, StringLength(120)] string Name, [Required, RegularExpression("^[0-9]{1,2}:[0-9A-Fa-f]{1,16}$")] string Rfid,
    bool IsAdmin, bool IsActive, [EmailAddress] string? Email, [MinLength(12)] string? Password);
public record TankRequest([Required, StringLength(120)] string Name, [Range(1, 10000000)] decimal Capacity,
    bool IsEnabled, [Range(0, 10000000)] decimal PulsesPerLiter,
    [Range(0, 3.3)] double EmptyVoltage, [Range(0, 3.3)] double FullVoltage,
    [Range(10, 3600)] int MaxDurationSeconds, [Range(2, 60)] int FlowTimeoutSeconds,
    [Range(0.1, 100000)] decimal MaxTransactionLiters);
public record DeviceRequest([Required, RegularExpression("^[a-zA-Z0-9_-]{1,64}$")] string DeviceId, int TankId);
public record RfidRequest(Guid TransactionId, [Required, StringLength(64)] string Rfid);
public record SessionRequest(Guid TransactionId);
public record CompletionRequest(Guid TransactionId, [Range(0, long.MaxValue)] long PulseCount,
    [Range(0, 86400000)] long ElapsedMilliseconds, [Required, StringLength(100)] string StopReason);
public record StatusRequest([Required, StringLength(32)] string State, [Range(0, 4095)] int RawAdc,
    [Range(0, 3.3)] double Voltage, [Range(0, 30)] double? CurrentMa, bool SensorValid);
public record Result<T>(bool Success, string Message, T? Data);
