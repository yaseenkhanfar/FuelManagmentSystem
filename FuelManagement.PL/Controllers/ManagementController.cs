using FuelManagement.BLL.Services;
using FuelManagement.DAL.Dto;
using FuelManagement.PL.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FuelManagement.PL.Controllers;
[ApiController, Route("api/management"), Authorize(Policy = "CompanyAdmin"), AutoValidateAntiforgeryToken]
public class ManagementController(IManagementService service, CompanyScope scope) : ControllerBase
{
    private Task<int> Company(int? companyId) => scope.Resolve(User, companyId);
    [HttpGet("dashboard")] public async Task<IActionResult> Dashboard(int? companyId) => Ok(await service.Dashboard(await Company(companyId)));
    [HttpGet("users")] public async Task<IActionResult> Users(int? companyId) => Ok(await service.Users(await Company(companyId)));
    [HttpPost("users")] public async Task<IActionResult> CreateUser(UserRequest r, int? companyId) => Ok(await service.SaveUser(await Company(companyId), null, r));
    [HttpPut("users/{id:int}")] public async Task<IActionResult> EditUser(int id, UserRequest r, int? companyId) => Ok(await service.SaveUser(await Company(companyId), id, r));
    [HttpGet("tanks")] public async Task<IActionResult> Tanks(int? companyId) => Ok(await service.Tanks(await Company(companyId)));
    [HttpPost("tanks")] public async Task<IActionResult> CreateTank(TankRequest r, int? companyId) => Ok(await service.SaveTank(await Company(companyId), null, r));
    [HttpPut("tanks/{id:int}")] public async Task<IActionResult> EditTank(int id, TankRequest r, int? companyId) => Ok(await service.SaveTank(await Company(companyId), id, r));
    [HttpGet("transactions")] public async Task<IActionResult> Transactions(int? companyId, string? search, int? tankId, DateTime? from, DateTime? to, string? sort, int page = 1)
        => Ok(await service.Transactions(await Company(companyId), search, tankId, from, to, sort, page));
    [HttpGet("devices")] public async Task<IActionResult> Devices(int? companyId) => Ok(await service.Devices(await Company(companyId)));
    [HttpPost("devices")] public async Task<IActionResult> Provision(DeviceRequest r, int? companyId) => Ok(await service.ProvisionDevice(await Company(companyId), r));
    [HttpDelete("devices/{id}")] public async Task<IActionResult> Disable(string id, int? companyId) { await service.DisableDevice(await Company(companyId), id); return NoContent(); }
}
