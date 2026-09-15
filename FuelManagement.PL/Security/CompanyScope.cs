using FuelManagement.BLL.Services;
using FuelManagement.DAL.Data;
using FuelManagement.DAL.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FuelManagement.PL.Security;

public class CompanyScope(UserManager<ApplicationUser> users, ApplicationDbContext db)
{
    public async Task<int> Resolve(System.Security.Claims.ClaimsPrincipal principal, int? selected)
    {
        if (principal.IsInRole("SystemAdmin"))
        {
            if (!selected.HasValue || !await db.Companies.AnyAsync(x => x.CompanyId == selected)) throw new DomainException("Select a company.");
            return selected.Value;
        }
        var user = await users.GetUserAsync(principal);
        return user?.CompanyId ?? throw new DomainException("Company access required.", 403);
    }
}
