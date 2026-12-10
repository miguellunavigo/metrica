using Pedidos.Application.Common;
using Pedidos.Application.DTOs;
using Pedidos.Domain.Entities;

namespace Pedidos.Application.Abstractions;

public interface IPedidoRepository
{
    Task<Pedido?> GetByIdAsync(int id, CancellationToken ct);
    Task<bool> ExistsNumeroAsync(string numeroPedido, int? excludeId, CancellationToken ct);
    Task<PagedResult<Pedido>> SearchAsync(PedidoQuery query, CancellationToken ct);
    Task<PedidoResumenDto> GetResumenAsync(CancellationToken ct);
    void Add(Pedido pedido);
}

public interface IUsuarioRepository
{
    Task<Usuario?> GetByEmailAsync(string email, CancellationToken ct);
}

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);
}

public interface IJwtTokenGenerator
{
    TokenResult Generate(Usuario usuario);
}

public interface ICurrentUser
{
    string? Email { get; }
}

public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
}
