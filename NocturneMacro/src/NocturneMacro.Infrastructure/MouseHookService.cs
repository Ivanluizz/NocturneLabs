using System.Diagnostics;
using NocturneMacro.Core;

namespace NocturneMacro.Infrastructure;

public sealed class MouseHookService : IDisposable
{
    private readonly RecordingCapture _capture = new();
    private readonly ManualResetEventSlim _ready = new();
    private readonly Win32Native.HookProc _callback;
    private Thread? _thread;
    private nint _hook;
    private uint _threadId;
    private Exception? _startupError;
    private bool _disposed;
    private nint _controlWindow;
    private int _suppressedButtons;

    public MouseHookService() => _callback = OnHook;
    public RecordingCapture Capture => _capture;
    public void SetControlWindow(nint window) => _controlWindow = window;
    public bool IsRunning => _hook != 0;

    public void Start()
    {
        if (_thread is not null) return;
        _thread = new Thread(HookThread) { IsBackground = true, Name = "Nocturne mouse hook" };
        _thread.Start();
        if (!_ready.Wait(TimeSpan.FromSeconds(5))) throw new TimeoutException("O hook global do mouse não respondeu a tempo.");
        if (_startupError is not null) throw new InvalidOperationException("Não foi possível instalar o hook global do mouse.", _startupError);
    }

    private void HookThread()
    {
        _threadId = Win32Native.GetCurrentThreadId();
        Win32Native.PeekMessage(out _, 0, 0, 0, 0);
        _hook = Win32Native.SetWindowsHookEx(Win32Native.WH_MOUSE_LL, _callback, Win32Native.GetModuleHandle(null), 0);
        if (_hook == 0)
        {
            _startupError = new System.ComponentModel.Win32Exception(System.Runtime.InteropServices.Marshal.GetLastWin32Error());
            _ready.Set();
            return;
        }
        _ready.Set();
        try
        {
            while (Win32Native.GetMessage(out var message, 0, 0, 0) > 0)
            {
                Win32Native.TranslateMessage(ref message);
                Win32Native.DispatchMessage(ref message);
            }
        }
        finally
        {
            if (_hook != 0) Win32Native.UnhookWindowsHookEx(_hook);
            _hook = 0;
        }
    }

    private nint OnHook(int code, nuint wParam, nint lParam)
    {
        if (code == Win32Native.HC_ACTION)
        {
            var data = System.Runtime.InteropServices.Marshal.PtrToStructure<Win32Native.MouseHookData>(lParam);
            var injectedFlags = (data.Flags & (Win32Native.LLMHF_INJECTED | Win32Native.LLMHF_LOWER_IL_INJECTED)) != 0;
            var ownInjected = injectedFlags && data.ExtraInfo == Win32Native.InjectionMarker;
            if (MouseEventFilter.ShouldRecord(ownInjected) && TryMap((uint)wParam, data, out var kind, out var wheel) && !IsControlClick(kind, data.Point))
                _capture.Enqueue(new RawMouseEvent(Stopwatch.GetTimestamp(), kind, data.Point.X, data.Point.Y, wheel, ownInjected));
        }
        return Win32Native.CallNextHookEx(_hook, code, wParam, lParam);
    }

    private bool IsControlClick(MacroEventKind kind, Win32Native.Point point)
    {
        var bit = kind switch
        {
            MacroEventKind.LeftDown or MacroEventKind.LeftUp => 1,
            MacroEventKind.RightDown or MacroEventKind.RightUp => 2,
            MacroEventKind.MiddleDown or MacroEventKind.MiddleUp => 4,
            _ => 0
        };
        if (bit == 0) return false;
        if (kind is MacroEventKind.LeftUp or MacroEventKind.RightUp or MacroEventKind.MiddleUp)
        {
            var suppressed = (_suppressedButtons & bit) != 0;
            _suppressedButtons &= ~bit;
            return suppressed;
        }
        var target = Win32Native.WindowFromPoint(point);
        if (_controlWindow == 0 || Win32Native.GetAncestor(target, Win32Native.GA_ROOT) != _controlWindow) return false;
        _suppressedButtons |= bit;
        return true;
    }

    private static bool TryMap(uint message, Win32Native.MouseHookData data, out MacroEventKind kind, out int wheel)
    {
        wheel = 0;
        kind = message switch
        {
            Win32Native.WM_MOUSEMOVE => MacroEventKind.Move,
            Win32Native.WM_LBUTTONDOWN => MacroEventKind.LeftDown,
            Win32Native.WM_LBUTTONUP => MacroEventKind.LeftUp,
            Win32Native.WM_RBUTTONDOWN => MacroEventKind.RightDown,
            Win32Native.WM_RBUTTONUP => MacroEventKind.RightUp,
            Win32Native.WM_MBUTTONDOWN => MacroEventKind.MiddleDown,
            Win32Native.WM_MBUTTONUP => MacroEventKind.MiddleUp,
            Win32Native.WM_MOUSEWHEEL => MacroEventKind.Wheel,
            _ => (MacroEventKind)(-1)
        };
        if (kind == MacroEventKind.Wheel) wheel = unchecked((short)(data.MouseData >> 16));
        return (int)kind >= 0;
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        if (_threadId != 0) Win32Native.PostThreadMessage(_threadId, Win32Native.WM_QUIT, 0, 0);
        if (_thread is not null && Thread.CurrentThread != _thread) _thread.Join(TimeSpan.FromSeconds(2));
        _ready.Dispose();
    }
}
