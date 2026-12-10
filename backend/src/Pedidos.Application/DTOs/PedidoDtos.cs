using Pedidos.Domain.Enums;

namespace Pedidos.Application.DTOs;

public sealed record PedidoDto(
    int Id,
    string NumeroPedido,
    string Cliente,
    DateTime Fecha,
    decimal Total,
    EstadoPedido Estado,
    DateTime CreatedAt,
    string? CreatedBy,
    DateTime? UpdatedAt,
    string? UpdatedBy);

public sealed record CreatePedidoRequest(
    string NumeroPedido,
    string Cliente,
    DateTime Fecha,
    decimal Total,
    EstadoPedido Estado = EstadoPedido.Registrado);

public sealed record UpdatePedidoRequest(
    string NumeroPedido,
    string Cliente,
    DateTime Fecha,
    decimal Total,
    EstadoPedido Estado);

public sealed record PedidoQuery
{
    public string? Search { get; init; }
    public EstadoPedido? Estado { get; init; }
    public string? SortBy { get; init; } = "fecha";
    public string? SortDir { get; init; } = "desc";
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 10;
}

public sealed record PedidoResumenDto(int Total, decimal MontoTotal, IDictionary<string, int> PorEstado);
