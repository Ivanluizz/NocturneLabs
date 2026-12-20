using System.Diagnostics;
using System.Windows;
using System.Windows.Media;
using System.Windows.Threading;

namespace NocturneMacro.App;

// Small, local pixel sprites. The timer only runs during a hover transition.
public sealed class GothicActionGlyph : FrameworkElement
{
    public static readonly DependencyProperty IsHoveredProperty = DependencyProperty.Register(nameof(IsHovered), typeof(bool), typeof(GothicActionGlyph), new PropertyMetadata(false, HoverChanged));
    public static readonly DependencyProperty GlyphBrushProperty = DependencyProperty.Register(nameof(GlyphBrush), typeof(Brush), typeof(GothicActionGlyph), new FrameworkPropertyMetadata(Brushes.White, FrameworkPropertyMetadataOptions.AffectsRender));
    public static readonly DependencyProperty EyeBrushProperty = DependencyProperty.Register(nameof(EyeBrush), typeof(Brush), typeof(GothicActionGlyph), new FrameworkPropertyMetadata(Brushes.Black, FrameworkPropertyMetadataOptions.AffectsRender));
    public static readonly DependencyProperty KindProperty = DependencyProperty.Register(nameof(Kind), typeof(string), typeof(GothicActionGlyph), new FrameworkPropertyMetadata("Edit", FrameworkPropertyMetadataOptions.AffectsRender));

    private static readonly string[] Cross = ["................", "..##........##..", "..###......###..", "...###....###...", "....###..###....", ".....######.....", "......####......", "......####......", ".....######.....", "....###..###....", "...###....###...", "..###......###..", "..##........##..", "................"];
    private static readonly string[] Pen = ["............##..", "...........####.", "..........####..", "..#......####...", ".###....####....", "..#....####.....", "......####......", ".....####.......", "....####........", "...####.........", "..####..........", "..###...........", "..##............", ".##............."];
    private static readonly string[] BatOpen = ["................", "................", ".#....#..#....#.", ".##...####...##.", ".###.######.###.", ".##############.", ".#####O##O#####.", ".##############.", "..###.####.###..", "...##..##..##...", ".......##.......", "................", "................", "................"];
    private static readonly string[] BatFolded = ["................", "................", "......#..#......", "......####......", "..#..######..#..", ".###.######.###.", ".#####O##O#####.", "..############..", "...##########...", "....##.##.##....", ".......##.......", "................", "................", "................"];
    private static readonly string[] SnakeA = ["................", "..........###...", ".........##O##..", ".........#####..", "...........##...", "......#######...", ".....##.........", ".....##.........", "......######....", "...........##...", "..##.......##...", "..##########....", "...########.....", "................"];
    private static readonly string[] SnakeB = ["................", ".........###....", "........##O##...", "........#####...", "..........##....", "......#####.....", ".....##.........", ".....###........", ".......#####....", "...........##...", "..##.......##...", "..##########....", "...########.....", "................"];

    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromMilliseconds(40) };
    private long _lastTick;
    private double _blend;
    private double _phase;

    public GothicActionGlyph()
    {
        Width = Height = 16;
        IsHitTestVisible = false;
        SnapsToDevicePixels = true;
        _timer.Tick += Tick;
        Loaded += (_, _) => { if (IsHovered) StartAnimation(); };
        Unloaded += (_, _) => _timer.Stop();
    }

    public bool IsHovered { get => (bool)GetValue(IsHoveredProperty); set => SetValue(IsHoveredProperty, value); }
    public Brush GlyphBrush { get => (Brush)GetValue(GlyphBrushProperty); set => SetValue(GlyphBrushProperty, value); }
    public Brush EyeBrush { get => (Brush)GetValue(EyeBrushProperty); set => SetValue(EyeBrushProperty, value); }
    public string Kind { get => (string)GetValue(KindProperty); set => SetValue(KindProperty, value); }

    private static void HoverChanged(DependencyObject sender, DependencyPropertyChangedEventArgs e) => ((GothicActionGlyph)sender).StartAnimation();

    private void StartAnimation()
    {
        _lastTick = Stopwatch.GetTimestamp();
        if (IsLoaded) _timer.Start();
    }

    private void Tick(object? sender, EventArgs e)
    {
        var now = Stopwatch.GetTimestamp();
        var seconds = Math.Clamp((now - _lastTick) / (double)Stopwatch.Frequency, 0, 0.1);
        _lastTick = now;
        _phase += seconds;
        _blend = Math.Clamp(_blend + (IsHovered ? 1 : -1) * seconds / 0.20, 0, 1);
        InvalidateVisual();
        if (!IsHovered && _blend <= 0) _timer.Stop();
    }

    protected override void OnRender(DrawingContext drawingContext)
    {
        base.OnRender(drawingContext);
        var delete = Kind == "Delete";
        var frame = ((int)(_phase / 0.17) & 1) == 0;
        DrawSprite(drawingContext, delete ? Cross : Pen, 1 - _blend);
        DrawSprite(drawingContext, delete ? (frame ? BatOpen : BatFolded) : (frame ? SnakeA : SnakeB), _blend);
    }

    private void DrawSprite(DrawingContext drawingContext, string[] sprite, double opacity)
    {
        if (opacity <= 0) return;
        drawingContext.PushOpacity(opacity);
        for (var y = 0; y < sprite.Length; y++)
        for (var x = 0; x < sprite[y].Length; x++)
        {
            var pixel = sprite[y][x];
            if (pixel is '#' or 'O') drawingContext.DrawRectangle(pixel == 'O' ? EyeBrush : GlyphBrush, null, new Rect(x, y + 1, 1, 1));
        }
        drawingContext.Pop();
    }
}
