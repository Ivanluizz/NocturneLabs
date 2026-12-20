namespace NocturneMacro.Infrastructure;

public enum MacroHotkey { ToggleRun, EmergencyStop, ToggleRecording }

public sealed class GlobalHotkeyService : IDisposable
{
    private const int ToggleRunId = 101;
    private const int EmergencyId = 102;
    private const int RecordingId = 103;
    private nint _window;
    private readonly Dictionary<int, MacroHotkey> _registered = [];

    public event Action<MacroHotkey>? Pressed;
    public bool EmergencyStopAvailable => _registered.ContainsKey(EmergencyId);
    public string StatusText { get; private set; } = "Atalhos ainda não registrados.";

    public const int HotkeyMessage = 0x0312;

    public IReadOnlyList<string> Register(nint windowHandle)
    {
        Dispose();
        _window = windowHandle;
        var warnings = new List<string>();
        RegisterOne(ToggleRunId, 0x77, "F8", warnings);
        RegisterOne(EmergencyId, 0x78, "F9", warnings);
        RegisterOne(RecordingId, 0x79, "F10", warnings);
        StatusText = $"F8: {NameOf(ToggleRunId)} · F9: {NameOf(EmergencyId)} · F10: {NameOf(RecordingId)}";
        return warnings;
    }

    private void RegisterOne(int id, uint key, string label, List<string> warnings)
    {
        if (TryRegister(id, 0, key))
        {
            _registered[id] = label switch { "F8" => MacroHotkey.ToggleRun, "F9" => MacroHotkey.EmergencyStop, _ => MacroHotkey.ToggleRecording };
            _labels[id] = label;
            return;
        }
        if (TryRegister(id, Win32Native.MOD_CONTROL | Win32Native.MOD_ALT, key))
        {
            _registered[id] = label switch { "F8" => MacroHotkey.ToggleRun, "F9" => MacroHotkey.EmergencyStop, _ => MacroHotkey.ToggleRecording };
            _labels[id] = $"Ctrl+Alt+{label}";
            warnings.Add($"{label} já está em uso; alternativa Ctrl+Alt+{label} registrada.");
        }
        else warnings.Add($"Não foi possível registrar {label} nem Ctrl+Alt+{label}. Configure outro aplicativo para liberar a tecla.");
    }

    private bool TryRegister(int id, uint modifiers, uint key) => _window != 0 && Win32Native.RegisterHotKey(_window, id, modifiers | Win32Native.MOD_NOREPEAT, key);

    private string NameOf(int id)
    {
        return _labels.TryGetValue(id, out var label) ? label : "indisponível";
    }

    private readonly Dictionary<int, string> _labels = [];

    public bool Dispatch(int id)
    {
        if (!_registered.TryGetValue(id, out var hotkey)) return false;
        Pressed?.Invoke(hotkey);
        return true;
    }

    public void Dispose()
    {
        if (_window != 0) foreach (var id in _registered.Keys) Win32Native.UnregisterHotKey(_window, id);
        _registered.Clear();
        _labels.Clear();
        _window = 0;
    }
}
