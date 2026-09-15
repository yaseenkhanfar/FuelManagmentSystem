using FuelManagement.DAL.Dto;

namespace FuelManagement.BLL.Services;

public interface IManagementService
{
    Task<object> Companies();
    Task<object> CreateCompany(CompanyRequest request);
    Task EditCompany(int id, CompanyEditRequest request);
    Task<object> Dashboard(int companyId);
    Task<object> Users(int companyId);
    Task<object> SaveUser(int companyId, int? id, UserRequest request);
    Task<object> Tanks(int companyId);
    Task<object> SaveTank(int companyId, int? id, TankRequest request);
    Task<object> Transactions(int companyId, string? search, int? tankId, DateTime? from, DateTime? to, string? sort, int page);
    Task<object> ProvisionDevice(int companyId, DeviceRequest request);
    Task<object> Devices(int companyId);
    Task DisableDevice(int companyId, string deviceId);
}
