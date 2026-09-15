using FuelManagement.DAL.Dto;
namespace FuelManagement.BLL.Services;
public interface IDeviceService
{
    Task<object> Configuration(string deviceId);
    Task<object> Authorize(string deviceId, RfidRequest request);
    Task<object> Start(string deviceId, SessionRequest request);
    Task<object> Heartbeat(string deviceId, SessionRequest request);
    Task<object> Complete(string deviceId, CompletionRequest request);
    Task<object> Status(string deviceId, StatusRequest request);
}
