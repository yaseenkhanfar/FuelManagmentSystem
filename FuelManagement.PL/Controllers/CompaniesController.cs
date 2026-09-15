using FuelManagement.BLL.Services;
using FuelManagement.DAL.Dto;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FuelManagement.PL.Controllers;
[ApiController, Route("api/companies"), Authorize(Policy = "SystemAdmin"), AutoValidateAntiforgeryToken]
public class CompaniesController(IManagementService service) : ControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await service.Companies());
    [HttpPost] public async Task<IActionResult> Create(CompanyRequest r) => Ok(await service.CreateCompany(r));
    [HttpPut("{id:int}")] public async Task<IActionResult> Edit(int id, CompanyEditRequest r) { await service.EditCompany(id, r); return NoContent(); }
}
