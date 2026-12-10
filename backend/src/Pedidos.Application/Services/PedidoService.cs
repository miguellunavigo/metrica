using FluentValidation;
using Microsoft.Extensions.Logging;
using Pedidos.Application.Abstractions;
using Pedidos.Application.Common;
using Pedidos.Application.DTOs;
using Pedidos.Application.Exceptions;
using Pedidos.Domain.Entities;

namespace Pedidos.Application.Services;

public interface IPedidoService
{
    Task<PagedResult<PedidoDto>> GetAllAsync(PedidoQuery query, CancellationToken ct);
    Task<PedidoDto> GetByIdAsync(int id, CancellationToken ct);
    Task<PedidoResumenDto> GetResumenAsync(CancellationToken ct);
    Task<PedidoDto> CreateAsync(CreatePedidoRequest request, CancellationToken ct);
    Task<PedidoDto> UpdateAsync(int id, UpdatePedidoRequest request, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}

public sealed class PedidoService(
    IPedidoRepository repository,
    IUnitOfWork unitOfWork,
    ICurrentUser currentUser,
    IDateTimeProvider clock,
    IValidator<CreatePedidoRequest> createValidator,
    IValidator<UpdatePedidoRequest> updateValidator,
    ILogger<PedidoService> logger) : IPedidoService
{
    public async Task<PagedResult<PedidoDto>> GetAllAsync(PedidoQuery query, CancellationToken ct)
    {
        var normalized = query with
        {
            Page = Math.Max(1, query.Page),
            PageSize = Math.Clamp(query.PageSize, 1, 100)
        };
        var page = await repository.SearchAsync(normalized, ct);
        return new PagedResult<PedidoDto>(page.Items.Select(ToDto).ToList(), page.TotalCount, page.Page, page.PageSize);
    }

    public async Task<PedidoDto> GetByIdAsync(int id, CancellationToken ct) =>
        ToDto(await FindOrThrowAsync(id, ct));

    public Task<PedidoResumenDto> GetResumenAsync(CancellationToken ct) => repository.GetResumenAsync(ct);

    public async Task<PedidoDto> CreateAsync(CreatePedidoRequest request, CancellationToken ct)
    {
        await createValidator.EnsureValidAsync(request, ct);
        await EnsureNumeroUnicoAsync(request.NumeroPedido, null, ct);

        var pedido = Pedido.Crear(request.NumeroPedido, request.Cliente, request.Fecha, request.Total, request.Estado);
        pedido.CreatedAt = clock.UtcNow;
        pedido.CreatedBy = currentUser.Email;

        repository.Add(pedido);
        await unitOfWork.SaveChangesAsync(ct);

        logger.LogInformation("Pedido {NumeroPedido} (Id {Id}) creado por {User}", pedido.NumeroPedido, pedido.Id, currentUser.Email);
        return ToDto(pedido);
    }

    public async Task<PedidoDto> UpdateAsync(int id, UpdatePedidoRequest request, CancellationToken ct)
    {
        await updateValidator.EnsureValidAsync(request, ct);
        var pedido = await FindOrThrowAsync(id, ct);
        await EnsureNumeroUnicoAsync(request.NumeroPedido, id, ct);

        pedido.CambiarNumero(request.NumeroPedido);
        pedido.Actualizar(request.Cliente, request.Fecha, request.Total, request.Estado);
        pedido.UpdatedAt = clock.UtcNow;
        pedido.UpdatedBy = currentUser.Email;

        await unitOfWork.SaveChangesAsync(ct);
        logger.LogInformation("Pedido {Id} actualizado por {User}", id, currentUser.Email);
        return ToDto(pedido);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var pedido = await FindOrThrowAsync(id, ct);
        pedido.MarkAsDeleted(currentUser.Email, clock.UtcNow);
        await unitOfWork.SaveChangesAsync(ct);
        logger.LogInformation("Pedido {Id} eliminado (lógico) por {User}", id, currentUser.Email);
    }

    private async Task<Pedido> FindOrThrowAsync(int id, CancellationToken ct) =>
        await repository.GetByIdAsync(id, ct) ?? throw new NotFoundException($"No existe el pedido con id {id}.");

    private async Task EnsureNumeroUnicoAsync(string numero, int? excludeId, CancellationToken ct)
    {
        if (await repository.ExistsNumeroAsync(numero.Trim().ToUpperInvariant(), excludeId, ct))
            throw new ConflictException($"Ya existe un pedido con el número '{numero.Trim().ToUpperInvariant()}'.");
    }

    private static PedidoDto ToDto(Pedido p) => new(
        p.Id, p.NumeroPedido, p.Cliente, p.Fecha, p.Total, p.Estado,
        p.CreatedAt, p.CreatedBy, p.UpdatedAt, p.UpdatedBy);
}
