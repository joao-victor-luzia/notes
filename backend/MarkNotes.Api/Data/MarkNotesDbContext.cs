using MarkNotes.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarkNotes.Api.Data;

/// <summary>EF Core database context for the notes store.</summary>
public class MarkNotesDbContext : DbContext
{
    public MarkNotesDbContext(DbContextOptions<MarkNotesDbContext> options) : base(options)
    {
    }

    public DbSet<Note> Notes => Set<Note>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Note>(entity =>
        {
            entity.ToTable("Notes");
            entity.HasKey(n => n.Id);
            entity.Property(n => n.Id).ValueGeneratedOnAdd();
            entity.Property(n => n.Title).IsRequired().HasMaxLength(200);
            entity.Property(n => n.Content).IsRequired();
            entity.Property(n => n.CreatedAt)
                .HasConversion(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
            entity.Property(n => n.UpdatedAt)
                .HasConversion(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
            entity.HasIndex(n => n.Title);
            entity.HasIndex(n => n.UpdatedAt);
        });
    }
}
