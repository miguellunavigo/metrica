namespace Pedidos.Domain.Entities;

public class Usuario
{
    public int Id { get; private set; }
    public string Email { get; private set; } = default!;
    public string Nombre { get; private set; } = default!;
    public string PasswordHash { get; private set; } = default!;
    public string Rol { get; private set; } = default!;
    public bool Activo { get; private set; } = true;

    private Usuario() { }

    public Usuario(string email, string nombre, string passwordHash, string rol)
    {
        Email = email.Trim().ToLowerInvariant();
        Nombre = nombre;
        PasswordHash = passwordHash;
        Rol = rol;
    }
}
