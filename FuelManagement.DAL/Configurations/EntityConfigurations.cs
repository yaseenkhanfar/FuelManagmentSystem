using FuelManagement.DAL.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FuelManagement.DAL.Configurations;

public class CompanyConfiguration : IEntityTypeConfiguration<Company>
{
    public void Configure(EntityTypeBuilder<Company> b)
    {
        b.Property(x => x.CompanyName).HasMaxLength(120);
        b.Property(x => x.Email).HasMaxLength(256);
        b.HasIndex(x => x.Email).IsUnique();
    }
}
public class AccountConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> b)
    {
        b.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
        b.Property(x => x.Name).HasMaxLength(120);
    }
}
public class FuelUserConfiguration : IEntityTypeConfiguration<FuelUser>
{
    public void Configure(EntityTypeBuilder<FuelUser> b)
    {
        b.HasKey(x => x.UserId);
        b.HasAlternateKey(x => new { x.CompanyId, x.UserId });
        b.Property(x => x.Name).HasMaxLength(120);
        b.Property(x => x.Rfid).HasMaxLength(64);
        b.HasIndex(x => new { x.CompanyId, x.Rfid }).IsUnique();
        b.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Account).WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
    }
}
public class TankConfiguration : IEntityTypeConfiguration<Tank>
{
    public void Configure(EntityTypeBuilder<Tank> b)
    {
        b.HasAlternateKey(x => new { x.CompanyId, x.TankId });
        b.Property(x => x.Name).HasMaxLength(120);
        b.Property(x => x.Capacity).HasPrecision(18, 3);
        b.Property(x => x.Quantity).HasPrecision(18, 3);
        b.Property(x => x.LevelPercentage).HasPrecision(8, 3);
        b.Property(x => x.PulsesPerLiter).HasPrecision(18, 6);
        b.Property(x => x.MaxTransactionLiters).HasPrecision(18, 3);
        b.Property(x => x.Version).IsRowVersion();
        b.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
        b.ToTable(t => t.HasCheckConstraint("CK_Tank_Capacity", "[Capacity] > 0 AND [Quantity] >= 0 AND [Quantity] <= [Capacity]"));
    }
}
public class DeviceConfiguration : IEntityTypeConfiguration<Device>
{
    public void Configure(EntityTypeBuilder<Device> b)
    {
        b.Property(x => x.DeviceId).HasMaxLength(64);
        b.Property(x => x.KeyHash).HasMaxLength(64);
        b.Property(x => x.State).HasMaxLength(32);
        b.HasAlternateKey(x => new { x.CompanyId, x.TankId, x.DeviceId });
        b.HasIndex(x => x.TankId).IsUnique();
        b.HasOne(x => x.Tank).WithMany().HasForeignKey(x => new { x.CompanyId, x.TankId }).HasPrincipalKey(x => new { x.CompanyId, x.TankId }).OnDelete(DeleteBehavior.Restrict);
    }
}
public class TransactionConfiguration : IEntityTypeConfiguration<DispensingTransaction>
{
    public void Configure(EntityTypeBuilder<DispensingTransaction> b)
    {
        b.HasKey(x => x.TransactionId);
        b.Property(x => x.Rfid).HasMaxLength(64);
        b.Property(x => x.Status).HasMaxLength(24);
        b.Property(x => x.StopReason).HasMaxLength(100);
        b.Property(x => x.Quantity).HasPrecision(18, 3);
        b.Property(x => x.LimitLiters).HasPrecision(18, 3);
        b.Property(x => x.PulsesPerLiter).HasPrecision(18, 6);
        b.Property(x => x.FlowRate).HasPrecision(18, 3);
        b.Property(x => x.Version).IsRowVersion();
        b.HasIndex(x => new { x.CompanyId, x.CreatedAt });
        b.HasIndex(x => x.TankId).IsUnique().HasFilter("[Status] IN ('Authorized', 'Dispensing')");
        b.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => new { x.CompanyId, x.UserId }).HasPrincipalKey(x => new { x.CompanyId, x.UserId }).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Tank).WithMany().HasForeignKey(x => new { x.CompanyId, x.TankId }).HasPrincipalKey(x => new { x.CompanyId, x.TankId }).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Device).WithMany().HasForeignKey(x => new { x.CompanyId, x.TankId, x.DeviceId }).HasPrincipalKey(x => new { x.CompanyId, x.TankId, x.DeviceId }).OnDelete(DeleteBehavior.Restrict);
        b.ToTable(t => t.HasCheckConstraint("CK_Transaction_Quantity", "[Quantity] >= 0 AND [PulseCount] >= 0"));
    }
}
