FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY Pedidos.sln ./
COPY src/Pedidos.Domain/*.csproj src/Pedidos.Domain/
COPY src/Pedidos.Application/*.csproj src/Pedidos.Application/
COPY src/Pedidos.Infrastructure/*.csproj src/Pedidos.Infrastructure/
COPY src/Pedidos.Api/*.csproj src/Pedidos.Api/
RUN dotnet restore src/Pedidos.Api/Pedidos.Api.csproj
COPY src/ src/
RUN dotnet publish src/Pedidos.Api/Pedidos.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Pedidos.Api.dll"]
