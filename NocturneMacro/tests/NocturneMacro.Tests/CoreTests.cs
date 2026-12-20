using NocturneMacro.Core;
using NocturneMacro.Infrastructure;
using System.Diagnostics;
using System.Text.Json;

namespace NocturneMacro.Tests;

public sealed class CoreTests
{
    [Fact]
    public void MacroDataDirectorySupportsAnIsolatedOptionalOverride()
    {
        var fallback = Path.Combine(Path.GetTempPath(), "local-app-data");
        Assert.Equal(Path.GetFullPath(Path.Combine(Path.GetTempPath(), "nocturne-test")), AppDataPaths.Resolve(Path.Combine(Path.GetTempPath(), "nocturne-test"), fallback));
        Assert.Equal(Path.Combine(fallback, "NocturneMacro"), AppDataPaths.Resolve(null, fallback));
        Assert.Equal(Path.Combine(fallback, "NocturneMacro"), AppDataPaths.Resolve("  ", fallback));
    }

    [Theory]
    [InlineData(1, 1000)]
    [InlineData(2, 500)]
    [InlineData(10, 100)]
    [InlineData(100, 10)]
    public void CpsConvertsToBoundedMilliseconds(decimal cps, int interval) => Assert.Equal(interval, TimingRules.CpsToInterval(cps));

    [Theory]
    [InlineData(10, 100)]
    [InlineData(100, 10)]
    [InlineData(2000, 0.5)]
    public void IntervalConvertsToCps(int milliseconds, decimal cps) => Assert.Equal(cps, TimingRules.IntervalToCps(milliseconds));

    [Fact]
    public void IntervalFieldsRoundTripAndRejectZero()
    {
        var total = TimingRules.FieldsToInterval(1, 2, 3, 456);
        Assert.Equal(3_723_456, total);
        Assert.Equal((1, 2, 3, 456), TimingRules.IntervalToFields(total));
        Assert.Throws<ArgumentOutOfRangeException>(() => TimingRules.FieldsToInterval(0, 0, 0, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => TimingRules.CpsToInterval(0));
    }

    [Fact]
    public void ClickerSettingsValidateAllUserValues()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new AutoClickSettings { IntervalMilliseconds = 9 }.Validate());
        Assert.Throws<ArgumentOutOfRangeException>(() => new AutoClickSettings { Repetitions = 0, Infinite = false }.Validate());
        Assert.Throws<ArgumentOutOfRangeException>(() => new AutoClickSettings { InitialDelaySeconds = 11 }.Validate());
        Assert.Equal(100, new AutoClickSettings().Validate().IntervalMilliseconds);
    }

    [Fact]
    public void PlaybackSettingsRejectInvalidSpeedAndCycleGap()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new PlaybackSettings { Speed = 4.1 }.Validate());
        Assert.Throws<ArgumentOutOfRangeException>(() => new PlaybackSettings { CycleGapMilliseconds = -1 }.Validate());
        Assert.Equal(1, new PlaybackSettings().Validate().Speed);
    }

    [Fact]
    public async Task RepeatRunnerHonorsFiniteCount()
    {
        var seen = new List<int>();
        var count = await RepeatRunner.RunAsync(4, (cycle, _) => { seen.Add(cycle); return Task.CompletedTask; });
        Assert.Equal(4, count);
        Assert.Equal([1, 2, 3, 4], seen);
    }

    [Fact]
    public async Task RepeatRunnerCancelsInfiniteLoop()
    {
        using var cancellation = new CancellationTokenSource();
        var actions = 0;
        var runner = RepeatRunner.RunAsync(0, (_, _) => { Interlocked.Increment(ref actions); return Task.CompletedTask; }, token => Task.Delay(2, token), cancellation.Token);
        await Task.Delay(20);
        cancellation.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => runner);
        Assert.InRange(actions, 1, 100);
    }

    [Fact]
    public async Task AutoClickRunnerUsesInjectedActionAndCountsDoubleClicks()
    {
        var actions = 0;
        var displayedClicks = 0;
        var settings = new AutoClickSettings { IntervalMilliseconds = 10, Infinite = false, Repetitions = 3, Kind = ClickKind.Double };
        var cycles = await AutoClickRunner.RunAsync(settings, (_, _) => { actions++; return Task.CompletedTask; }, count => displayedClicks = count);
        Assert.Equal(3, cycles);
        Assert.Equal(3, actions);
        Assert.Equal(6, displayedClicks);
    }

    [Fact]
    public async Task AutoClickRunnerCancelsInfiniteRunWithoutMouseInput()
    {
        using var cancellation = new CancellationTokenSource();
        var actions = 0;
        var settings = new AutoClickSettings { IntervalMilliseconds = 10, Infinite = true };
        var run = AutoClickRunner.RunAsync(settings, (_, _) => { Interlocked.Increment(ref actions); return Task.CompletedTask; }, cancellationToken: cancellation.Token);
        await Task.Delay(40);
        cancellation.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => run);
        Assert.InRange(actions, 2, 20);
    }

    [Fact]
    public void StateMachineBlocksIncompatibleOperationsAndSupportsPause()
    {
        var state = new OperationStateMachine();
        Assert.True(state.TryStart(OperationState.Playing));
        Assert.False(state.TryStart(OperationState.Clicking));
        Assert.True(state.Transition(OperationState.Paused));
        Assert.True(state.Transition(OperationState.Playing));
        Assert.True(state.Transition(OperationState.Idle));
        Assert.False(state.Transition(OperationState.Recording));
    }

    [Theory]
    [InlineData(2000, 2, 1000)]
    [InlineData(1500, 1.5, 1000)]
    [InlineData(1000, 0.5, 2000)]
    public void PlaybackScalesElapsedTime(long sourceMs, double speed, long expectedMs) => Assert.Equal(expectedMs, TimingRules.ScaleElapsed(sourceMs, speed));

    [Fact]
    public void RelativeCoordinatesPreserveNegativeMonitorOffsets()
    {
        Assert.Equal((-550, 540), TimingRules.TransformRelative(-1200, 400, -1000, 300, -350, 440));
    }

    [Fact]
    public void SyntheticMouseEventsAreExcludedFromCapture()
    {
        var session = new RecordingSession("Filtro");
        var timestamp = Stopwatch.GetTimestamp();
        Assert.False(session.Add(new RawMouseEvent(timestamp, MacroEventKind.LeftDown, 10, 10, Injected: true), timestamp));
        Assert.True(session.Add(new RawMouseEvent(timestamp, MacroEventKind.LeftDown, 10, 10), timestamp));
        Assert.Single(session.Finish().Events);
    }

    [Fact]
    public async Task CaptureStartsImmediatelyAndDrainsEventsBeforeStop()
    {
        var capture = new RecordingCapture();
        capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), MacroEventKind.LeftDown, 1, 1));
        capture.Start("Imediata");
        var previousTimestamp = Stopwatch.GetTimestamp() - Stopwatch.Frequency;
        capture.Enqueue(new RawMouseEvent(previousTimestamp, MacroEventKind.RightDown, 1, 1));
        for (var i = 0; i < 1000; i++)
            capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), MacroEventKind.LeftDown, i, 1));
        var finished = capture.StopAsync();
        capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), MacroEventKind.RightUp, 1, 1));
        var recording = await finished;
        Assert.Equal(1000, recording.Events.Count);
        Assert.All(recording.Events, item => Assert.Equal(MacroEventKind.LeftDown, item.Kind));
        Assert.Equal(0, recording.Events[0].X);
        Assert.Equal(999, recording.Events[^1].X);
    }

    [Fact]
    public async Task RecordingSessionsDoNotShareQueuedEvents()
    {
        var capture = new RecordingCapture();
        capture.Start("Primeira");
        capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), MacroEventKind.LeftDown, 10, 10));
        var first = await capture.StopAsync();
        capture.Start("Segunda");
        capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), MacroEventKind.RightDown, 20, 20));
        var second = await capture.StopAsync();
        Assert.Equal(MacroEventKind.LeftDown, Assert.Single(first.Events).Kind);
        Assert.Equal(MacroEventKind.RightDown, Assert.Single(second.Events).Kind);
    }

    [Fact]
    public async Task RecordingProfileSerializesAndImports()
    {
        var root = Path.Combine(Path.GetTempPath(), "NocturneMacro.Tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var store = new JsonProfileStore(root);
            var profile = new Profile
            {
                Name = "Sequência",
                Kind = ProfileKind.Recording,
                Recording = new MacroRecording
                {
                    Name = "Sequência",
                    DurationMilliseconds = 200,
                    Events = [new RecordedMouseEvent(0, MacroEventKind.Move, -200, 30), new RecordedMouseEvent(120, MacroEventKind.LeftDown, -180, 40), new RecordedMouseEvent(160, MacroEventKind.LeftUp, -180, 40)]
                }
            };
            var json = Path.Combine(root, "profile.json");
            await store.ExportAsync(profile, json);
            var imported = await store.ImportAsync(json);
            Assert.NotEqual(profile.Id, imported.Id);
            Assert.Equal(profile.Recording!.Events, imported.Recording!.Events);

            var local = new PersistentState
            {
                DarkMode = false,
                Playback = new PlaybackSettings { Speed = 1.5, RelativeCoordinates = true, RepeatMode = PlaybackRepeatMode.Count, Repetitions = 5, CycleGapMilliseconds = 1200 },
                Profiles = [profile]
            };
            await store.SaveAsync(local);
            var loaded = await store.LoadAsync();
            Assert.Equal("Sequência", loaded.Profiles.Single().Recording!.Name);
            Assert.Equal(local.Playback, loaded.Playback);
            Assert.False(loaded.DarkMode);
        }
        finally { Directory.Delete(root, true); }
    }

    [Fact]
    public async Task InvalidJsonImportIsRejected()
    {
        var root = Path.Combine(Path.GetTempPath(), "NocturneMacro.Tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var file = Path.Combine(root, "broken.json");
            await File.WriteAllTextAsync(file, "{broken");
            var store = new JsonProfileStore(root);
            await Assert.ThrowsAsync<InvalidDataException>(() => store.ImportAsync(file));
        }
        finally { Directory.Delete(root, true); }
    }

    [Fact]
    public void ExportedJsonUsesVersionedEnumNames()
    {
        var options = new JsonSerializerOptions { Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() } };
        var content = JsonSerializer.Serialize(new PersistentState { Profiles = [new Profile { Name = "Click", Kind = ProfileKind.Clicker, Clicker = new AutoClickSettings() }] }, options);
        Assert.Contains("\"Version\":1", content);
        Assert.Contains("\"Kind\":\"Clicker\"", content);
    }
}
