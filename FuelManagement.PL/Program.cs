using System.Threading.RateLimiting;
using FuelManagement.BLL.Services;
using FuelManagement.DAL.Data;
using FuelManagement.DAL.Models;
using FuelManagement.PL.Extensions;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllersWithViews();
builder.Services.AddApplicationServices(builder.Configuration, builder.Environment);
builder.Services.AddRateLimiter(options => options.AddFixedWindowLimiter("login", x => {
    x.PermitLimit = 20; x.Window = TimeSpan.FromMinutes(1); x.QueueLimit = 0;
}));
var app = builder.Build();
app.Use(async (context, next) => {
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    try { await next(); }
    catch (DomainException ex) { context.Response.StatusCode = ex.StatusCode; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
    catch (DbUpdateException ex) {
        app.Logger.LogWarning(ex, "Database update conflict"); context.Response.StatusCode = 409;
        await context.Response.WriteAsJsonAsync(new { message = "This record changed or conflicts with existing data. Refresh and retry." });
    }
    catch (Exception ex) {
        app.Logger.LogError(ex, "Request failed: {TraceId}", context.TraceIdentifier); context.Response.StatusCode = 500;
        await context.Response.WriteAsJsonAsync(new { message = "The request could not be completed.", traceId = context.TraceIdentifier });
    }
});
if (!app.Environment.IsDevelopment()) app.UseHsts();
app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        // Revalidate the app shell and assets so UI updates appear after a reload.
        context.Context.Response.Headers.CacheControl = "no-cache";
    }
});
app.UseRouting(); app.UseRateLimiter(); app.UseAuthentication(); app.UseAuthorization();
app.MapControllers();
if (args.Contains("--initialize"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await db.Database.MigrateAsync();
    var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    foreach (var role in new[] { "SystemAdmin", "CompanyAdmin" })
        if (!await roles.RoleExistsAsync(role)) {
            var result = await roles.CreateAsync(new IdentityRole(role));
            if (!result.Succeeded) throw new InvalidOperationException("Role initialization failed.");
        }
    var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    var email = builder.Configuration["Seed:Email"] ?? throw new InvalidOperationException("Set Seed__Email.");
    if (await users.FindByEmailAsync(email) == null)
    {
        var password = builder.Configuration["Seed:Password"] ?? throw new InvalidOperationException("Set Seed__Password.");
        var user = new ApplicationUser { Name = "System administrator", UserName = email, Email = email, EmailConfirmed = true };
        var result = await users.CreateAsync(user, password);
        if (!result.Succeeded) throw new InvalidOperationException(string.Join("; ", result.Errors.Select(x => x.Description)));
        result = await users.AddToRoleAsync(user, "SystemAdmin");
        if (!result.Succeeded) throw new InvalidOperationException("Administrator role initialization failed.");
    }
    return;
}
app.Run();
public partial class Program { }
public class ApiAssemblyMarker { }
