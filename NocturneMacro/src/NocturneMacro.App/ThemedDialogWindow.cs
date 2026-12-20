using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using System.ComponentModel;

namespace NocturneMacro.App;

internal class ThemedDialogWindow : Window
{
    protected StackPanel DialogContent { get; }
    private readonly Canvas _smoke = new() { ClipToBounds = true, IsHitTestVisible = true };
    private bool _canClose;
    private bool _closingWithSmoke;
    private int _animationVersion;

    protected ThemedDialogWindow(Window owner, string title)
    {
        Owner = owner;
        Title = title;
        Width = 430;
        SizeToContent = SizeToContent.Height;
        WindowStartupLocation = WindowStartupLocation.CenterOwner;
        WindowStyle = WindowStyle.None;
        ResizeMode = ResizeMode.NoResize;
        ShowInTaskbar = false;
        FontFamily = new FontFamily("Consolas");

        foreach (var key in new[]
        {
            "Theme.Background", "Theme.Input", "Theme.Tab", "Theme.Header", "Theme.Panel", "Theme.Control", "Theme.TabSelected",
            "Theme.Track", "Theme.Button", "Theme.Selected", "Theme.Hover", "Theme.Border", "Theme.Danger", "Theme.ButtonBorder",
            "Theme.ButtonPressed", "Theme.StatusIdle", "Theme.Primary", "Theme.Muted", "Theme.Wine", "Theme.Footer", "Theme.Purple",
            "Theme.Secondary", "Theme.Label", "Theme.Highlight", "Theme.Text", "Theme.SelectedText", "Theme.PrimaryText", "Theme.DangerText",
            "Theme.Smoke1", "Theme.Smoke2", "Theme.Smoke3", "Theme.Smoke4"
        })
            if (owner.TryFindResource(key) is SolidColorBrush brush) Resources[key] = new SolidColorBrush(brush.Color);
        foreach (var controlType in new[] { typeof(TextBlock), typeof(TextBox), typeof(Button) })
            if (owner.TryFindResource(controlType) is Style style) Resources[controlType] = style;
        foreach (var key in new[] { "PrimaryButton", "DangerButton" })
            if (owner.TryFindResource(key) is Style style) Resources[key] = style;

        Background = Brush("Theme.Panel");
        Foreground = Brush("Theme.Text");
        var frame = new Border { Background = Brush("Theme.Panel"), BorderBrush = Brush("Theme.Border"), BorderThickness = new Thickness(1) };
        var layout = new Grid();
        layout.RowDefinitions.Add(new RowDefinition { Height = new GridLength(42) });
        layout.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        var header = new Grid { Background = Brush("Theme.Header") };
        header.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        header.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(42) });
        var caption = new TextBlock { Text = "✦  " + title.ToUpperInvariant(), FontWeight = FontWeights.Bold, FontSize = 12, Margin = new Thickness(16, 0, 0, 0), TextTrimming = TextTrimming.CharacterEllipsis, TextWrapping = TextWrapping.NoWrap, Foreground = Brush("Theme.Highlight") };
        var close = new Button { Content = "×", Padding = new Thickness(0), Background = Brushes.Transparent, BorderThickness = new Thickness(0), FontSize = 18, ToolTip = "Fechar" };
        close.Click += (_, _) => Complete(false);
        System.Windows.Automation.AutomationProperties.SetName(close, "Fechar");
        Grid.SetColumn(close, 1);
        header.Children.Add(caption);
        header.Children.Add(close);
        header.MouseLeftButtonDown += (_, e) =>
        {
            if (e.ButtonState == MouseButtonState.Pressed && (ReferenceEquals(e.OriginalSource, header) || ReferenceEquals(e.OriginalSource, caption))) DragMove();
        };
        layout.Children.Add(header);
        DialogContent = new StackPanel { Margin = new Thickness(20, 18, 20, 20) };
        Grid.SetRow(DialogContent, 1);
        layout.Children.Add(DialogContent);
        var root = new Grid();
        root.Children.Add(layout);
        _smoke.Background = Brush("Theme.Panel");
        root.Children.Add(_smoke);
        frame.Child = root;
        Content = frame;
        Loaded += async (_, _) => await RevealAsync();
        PreviewKeyDown += (_, e) =>
        {
            if (e.Key == Key.Escape) { e.Handled = true; Complete(false); }
            else if (_smoke.IsHitTestVisible && (e.Key == Key.Enter || e.Key == Key.Space)) e.Handled = true;
        };
    }

    protected SolidColorBrush Brush(string key) => Resources[key] as SolidColorBrush ?? Brushes.Transparent;

    protected void Complete(bool result)
    {
        if (!_closingWithSmoke) _ = CloseWithSmokeAsync(result);
    }

    protected override void OnClosing(CancelEventArgs e)
    {
        if (!_canClose)
        {
            e.Cancel = true;
            Complete(false);
        }
        base.OnClosing(e);
    }

    private async Task RevealAsync()
    {
        var version = ++_animationVersion;
        BuildSmoke(appearing: true);
        await Task.Delay(650);
        if (version != _animationVersion || _closingWithSmoke) return;
        _smoke.Children.Clear();
        _smoke.IsHitTestVisible = false;
    }

    private async Task CloseWithSmokeAsync(bool result)
    {
        _closingWithSmoke = true;
        ++_animationVersion;
        _smoke.IsHitTestVisible = true;
        BuildSmoke(appearing: false);
        await Task.Delay(420);
        BeginAnimation(OpacityProperty, new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(220)));
        await Task.Delay(250);
        _canClose = true;
        DialogResult = result;
    }

    private void BuildSmoke(bool appearing)
    {
        _smoke.Children.Clear();
        _smoke.Background = Brushes.Transparent;
        var width = Math.Max(1, _smoke.ActualWidth);
        var height = Math.Max(1, _smoke.ActualHeight);
        var pixel = Math.Max(10, Math.Ceiling(Math.Max(width / 48, height / 28)));
        for (var y = 0; y < (int)Math.Ceiling(height / pixel); y++)
        for (var x = 0; x < (int)Math.Ceiling(width / pixel); x++)
        {
            var tile = new Rectangle { Width = pixel + 1, Height = pixel + 1, Opacity = appearing ? 1 : 0, SnapsToDevicePixels = true };
            tile.Fill = Brush($"Theme.Smoke{1 + (x * 3 + y * 7) % 4}");
            Canvas.SetLeft(tile, x * pixel);
            Canvas.SetTop(tile, y * pixel);
            _smoke.Children.Add(tile);
            var delay = (x * 23 + y * 41) % 170;
            var animation = appearing
                ? new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(340)) { BeginTime = TimeSpan.FromMilliseconds(110 + delay) }
                : new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(230)) { BeginTime = TimeSpan.FromMilliseconds(delay) };
            tile.BeginAnimation(OpacityProperty, animation);
        }
    }
}
