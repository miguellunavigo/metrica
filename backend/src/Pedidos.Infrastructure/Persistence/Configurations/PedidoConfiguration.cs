using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pedidos.Domain.Entities;

namespace Pedidos.Infrastructure.Persistence.Configurations;

public sealed class PedidoConfiguration : IEntityTypeConfiguration<Pedido>
{
    public void Configure(EntityTypeBuilder<Pedido> b)
    {
        b.ToTable("Pedidos", t => t.HasCheckConstraint("CK_Pedidos_Total", "[Total] > 0"));
        b.HasKey(p => p.Id);
        b.Property(p => p.Id).UseIdentityColumn();
        b.Property(p => p.NumeroPedido).HasColumnType("varchar(50)").IsRequired();
        b.Property(p => p.Cliente).HasColumnType("varchar(150)").IsRequired();
        b.Property(p => p.Fecha).HasColumnType("datetime").IsRequired();
        b.Property(p => p.Total).HasColumnType("decimal(10,2)").IsRequired();
        b.Property(p => p.Estado).HasConversion<string>().HasColumnType("varchar(50)").IsRequired();
        var utc = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
            v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
        b.Property(p => p.CreatedAt).HasConversion(utc);
        b.Property(p => p.UpdatedAt).HasConversion(utc);
        b.Property(p => p.DeletedAt).HasConversion(utc);
        b.Property(p => p.CreatedBy).HasMaxLength(150);
        b.Property(p => p.UpdatedBy).HasMaxLength(150);
        b.Property(p => p.DeletedBy).HasMaxLength(150);

        b.HasIndex(p => p.NumeroPedido).IsUnique().HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_Pedidos_NumeroPedido");
        b.HasIndex(p => new { p.IsDeleted, p.Fecha });

        b.HasQueryFilter(p => !p.IsDeleted);
    }
}
