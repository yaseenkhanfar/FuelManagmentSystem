using FuelManagement.DAL.Data;
using FuelManagement.DAL.Dto;
using FuelManagement.DAL.Models;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace FuelManagement.PL.Controllers;

[ApiController, Route("api/account")]
public class AccountController(SignInManager<ApplicationUser> signIn, UserManager<ApplicationUser> users,
    ApplicationDbContext db, IAntiforgery antiforgery) : ControllerBase
{
    [HttpGet("csrf")]
    public IActionResult Csrf() => Ok(new { token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });

    [HttpPost("login"), ValidateAntiForgeryToken, EnableRateLimiting("login")]
    public async Task<IActionResult> Login(LoginRequest r)
    {
        var user = await users.FindByEmailAsync(r.Email);
        if (user == null || !user.IsActive || (user.CompanyId.HasValue && !await db.Companies.AnyAsync(x => x.CompanyId == user.CompanyId && x.IsActive)))
            return Unauthorized(new { message = "Invalid credentials or inactive account." });

        var result = await signIn.PasswordSignInAsync(user, r.Password, false, true);
        return result.Succeeded ? Ok(new { message = "Signed in." }) : Unauthorized(new { message = "Invalid credentials or inactive account." });
    }
    [HttpGet("me"), Authorize]
    public async Task<IActionResult> Me()
    {
        var user = (await users.GetUserAsync(User))!;
        return Ok(new { user.Name, user.Email, user.CompanyId, roles = await users.GetRolesAsync(user) });
    }
    [HttpPost("logout"), Authorize, ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout() { await signIn.SignOutAsync(); return NoContent(); }
}
