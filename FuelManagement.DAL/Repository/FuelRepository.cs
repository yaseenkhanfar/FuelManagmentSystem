using FuelManagement.DAL.Data;
using FuelManagement.DAL.Models;

namespace FuelManagement.DAL.Repository;

public class FuelRepository(ApplicationDbContext db) : IFuelRepository
{
    public IQueryable<Tank> Tanks(int companyId) => db.Tanks.Where(x => x.CompanyId == companyId);
    public IQueryable<FuelUser> Users(int companyId) => db.FuelUsers.Where(x => x.CompanyId == companyId);
    public IQueryable<DispensingTransaction> Transactions(int companyId) => db.Transactions.Where(x => x.CompanyId == companyId);
    public IQueryable<Device> Devices(int companyId) => db.Devices.Where(x => x.CompanyId == companyId);
}
