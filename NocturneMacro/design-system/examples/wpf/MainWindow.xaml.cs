using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shell;
using System.Windows.Threading;

namespace Nocturne.DesignSystem.Example;

public partial class MainWindow : Window
{
    private bool _dark = true;
    private int _lastSelectedTabIndex;
    private bool _loaded;

    public MainWindow()
    {
        InitializeComponent();
        _lastSelectedTabIndex = MainTabs.SelectedIndex;
        Loaded += Window_Loaded;
    }

    private void Window_Loaded(object sender, RoutedEventArgs e)
    {
        _loaded = true;
        ApplyThemeGlyphs(animate: false);
    }

    private void ThemeToggle_Click(object sender, RoutedEventArgs e)
    {
        _dark = !_dark;
        Resources.MergedDictionaries[0].Source = new Uri(
            _dark ? "Themes/Theme.Dark.xaml" : "Themes/Theme.Light.xaml",
            UriKind.Relative);
        var destination = _dark ? "Alternar para o tema claro" : "Alternar para o tema escuro";
        ThemeToggleButton.ToolTip = destination;
        AutomationProperties.SetName(ThemeToggleButton, destination);
        ApplyThemeGlyphs(animate: true);
    }

    private void ApplyThemeGlyphs(bool animate)
    {
        var orbX = _dark ? 0d : 26d;
        var moonOpacity = _dark ? 1d : 0d;
        var moonScale = _dark ? 1d : 0.48d;
        var moonAngle = _dark ? 0d : 110d;
        var sunOpacity = _dark ? 0d : 1d;
        var sunScale = _dark ? 0.45d : 1d;
        var sunAngle = _dark ? -75d : 0d;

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
        Animate(ThemeOrbTranslation, TranslateTransform.XProperty, orbX, 430, 0, ease);
        Animate(MoonGlyph, UIElement.OpacityProperty, moonOpacity, 220, 0, ease);
        Animate(MoonScale, ScaleTransform.ScaleXProperty, moonScale, 260, 0, ease);
        Animate(MoonScale, ScaleTransform.ScaleYProperty, moonScale, 260, 0, ease);
        Animate(MoonRotation, RotateTransform.AngleProperty, moonAngle, 300, 0, ease);
        Animate(SunGlyph, UIElement.OpacityProperty, sunOpacity, 300, 70, ease);
        Animate(SunScale, ScaleTransform.ScaleXProperty, sunScale, 340, 70, ease);
        Animate(SunScale, ScaleTransform.ScaleYProperty, sunScale, 340, 70, ease);
        Animate(SunRotation, RotateTransform.AngleProperty, sunAngle, 380, 70, ease);
    }

    private static void Animate(DependencyObject target, DependencyProperty property,
        double destination, int durationMs, int delayMs, IEasingFunction easing)
    {
        var start = (double)target.GetValue(property);
        var animation = new DoubleAnimation(start, destination, TimeSpan.FromMilliseconds(durationMs))
        {
            BeginTime = TimeSpan.FromMilliseconds(delayMs),
            EasingFunction = easing
        };
        if (target is UIElement element)
            element.BeginAnimation(property, animation, HandoffBehavior.SnapshotAndReplace);
        else if (target is Animatable animatable)
            animatable.BeginAnimation(property, animation, HandoffBehavior.SnapshotAndReplace);
    }

    private void MainTabs_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (!_loaded || !ReferenceEquals(e.OriginalSource, MainTabs)) return;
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
        translation.BeginAnimation(TranslateTransform.XProperty,
            new DoubleAnimation(offset, 0, TimeSpan.FromMilliseconds(230))
            {
                EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
            });
        presenter.BeginAnimation(UIElement.OpacityProperty,
            new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(190))
            {
                EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
            });
    }

    private void Minimize_Click(object sender, RoutedEventArgs e) => WindowState = WindowState.Minimized;
    private void Close_Click(object sender, RoutedEventArgs e) => Close();
}

