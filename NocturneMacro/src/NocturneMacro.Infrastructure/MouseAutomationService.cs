using NocturneMacro.Core;
using System.Runtime.InteropServices;
using System.ComponentModel;

namespace NocturneMacro.Infrastructure;

public sealed class MouseAutomationService
{
    private readonly object _sync = new();
    private readonly HashSet<ClickButton> _pressed = [];
    private volatile bool _enabled = true;

    public void SetEnabled(bool enabled) => _enabled = enabled;

    public (int X, int Y) GetCursorPosition()
    {
        if (!Win32Native.GetCursorPos(out var point)) throw new Win32Exception(Marshal.GetLastWin32Error());
        return (point.X, point.Y);
    }

    public bool IsPointOnVirtualScreen(int x, int y)
    {
        var left = Win32Native.GetSystemMetrics(Win32Native.SM_XVIRTUALSCREEN);
        var top = Win32Native.GetSystemMetrics(Win32Native.SM_YVIRTUALSCREEN);
        var width = Win32Native.GetSystemMetrics(Win32Native.SM_CXVIRTUALSCREEN);
        var height = Win32Native.GetSystemMetrics(Win32Native.SM_CYVIRTUALSCREEN);
        return width > 0 && height > 0 && x >= left && y >= top && x < (long)left + width && y < (long)top + height;
    }

    public async Task ClickAsync(ClickButton button, ClickKind kind, int x, int y, bool moveFirst, CancellationToken token)
    {
        if (moveFirst) MoveTo(x, y);
        await ClickOnceAsync(button, token).ConfigureAwait(false);
        if (kind == ClickKind.Double)
        {
            await Task.Delay(55, token).ConfigureAwait(false);
            await ClickOnceAsync(button, token).ConfigureAwait(false);
        }
    }

    private Task ClickOnceAsync(ClickButton button, CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        Press(button);
        try { token.ThrowIfCancellationRequested(); }
        finally { Release(button); }
        return Task.CompletedTask;
    }

    public void SendEvent(RecordedMouseEvent item, int x, int y)
    {
        if (item.Kind != MacroEventKind.Move) MoveTo(x, y);
        switch (item.Kind)
        {
            case MacroEventKind.Move: MoveTo(x, y); break;
            case MacroEventKind.LeftDown: Press(ClickButton.Left); break;
            case MacroEventKind.LeftUp: Release(ClickButton.Left); break;
            case MacroEventKind.RightDown: Press(ClickButton.Right); break;
            case MacroEventKind.RightUp: Release(ClickButton.Right); break;
            case MacroEventKind.MiddleDown: Press(ClickButton.Middle); break;
            case MacroEventKind.MiddleUp: Release(ClickButton.Middle); break;
            case MacroEventKind.Wheel: Send(Win32Native.MOUSEEVENTF_WHEEL, unchecked((uint)item.WheelDelta)); break;
        }
    }

    public void MoveTo(int x, int y)
    {
        var left = Win32Native.GetSystemMetrics(Win32Native.SM_XVIRTUALSCREEN);
        var top = Win32Native.GetSystemMetrics(Win32Native.SM_YVIRTUALSCREEN);
        var width = Math.Max(1, Win32Native.GetSystemMetrics(Win32Native.SM_CXVIRTUALSCREEN));
        var height = Math.Max(1, Win32Native.GetSystemMetrics(Win32Native.SM_CYVIRTUALSCREEN));
        var nx = width == 1 ? 0 : Math.Clamp((int)Math.Round((x - (double)left) * 65535 / (width - 1)), 0, 65535);
        var ny = height == 1 ? 0 : Math.Clamp((int)Math.Round((y - (double)top) * 65535 / (height - 1)), 0, 65535);
        Send(Win32Native.MOUSEEVENTF_MOVE | Win32Native.MOUSEEVENTF_ABSOLUTE | Win32Native.MOUSEEVENTF_VIRTUALDESK, 0, nx, ny);
    }

    public void ReleaseAll()
    {
        ClickButton[] buttons;
        lock (_sync) buttons = [.. _pressed];
        foreach (var button in buttons) Release(button);
    }

    private void Press(ClickButton button)
    {
        Send(ButtonFlag(button, true), 0);
        lock (_sync) _pressed.Add(button);
    }

    private void Release(ClickButton button)
    {
        var shouldSend = false;
        lock (_sync) shouldSend = _pressed.Remove(button);
        if (shouldSend) Send(ButtonFlag(button, false), 0, allowWhenDisabled: true);
    }

    private static uint ButtonFlag(ClickButton button, bool down) => (button, down) switch
    {
        (ClickButton.Left, true) => Win32Native.MOUSEEVENTF_LEFTDOWN,
        (ClickButton.Left, false) => Win32Native.MOUSEEVENTF_LEFTUP,
        (ClickButton.Right, true) => Win32Native.MOUSEEVENTF_RIGHTDOWN,
        (ClickButton.Right, false) => Win32Native.MOUSEEVENTF_RIGHTUP,
        (ClickButton.Middle, true) => Win32Native.MOUSEEVENTF_MIDDLEDOWN,
        _ => Win32Native.MOUSEEVENTF_MIDDLEUP
    };

    private void Send(uint flags, uint data, int x = 0, int y = 0, bool allowWhenDisabled = false)
    {
        if (!_enabled && !allowWhenDisabled) return;
        var input = new Win32Native.Input
        {
            Type = Win32Native.INPUT_MOUSE,
            Union = new Win32Native.InputUnion { Mouse = new Win32Native.MouseInput { Dx = x, Dy = y, MouseData = data, Flags = flags, ExtraInfo = Win32Native.InjectionMarker } }
        };
        if (Win32Native.SendInput(1, [input], Marshal.SizeOf<Win32Native.Input>()) != 1) throw new Win32Exception(Marshal.GetLastWin32Error());
    }
}
