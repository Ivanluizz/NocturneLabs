using System.Diagnostics;

namespace NocturneMacro.Core;

public enum ClickButton { Left, Right, Middle }
public enum ClickKind { Single, Double }
public enum ClickLocationMode { Cursor, Fixed }
public enum MacroEventKind { Move, LeftDown, LeftUp, RightDown, RightUp, MiddleDown, MiddleUp, Wheel }
public enum ProfileKind { Clicker, Recording }
public enum OperationState { Idle, Countdown, Recording, Clicking, Playing, Paused }
public enum PlaybackRepeatMode { Once, Count, Infinite }

public sealed record AutoClickSettings
{
    public int IntervalMilliseconds { get; init; } = 100;
    public ClickButton Button { get; init; } = ClickButton.Left;
    public ClickKind Kind { get; init; } = ClickKind.Single;
    public ClickLocationMode LocationMode { get; init; } = ClickLocationMode.Cursor;
    public int X { get; init; }
    public int Y { get; init; }
    public bool Infinite { get; init; } = true;
    public int Repetitions { get; init; } = 100;
    public int InitialDelaySeconds { get; init; }

    public decimal ClicksPerSecond => TimingRules.IntervalToCps(IntervalMilliseconds);

    public AutoClickSettings Validate()
    {
        if (IntervalMilliseconds is < 10 or > 86_400_000) throw new ArgumentOutOfRangeException(nameof(IntervalMilliseconds), "O intervalo deve estar entre 10 ms e 24 horas.");
        if (!Enum.IsDefined(Button) || !Enum.IsDefined(Kind) || !Enum.IsDefined(LocationMode)) throw new ArgumentOutOfRangeException(nameof(Button), "O tipo de clique ou posição é inválido.");
        if (Repetitions is < 1 or > 10_000_000) throw new ArgumentOutOfRangeException(nameof(Repetitions), "A quantidade deve estar entre 1 e 10.000.000.");
        if (InitialDelaySeconds is < 0 or > 10) throw new ArgumentOutOfRangeException(nameof(InitialDelaySeconds), "O atraso inicial deve estar entre 0 e 10 segundos.");
        if (X is < -1_000_000 or > 1_000_000 || Y is < -1_000_000 or > 1_000_000) throw new ArgumentOutOfRangeException(nameof(X), "As coordenadas estão fora do limite aceito.");
        return this;
    }
}

public sealed record PlaybackSettings
{
    public double Speed { get; init; } = 1;
    public bool RelativeCoordinates { get; init; }
    public PlaybackRepeatMode RepeatMode { get; init; } = PlaybackRepeatMode.Once;
    public int Repetitions { get; init; } = 2;
    public int CycleGapMilliseconds { get; init; } = 500;

    public PlaybackSettings Validate()
    {
        if (Speed is < 0.25 or > 4 || double.IsNaN(Speed) || double.IsInfinity(Speed)) throw new ArgumentOutOfRangeException(nameof(Speed));
        if (!Enum.IsDefined(RepeatMode)) throw new ArgumentOutOfRangeException(nameof(RepeatMode));
        if (Repetitions is < 1 or > 10_000_000) throw new ArgumentOutOfRangeException(nameof(Repetitions));
        if (CycleGapMilliseconds is < 0 or > 86_400_000) throw new ArgumentOutOfRangeException(nameof(CycleGapMilliseconds));
        return this;
    }
}

public sealed record RecordedMouseEvent(long ElapsedMilliseconds, MacroEventKind Kind, int X, int Y, int WheelDelta = 0);

public sealed record MacroRecording
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; init; } = "Gravação sem nome";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.Now;
    public long DurationMilliseconds { get; init; }
    public List<RecordedMouseEvent> Events { get; init; } = [];

    public int ClickCount => Events.Count(e => e.Kind is MacroEventKind.LeftDown or MacroEventKind.RightDown or MacroEventKind.MiddleDown);
    public int MovementCount => Events.Count(e => e.Kind == MacroEventKind.Move);
    public int ScrollCount => Events.Count(e => e.Kind == MacroEventKind.Wheel);
}

public sealed record Profile
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; init; } = "Novo perfil";
    public ProfileKind Kind { get; init; }
    public AutoClickSettings? Clicker { get; init; }
    public MacroRecording? Recording { get; init; }
}

public sealed record RawMouseEvent(long Timestamp, MacroEventKind Kind, int X, int Y, int WheelDelta = 0, bool Injected = false);

public static class TimingRules
{
    public static int CpsToInterval(decimal cps)
    {
        if (cps is < 1 or > 100) throw new ArgumentOutOfRangeException(nameof(cps), "O valor de CPS deve estar entre 1 e 100.");
        return Math.Clamp((int)Math.Round(1000m / cps, MidpointRounding.AwayFromZero), 10, 1000);
    }

    public static decimal IntervalToCps(int milliseconds)
    {
        if (milliseconds < 10) throw new ArgumentOutOfRangeException(nameof(milliseconds), "O intervalo mínimo é 10 ms.");
        return Math.Round(1000m / milliseconds, 2, MidpointRounding.AwayFromZero);
    }

    public static int FieldsToInterval(int hours, int minutes, int seconds, int milliseconds)
    {
        if (hours is < 0 or > 23 || minutes is < 0 or > 59 || seconds is < 0 or > 59 || milliseconds is < 0 or > 999)
            throw new ArgumentOutOfRangeException(nameof(hours), "Informe horas de 0–23, minutos e segundos de 0–59 e milissegundos de 0–999.");
        var total = checked(hours * 3_600_000 + minutes * 60_000 + seconds * 1000 + milliseconds);
        if (total is < 10 or > 86_400_000) throw new ArgumentOutOfRangeException(nameof(milliseconds), "O intervalo total deve ser de pelo menos 10 ms e no máximo 24 horas.");
        return total;
    }

    public static (int Hours, int Minutes, int Seconds, int Milliseconds) IntervalToFields(int totalMilliseconds)
    {
        if (totalMilliseconds is < 10 or > 86_400_000) throw new ArgumentOutOfRangeException(nameof(totalMilliseconds));
        var rest = totalMilliseconds;
        var hours = rest / 3_600_000; rest %= 3_600_000;
        var minutes = rest / 60_000; rest %= 60_000;
        var seconds = rest / 1000;
        return (hours, minutes, seconds, rest % 1000);
    }

    public static long ScaleElapsed(long milliseconds, double speed)
    {
        if (speed is < 0.25 or > 4 || double.IsNaN(speed) || double.IsInfinity(speed)) throw new ArgumentOutOfRangeException(nameof(speed));
        return Math.Max(0, (long)Math.Round(milliseconds / speed, MidpointRounding.AwayFromZero));
    }

    public static (int X, int Y) TransformRelative(int recordedX, int recordedY, int originX, int originY, int cursorX, int cursorY)
        => (checked(cursorX + recordedX - originX), checked(cursorY + recordedY - originY));
}

public sealed class OperationStateMachine
{
    private readonly object _gate = new();
    public OperationState State { get; private set; } = OperationState.Idle;

    public bool TryStart(OperationState state)
    {
        if (state is OperationState.Idle or OperationState.Paused) throw new ArgumentOutOfRangeException(nameof(state));
        lock (_gate)
        {
            if (State != OperationState.Idle) return false;
            State = state;
            return true;
        }
    }

    public bool Transition(OperationState state)
    {
        lock (_gate)
        {
            var allowed = (State, state) switch
            {
                (OperationState.Countdown, OperationState.Recording or OperationState.Idle) => true,
                (OperationState.Recording or OperationState.Clicking or OperationState.Playing, OperationState.Idle) => true,
                (OperationState.Playing, OperationState.Paused) => true,
                (OperationState.Paused, OperationState.Playing or OperationState.Idle) => true,
                _ => false
            };
            if (!allowed) return false;
            State = state;
            return true;
        }
    }
}

public static class MouseEventFilter
{
    public static bool ShouldRecord(bool injected) => !injected;
}

public sealed class RecordingSession
{
    public const int MaximumEvents = 150_000;
    public const long MaximumDurationMilliseconds = 7_200_000;
    private readonly Stopwatch _clock = Stopwatch.StartNew();
    private readonly List<RecordedMouseEvent> _events = [];
    private readonly object _sync = new();
    private long _lastAcceptedMove = -1;
    private int _lastMoveX;
    private int _lastMoveY;
    private bool _dragging;
    private bool _finished;
    private readonly string _name;

    public RecordingSession(string name) => _name = string.IsNullOrWhiteSpace(name) ? "Gravação sem nome" : name.Trim();

    public bool Add(RawMouseEvent input, long startTimestamp)
    {
        lock (_sync)
        {
            if (_finished) return false;
            if (!MouseEventFilter.ShouldRecord(input.Injected)) return false;
            if (input.Timestamp < startTimestamp) return false;
            var elapsed = Math.Max(0, (long)((input.Timestamp - startTimestamp) * 1000d / Stopwatch.Frequency));
            if (elapsed > MaximumDurationMilliseconds || _events.Count >= MaximumEvents) return false;
            if (input.Kind == MacroEventKind.Move)
            {
                var elapsedSinceMove = _lastAcceptedMove < 0 ? long.MaxValue : elapsed - _lastAcceptedMove;
                var distanceSquared = (long)(input.X - _lastMoveX) * (input.X - _lastMoveX) + (long)(input.Y - _lastMoveY) * (input.Y - _lastMoveY);
                var threshold = _dragging ? 4 : 16;
                if (_lastAcceptedMove >= 0 && elapsedSinceMove < (_dragging ? 8 : 12) && distanceSquared < threshold) return false;
                _lastAcceptedMove = elapsed;
                _lastMoveX = input.X;
                _lastMoveY = input.Y;
            }
            else if (input.Kind is MacroEventKind.LeftDown or MacroEventKind.RightDown or MacroEventKind.MiddleDown) _dragging = true;
            else if (input.Kind is MacroEventKind.LeftUp or MacroEventKind.RightUp or MacroEventKind.MiddleUp) _dragging = false;
            _events.Add(new RecordedMouseEvent(elapsed, input.Kind, input.X, input.Y, input.WheelDelta));
            return true;
        }
    }

    public MacroRecording Finish()
    {
        lock (_sync)
        {
            _finished = true;
            return new MacroRecording
            {
                Name = _name,
                DurationMilliseconds = Math.Min(MaximumDurationMilliseconds, Math.Max(_clock.ElapsedMilliseconds, _events.LastOrDefault()?.ElapsedMilliseconds ?? 0)),
                Events = [.. _events]
            };
        }
    }
}

public static class RepeatRunner
{
    public static async Task<int> RunAsync(int repetitions, Func<int, CancellationToken, Task> action, Func<CancellationToken, Task>? between = null, CancellationToken cancellationToken = default)
    {
        if (repetitions < 0) throw new ArgumentOutOfRangeException(nameof(repetitions), "Use zero para repetição infinita.");
        ArgumentNullException.ThrowIfNull(action);
        var completed = 0;
        while (repetitions == 0 || completed < repetitions)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await action(completed + 1, cancellationToken).ConfigureAwait(false);
            completed++;
            if (repetitions != 0 && completed >= repetitions) break;
            if (between is not null) await between(cancellationToken).ConfigureAwait(false);
        }
        return completed;
    }
}

public static class AutoClickRunner
{
    public static async Task<int> RunAsync(AutoClickSettings settings, Func<AutoClickSettings, CancellationToken, Task> click, Action<int>? clicksCompleted = null, CancellationToken cancellationToken = default)
    {
        settings.Validate();
        ArgumentNullException.ThrowIfNull(click);
        if (settings.InitialDelaySeconds > 0) await Task.Delay(TimeSpan.FromSeconds(settings.InitialDelaySeconds), cancellationToken).ConfigureAwait(false);
        var intervalTicks = (long)(settings.IntervalMilliseconds / 1000d * Stopwatch.Frequency);
        var next = Stopwatch.GetTimestamp();
        var cycles = 0;
        while (settings.Infinite || cycles < settings.Repetitions)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var remaining = next - Stopwatch.GetTimestamp();
            if (remaining > 0) await Task.Delay(TimeSpan.FromSeconds(remaining / (double)Stopwatch.Frequency), cancellationToken).ConfigureAwait(false);
            cancellationToken.ThrowIfCancellationRequested();
            await click(settings, cancellationToken).ConfigureAwait(false);
            cycles++;
            clicksCompleted?.Invoke(cycles * (settings.Kind == ClickKind.Double ? 2 : 1));
            if (!settings.Infinite && cycles >= settings.Repetitions) break;
            next += intervalTicks;
            var now = Stopwatch.GetTimestamp();
            if (next <= now) next = now + intervalTicks;
        }
        return cycles;
    }
}

public sealed class PauseGate
{
    private readonly object _sync = new();
    private TaskCompletionSource _resume = Completed();
    private bool _paused;
    public bool IsPaused { get { lock (_sync) return _paused; } }

    public void Pause()
    {
        lock (_sync)
        {
            if (_paused) return;
            _paused = true;
            _resume = new(TaskCreationOptions.RunContinuationsAsynchronously);
        }
    }

    public void Resume()
    {
        lock (_sync)
        {
            if (!_paused) return;
            _paused = false;
            _resume.TrySetResult();
        }
    }

    public async Task WaitIfPausedAsync(CancellationToken token)
    {
        Task wait;
        lock (_sync) wait = _paused ? _resume.Task : Task.CompletedTask;
        await wait.WaitAsync(token).ConfigureAwait(false);
    }

    public async Task DelayAsync(TimeSpan duration, CancellationToken token)
    {
        var remaining = duration;
        while (remaining > TimeSpan.Zero)
        {
            await WaitIfPausedAsync(token).ConfigureAwait(false);
            var started = Stopwatch.GetTimestamp();
            await Task.Delay(remaining > TimeSpan.FromMilliseconds(40) ? TimeSpan.FromMilliseconds(40) : remaining, token).ConfigureAwait(false);
            remaining -= Stopwatch.GetElapsedTime(started);
        }
    }

    private static TaskCompletionSource Completed()
    {
        var source = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        source.SetResult();
        return source;
    }
}
