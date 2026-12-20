using System.Text.Json;
using System.Text.Json.Serialization;
using NocturneMacro.Core;

namespace NocturneMacro.Infrastructure;

public sealed record PersistentState
{
    public int Version { get; init; } = 1;
    public bool DarkMode { get; init; } = true;
    public AutoClickSettings AutoClick { get; init; } = new();
    public PlaybackSettings Playback { get; init; } = new();
    public List<Profile> Profiles { get; init; } = [];
}

public sealed class JsonProfileStore
{
    private const long MaximumImportBytes = 20 * 1024 * 1024;
    private readonly string _root;
    private readonly string _statePath;
    private readonly SemaphoreSlim _saveGate = new(1, 1);
    private readonly JsonSerializerOptions _options = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public JsonProfileStore(string? root = null)
    {
        _root = root ?? AppDataPaths.RootDirectory;
        _statePath = Path.Combine(_root, "profiles.json");
    }

    public async Task<PersistentState> LoadAsync(CancellationToken token = default)
    {
        Directory.CreateDirectory(_root);
        if (!File.Exists(_statePath)) return new PersistentState();
        var info = new FileInfo(_statePath);
        if (info.Length > MaximumImportBytes) throw new InvalidDataException("O arquivo local de perfis excede o limite de 20 MB.");
        await using var stream = File.OpenRead(_statePath);
        PersistentState? state;
        try { state = await JsonSerializer.DeserializeAsync<PersistentState>(stream, _options, token); }
        catch (JsonException ex) { throw new InvalidDataException("O arquivo de perfis está malformado. O conteúdo original foi preservado.", ex); }
        if (state is null) throw new InvalidDataException("O arquivo de perfis está vazio.");
        ValidateState(state);
        return state;
    }

    public async Task SaveAsync(PersistentState state, CancellationToken token = default)
    {
        ValidateState(state);
        Directory.CreateDirectory(_root);
        await _saveGate.WaitAsync(token);
        var temporary = _statePath + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await using (var stream = File.Create(temporary)) await JsonSerializer.SerializeAsync(stream, state, _options, token);
            if (new FileInfo(temporary).Length > MaximumImportBytes) throw new InvalidDataException("O arquivo local de perfis ultrapassaria o limite de 20 MB.");
            File.Move(temporary, _statePath, true);
        }
        finally
        {
            try { if (File.Exists(temporary)) File.Delete(temporary); }
            catch { }
            finally { _saveGate.Release(); }
        }
    }

    public async Task ExportAsync(Profile profile, string path, CancellationToken token = default)
    {
        ValidateProfile(profile);
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        await using var stream = File.Create(path);
        await JsonSerializer.SerializeAsync(stream, new ProfileFile { Version = 1, Profile = profile }, _options, token);
    }

    public async Task<Profile> ImportAsync(string path, CancellationToken token = default)
    {
        var info = new FileInfo(path);
        if (!info.Exists || info.Length is <= 0 or > MaximumImportBytes) throw new InvalidDataException("O arquivo de perfil não existe, está vazio ou excede 20 MB.");
        await using var stream = File.OpenRead(path);
        ProfileFile? file;
        try { file = await JsonSerializer.DeserializeAsync<ProfileFile>(stream, _options, token); }
        catch (JsonException ex) { throw new InvalidDataException("O JSON importado não é válido.", ex); }
        if (file is null || file.Version != 1 || file.Profile is null) throw new InvalidDataException("Formato ou versão do perfil não compatível.");
        ValidateProfile(file.Profile);
        return file.Profile with { Id = Guid.NewGuid() };
    }

    private static void ValidateState(PersistentState state)
    {
        if (state.Version != 1) throw new InvalidDataException($"Versão de arquivo incompatível: {state.Version}.");
        if (state.AutoClick is null || state.Playback is null || state.Profiles is null) throw new InvalidDataException("O arquivo contém uma seção obrigatória ausente.");
        state.AutoClick.Validate();
        state.Playback.Validate();
        if (state.Profiles.Count > 1000) throw new InvalidDataException("O arquivo contém mais de 1.000 perfis.");
        foreach (var profile in state.Profiles) ValidateProfile(profile);
        if (state.Profiles.Select(p => p.Id).Distinct().Count() != state.Profiles.Count) throw new InvalidDataException("Há IDs de perfil duplicados.");
    }

    private static void ValidateProfile(Profile profile)
    {
        if (profile.Id == Guid.Empty || string.IsNullOrWhiteSpace(profile.Name) || profile.Name.Length > 80) throw new InvalidDataException("O perfil precisa de um ID e um nome entre 1 e 80 caracteres.");
        if (!Enum.IsDefined(profile.Kind)) throw new InvalidDataException("Tipo de perfil inválido.");
        if (profile.Kind == ProfileKind.Clicker)
        {
            if (profile.Clicker is null || profile.Recording is not null) throw new InvalidDataException("Conteúdo de perfil Auto Clicker inválido.");
            profile.Clicker.Validate();
            return;
        }
        if (profile.Kind != ProfileKind.Recording || profile.Recording is null || profile.Clicker is not null) throw new InvalidDataException("Tipo ou conteúdo de perfil inválido.");
        var macro = profile.Recording;
        if (macro.Id == Guid.Empty || string.IsNullOrWhiteSpace(macro.Name) || macro.Name.Length > 80 || macro.DurationMilliseconds is < 0 or > RecordingSession.MaximumDurationMilliseconds || macro.Events is null || macro.Events.Count > RecordingSession.MaximumEvents)
            throw new InvalidDataException("Metadados ou tamanho da gravação inválidos.");
        long previous = -1;
        foreach (var item in macro.Events)
        {
            if (item is null || item.ElapsedMilliseconds < previous || item.ElapsedMilliseconds > macro.DurationMilliseconds || item.ElapsedMilliseconds < 0 || item.X is < -1_000_000 or > 1_000_000 || item.Y is < -1_000_000 or > 1_000_000 || !Enum.IsDefined(item.Kind))
                throw new InvalidDataException("A gravação contém tempos, coordenadas ou eventos inválidos.");
            previous = item.ElapsedMilliseconds;
        }
    }

    private sealed record ProfileFile { public int Version { get; init; } public Profile? Profile { get; init; } }
}
