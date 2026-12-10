using Pedidos.Domain.Common;
using Pedidos.Domain.Enums;
using Pedidos.Domain.Exceptions;

namespace Pedidos.Domain.Entities;

public class Pedido : AuditableEntity
{
    public string NumeroPedido { get; private set; } = default!;
    public string Cliente { get; private set; } = default!;
    public DateTime Fecha { get; private set; }
    public decimal Total { get; private set; }
    public EstadoPedido Estado { get; private set; }

    private Pedido() { }

    public static Pedido Crear(string numeroPedido, string cliente, DateTime fecha, decimal total,
        EstadoPedido estado = EstadoPedido.Registrado)
    {
        var pedido = new Pedido();
        pedido.SetNumero(numeroPedido);
        pedido.Actualizar(cliente, fecha, total, estado);
        return pedido;
    }

    public void Actualizar(string cliente, DateTime fecha, decimal total, EstadoPedido estado)
    {
        if (string.IsNullOrWhiteSpace(cliente))
            throw new DomainException("El cliente es obligatorio.");
        if (total <= 0)
            throw new DomainException("El total del pedido debe ser mayor a 0.");
        if (!Enum.IsDefined(estado))
            throw new DomainException("El estado del pedido no es válido.");

        Cliente = cliente.Trim();
        Fecha = fecha;
        Total = decimal.Round(total, 2);
        Estado = estado;
    }

    public void CambiarNumero(string numeroPedido) => SetNumero(numeroPedido);

    private void SetNumero(string numeroPedido)
    {
        if (string.IsNullOrWhiteSpace(numeroPedido))
            throw new DomainException("El número de pedido es obligatorio.");
        NumeroPedido = numeroPedido.Trim().ToUpperInvariant();
    }
}
