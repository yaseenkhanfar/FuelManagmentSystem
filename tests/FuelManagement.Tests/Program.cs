using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FuelManagement.DAL.Data;
using FuelManagement.DAL.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

var root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../FuelManagement.PL"));
var data = Path.Combine(root,"App_Data"); Directory.CreateDirectory(data);
var name = "FuelTest_" + Guid.NewGuid().ToString("N");
var connection = $"Server=(localdb)\\MSSQLLocalDB;Database={name};AttachDbFilename={Path.Combine(data,name+".mdf")};Integrated Security=true;Encrypt=true;TrustServerCertificate=true";
using var factory = new WebApplicationFactory<ApiAssemblyMarker>().WithWebHostBuilder(b => b.UseEnvironment("Development")
    .UseContentRoot(root).UseSetting("ConnectionStrings:DefaultConnection",connection)
    .UseSetting("Logging:LogLevel:Default", "Warning").UseSetting("Logging:LogLevel:Microsoft.EntityFrameworkCore", "Warning"));
using var admin = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress=new Uri("https://localhost"), AllowAutoRedirect=false });
var password = "Test!" + Guid.NewGuid().ToString("N");
using(var scope=factory.Services.CreateScope()) {
    var db=scope.ServiceProvider.GetRequiredService<ApplicationDbContext>(); await db.Database.MigrateAsync();
    var roles=scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    foreach(var role in new[]{"SystemAdmin","CompanyAdmin"}) await roles.CreateAsync(new IdentityRole(role));
    var users=scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    var user=new ApplicationUser {Name="Test administrator",UserName="admin@test.invalid",Email="admin@test.invalid",EmailConfirmed=true};
    Assert((await users.CreateAsync(user,password)).Succeeded,"seed administrator"); await users.AddToRoleAsync(user,"SystemAdmin");
}
int checks=0;
void Assert(bool condition,string label){if(!condition)throw new Exception("FAIL: "+label);Console.WriteLine("PASS: "+label);}
async Task<JsonElement> Request(HttpClient client,string method,string path,object? body=null,int expected=200){
    var response=await client.SendAsync(new HttpRequestMessage(new HttpMethod(method),path){Content=body==null?null:JsonContent.Create(body)});
    var text=await response.Content.ReadAsStringAsync();
    Assert((int)response.StatusCode==expected,$"{method} {path.Split('?')[0]} -> {expected}"+(response.IsSuccessStatusCode?"":"")); checks++;
    return string.IsNullOrEmpty(text)?default:JsonDocument.Parse(text).RootElement.Clone();
}
async Task Token(HttpClient client){client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");var token=await Request(client,"GET","/api/account/csrf");client.DefaultRequestHeaders.Add("X-CSRF-TOKEN",token.GetProperty("token").GetString());}
async Task Login(HttpClient client,string email){await Token(client);await Request(client,"POST","/api/account/login",new{email,password});await Token(client);await Request(client,"GET","/api/account/me");}
await Request(admin,"GET","/api/companies",expected:401);
await Login(admin,"admin@test.invalid");
var a=await Request(admin,"POST","/api/companies",new{companyName="Company A",email="a@test.invalid",password});
var b=await Request(admin,"POST","/api/companies",new{companyName="Company B",email="b@test.invalid",password});
int companyA=a.GetProperty("companyId").GetInt32(),companyB=b.GetProperty("companyId").GetInt32();
await Request(admin,"POST","/api/companies",new{companyName="Duplicate",email="a@test.invalid",password},409);
using var company=factory.CreateClient(new WebApplicationFactoryClientOptions{BaseAddress=new Uri("https://localhost"),AllowAutoRedirect=false});
await Login(company,"a@test.invalid");
await Request(company,"GET","/api/companies",expected:403);
await Request(company,"POST","/api/account/register",new{},404);
var fuelUser=new{name="Driver",rfid="26:123456",isAdmin=false,isActive=true};
await Request(company,"POST","/api/management/users",fuelUser);
await Request(company,"POST","/api/management/users",fuelUser,409);
var tankRequest=new{name="Tank A",capacity=1000,isEnabled=true,pulsesPerLiter=100,emptyVoltage=0.5,fullVoltage=2.5,maxDurationSeconds=300,flowTimeoutSeconds=10,maxTransactionLiters=50};
var tank=await Request(company,"POST","/api/management/tanks",tankRequest);int tankId=tank.GetProperty("tankId").GetInt32();
var tankB=await Request(admin,"POST",$"/api/management/tanks?companyId={companyB}",tankRequest);
await Request(company,"PUT",$"/api/management/tanks/{tankB.GetProperty("tankId").GetInt32()}?companyId={companyB}",tankRequest,404);
var list=await Request(company,"GET",$"/api/management/tanks?companyId={companyB}");
Assert(list.GetArrayLength()==1 && list[0].GetProperty("tankId").GetInt32()==tankId,"company scope ignores browser CompanyId");
var provision=await Request(company,"POST","/api/management/devices",new{deviceId="test-esp32",tankId});
using var device=factory.CreateClient(new WebApplicationFactoryClientOptions{BaseAddress=new Uri("https://localhost")});
device.DefaultRequestHeaders.Add("X-Device-ID","test-esp32");device.DefaultRequestHeaders.Add("X-Device-Key",provision.GetProperty("key").GetString());
await Request(device,"GET","/api/device/configuration");
await Request(device,"POST","/api/device/status",new{state="WAITING_FOR_RFID",rawAdc=2048,voltage=1.5,currentMa=12,sensorValid=true});
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=Guid.NewGuid(),rfid="26:FFFFFF"},403);
var session=Guid.NewGuid();
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=session,rfid="26:123456"});
await Request(device,"POST","/api/device/dispensing/start",new{transactionId=session});
await Request(device,"POST","/api/device/dispensing/start",new{transactionId=session},409);
await Request(device,"POST","/api/device/dispensing/heartbeat",new{transactionId=session});
var completion=new{transactionId=session,pulseCount=1250,elapsedMilliseconds=60000,stopReason="FlowTimeout"};
var complete=await Request(device,"POST","/api/device/dispensing/transaction",completion);
Assert(complete.GetProperty("quantity").GetDecimal()==12.5m,"1250 calibrated pulses = 12.5 L");
await Request(device,"POST","/api/device/dispensing/transaction",completion);
await Request(device,"POST","/api/device/dispensing/transaction",new{transactionId=session,pulseCount=1251,elapsedMilliseconds=60000,stopReason="FlowTimeout"},409);
await Request(device,"POST","/api/device/status",new{state="WAITING_FOR_RFID",rawAdc=2000,voltage=1.475,currentMa=11.9,sensorValid=true});
list=await Request(company,"GET","/api/management/tanks");
Assert(Math.Abs(list[0].GetProperty("quantity").GetDecimal()-487.5m)<0.001m,"sensor updates absolute tank quantity without double subtraction");
var history=await Request(company,"GET","/api/management/transactions");Assert(history.GetProperty("total").GetInt32()==1,"retry creates only one transaction");
history=await Request(admin,"GET",$"/api/management/transactions?companyId={companyB}");Assert(history.GetProperty("total").GetInt32()==0,"Company B cannot see A transactions");
await Request(device,"POST","/api/device/status",new{state="ERROR",rawAdc=0,voltage=0,currentMa=0,sensorValid=false});
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=Guid.NewGuid(),rfid="26:123456"},403);
await Request(device,"POST","/api/device/status",new{state="WAITING_FOR_RFID",rawAdc=2048,voltage=1.5,currentMa=12,sensorValid=true});
var expiredSession=Guid.NewGuid();
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=expiredSession,rfid="26:123456"});
await Request(device,"POST","/api/device/dispensing/start",new{transactionId=expiredSession});
using(var scope=factory.Services.CreateScope()) {
    var db=scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var expired=await db.Transactions.SingleAsync(x=>x.TransactionId==expiredSession);
    expired.LeaseExpiresAt=DateTime.UtcNow.AddSeconds(-1);await db.SaveChangesAsync();
}
await Request(device,"POST","/api/device/dispensing/heartbeat",new{transactionId=expiredSession},403);
await Request(device,"POST","/api/device/dispensing/transaction",new{transactionId=expiredSession,pulseCount=0,elapsedMilliseconds=1000,stopReason="LeaseLost"});
var disabledSession=Guid.NewGuid();
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=disabledSession,rfid="26:123456"});
await Request(device,"POST","/api/device/dispensing/start",new{transactionId=disabledSession});
await Request(company,"PUT",$"/api/management/tanks/{tankId}",new{name="Tank A",capacity=1000,isEnabled=false,pulsesPerLiter=100,emptyVoltage=0.5,fullVoltage=2.5,maxDurationSeconds=300,flowTimeoutSeconds=10,maxTransactionLiters=50});
await Request(device,"POST","/api/device/dispensing/heartbeat",new{transactionId=disabledSession},403);
await Request(device,"POST","/api/device/dispensing/transaction",new{transactionId=disabledSession,pulseCount=0,elapsedMilliseconds=1000,stopReason="SystemDisabled"});
await Request(company,"PUT",$"/api/management/tanks/{tankId}",tankRequest);
var restartSession=Guid.NewGuid();
await Request(device,"POST","/api/device/authenticate-rfid",new{transactionId=restartSession,rfid="26:123456"});
await Request(device,"POST","/api/device/dispensing/start",new{transactionId=restartSession});
var recovery=await Request(device,"POST","/api/device/dispensing/transaction",new{transactionId=restartSession,pulseCount=1,elapsedMilliseconds=1000,stopReason="Restart"});
Assert(recovery.GetProperty("status").GetString()=="ReviewRequired","restart requires reconciliation");
list=await Request(company,"GET","/api/management/tanks");Assert(!list[0].GetProperty("isEnabled").GetBoolean(),"restart disables tank");
using var badDevice=factory.CreateClient(new WebApplicationFactoryClientOptions{BaseAddress=new Uri("https://localhost")});
badDevice.DefaultRequestHeaders.Add("X-Device-ID","test-esp32");badDevice.DefaultRequestHeaders.Add("X-Device-Key",new string('0',64));
await Request(badDevice,"GET","/api/device/configuration",expected:401);
company.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");await Request(company,"POST","/api/management/users",new{name="X",rfid="26:112233",isAdmin=false,isActive=true},400);await Token(company);
await Request(admin,"PUT",$"/api/companies/{companyA}",new{companyName="Company A",isActive=false},204);
await Request(company,"GET","/api/management/tanks",expected:401);
Console.WriteLine($"Completed {checks} HTTP checks. Isolated test database retained: {name}");
