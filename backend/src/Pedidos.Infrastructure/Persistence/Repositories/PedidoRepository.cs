using Microsoft.EntityFrameworkCore;
using Pedidos.Application.Abstractions;
using Pedidos.Application.Common;
using Pedidos.Application.DTOs;
using Pedidos.Domain.Entities;

namespace Pedidos.Infrastructure.Persistence.Repositories;

public sealed class PedidoRepository(AppDbContext db) : IPedidoRepository
{
    public Task<Pedido?> GetByIdAsync(int id, CancellationToken ct) =>
        db.Pedidos.FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<bool> ExistsNumeroAsync(string numeroPedido, int? excludeId, CancellationToken ct) =>
        db.Pedidos.AnyAsync(p => p.NumeroPedido == numeroPedido && (excludeId == null || p.Id != excludeId), ct);

    public async Task<PagedResult<Pedido>> SearchAsync(PedidoQuery query, CancellationToken ct)
    {
        IQueryable<Pedido> q = db.Pedidos.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            q = q.Where(p => p.NumeroPedido.Contains(term) || p.Cliente.Contains(term));
        }
        if (query.Estado is { } estado)
            q = q.Where(p => p.Estado == estado);

        var desc = !string.Equals(query.SortDir, "asc", StringComparison.OrdinalIgnoreCase);
        q = (query.SortBy?.ToLowerInvariant()) switch
        {
            "numeropedido" => desc ? q.OrderByDescending(p => p.NumeroPedido) : q.OrderBy(p => p.NumeroPedido),
            "cliente" => desc ? q.OrderByDescending(p => p.Cliente) : q.OrderBy(p => p.Cliente),
            "total" => desc ? q.OrderByDescending(p => p.Total) : q.OrderBy(p => p.Total),
            "estado" => desc ? q.OrderByDescending(p => p.Estado) : q.OrderBy(p => p.Estado),
            _ => desc ? q.OrderByDescending(p => p.Fecha).ThenByDescending(p => p.Id)
                      : q.OrderBy(p => p.Fecha).ThenBy(p => p.Id)
        };

        var total = await q.CountAsync(ct);
        var items = await q.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize).ToListAsync(ct);
        return new PagedResult<Pedido>(items, total, query.Page, query.PageSize);
    }

    public async Task<PedidoResumenDto> GetResumenAsync(CancellationToken ct)
    {
        var grupos = await db.Pedidos.AsNoTracking()
            .GroupBy(p => p.Estado)
            .Select(g => new { Estado = g.Key, Cantidad = g.Count(), Monto = g.Sum(p => p.Total) })
            .ToListAsync(ct);

        return new PedidoResumenDto(
            grupos.Sum(g => g.Cantidad),
            grupos.Sum(g => g.Monto),
            grupos.ToDictionary(g => g.Estado.ToString(), g => g.Cantidad));
    }

    public void Add(Pedido pedido) => db.Pedidos.Add(pedido);
}
