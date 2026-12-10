using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Pedidos.Application.DTOs;

namespace Pedidos.Tests.Integration;

public class PedidosApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<HttpClient> ClientAsync(string email = "user@email.com", string password = "123456")
    {
        var client = factory.CreateClient();
        var res = await client.PostAsJsonAsync("/auth/login", new { email, password });
        res.EnsureSuccessStatusCode();
        var body = await res.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!.Token);
        return client;
    }

    [Fact]
    public async Task Login_valido_devuelve_token_con_expiracion()
    {
        var res = await factory.CreateClient().PostAsJsonAsync("/auth/login", new { email = "user@email.com", password = "123456" });
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await res.Content.ReadFromJsonAsync<LoginResponse>();
        body!.Token.Should().NotBeNullOrWhiteSpace();
        body.ExpiresIn.Should().Be(3600);
    }

    [Fact]
    public async Task Login_invalido_devuelve_401()
    {
        var res = await factory.CreateClient().PostAsJsonAsync("/auth/login", new { email = "user@email.com", password = "mala" });
        res.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Pedidos_sin_token_devuelve_401()
    {
        var res = await factory.CreateClient().GetAsync("/api/pedidos");
        res.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Crear_pedido_con_total_cero_devuelve_400()
    {
        var client = await ClientAsync();
        var res = await client.PostAsJsonAsync("/api/pedidos",
            new { numeroPedido = "PED-T0", cliente = "X", fecha = "2026-01-01", total = 0 });
        res.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Crud_completo_y_numero_unico()
    {
        var client = await ClientAsync();
        var nuevo = new { numeroPedido = "PED-INT-1", cliente = "Cliente Test", fecha = "2026-01-10", total = 99.9m, estado = "Registrado" };

        var created = await client.PostAsJsonAsync("/api/pedidos", nuevo);
        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var id = (await created.Content.ReadFromJsonAsync<PedidoIdOnly>())!.Id;

        (await client.PostAsJsonAsync("/api/pedidos", nuevo)).StatusCode.Should().Be(HttpStatusCode.Conflict);

        var put = await client.PutAsJsonAsync($"/api/pedidos/{id}", nuevo with { cliente = "Editado", estado = "Enviado" });
        put.StatusCode.Should().Be(HttpStatusCode.OK);

        (await client.DeleteAsync($"/api/pedidos/{id}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var admin = await ClientAsync("admin@email.com", "Admin123!");
        (await admin.DeleteAsync($"/api/pedidos/{id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await admin.GetAsync($"/api/pedidos/{id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    private sealed record PedidoIdOnly(int Id);
}
