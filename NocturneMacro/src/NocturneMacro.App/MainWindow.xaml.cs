using Microsoft.Win32;
using NocturneMacro.Core;
using NocturneMacro.Infrastructure;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Windows.Automation;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Data;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;
using Rectangle = System.Windows.Shapes.Rectangle;

namespace NocturneMacro.App;

public partial class MainWindow : Window
{
    private static readonly IReadOnlyDictionary<string, Color> DarkThemeColors = CreateThemePalette(
        ("Theme.Background", "#111019"), ("Theme.Input", "#15121C"), ("Theme.Tab", "#17131E"), ("Theme.Header", "#18131F"),
        ("Theme.Panel", "#1D1727"), ("Theme.Control", "#211A2C"), ("Theme.TabSelected", "#241B2E"), ("Theme.Track", "#30233C"),
        ("Theme.Button", "#31223E"), ("Theme.Selected", "#382547"), ("Theme.Hover", "#49305C"), ("Theme.Border", "#49354F"),
        ("Theme.Danger", "#592D3D"), ("Theme.ButtonBorder", "#644878"), ("Theme.ButtonPressed", "#6B3D82"), ("Theme.StatusIdle", "#6F6676"),
        ("Theme.Primary", "#70478A"), ("Theme.Muted", "#806D8D"), ("Theme.Wine", "#8E3B53"), ("Theme.Footer", "#8F7A9A"),
        ("Theme.Purple", "#A878D2"), ("Theme.Secondary", "#A996B5"), ("Theme.Label", "#C8B4D2"), ("Theme.Highlight", "#DCA3F5"),
        ("Theme.Text", "#F0DDF8"), ("Theme.SelectedText", "#FFFFFF"), ("Theme.PrimaryText", "#F0DDF8"), ("Theme.DangerText", "#F0DDF8"),
        ("Theme.ToggleTrack", "#211A2C"), ("Theme.ToggleOrb", "#31223E"), ("Theme.ToggleCutout", "#31223E"), ("Theme.Sun", "#F0C776"),
        ("Theme.Bat", "#70478A"), ("Theme.Smoke1", "#70478A"), ("Theme.Smoke2", "#A878D2"), ("Theme.Smoke3", "#806D8D"), ("Theme.Smoke4", "#DCA3F5"), ("Theme.DeleteIcon", "#F08091"), ("Theme.ChainReflection", "#FFF1FF"),
        ("Theme.StatusRecording", "#DC465B"), ("Theme.StatusPlaying", "#A878D2"), ("Theme.StatusPaused", "#DCA3F5"), ("Theme.StatusClicking", "#8E3B53"));

    private static readonly IReadOnlyDictionary<string, Color> LightThemeColors = CreateThemePalette(
        ("Theme.Background", "#D5D5D9"), ("Theme.Input", "#F3F3F5"), ("Theme.Tab", "#C9C9CE"), ("Theme.Header", "#D0D0D4"),
        ("Theme.Panel", "#E7E7EA"), ("Theme.Control", "#DCDCE0"), ("Theme.TabSelected", "#F0F0F2"), ("Theme.Track", "#B9B9BF"),
        ("Theme.Button", "#D8D8DC"), ("Theme.Selected", "#C3C3C9"), ("Theme.Hover", "#C9C9CF"), ("Theme.Border", "#626269"),
        ("Theme.Danger", "#49494F"), ("Theme.ButtonBorder", "#66666D"), ("Theme.ButtonPressed", "#AFAFB6"), ("Theme.StatusIdle", "#66666D"),
        ("Theme.Primary", "#34343A"), ("Theme.Muted", "#626269"), ("Theme.Wine", "#45454B"), ("Theme.Footer", "#55555C"),
        ("Theme.Purple", "#39393F"), ("Theme.Secondary", "#5C5C63"), ("Theme.Label", "#424248"), ("Theme.Highlight", "#29292F"),
        ("Theme.Text", "#202025"), ("Theme.SelectedText", "#202025"), ("Theme.PrimaryText", "#F5F5F6"), ("Theme.DangerText", "#F5F5F6"),
        ("Theme.ToggleTrack", "#AFAFB5"), ("Theme.ToggleOrb", "#F1F1F3"), ("Theme.ToggleCutout", "#F1F1F3"), ("Theme.Sun", "#39393F"),
        ("Theme.Bat", "#4A4A50"), ("Theme.Smoke1", "#4A4A50"), ("Theme.Smoke2", "#29292F"), ("Theme.Smoke3", "#76767D"), ("Theme.Smoke4", "#3D3D43"), ("Theme.DeleteIcon", "#A21E37"), ("Theme.ChainReflection", "#FFFFFF"),
        ("Theme.StatusRecording", "#55555C"), ("Theme.StatusPlaying", "#3F3F45"), ("Theme.StatusPaused", "#68686F"), ("Theme.StatusClicking", "#48484E"));

    private readonly JsonProfileStore _store = new();
    private readonly MouseAutomationService _mouse = new();
    private readonly MouseHookService _hook = new();
    private readonly GlobalHotkeyService _hotkeys = new();
    private readonly OperationStateMachine _state = new();
    private readonly ObservableCollection<Profile> _profiles = [];
    private readonly DispatcherTimer _uiTimer = new() { Interval = TimeSpan.FromMilliseconds(250) };
    private readonly DispatcherTimer _saveTimer = new() { Interval = TimeSpan.FromMilliseconds(500) };
    private readonly DispatcherTimer _effectsTimer = new() { Interval = TimeSpan.FromMilliseconds(40) };
    private readonly CancellationTokenSource _lifetime = new();
    private readonly Stopwatch _effectsClock = Stopwatch.StartNew();
    private readonly List<BatSprite> _batSprites = [];
    private readonly List<SmokePixel> _smokePixels = [];
    private bool _suppressUiEvents = true;
    private bool _effectsInitialized;
    private PersistentState _persistent = new();
    private CancellationTokenSource? _operationCts;
    private PauseGate? _pauseGate;
    private Task? _operationTask;
    private Stopwatch? _elapsedWatch;
    private Stopwatch? _recordingWatch;
    private bool _recordingStopping;
    private bool _recordPulse;
    private bool _hookAvailable;
    private bool _closing;
    private bool _closeReady;
    private int _lastSelectedTabIndex;
    private double _lastEffectsSeconds;
    private long _lastSmokeMilliseconds = -1000;
    private int _effectsFrame;
    private bool _isDarkMode = true;

    public MainWindow()
    {
        InitializeComponent();
        _lastSelectedTabIndex = MainTabs.SelectedIndex;
        ProfilesList.ItemsSource = _profiles;
#if RECORDER_ONLY
        CollectionViewSource.GetDefaultView(_profiles).Filter = item => item is Profile { Kind: ProfileKind.Recording };
        MainTabs.Items.RemoveAt(0);
        MainTabs.SelectedIndex = 0;
        _lastSelectedTabIndex = 0;
        SaveClickerProfileButton.Visibility = Visibility.Collapsed;
        SaveClickerProfileButton.Content = string.Empty;
        Title = "Nocturne Macro Recorder";
        ProfileDescriptionText.Text = "Gerencie gravações locais. Os arquivos ficam neste computador.";
        HotkeyHelpText.Text = "F8 inicia ou interrompe a reprodução. F9 cancela e solta botões. F10 inicia/finaliza a gravação.";
        FooterHotkeysText.Text = "F8 REPRODUZIR   ·   F9 PARADA DE EMERGÊNCIA   ·   F10 GRAVAÇÃO";
#endif
        _uiTimer.Tick += UiTimer_Tick;
        _uiTimer.Start();
        _saveTimer.Tick += SaveTimer_Tick;
        DataPathText.Text = AppDataPaths.RootDirectory;
        ButtonBox.SelectedIndex = 0;
        ClickKindBox.SelectedIndex = 0;
        LocationBox.SelectedIndex = 0;
        PlaybackSpeedBox.SelectedIndex = 1;
        CoordinatesModeBox.SelectedIndex = 0;
        PlaybackModeBox.SelectedIndex = 0;
        _suppressUiEvents = false;
        Loaded += MainWindow_Loaded;
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        InitializeAmbientEffects();
        try
        {
            _persistent = await _store.LoadAsync();
            _profiles.Clear();
            foreach (var profile in _persistent.Profiles) _profiles.Add(profile);
            ApplySettings(_persistent.AutoClick);
            ApplyPlaybackSettings(_persistent.Playback);
            RefreshRecordingList();
        }
        catch (Exception ex)
        {
            Log(ex);
            MessageDialog.Notify(this, "Dados locais", $"Não foi possível carregar os perfis locais. O arquivo original foi preservado.\n\n{ex.Message}");
            _persistent = new PersistentState();
            ApplySettings(_persistent.AutoClick);
        }

        ApplyTheme(_persistent.DarkMode, animate: false);

        try
        {
            _hook.Start();
            _hookAvailable = true;
            EngineStatusText.Text = "Hook global do mouse ativo · filtro de eventos injetados ligado";
        }
        catch (Exception ex)
        {
            Log(ex);
            _hookAvailable = false;
            EngineStatusText.Text = "Captura global indisponível. A reprodução continua disponível.";
        }
        UpdateHeader();
        UpdateControls();
    }

    private void Window_SourceInitialized(object? sender, EventArgs e)
    {
        var hwnd = new WindowInteropHelper(this).Handle;
        _hook.SetControlWindow(hwnd);
        var source = HwndSource.FromHwnd(hwnd);
        if (source is null) return;
        source.AddHook(WindowProc);
        var warnings = _hotkeys.Register(hwnd);
        _hotkeys.Pressed += Hotkeys_Pressed;
        HotkeyStatusText.Text = _hotkeys.StatusText;
        if (!_hotkeys.EmergencyStopAvailable) HotkeyStatusText.Text += " · F9 indisponível: loops infinitos bloqueados.";
        foreach (var warning in warnings) Log(new InvalidOperationException(warning));
        if (warnings.Count > 0)
            Dispatcher.BeginInvoke(() => MessageDialog.Notify(this, "Atalhos globais", string.Join("\n", warnings)));
    }

    private nint WindowProc(nint hwnd, int message, nint wParam, nint lParam, ref bool handled)
    {
        if (message == GlobalHotkeyService.HotkeyMessage && _hotkeys.Dispatch(wParam.ToInt32())) handled = true;
        return 0;
    }

    private async void CpsText_TextChanged(object sender, TextChangedEventArgs e)
    {
        if (_suppressUiEvents || !TryDecimal(CpsText.Text, out var cps) || cps is < 1 or > 100) return;
        SetInterval(TimingRules.CpsToInterval(cps));
        ScheduleSave();
    }

    private void CpsSlider_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (_suppressUiEvents || CpsText is null) return;
        var cps = (int)Math.Round(CpsSlider.Value);
        _suppressUiEvents = true;
        CpsText.Text = cps.ToString(CultureInfo.InvariantCulture);
        _suppressUiEvents = false;
        SetInterval(TimingRules.CpsToInterval(cps));
        ScheduleSave();
    }

    private void MainTabs_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (!ReferenceEquals(e.OriginalSource, MainTabs) || !IsLoaded) return;
        var selectedIndex = MainTabs.SelectedIndex;
        if (selectedIndex == _lastSelectedTabIndex) return;
        var direction = selectedIndex > _lastSelectedTabIndex ? 1 : -1;
        _lastSelectedTabIndex = selectedIndex;
        Dispatcher.BeginInvoke(() => AnimateSelectedTab(direction), DispatcherPriority.Loaded);
    }

    private void AnimateSelectedTab(int direction)
    {
        if (MainTabs.Template.FindName("PART_SelectedContentHost", MainTabs) is not ContentPresenter presenter) return;
        var offset = direction * 26d;
        var translation = new TranslateTransform(offset, 0);
        presenter.RenderTransform = translation;
        presenter.Opacity = 0;
        translation.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(offset, 0, TimeSpan.FromMilliseconds(230))
        {
            EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
        });
        presenter.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(190))
        {
            EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
        });
    }

    private void ThemeToggle_Click(object sender, RoutedEventArgs e)
    {
        var darkMode = !_isDarkMode;
        _persistent = _persistent with { DarkMode = darkMode };
        ApplyTheme(darkMode, animate: true);
        ScheduleSave();
    }

    private void ApplyTheme(bool darkMode, bool animate)
    {
        _isDarkMode = darkMode;
        var colors = darkMode ? DarkThemeColors : LightThemeColors;
        foreach (var (key, targetColor) in colors)
        {
            // Brushes from XAML resources can become frozen once a control template consumes them.
            // Replace each resource instead of mutating/animating a shared Freezable; DynamicResource
            // consumers update together and the toggle glyph keeps its own smooth transition.
            Resources[key] = new SolidColorBrush(targetColor);
        }

        var description = darkMode ? "Alternar para o tema claro" : "Alternar para o tema escuro";
        ThemeToggleButton.ToolTip = description;
        AutomationProperties.SetName(ThemeToggleButton, description);
        AnimateThemeGlyphs(darkMode, animate);
    }

    private void AnimateThemeGlyphs(bool darkMode, bool animate)
    {
        var orbX = darkMode ? 0d : 26d;
        var moonOpacity = darkMode ? 1d : 0d;
        var moonScale = darkMode ? 1d : 0.48d;
        var moonAngle = darkMode ? 0d : 110d;
        var sunOpacity = darkMode ? 0d : 1d;
        var sunScale = darkMode ? 0.45d : 1d;
        var sunAngle = darkMode ? -75d : 0d;
        if (!animate)
        {
            ThemeOrbTranslation.X = orbX;
            MoonGlyph.Opacity = moonOpacity;
            MoonScale.ScaleX = MoonScale.ScaleY = moonScale;
            MoonRotation.Angle = moonAngle;
            SunGlyph.Opacity = sunOpacity;
            SunScale.ScaleX = SunScale.ScaleY = sunScale;
            SunRotation.Angle = sunAngle;
            return;
        }

        var ease = new CubicEase { EasingMode = EasingMode.EaseInOut };
        AnimateValue(ThemeOrbTranslation, TranslateTransform.XProperty, orbX, 430, 0, ease);
        AnimateValue(MoonGlyph, UIElement.OpacityProperty, moonOpacity, 220, 0, ease);
        AnimateValue(MoonScale, ScaleTransform.ScaleXProperty, moonScale, 260, 0, ease);
        AnimateValue(MoonScale, ScaleTransform.ScaleYProperty, moonScale, 260, 0, ease);
        AnimateValue(MoonRotation, RotateTransform.AngleProperty, moonAngle, 300, 0, ease);
        AnimateValue(SunGlyph, UIElement.OpacityProperty, sunOpacity, 300, 70, ease);
        AnimateValue(SunScale, ScaleTransform.ScaleXProperty, sunScale, 340, 70, ease);
        AnimateValue(SunScale, ScaleTransform.ScaleYProperty, sunScale, 340, 70, ease);
        AnimateValue(SunRotation, RotateTransform.AngleProperty, sunAngle, 380, 70, ease);
    }

    private static void AnimateValue(DependencyObject target, DependencyProperty property, double destination, int durationMs, int delayMs, IEasingFunction easing)
    {
        var current = (double)target.GetValue(property);
        var animation = new DoubleAnimation(current, destination, TimeSpan.FromMilliseconds(durationMs))
        {
            BeginTime = TimeSpan.FromMilliseconds(delayMs),
            EasingFunction = easing
        };
        if (target is UIElement element) element.BeginAnimation(property, animation, HandoffBehavior.SnapshotAndReplace);
        else if (target is Animatable animatable) animatable.BeginAnimation(property, animation, HandoffBehavior.SnapshotAndReplace);
    }

    private static IReadOnlyDictionary<string, Color> CreateThemePalette(params (string Key, string Hex)[] entries)
    {
        var converter = new ColorConverter();
        return entries.ToDictionary(entry => entry.Key, entry => (Color)converter.ConvertFromInvariantString(entry.Hex)!);
    }

    private void InitializeAmbientEffects()
    {
        if (_effectsInitialized) return;
        _effectsInitialized = true;

        string[] wingSpread = ["#...........#..#...........#", "##.........######.........##", "###.......########.......###", "####.....##########.....####", "######..############..######", "############################", "############################", ".###.##################.###.", "..#...###.########.###...#..", ".......#...######...#.......", "............####............", ".............##............."];
        string[] wingFolded = ["....#.......#..#.......#....", "...###.....######.....###...", "..#####...########...#####..", "..######.##########.######..", "...######################...", "....###.############.###....", ".....#...##########...#.....", "..........########..........", "..........########..........", "...........######...........", "............####............", ".............##............."];
        (string[] Open, string[] Folded)[] wingFrames = [(wingSpread, wingFolded), (wingFolded, wingSpread)];

        var width = Math.Max(1, BatLayer.ActualWidth);
        var height = Math.Max(1, BatLayer.ActualHeight);
        for (var i = 0; i < 5; i++)
        {
            var frames = wingFrames[i % wingFrames.Length];
            var sprite = CreateBatSprite(frames.Open, frames.Folded);
            var x = (width + sprite.Width) * i / 6d - sprite.Width;
            var baseY = Math.Clamp(82 + (height - 170) * ((i + 0.5) / 6d), 58, Math.Max(58, height - 42));
            var bat = new BatSprite(sprite.Root, sprite.OpenWings, sprite.FoldedWings, x, baseY, 12 + (i % 4) * 3.2, i * 1.17, sprite.Width);
            _batSprites.Add(bat);
            BatLayer.Children.Add(bat.Root);
            Canvas.SetLeft(bat.Root, bat.X);
            Canvas.SetTop(bat.Root, bat.BaseY);
        }

        _effectsTimer.Tick += EffectsTimer_Tick;
        _effectsTimer.Start();
    }

    private static (Canvas Root, Canvas OpenWings, Canvas FoldedWings, double Width) CreateBatSprite(string[] openPattern, string[] foldedPattern)
    {
        const double pixel = 2;
        var width = Math.Max(openPattern.Concat(foldedPattern).Max(row => row.Length) * pixel, 48);
        var height = Math.Max(openPattern.Length, foldedPattern.Length) * pixel;
        var root = new Canvas { Width = width, Height = height, Opacity = 0.24, IsHitTestVisible = false, SnapsToDevicePixels = true };
        var open = CreatePixelBatFrame(openPattern, width, pixel);
        var folded = CreatePixelBatFrame(foldedPattern, width, pixel);
        folded.Visibility = Visibility.Collapsed;
        root.Children.Add(open);
        root.Children.Add(folded);
        return (root, open, folded, width);
    }

    private static Canvas CreatePixelBatFrame(string[] pattern, double width, double pixel)
    {
        var frame = new Canvas { Width = width, Height = pattern.Length * pixel, IsHitTestVisible = false, SnapsToDevicePixels = true };
        for (var row = 0; row < pattern.Length; row++)
        {
            var rowOffset = (width - pattern[row].Length * pixel) / 2;
            for (var column = 0; column < pattern[row].Length; column++)
            {
                if (pattern[row][column] != '#') continue;
                var pixelShape = new Rectangle
                {
                    Width = pixel,
                    Height = pixel,
                    SnapsToDevicePixels = true
                };
                pixelShape.SetResourceReference(System.Windows.Shapes.Shape.FillProperty, "Theme.Bat");
                Canvas.SetLeft(pixelShape, rowOffset + column * pixel);
                Canvas.SetTop(pixelShape, row * pixel);
                frame.Children.Add(pixelShape);
            }
        }
        return frame;
    }

    private void Window_PreviewMouseDown(object sender, MouseButtonEventArgs e)
    {
        if (!_effectsInitialized || SmokeLayer.ActualWidth <= 0 || SmokeLayer.ActualHeight <= 0) return;
        var now = _effectsClock.ElapsedMilliseconds;
        if (now - _lastSmokeMilliseconds < 45 || _smokePixels.Count >= 64) return;
        _lastSmokeMilliseconds = now;
        var position = e.GetPosition(SmokeLayer);
        CreateSmokeBurst(position.X, position.Y, now);
    }

    private void CreateSmokeBurst(double x, double y, long seed)
    {
        const int count = 10;
        var angleOffset = seed % 29 / 29d * Math.PI;
        for (var i = 0; i < count && _smokePixels.Count < 64; i++)
        {
            var angle = angleOffset + i * Math.Tau / count;
            var speed = 16 + ((i * 13 + seed) % 19);
            var size = i % 4 == 0 ? 4 : i % 3 == 0 ? 2 : 3;
            var pixel = new Rectangle
            {
                Width = size,
                Height = size,
                Opacity = 0.82,
                IsHitTestVisible = false,
                SnapsToDevicePixels = true
            };
            pixel.SetResourceReference(System.Windows.Shapes.Shape.FillProperty, $"Theme.Smoke{((i + (int)(seed / 45)) % 4) + 1}");
            var startX = x + Math.Cos(angle) * 2 - size / 2d;
            var startY = y + Math.Sin(angle) * 2 - size / 2d;
            Canvas.SetLeft(pixel, startX);
            Canvas.SetTop(pixel, startY);
            SmokeLayer.Children.Add(pixel);
            _smokePixels.Add(new SmokePixel(pixel, startX, startY, Math.Cos(angle) * speed * 0.55, -12 - Math.Abs(Math.Sin(angle)) * speed, 0.44 + (i % 4) * 0.07));
        }
    }

    private void EffectsTimer_Tick(object? sender, EventArgs e)
    {
        if (_closing) return;
        var now = _effectsClock.Elapsed.TotalSeconds;
        var elapsed = Math.Clamp(now - _lastEffectsSeconds, 0, 0.12);
        _lastEffectsSeconds = now;
        _effectsFrame++;

        var width = BatLayer.ActualWidth;
        foreach (var bat in _batSprites)
        {
            bat.X += bat.Speed * elapsed;
            if (bat.X > width + bat.Width) bat.X = -bat.Width;
            var y = bat.BaseY + Math.Sin(now * 0.85 + bat.Phase) * 7;
            Canvas.SetLeft(bat.Root, bat.X);
            Canvas.SetTop(bat.Root, y);
            var showOpenWings = ((int)((now + bat.Phase) * 2.1) & 1) == 0;
            bat.OpenWings.Visibility = showOpenWings ? Visibility.Visible : Visibility.Collapsed;
            bat.FoldedWings.Visibility = showOpenWings ? Visibility.Collapsed : Visibility.Visible;
        }

        for (var i = _smokePixels.Count - 1; i >= 0; i--)
        {
            var particle = _smokePixels[i];
            particle.Age += elapsed;
            if (particle.Age >= particle.Lifetime)
            {
                SmokeLayer.Children.Remove(particle.Shape);
                _smokePixels.RemoveAt(i);
                continue;
            }

            particle.X += particle.VelocityX * elapsed;
            particle.Y += particle.VelocityY * elapsed;
            particle.VelocityX *= Math.Pow(0.28, elapsed);
            particle.VelocityY += 22 * elapsed;
            particle.Shape.Opacity = 0.82 * (1 - particle.Age / particle.Lifetime);
            Canvas.SetLeft(particle.Shape, particle.X);
            Canvas.SetTop(particle.Shape, particle.Y);
        }
    }

    private void IntervalBox_TextChanged(object sender, TextChangedEventArgs e)
    {
        if (_suppressUiEvents || !int.TryParse(HoursBox.Text, out var h) || !int.TryParse(MinutesBox.Text, out var m) || !int.TryParse(SecondsBox.Text, out var s) || !int.TryParse(MillisBox.Text, out var ms)) return;
        try { SetInterval(TimingRules.FieldsToInterval(h, m, s, ms)); ScheduleSave(); }
        catch (ArgumentOutOfRangeException) { }
    }

    private void SetInterval(int interval)
    {
        var fields = TimingRules.IntervalToFields(interval);
        var cps = TimingRules.IntervalToCps(interval);
        var wasSuppressed = _suppressUiEvents;
        _suppressUiEvents = true;
        HoursBox.Text = fields.Hours.ToString(CultureInfo.InvariantCulture);
        MinutesBox.Text = fields.Minutes.ToString(CultureInfo.InvariantCulture);
        SecondsBox.Text = fields.Seconds.ToString(CultureInfo.InvariantCulture);
        MillisBox.Text = fields.Milliseconds.ToString(CultureInfo.InvariantCulture);
        CpsText.Text = cps.ToString("0.##", CultureInfo.GetCultureInfo("pt-BR"));
        CpsSlider.Value = Math.Clamp((double)cps, 1, 100);
        IntervalDisplay.Text = FormatInterval(interval);
        IntervalHint.Text = $"Intervalo atual: {FormatInterval(interval)} · {cps.ToString("0.##", CultureInfo.GetCultureInfo("pt-BR"))} CPS";
        _suppressUiEvents = wasSuppressed;
        AutoCpsText.Text = cps.ToString("0.##", CultureInfo.GetCultureInfo("pt-BR"));
    }

    private static string FormatInterval(int milliseconds)
    {
        var f = TimingRules.IntervalToFields(milliseconds);
        if (f.Hours > 0) return $"{f.Hours} h {f.Minutes:00} min {f.Seconds:00} s {f.Milliseconds:000} ms";
        if (f.Minutes > 0) return $"{f.Minutes} min {f.Seconds:00} s {f.Milliseconds:000} ms";
        if (f.Seconds > 0) return $"{f.Seconds} s {f.Milliseconds:000} ms";
        return $"{f.Milliseconds} ms";
    }

    private void NumericBox_LostFocus(object sender, RoutedEventArgs e)
    {
        if (sender is not TextBox box) return;
        if (box == CpsText)
        {
            if (!TryDecimal(box.Text, out var cps) || cps is < 1 or > 100) { ShowError("CPS deve estar entre 1 e 100."); SetInterval(_persistent.AutoClick.IntervalMilliseconds); }
            return;
        }
        if (box == HoursBox || box == MinutesBox || box == SecondsBox || box == MillisBox)
        {
            try { SetInterval(TimingRules.FieldsToInterval(Parse(HoursBox), Parse(MinutesBox), Parse(SecondsBox), Parse(MillisBox))); }
            catch { ShowError("Intervalo inválido. Use horas 0–23, minutos/segundos 0–59, milissegundos 0–999 e total mínimo de 10 ms."); SetInterval(_persistent.AutoClick.IntervalMilliseconds); }
            return;
        }
        var max = box == InitialDelayBox ? 10 : box == RepetitionsBox ? 10_000_000 : 1_000_000;
        var min = box == RepetitionsBox ? 1 : box == InitialDelayBox ? 0 : -1_000_000;
        if (!int.TryParse(box.Text, out var number) || number < min || number > max)
        {
            ShowError("O valor informado está fora do intervalo aceito.");
            if (box == XBox || box == YBox) { XBox.Text = "0"; YBox.Text = "0"; }
            else if (box == RepetitionsBox) RepetitionsBox.Text = "100";
            else if (box == InitialDelayBox) InitialDelayBox.Text = "0";
        }
    }

    private void AutoSetting_Changed(object sender, RoutedEventArgs e)
    {
        if (_suppressUiEvents) return;
        if (TryReadAutoSettings(out var settings)) { _persistent = _persistent with { AutoClick = settings }; AutoCpsText.Text = settings.ClicksPerSecond.ToString("0.##", CultureInfo.GetCultureInfo("pt-BR")); ScheduleSave(); }
    }

    private void LocationBox_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (LocationBox.SelectedItem is ComboBoxItem item)
        {
            var fixedMode = Equals(item.Tag?.ToString(), "Fixed");
            XBox.IsEnabled = fixedMode; YBox.IsEnabled = fixedMode; CapturePositionBtn.IsEnabled = fixedMode;
        }
        AutoSetting_Changed(sender, e);
    }

    private void RepeatMode_Changed(object sender, RoutedEventArgs e)
    {
        if (RepetitionsBox is not null) RepetitionsBox.IsEnabled = InfiniteCheck.IsChecked != true;
        AutoSetting_Changed(sender, e);
    }

    private bool TryReadAutoSettings(out AutoClickSettings settings)
    {
        settings = _persistent.AutoClick;
        try
        {
            if (!int.TryParse(HoursBox.Text, out var h) || !int.TryParse(MinutesBox.Text, out var m) || !int.TryParse(SecondsBox.Text, out var s) || !int.TryParse(MillisBox.Text, out var ms)) return false;
            if (!int.TryParse(RepetitionsBox.Text, out var repeats) || !int.TryParse(InitialDelayBox.Text, out var delay)) return false;
            var button = ParseTag<ClickButton>(ButtonBox);
            var kind = ParseTag<ClickKind>(ClickKindBox);
            var location = ParseTag<ClickLocationMode>(LocationBox);
            var x = int.TryParse(XBox.Text, out var parsedX) ? parsedX : 0;
            var y = int.TryParse(YBox.Text, out var parsedY) ? parsedY : 0;
            settings = new AutoClickSettings { IntervalMilliseconds = TimingRules.FieldsToInterval(h, m, s, ms), Button = button, Kind = kind, LocationMode = location, X = x, Y = y, Infinite = InfiniteCheck.IsChecked == true, Repetitions = repeats, InitialDelaySeconds = delay }.Validate();
            return true;
        }
        catch { return false; }
    }

    private static T ParseTag<T>(ComboBox box) where T : struct, Enum
    {
        if (box.SelectedItem is ComboBoxItem item && Enum.TryParse<T>(item.Tag?.ToString(), out var value)) return value;
        return default;
    }

    private void ApplySettings(AutoClickSettings settings)
    {
        _suppressUiEvents = true;
        SetInterval(settings.IntervalMilliseconds);
        ButtonBox.SelectedIndex = settings.Button switch { ClickButton.Left => 0, ClickButton.Right => 1, _ => 2 };
        ClickKindBox.SelectedIndex = settings.Kind == ClickKind.Single ? 0 : 1;
        LocationBox.SelectedIndex = settings.LocationMode == ClickLocationMode.Cursor ? 0 : 1;
        XBox.Text = settings.X.ToString(CultureInfo.InvariantCulture); YBox.Text = settings.Y.ToString(CultureInfo.InvariantCulture);
        InfiniteCheck.IsChecked = settings.Infinite;
        RepetitionsBox.Text = settings.Repetitions.ToString(CultureInfo.InvariantCulture);
        InitialDelayBox.Text = settings.InitialDelaySeconds.ToString(CultureInfo.InvariantCulture);
        _suppressUiEvents = false;
        RepetitionsBox.IsEnabled = !settings.Infinite;
        XBox.IsEnabled = YBox.IsEnabled = CapturePositionBtn.IsEnabled = settings.LocationMode == ClickLocationMode.Fixed;
    }

    private void CapturePosition_Click(object sender, RoutedEventArgs e)
    {
        try { var p = _mouse.GetCursorPosition(); XBox.Text = p.X.ToString(CultureInfo.InvariantCulture); YBox.Text = p.Y.ToString(CultureInfo.InvariantCulture); ScheduleSave(); }
        catch (Exception ex) { ShowError(ex.Message); }
    }

    private void AutoStart_Click(object sender, RoutedEventArgs e) => StartAutoClicker();

    private void StartAutoClicker()
    {
        if (!TryReadAutoSettings(out var settings)) { ShowError("Revise as configurações do Auto Clicker antes de iniciar."); return; }
        if (settings.Infinite && !_hotkeys.EmergencyStopAvailable) { ShowError("A repetição infinita exige uma hotkey de parada de emergência registrada. Libere F9 ou Ctrl+Alt+F9 e reinicie o aplicativo."); return; }
        if (settings.LocationMode == ClickLocationMode.Fixed && !_mouse.IsPointOnVirtualScreen(settings.X, settings.Y)) { ShowError("As coordenadas fixas estão fora dos monitores conectados."); return; }
        if (!_state.TryStart(OperationState.Clicking)) { ShowError("Outra operação já está em andamento."); return; }
        _mouse.SetEnabled(true);
        _operationCts = new CancellationTokenSource();
        var token = _operationCts.Token;
        _elapsedWatch = Stopwatch.StartNew();
        AutoClickCountText.Text = "0";
        AutoStatusText.Text = "Executando";
        UpdateHeader(); UpdateControls();
        ScheduleSave();
        _operationTask = Task.Run(async () =>
        {
            string result = "Concluído";
            try
            {
                await AutoClickRunner.RunAsync(settings, async (configuration, cancellation) =>
                {
                    var point = configuration.LocationMode == ClickLocationMode.Fixed ? (configuration.X, configuration.Y) : _mouse.GetCursorPosition();
                    await _mouse.ClickAsync(configuration.Button, configuration.Kind, point.Item1, point.Item2, configuration.LocationMode == ClickLocationMode.Fixed, cancellation);
                }, clicks =>
                {
                    var shown = clicks;
                    _ = Dispatcher.BeginInvoke(() => AutoClickCountText.Text = shown.ToString("N0", CultureInfo.GetCultureInfo("pt-BR")));
                }, token);
            }
            catch (OperationCanceledException) { result = "Interrompido"; }
            catch (Exception ex) { Log(ex); result = "Erro de execução"; _ = Dispatcher.BeginInvoke(() => ShowError($"Falha ao enviar cliques: {ex.Message}")); }
            finally { _mouse.ReleaseAll(); await Dispatcher.InvokeAsync(() => FinishOperation(result)); }
        });
    }

    private void RecordStart_Click(object sender, RoutedEventArgs e) => StartRecording();

    private void StartRecording()
    {
        if (!_hookAvailable) { ShowError("O hook global do mouse não está ativo nesta sessão."); return; }
        if (!_state.TryStart(OperationState.Recording)) { ShowError("Finalize a operação atual antes de gravar."); return; }
        try
        {
            _hook.Capture.Start(RecordingNameBox.Text);
            _operationCts = new CancellationTokenSource();
            _elapsedWatch = Stopwatch.StartNew();
            RecordingEventsText.Text = "0";
            _recordingWatch = Stopwatch.StartNew();
            RecordingStatusText.Text = "Gravando";
            RecordingSummaryText.Text = "Captura ativa imediatamente. Use Finalizar ou F10 para encerrar.";
            UpdateHeader(); UpdateControls();
        }
        catch (Exception ex)
        {
            Log(ex); FinishOperation("Falha ao gravar"); ShowError(ex.Message);
        }
    }

    private async void RecordStop_Click(object sender, RoutedEventArgs e) => await FinishRecordingAsync();

    private async Task FinishRecordingAsync()
    {
        if (_state.State != OperationState.Recording || _recordingStopping) return;
        _recordingStopping = true;
        RecordStopButton.IsEnabled = false;
        RecordingStatusText.Text = "Finalizando";
        MacroRecording recording;
        try { recording = await _hook.Capture.StopAsync(); }
        catch (Exception ex) { Log(ex); FinishOperation("Falha ao salvar gravação"); ShowError(ex.Message); _recordingStopping = false; return; }
        _operationCts?.Cancel();
        _recordingWatch?.Stop();
        RestoreWindow();
        var profileName = recording.Name.Length > 80 ? recording.Name[..80] : recording.Name;
        var profile = new Profile { Name = profileName, Kind = ProfileKind.Recording, Recording = recording };
        _profiles.Add(profile);
        _persistent = _persistent with { Profiles = [.. _profiles] };
        RefreshRecordingList(recording.Id);
        RecordingStatusText.Text = "Finalizada";
        RecordingDurationText.Text = FormatElapsed(recording.DurationMilliseconds);
        RecordingEventsText.Text = recording.Events.Count.ToString("N0", CultureInfo.GetCultureInfo("pt-BR"));
        RecordingSummaryText.Text = $"{recording.Name} · {recording.DurationMilliseconds / 1000d:0.0} s · {recording.Events.Count:N0} eventos · {recording.ClickCount} cliques · {recording.MovementCount} movimentos · {recording.ScrollCount} rolagens";
        _recordingStopping = false;
        FinishOperation("Gravação salva");
        await SaveStateAsync();
    }

    private void PlaybackStart_Click(object sender, RoutedEventArgs e) => StartPlayback();

    private void StartPlayback()
    {
        if (RecordingsList.SelectedItem is not MacroRecording recording) { ShowError("Selecione uma gravação para reproduzir."); return; }
        var mode = ParseTag<PlaybackMode>(PlaybackModeBox);
        var infinite = mode == PlaybackMode.Infinite;
        if (infinite && !_hotkeys.EmergencyStopAvailable) { ShowError("O loop infinito exige uma hotkey F9 ou Ctrl+Alt+F9 funcional."); return; }
        if (!TryDecimal(CustomSpeedBox.Text, out var customSpeed) && Equals((PlaybackSpeedBox.SelectedItem as ComboBoxItem)?.Tag?.ToString(), "custom")) { ShowError("Informe velocidade personalizada entre 0,25× e 4×."); return; }
        var speed = Equals((PlaybackSpeedBox.SelectedItem as ComboBoxItem)?.Tag?.ToString(), "custom") ? (double)customSpeed : double.Parse((PlaybackSpeedBox.SelectedItem as ComboBoxItem)?.Tag?.ToString() ?? "1", CultureInfo.InvariantCulture);
        if (speed is < 0.25 or > 4) { ShowError("A velocidade deve estar entre 0,25× e 4×."); return; }
        if (!int.TryParse(CycleGapBox.Text, out var gap) || gap is < 0 or > 86_400_000) { ShowError("A pausa entre ciclos deve estar entre 0 e 86.400.000 ms."); return; }
        var cycles = 1;
        if (mode == PlaybackMode.Count && (!int.TryParse(PlaybackCountBox.Text, out cycles) || cycles is < 1 or > 10_000_000)) { ShowError("Informe de 1 a 10.000.000 ciclos."); return; }
        if (recording.Events.Count == 0) { ShowError("A gravação selecionada não contém eventos."); return; }
        var relative = Equals((CoordinatesModeBox.SelectedItem as ComboBoxItem)?.Tag?.ToString(), "Relative");
        (int X, int Y) playbackCursor;
        try { playbackCursor = _mouse.GetCursorPosition(); }
        catch (Exception ex) { ShowError(ex.Message); return; }
        var origin = recording.Events[0];
        var incompatible = recording.Events.Any(item =>
        {
            if (!IsCoordinateEvent(item.Kind)) return false;
            var point = relative ? TimingRules.TransformRelative(item.X, item.Y, origin.X, origin.Y, playbackCursor.X, playbackCursor.Y) : (item.X, item.Y);
            return !_mouse.IsPointOnVirtualScreen(point.Item1, point.Item2);
        });
        if (incompatible)
        {
            if (!MessageDialog.Confirm(this, "Coordenadas incompatíveis", "Algumas coordenadas da gravação ficam fora dos monitores conectados. A reprodução pode não corresponder ao layout atual. Deseja continuar?")) return;
        }
        if (!_state.TryStart(OperationState.Playing)) { ShowError("Outra operação já está em andamento."); return; }
        _mouse.SetEnabled(true);
        _operationCts = new CancellationTokenSource();
        var token = _operationCts.Token;
        _pauseGate = new PauseGate();
        _elapsedWatch = Stopwatch.StartNew();
        CycleCounterText.Text = "Ciclo: 0";
        PlaybackStatusText.Text = "Reproduzindo";
        UpdateHeader(); UpdateControls();
        var repetitions = infinite ? 0 : cycles;
        _operationTask = Task.Run(async () =>
        {
            string result = "Concluído";
            var gate = _pauseGate!;
            try
            {
                var first = origin;
                var cursor = playbackCursor;
                var speedValue = speed;
                var completed = 0;
                await RepeatRunner.RunAsync(repetitions, async (cycle, cancellation) =>
                {
                    long previous = 0;
                    foreach (var item in recording.Events)
                    {
                        await gate.WaitIfPausedAsync(cancellation);
                        var due = TimingRules.ScaleElapsed(item.ElapsedMilliseconds - previous, speedValue);
                        if (due > 0) await gate.DelayAsync(TimeSpan.FromMilliseconds(due), cancellation);
                        var (x, y) = relative ? TimingRules.TransformRelative(item.X, item.Y, first.X, first.Y, cursor.X, cursor.Y) : (item.X, item.Y);
                        _mouse.SendEvent(item, x, y);
                        previous = item.ElapsedMilliseconds;
                    }
                    var tail = Math.Max(0, recording.DurationMilliseconds - previous);
                    if (tail > 0) await gate.DelayAsync(TimeSpan.FromMilliseconds(TimingRules.ScaleElapsed(tail, speedValue)), cancellation);
                    completed = cycle;
                    var shown = completed;
                    _ = Dispatcher.BeginInvoke(() => CycleCounterText.Text = infinite ? $"Ciclo: {shown:N0} · infinito" : $"Ciclo: {shown:N0} / {cycles:N0}");
                }, repetitions > 1 || infinite ? ct => gate.DelayAsync(TimeSpan.FromMilliseconds(gap), ct) : null, token);
            }
            catch (OperationCanceledException) { result = "Interrompido"; }
            catch (Exception ex) { Log(ex); result = "Erro de reprodução"; _ = Dispatcher.BeginInvoke(() => ShowError($"Falha ao reproduzir: {ex.Message}")); }
            finally { _mouse.ReleaseAll(); await Dispatcher.InvokeAsync(() => FinishOperation(result)); }
        });
    }

    private static bool IsCoordinateEvent(MacroEventKind kind) => kind is MacroEventKind.Move or MacroEventKind.LeftDown or MacroEventKind.LeftUp or MacroEventKind.RightDown or MacroEventKind.RightUp or MacroEventKind.MiddleDown or MacroEventKind.MiddleUp or MacroEventKind.Wheel;

    private void PlaybackPause_Click(object sender, RoutedEventArgs e)
    {
        if (_state.State == OperationState.Playing)
        {
            _pauseGate?.Pause(); _state.Transition(OperationState.Paused); PlaybackStatusText.Text = "Pausado"; PlaybackPauseBtn.Content = "▶  Continuar";
        }
        else if (_state.State == OperationState.Paused)
        {
            _pauseGate?.Resume(); _state.Transition(OperationState.Playing); PlaybackStatusText.Text = "Reproduzindo"; PlaybackPauseBtn.Content = "Ⅱ  Pausar";
        }
        UpdateHeader(); UpdateControls();
    }

    private void PlaybackSpeed_Changed(object sender, RoutedEventArgs e)
    {
        if (PlaybackSpeedBox.SelectedItem is ComboBoxItem item) CustomSpeedBox.IsEnabled = Equals(item.Tag?.ToString(), "custom");
        PlaybackSettings_Changed(sender, e);
    }

    private void PlaybackSettings_Changed(object sender, RoutedEventArgs e)
    {
        if (_suppressUiEvents) return;
        if (TryReadPlaybackSettings(out var settings))
        {
            _persistent = _persistent with { Playback = settings };
            ScheduleSave();
        }
    }

    private bool TryReadPlaybackSettings(out PlaybackSettings settings)
    {
        settings = _persistent.Playback;
        try
        {
            var speedTag = (PlaybackSpeedBox.SelectedItem as ComboBoxItem)?.Tag?.ToString() ?? "1";
            double speed;
            if (speedTag == "custom")
            {
                if (!TryDecimal(CustomSpeedBox.Text, out var parsed)) return false;
                speed = (double)parsed;
            }
            else if (!double.TryParse(speedTag, NumberStyles.Float, CultureInfo.InvariantCulture, out speed)) return false;
            var mode = ParseTag<PlaybackRepeatMode>(PlaybackModeBox);
            var repetitions = int.TryParse(PlaybackCountBox.Text, out var parsedCount) ? parsedCount : _persistent.Playback.Repetitions;
            var gap = int.TryParse(CycleGapBox.Text, out var parsedGap) ? parsedGap : _persistent.Playback.CycleGapMilliseconds;
            settings = new PlaybackSettings
            {
                Speed = speed,
                RelativeCoordinates = Equals((CoordinatesModeBox.SelectedItem as ComboBoxItem)?.Tag?.ToString(), "Relative"),
                RepeatMode = mode,
                Repetitions = repetitions,
                CycleGapMilliseconds = gap
            }.Validate();
            return true;
        }
        catch { return false; }
    }

    private void ApplyPlaybackSettings(PlaybackSettings settings)
    {
        var wasSuppressed = _suppressUiEvents;
        _suppressUiEvents = true;
        var speedText = settings.Speed.ToString("0.##", CultureInfo.GetCultureInfo("pt-BR"));
        PlaybackSpeedBox.SelectedIndex = settings.Speed switch { 0.5 => 0, 1 => 1, 1.5 => 2, 2 => 3, _ => 4 };
        CustomSpeedBox.Text = speedText;
        CustomSpeedBox.IsEnabled = PlaybackSpeedBox.SelectedIndex == 4;
        CoordinatesModeBox.SelectedIndex = settings.RelativeCoordinates ? 1 : 0;
        PlaybackModeBox.SelectedIndex = settings.RepeatMode switch { PlaybackRepeatMode.Once => 0, PlaybackRepeatMode.Count => 1, _ => 2 };
        PlaybackCountBox.Text = settings.Repetitions.ToString(CultureInfo.InvariantCulture);
        CycleGapBox.Text = settings.CycleGapMilliseconds.ToString(CultureInfo.InvariantCulture);
        _suppressUiEvents = wasSuppressed;
    }

    private enum PlaybackMode { Once, Count, Infinite }

    private void Stop_Click(object sender, RoutedEventArgs e)
    {
        if (_state.State == OperationState.Recording) _ = FinishRecordingAsync();
        else StopOperation();
    }

    private void StopOperation()
    {
        if (_state.State == OperationState.Idle) { _mouse.ReleaseAll(); return; }
        _mouse.SetEnabled(false);
        _operationCts?.Cancel();
        _mouse.ReleaseAll();
        if (_state.State == OperationState.Recording) { _ = FinishRecordingAsync(); return; }
        if (_state.State == OperationState.Paused) _pauseGate?.Resume();
        UpdateHeader();
    }

    private void Hotkeys_Pressed(MacroHotkey hotkey)
    {
        if (!Dispatcher.CheckAccess()) { Dispatcher.BeginInvoke(() => Hotkeys_Pressed(hotkey)); return; }
        switch (hotkey)
        {
            case MacroHotkey.EmergencyStop:
                if (_state.State == OperationState.Recording) _ = FinishRecordingAsync(); else StopOperation();
                break;
            case MacroHotkey.ToggleRecording:
                if (_state.State is OperationState.Recording or OperationState.Countdown) { if (_state.State == OperationState.Recording) _ = FinishRecordingAsync(); else StopOperation(); }
                else if (_state.State == OperationState.Idle) StartRecording();
                break;
            case MacroHotkey.ToggleRun:
                if (_state.State == OperationState.Paused) PlaybackPause_Click(this, new RoutedEventArgs());
                else if (_state.State != OperationState.Idle) StopOperation();
#if RECORDER_ONLY
                else StartPlayback();
#else
                else if (MainTabs.SelectedIndex == 1) StartPlayback();
                else StartAutoClicker();
#endif
                break;
        }
    }

    private void FinishOperation(string status)
    {
        var current = _state.State;
        if (current != OperationState.Idle) _state.Transition(OperationState.Idle);
        _elapsedWatch?.Stop();
        _operationCts?.Dispose(); _operationCts = null;
        _pauseGate = null;
        if (current is OperationState.Playing or OperationState.Paused) { PlaybackStatusText.Text = status; PlaybackPauseBtn.Content = "Ⅱ  Pausar"; }
        else if (current is OperationState.Countdown or OperationState.Recording) RecordingStatusText.Text = status;
        else AutoStatusText.Text = status;
        if (_closing) return;
        UpdateHeader(); UpdateControls();
    }

    private void UpdateHeader()
    {
        var state = _state.State;
        HeaderStateText.Text = state switch { OperationState.Recording => "GRAVANDO", OperationState.Countdown => "PREPARANDO", OperationState.Clicking => "CLICANDO", OperationState.Playing => "REPRODUZINDO", OperationState.Paused => "PAUSADO", _ => "OCIOSO" };
        var stateBrush = state switch
        {
            OperationState.Recording => "Theme.StatusRecording",
            OperationState.Playing => "Theme.StatusPlaying",
            OperationState.Paused => "Theme.StatusPaused",
            OperationState.Clicking => "Theme.StatusClicking",
            _ => "Theme.StatusIdle"
        };
        StateDot.SetResourceReference(System.Windows.Shapes.Shape.FillProperty, stateBrush);
    }

    private void UpdateControls()
    {
        var idle = _state.State == OperationState.Idle;
        AutoStartBtn.IsEnabled = idle;
        AutoStopBtn.IsEnabled = !idle;
        RecordStartButton.IsEnabled = idle && _hookAvailable;
        RecordStopButton.IsEnabled = _state.State is OperationState.Recording or OperationState.Countdown;
        PlaybackStartBtn.IsEnabled = idle;
        PlaybackPauseBtn.IsEnabled = _state.State is OperationState.Playing or OperationState.Paused;
        PlaybackStopBtn.IsEnabled = !idle;
    }

    private void UiTimer_Tick(object? sender, EventArgs e)
    {
        if (_state.State == OperationState.Recording)
        {
            _recordPulse = !_recordPulse;
            StateDot.Opacity = _recordPulse ? 1.0 : 0.48;
        }
        else StateDot.Opacity = 1.0;
        if (_elapsedWatch is { IsRunning: true })
        {
            AutoElapsedText.Text = _elapsedWatch.Elapsed.ToString(@"hh\:mm\:ss");
            if (_recordingWatch is { IsRunning: true })
            {
                RecordingDurationText.Text = _recordingWatch.Elapsed.ToString(@"mm\:ss");
                RecordingEventsText.Text = _hook.Capture.EventCount.ToString("N0", CultureInfo.GetCultureInfo("pt-BR"));
                if (_hook.Capture.EventCount >= RecordingSession.MaximumEvents || _recordingWatch.ElapsedMilliseconds >= RecordingSession.MaximumDurationMilliseconds)
                {
                    RecordingSummaryText.Text = "Limite de duração ou de eventos atingido; a gravação foi finalizada.";
                    _ = FinishRecordingAsync();
                }
            }
        }
    }

    private void RefreshRecordingList(Guid? selectedId = null)
    {
        var recordings = _profiles.Where(p => p.Kind == ProfileKind.Recording && p.Recording is not null).Select(p => p.Recording!).ToList();
        RecordingsList.ItemsSource = recordings;
        if (selectedId.HasValue) RecordingsList.SelectedItem = recordings.FirstOrDefault(r => r.Id == selectedId.Value);
    }

    private void RecordingsList_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (RecordingsList.SelectedItem is MacroRecording item)
            SelectedRecordingInfo.Text = $"{FormatElapsed(item.DurationMilliseconds)} · {item.Events.Count:N0} eventos · {item.ClickCount} cliques · {item.MovementCount} movimentos · {item.ScrollCount} rolagens";
        else SelectedRecordingInfo.Text = "Selecione uma gravação para reproduzir.";
    }

    private void ProfilesList_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        ProfilesInfoText.Text = ProfilesList.SelectedItem is Profile profile ? $"{ProfileKindLabel(profile.Kind)} · {profile.Name}" : "Os perfis e gravações são validados antes de importar.";
    }

    private static string ProfileKindLabel(ProfileKind kind)
    {
#if RECORDER_ONLY
        return "Gravação";
#else
        return kind == ProfileKind.Clicker ? "Auto Clicker" : "Gravação";
#endif
    }

    private async void SaveClickerProfile_Click(object sender, RoutedEventArgs e)
    {
        if (!TryReadAutoSettings(out var settings)) { ShowError("Revise as configurações antes de salvar o perfil."); return; }
        var name = InputPromptWindow.Show(this, "Salvar Auto Clicker", "Nome do perfil:", "Auto Clicker");
        if (string.IsNullOrWhiteSpace(name)) return;
        _profiles.Add(new Profile { Name = name.Trim()[..Math.Min(80, name.Trim().Length)], Kind = ProfileKind.Clicker, Clicker = settings });
        _persistent = _persistent with { AutoClick = settings, Profiles = [.. _profiles] };
        await SaveStateAsync();
    }

    private async void RenameProfile_Click(object sender, RoutedEventArgs e)
    {
        if (ProfilesList.SelectedItem is not Profile selected) { ShowError("Selecione um perfil."); return; }
        var name = InputPromptWindow.Show(this, "Renomear perfil", "Novo nome:", selected.Name);
        if (string.IsNullOrWhiteSpace(name)) return;
        ReplaceProfile(selected, selected with { Name = name.Trim()[..Math.Min(80, name.Trim().Length)], Recording = selected.Recording is null ? null : selected.Recording with { Name = name.Trim()[..Math.Min(80, name.Trim().Length)] } });
        await SaveStateAsync();
    }

    private async void DuplicateProfile_Click(object sender, RoutedEventArgs e)
    {
        if (ProfilesList.SelectedItem is not Profile selected) { ShowError("Selecione um perfil."); return; }
        var name = (selected.Name + " (cópia)");
        if (name.Length > 80) name = name[..80];
        var macro = selected.Recording is null ? null : selected.Recording with { Id = Guid.NewGuid(), Name = name };
        _profiles.Add(selected with { Id = Guid.NewGuid(), Name = name, Recording = macro });
        await SaveStateAsync();
    }

    private async void DeleteProfile_Click(object sender, RoutedEventArgs e)
    {
        if (ProfilesList.SelectedItem is not Profile selected) { ShowError("Selecione um perfil."); return; }
        if (!MessageDialog.Confirm(this, "Confirmar exclusão", $"Excluir o perfil “{selected.Name}”?", "Excluir")) return;
        _profiles.Remove(selected); RefreshRecordingList(); await SaveStateAsync();
    }

    private async void ExportProfile_Click(object sender, RoutedEventArgs e)
    {
        if (ProfilesList.SelectedItem is not Profile selected) { ShowError("Selecione um perfil."); return; }
        var dialog = new SaveFileDialog { Filter = "Perfil Nocturne (*.json)|*.json", FileName = string.Concat(selected.Name.Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c)) + ".json" };
        if (dialog.ShowDialog(this) != true) return;
        try { await _store.ExportAsync(selected, dialog.FileName); ProfilesInfoText.Text = "Perfil exportado."; }
        catch (Exception ex) { Log(ex); ShowError(ex.Message); }
    }

    private async void ImportProfile_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFileDialog { Filter = "Perfil Nocturne (*.json)|*.json|Todos os arquivos (*.*)|*.*", CheckFileExists = true };
        if (dialog.ShowDialog(this) != true) return;
        try { var imported = await _store.ImportAsync(dialog.FileName); _profiles.Add(imported); await SaveStateAsync(); ProfilesList.SelectedItem = imported; RefreshRecordingList(imported.Recording?.Id); ProfilesInfoText.Text = "Perfil importado e validado."; }
        catch (Exception ex) { Log(ex); ShowError($"Não foi possível importar o perfil: {ex.Message}"); }
    }

    private void LoadProfile_Click(object sender, RoutedEventArgs e)
    {
        if (ProfilesList.SelectedItem is not Profile selected) { ShowError("Selecione um perfil."); return; }
#if RECORDER_ONLY
        if (selected.Recording is not null) { MainTabs.SelectedIndex = 0; RecordingsList.SelectedItem = selected.Recording; }
#else
        if (selected.Kind == ProfileKind.Clicker && selected.Clicker is not null) { ApplySettings(selected.Clicker); _persistent = _persistent with { AutoClick = selected.Clicker }; MainTabs.SelectedIndex = 0; ScheduleSave(); }
        else if (selected.Recording is not null) { MainTabs.SelectedIndex = 1; RecordingsList.SelectedItem = selected.Recording; }
#endif
    }

    private void ReplaceProfile(Profile oldProfile, Profile replacement)
    {
        var index = _profiles.IndexOf(oldProfile); if (index < 0) return;
        _profiles[index] = replacement;
        RefreshRecordingList(replacement.Recording?.Id);
        ProfilesList.SelectedItem = replacement;
    }

    private void PlaybackModeBox_SelectionChanged(object sender, SelectionChangedEventArgs e) { }

    private async void SaveTimer_Tick(object? sender, EventArgs e)
    {
        _saveTimer.Stop();
        await SaveStateAsync();
    }

    private void ScheduleSave()
    {
        if (_closing || _suppressUiEvents) return;
        _saveTimer.Stop(); _saveTimer.Start();
    }

    private async Task<bool> SaveStateAsync()
    {
        if (TryReadAutoSettings(out var settings)) _persistent = _persistent with { AutoClick = settings };
        if (TryReadPlaybackSettings(out var playback)) _persistent = _persistent with { Playback = playback };
        _persistent = _persistent with { Profiles = [.. _profiles] };
        try { await _store.SaveAsync(_persistent, _lifetime.Token); return true; }
        catch (Exception ex) { Log(ex); if (!_closing) ProfilesInfoText.Text = $"Falha ao salvar localmente: {ex.Message}"; return false; }
    }

    private async void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        if (_closeReady) { _closing = true; return; }
        e.Cancel = true;
        if (_closing) return;
        _closing = true;
        _saveTimer.Stop();
        _effectsTimer.Stop();
        _operationCts?.Cancel(); _mouse.SetEnabled(false); _mouse.ReleaseAll();
        if (_state.State == OperationState.Recording)
        {
            try
            {
                if (!_recordingStopping) await FinishRecordingAsync();
                while (_recordingStopping) await Task.Delay(10);
            }
            catch (Exception ex) { Log(ex); }
        }
        try { await SaveStateAsync(); } catch { }
        _lifetime.Cancel(); _hotkeys.Dispose(); _hook.Dispose();
        _closeReady = true;
        Close();
    }

    private void Minimize_Click(object sender, RoutedEventArgs e) => WindowState = WindowState.Minimized;
    private void Close_Click(object sender, RoutedEventArgs e) => Close();
    private void RestoreWindow() { if (WindowState == WindowState.Minimized) { WindowState = WindowState.Normal; Activate(); } }

    private static int Parse(TextBox box) => int.Parse(box.Text, NumberStyles.Integer, CultureInfo.InvariantCulture);
    private static bool TryDecimal(string text, out decimal value) => decimal.TryParse(text, NumberStyles.Number, CultureInfo.GetCultureInfo("pt-BR"), out value) || decimal.TryParse(text, NumberStyles.Number, CultureInfo.InvariantCulture, out value);
    private static string FormatElapsed(long milliseconds) => TimeSpan.FromMilliseconds(Math.Max(0, milliseconds)).ToString(@"hh\:mm\:ss");

    private sealed record BatSprite(Canvas Root, Canvas OpenWings, Canvas FoldedWings, double InitialX, double BaseY, double Speed, double Phase, double Width)
    {
        public double X { get; set; } = InitialX;
    }

    private sealed class SmokePixel(Rectangle shape, double x, double y, double velocityX, double velocityY, double lifetime)
    {
        public Rectangle Shape { get; } = shape;
        public double X { get; set; } = x;
        public double Y { get; set; } = y;
        public double VelocityX { get; set; } = velocityX;
        public double VelocityY { get; set; } = velocityY;
        public double Lifetime { get; } = lifetime;
        public double Age { get; set; }
    }

    private void ShowError(string message) => MessageDialog.Notify(this, "Nocturne Macro", message);
    private static void Log(Exception ex)
    {
        try
        {
            var folder = AppDataPaths.LogsDirectory;
            Directory.CreateDirectory(folder);
            File.AppendAllText(Path.Combine(folder, "app.log"), $"{DateTimeOffset.Now:O} {ex}\r\n\r\n");
        }
        catch { }
    }
}
