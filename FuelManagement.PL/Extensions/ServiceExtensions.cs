using FuelManagement.BLL.Services;
using FuelManagement.DAL.Data;
using FuelManagement.DAL.Models;
using FuelManagement.DAL.Repository;
using FuelManagement.PL.Security;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FuelManagement.PL.Extensions;

public static class ServiceExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services, IConfiguration config, IWebHostEnvironment env)
    {
        var connection = config.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connection))
        {
            if (!env.IsDevelopment() || !config.GetValue<bool>("Database:UseLocalDb")) throw new InvalidOperationException("Configure ConnectionStrings:DefaultConnection.");
            var directory = Path.Combine(env.ContentRootPath, "App_Data"); Directory.CreateDirectory(directory);
            connection = $"Server=(localdb)\\MSSQLLocalDB;Database=FuelManagement;AttachDbFilename={Path.Combine(directory, "FuelManagement.mdf")};Integrated Security=true;Encrypt=true;TrustServerCertificate=true";
        }
        services.AddDbContext<ApplicationDbContext>(options => options.UseSqlServer(connection));
        services.AddIdentity<ApplicationUser, IdentityRole>(options => {
            options.User.RequireUniqueEmail = true; options.Password.RequiredLength = 12;
            options.Lockout.MaxFailedAccessAttempts = 5; options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        }).AddEntityFrameworkStores<ApplicationDbContext>().AddDefaultTokenProviders();
        services.ConfigureApplicationCookie(options => {
            options.Cookie.HttpOnly = true; options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict; options.ExpireTimeSpan = TimeSpan.FromHours(1);
            options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = 401; return Task.CompletedTask; };
            options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = 403; return Task.CompletedTask; };
            options.Events.OnValidatePrincipal = async context => {
                var manager = context.HttpContext.RequestServices.GetRequiredService<UserManager<ApplicationUser>>();
                var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
                var user = await manager.GetUserAsync(context.Principal!);
                if (user == null || !user.IsActive || context.Principal!.FindFirst("AspNet.Identity.SecurityStamp")?.Value != user.SecurityStamp
                    || (user.CompanyId.HasValue && !await db.Companies.AnyAsync(x => x.CompanyId == user.CompanyId && x.IsActive))) context.RejectPrincipal();
            };
        });
        services.AddAuthentication().AddScheme<AuthenticationSchemeOptions, DeviceAuthenticationHandler>("Device", _ => { });
        services.AddAuthorization(options => {
            options.AddPolicy("SystemAdmin", p => p.RequireRole("SystemAdmin"));
            options.AddPolicy("CompanyAdmin", p => p.RequireRole("CompanyAdmin", "SystemAdmin"));
        });
        services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");
        services.AddScoped<IFuelRepository, FuelRepository>();
        services.AddScoped<IManagementService, ManagementService>();
        services.AddScoped<IDeviceService, DeviceService>();
        services.AddScoped<CompanyScope>();
        return services;
    }
}
