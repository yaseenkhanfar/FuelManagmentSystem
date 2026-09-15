using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using FuelManagement.BLL.Services;
using FuelManagement.DAL.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace FuelManagement.PL.Security;

public class DeviceAuthenticationHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger,
    UrlEncoder encoder, ApplicationDbContext db) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var id = Request.Headers["X-Device-ID"].ToString(); var key = Request.Headers["X-Device-Key"].ToString();
        if (id.Length is 0 or > 64 || key.Length != 64) return AuthenticateResult.Fail("Invalid device credentials.");
        var device = await db.Devices.AsNoTracking().SingleOrDefaultAsync(x => x.DeviceId == id);
        if (device == null || !device.IsActive || !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(device.KeyHash), Encoding.ASCII.GetBytes(ManagementService.Hash(key))))
            return AuthenticateResult.Fail("Invalid device credentials.");
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, id)], Scheme.Name);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name));
    }
}
