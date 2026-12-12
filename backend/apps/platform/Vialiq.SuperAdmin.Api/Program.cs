using Microsoft.AspNetCore.Authentication;
using Vialiq.Infrastructure.Extensions;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Security;
using Vialiq.SuperAdmin.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.Configure<RouteOptions>(options => options.LowercaseUrls = true);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddMongoMultiCluster(builder.Configuration);
builder.Services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
builder.Services.AddSingleton<IJwtTokenService, HmacJwtTokenService>();
builder.Services
    .AddAuthentication("Bearer")
    .AddScheme<AuthenticationSchemeOptions, SuperAdminJwtAuthenticationHandler>("Bearer", _ => { });
builder.Services.AddAuthorization();
builder.Services.AddScoped<IControlPlaneDatabaseProvider, ControlPlaneDatabaseProvider>();
builder.Services.AddScoped<IControlPlaneAuditService, ControlPlaneAuditService>();
builder.Services.AddCors(options =>
{
    options.AddPolicy(ControlPlaneConstants.CorsPolicies.LocalSuperAdmin, policy =>
        policy.WithOrigins(
                "http://localhost:4220",
                "http://admin.vialiq.localhost:4220")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors(ControlPlaneConstants.CorsPolicies.LocalSuperAdmin);
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", service = "Vialiq.SuperAdmin.Api" }))
    .WithName("GetSuperAdminHealth");

app.MapControllers();

app.Run();

public partial class Program { }
