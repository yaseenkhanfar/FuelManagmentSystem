using System.Security.Claims;
using FuelManagement.BLL.Services;
using FuelManagement.DAL.Dto;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FuelManagement.PL.Controllers;
[ApiController, Route("api/device"), Authorize(AuthenticationSchemes = "Device")]
public class DeviceController(IDeviceService service) : ControllerBase
{
    private string DeviceId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    [HttpGet("configuration")] public async Task<IActionResult> Configuration() => Ok(await service.Configuration(DeviceId));
    [HttpPost("authenticate-rfid")] public async Task<IActionResult> AuthorizeRfid(RfidRequest r) => Ok(await service.Authorize(DeviceId, r));
    [HttpPost("dispensing/start")] public async Task<IActionResult> Start(SessionRequest r) => Ok(await service.Start(DeviceId, r));
    [HttpPost("dispensing/heartbeat")] public async Task<IActionResult> Heartbeat(SessionRequest r) => Ok(await service.Heartbeat(DeviceId, r));
    [HttpPost("dispensing/transaction")] public async Task<IActionResult> Complete(CompletionRequest r) => Ok(await service.Complete(DeviceId, r));
    [HttpPost("status")] public async Task<IActionResult> Status(StatusRequest r) => Ok(await service.Status(DeviceId, r));
}
