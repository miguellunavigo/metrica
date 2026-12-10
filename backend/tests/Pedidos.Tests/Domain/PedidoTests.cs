using FluentAssertions;
using Pedidos.Domain.Entities;
using Pedidos.Domain.Enums;
using Pedidos.Domain.Exceptions;

namespace Pedidos.Tests.Domain;

public class PedidoTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(-10.5)]
    public void Crear_con_total_no_positivo_lanza_DomainException(decimal total)
    {
        var act = () => Pedido.Crear("PED-1", "Juan", DateTime.Today, total);
        act.Should().Throw<DomainException>().WithMessage("*mayor a 0*");
    }

    [Fact]
    public void Crear_normaliza_numero_y_redondea_total()
    {
        var p = Pedido.Crear("  ped-001 ", " Juan Perez ", DateTime.Today, 10.555m);
        p.NumeroPedido.Should().Be("PED-001");
        p.Cliente.Should().Be("Juan Perez");
        p.Total.Should().Be(10.56m);
        p.Estado.Should().Be(EstadoPedido.Registrado);
    }

    [Fact]
    public void MarkAsDeleted_marca_eliminacion_logica()
    {
        var p = Pedido.Crear("PED-1", "Juan", DateTime.Today, 1);
        p.MarkAsDeleted("admin@email.com", DateTime.UtcNow);
        p.IsDeleted.Should().BeTrue();
        p.DeletedBy.Should().Be("admin@email.com");
    }
}
