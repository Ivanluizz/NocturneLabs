using System.Diagnostics;
using System.Threading.Channels;

namespace NocturneMacro.Core;

// The hook only enqueues events. The boundary marker makes stopping wait for
// everything accepted before the stop command without blocking the UI thread.
public sealed class RecordingCapture
{
    private sealed record WorkItem(RecordingSession Session, long Start, RawMouseEvent? Event, long End,
        TaskCompletionSource<MacroRecording>? Completion);

    private readonly object _gate = new();
    private readonly Channel<WorkItem> _queue = Channel.CreateUnbounded<WorkItem>(new UnboundedChannelOptions { SingleReader = true });
    private RecordingSession? _session;
    private long _start;
    private int _eventCount;

    public RecordingCapture() => _ = ProcessAsync();
    public int EventCount => Volatile.Read(ref _eventCount);

    public void Start(string name)
    {
        lock (_gate)
        {
            if (_session is not null) throw new InvalidOperationException("Já existe uma gravação ativa.");
            _session = new RecordingSession(name);
            _start = Stopwatch.GetTimestamp();
            Interlocked.Exchange(ref _eventCount, 0);
        }
    }

    public void Enqueue(RawMouseEvent input)
    {
        lock (_gate)
        {
            if (_session is not null && input.Timestamp >= _start)
                _queue.Writer.TryWrite(new WorkItem(_session, _start, input, 0, null));
        }
    }

    public Task<MacroRecording> StopAsync()
    {
        lock (_gate)
        {
            if (_session is null) throw new InvalidOperationException("Não existe gravação ativa.");
            var completion = new TaskCompletionSource<MacroRecording>(TaskCreationOptions.RunContinuationsAsynchronously);
            var end = Stopwatch.GetTimestamp();
            _queue.Writer.TryWrite(new WorkItem(_session, _start, null, end, completion));
            _session = null;
            return completion.Task;
        }
    }

    private async Task ProcessAsync()
    {
        await foreach (var item in _queue.Reader.ReadAllAsync().ConfigureAwait(false))
        {
            if (item.Event is not null)
            {
                if (item.Session.Add(item.Event, item.Start)) Interlocked.Increment(ref _eventCount);
                continue;
            }

            try
            {
                var recording = item.Session.Finish();
                var duration = Math.Clamp((long)((item.End - item.Start) * 1000d / Stopwatch.Frequency), 0, RecordingSession.MaximumDurationMilliseconds);
                item.Completion!.SetResult(recording with { DurationMilliseconds = Math.Max(duration, recording.Events.LastOrDefault()?.ElapsedMilliseconds ?? 0) });
            }
            catch (Exception ex) { item.Completion!.SetException(ex); }
        }
    }
}
