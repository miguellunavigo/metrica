namespace Pedidos.Domain.Common;

public abstract class AuditableEntity
{
    public int Id { get; protected set; }
    public DateTime CreatedAt { get; set; }
    public string? CreatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public bool IsDeleted { get; private set; }
    public DateTime? DeletedAt { get; private set; }
    public string? DeletedBy { get; private set; }

    public void MarkAsDeleted(string? user, DateTime utcNow)
    {
        IsDeleted = true;
        DeletedAt = utcNow;
        DeletedBy = user;
    }
}
