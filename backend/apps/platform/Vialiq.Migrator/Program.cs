using System;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Vialiq.Core.Interfaces;
using Vialiq.Infrastructure.Extensions;
using Vialiq.Migrator.Bootstrap;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;

var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory
});

builder.Services.AddMongoMultiCluster(builder.Configuration);
builder.Services.AddMongoMigrationAndSeeding();
builder.Services.AddJsonMigrationsAndSeeds();
builder.Services.Configure<AlphaBootstrapOptions>(
    builder.Configuration.GetSection(AlphaBootstrapOptions.SectionName));
builder.Services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
builder.Services.AddSingleton<IActivationTokenDispatcher, ActivationTokenDispatcher>();
builder.Services.AddScoped<IDatabaseMigrationStep, ControlPlaneIndexesMigrationStep>();
builder.Services.AddScoped<IDatabaseMigrationStep, ControlPlaneOrchestrationIndexesMigrationStep>();
builder.Services.AddScoped<IDatabaseMigrationStep, ControlPlaneLockIndexesMigrationStep>();
builder.Services.AddScoped<IDataSeeder, AlphaSuperAdminSeeder>();
builder.Services.AddScoped<ControlPlaneBootstrapRunner>();

using var host = builder.Build();
using var scope = host.Services.CreateScope();

var bootstrapRunner = scope.ServiceProvider.GetRequiredService<ControlPlaneBootstrapRunner>();
return await MigratorCli.ExecuteAsync(bootstrapRunner, args, Console.Out, Console.Error);
