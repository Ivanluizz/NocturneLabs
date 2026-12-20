using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Animation;

namespace NocturneMacro.App;

public sealed class ChainFrame : FrameworkElement
{
    public static readonly DependencyProperty ChainBrushProperty = DependencyProperty.Register(nameof(ChainBrush), typeof(Brush), typeof(ChainFrame), new FrameworkPropertyMetadata(Brushes.Gray, FrameworkPropertyMetadataOptions.AffectsRender));
    public Brush ChainBrush { get => (Brush)GetValue(ChainBrushProperty); set => SetValue(ChainBrushProperty, value); }
    public static readonly DependencyProperty ReflectionBrushProperty = DependencyProperty.Register(nameof(ReflectionBrush), typeof(Brush), typeof(ChainFrame), new FrameworkPropertyMetadata(Brushes.White, FrameworkPropertyMetadataOptions.AffectsRender));
    public Brush ReflectionBrush { get => (Brush)GetValue(ReflectionBrushProperty); set => SetValue(ReflectionBrushProperty, value); }
    public static readonly DependencyProperty PhaseProperty = DependencyProperty.Register(nameof(Phase), typeof(double), typeof(ChainFrame), new FrameworkPropertyMetadata(0d, FrameworkPropertyMetadataOptions.AffectsRender));
    public double Phase { get => (double)GetValue(PhaseProperty); set => SetValue(PhaseProperty, value); }

    public ChainFrame()
    {
        IsHitTestVisible = false;
        SnapsToDevicePixels = true;
        Loaded += (_, _) =>
        {
            var shimmer = new DoubleAnimationUsingKeyFrames { RepeatBehavior = RepeatBehavior.Forever, Duration = TimeSpan.FromSeconds(11) };
            shimmer.KeyFrames.Add(new LinearDoubleKeyFrame(0, KeyTime.FromTimeSpan(TimeSpan.Zero)));
            shimmer.KeyFrames.Add(new LinearDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.FromSeconds(3.5))));
            shimmer.KeyFrames.Add(new DiscreteDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.FromSeconds(11))));
            BeginAnimation(PhaseProperty, shimmer);
        };
        Unloaded += (_, _) => BeginAnimation(PhaseProperty, null);
    }

    protected override void OnRender(DrawingContext dc)
    {
        base.OnRender(dc);
        var width = ActualWidth; var height = ActualHeight;
        if (width < 20 || height < 20) return;
        var pen = new Pen(ChainBrush, 2);
        var color = (ReflectionBrush as SolidColorBrush)?.Color ?? Colors.White;
        var center = -width * 0.35 + Phase * width * 1.7;
        var shimmerBrush = new LinearGradientBrush
        {
            MappingMode = BrushMappingMode.Absolute,
            StartPoint = new Point(center - width * 0.18, 0),
            EndPoint = new Point(center + width * 0.18, 0),
            SpreadMethod = GradientSpreadMethod.Pad
        };
        shimmerBrush.GradientStops.Add(new GradientStop(Color.FromArgb(0, color.R, color.G, color.B), 0));
        shimmerBrush.GradientStops.Add(new GradientStop(Color.FromArgb(220, color.R, color.G, color.B), 0.5));
        shimmerBrush.GradientStops.Add(new GradientStop(Color.FromArgb(0, color.R, color.G, color.B), 1));
        var glint = new Pen(shimmerBrush, 2.5);
        void Link(Rect rectangle)
        {
            dc.PushOpacity(0.72);
            dc.DrawRectangle(null, pen, rectangle);
            dc.Pop();
            dc.DrawRectangle(null, glint, rectangle);
        }
        for (double x = 5; x < width - 10; x += 12)
        {
            Link(new Rect(x, 3, 8, 4));
            Link(new Rect(x, height - 7, 8, 4));
        }
        for (double y = 9; y < height - 14; y += 12)
        {
            Link(new Rect(3, y, 4, 8));
            Link(new Rect(width - 7, y, 4, 8));
        }
    }
}
