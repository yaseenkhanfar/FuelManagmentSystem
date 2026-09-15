using FuelManagement.DAL.Models;

namespace FuelManagement.DAL.Repository;

public interface IFuelRepository
{
    IQueryable<Tank> Tanks(int companyId);
    IQueryable<FuelUser> Users(int companyId);
    IQueryable<DispensingTransaction> Transactions(int companyId);
    IQueryable<Device> Devices(int companyId);
}
