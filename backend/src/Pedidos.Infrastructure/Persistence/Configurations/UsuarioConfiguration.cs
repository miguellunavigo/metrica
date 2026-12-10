using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pedidos.Domain.Entities;

namespace Pedidos.Infrastructure.Persistence.Configurations;

public sealed class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> b)
    {
        b.ToTable("Usuarios");
        b.HasKey(u => u.Id);
        b.Property(u => u.Email).HasColumnType("varchar(150)").IsRequired();
        b.Property(u => u.Nombre).HasColumnType("varchar(150)").IsRequired();
        b.Property(u => u.PasswordHash).HasColumnType("varchar(100)").IsRequired();
        b.Property(u => u.Rol).HasColumnType("varchar(20)").IsRequired();
        b.HasIndex(u => u.Email).IsUnique();
    }
}
