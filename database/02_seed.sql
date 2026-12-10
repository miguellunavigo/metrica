USE PedidosDb;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET NOCOUNT ON;

IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = 'admin@email.com')
    INSERT INTO Usuarios (Email, Nombre, PasswordHash, Rol, Activo)
    VALUES ('admin@email.com', 'Administrador', '$2a$11$qJLpmcFqZzve.LKrCi4Gy.znL3SAYsXFEc8QVh.PnmfVuSkKEfkWW', 'Admin', 1);

IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = 'user@email.com')
    INSERT INTO Usuarios (Email, Nombre, PasswordHash, Rol, Activo)
    VALUES ('user@email.com', 'Usuario Demo', '$2a$11$hn5beBEqO4fKahxsDeFer.nGFcSnHNj8dqnWaO1TK8.PhGyQA6kYO', 'User', 1);

IF NOT EXISTS (SELECT 1 FROM Pedidos)
BEGIN
    DECLARE @hoy DATETIME = CAST(GETUTCDATE() AS DATE);
    INSERT INTO Pedidos (NumeroPedido, Cliente, Fecha, Total, Estado, CreatedAt, CreatedBy, IsDeleted) VALUES
        ('PED-001', 'Juan Perez',            DATEADD(DAY, -12, @hoy),  250.75, 'Entregado',  SYSUTCDATETIME(), 'seed', 0),
        ('PED-002', 'María Gómez',           DATEADD(DAY,  -9, @hoy), 1320.00, 'Enviado',    SYSUTCDATETIME(), 'seed', 0),
        ('PED-003', 'Carlos Ramírez',        DATEADD(DAY,  -6, @hoy),   89.90, 'EnProceso',  SYSUTCDATETIME(), 'seed', 0),
        ('PED-004', 'Lucía Fernández',       DATEADD(DAY,  -3, @hoy),  540.40, 'Registrado', SYSUTCDATETIME(), 'seed', 0),
        ('PED-005', 'Comercial Andina SAC',  DATEADD(DAY,  -1, @hoy), 4999.99, 'Registrado', SYSUTCDATETIME(), 'seed', 0),
        ('PED-006', 'Pedro Castillo',        DATEADD(DAY, -15, @hoy),   75.00, 'Cancelado',  SYSUTCDATETIME(), 'seed', 0);
END
GO

/*
admin@email.com	Admin123!	Admin	Todo, incluido eliminar pedidos
user@email.com	123456	User	Listar, crear y editar, pero no eliminar
*/