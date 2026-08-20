using System.Text.Json;
using Asp.Versioning;
using MarkNotes.Api.Data;
using MarkNotes.Api.Repositories;
using MarkNotes.Api.Services;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ─── Controllers ────────────────────────────────────────────────────────────
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

// ─── API Versioning ─────────────────────────────────────────────────────────
builder.Services.AddApiVersioning(options =>
    {
        options.DefaultApiVersion = new ApiVersion(1, 0);
        options.AssumeDefaultVersionWhenUnspecified = true;
        options.ReportApiVersions = true;
    })
    .AddMvc()
    .AddApiExplorer(options =>
    {
        options.GroupNameFormat = "'v'VVV";
        options.SubstituteApiVersionInUrl = true;
    });

// ─── Database (SQLite + EF Core) ────────────────────────────────────────────
var connectionString = builder.Configuration.GetConnectionString("SqliteConnection")
    ?? "Data Source=marknotes.db";

builder.Services.AddDbContext<MarkNotesDbContext>(options =>
    options.UseSqlite(connectionString));

// ─── Dependency Injection ───────────────────────────────────────────────────
builder.Services.AddScoped<INoteRepository, NoteRepository>();
builder.Services.AddScoped<INoteService, NoteService>();

// ─── CORS ───────────────────────────────────────────────────────────────────
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

// ─── Swagger / OpenAPI ──────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "MarkNotes API",
        Version = "v1",
        Description = "REST API for managing Markdown notes."
    });
});

var app = builder.Build();

// ─── Database initialization (dev: create + migrate automatically) ─────────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<MarkNotesDbContext>();
    await db.Database.MigrateAsync();
}

// ─── Error handling ─────────────────────────────────────────────────────────
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exceptionHandlerFeature = context.Features.Get<IExceptionHandlerFeature>();
        var exception = exceptionHandlerFeature?.Error;

        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json";

        var problem = new ProblemDetails
        {
            Title = "Erro interno do servidor",
            Detail = app.Environment.IsDevelopment() ? exception?.Message : "Ocorreu um erro inesperado. Tente novamente mais tarde.",
            Status = StatusCodes.Status500InternalServerError
        };

        await context.Response.WriteAsJsonAsync(problem);
    });
});

// ─── Pipeline ───────────────────────────────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "MarkNotes API v1");
    });
}

app.UseCors("Frontend");
app.UseAuthorization();
app.MapControllers();

app.Run();
