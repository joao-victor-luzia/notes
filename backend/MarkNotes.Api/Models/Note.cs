namespace MarkNotes.Api.Models;

/// <summary>
/// Represents a note persisted in the database.
/// </summary>
public class Note
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    /// <summary>Markdown content of the note.</summary>
    public string Content { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}
