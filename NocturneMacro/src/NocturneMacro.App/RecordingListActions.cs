using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using NocturneMacro.Core;

namespace NocturneMacro.App;

public partial class MainWindow
{
    private async void RenameRecording_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button button || button.DataContext is not MacroRecording recording) return;
        var profile = _profiles.FirstOrDefault(p => ReferenceEquals(p.Recording, recording));
        if (profile is null) return;

        string? name;
        while (true)
        {
            name = InputPromptWindow.Show(this, "Renomear gravação", "Novo nome da gravação:", recording.Name);
            if (name is null) return;
            name = name.Trim();
            if (name.Length is >= 1 and <= 80) break;
            ShowError("Informe um nome com 1 a 80 caracteres.");
        }
        if (name == recording.Name) return;

        var index = _profiles.IndexOf(profile);
        if (index < 0) return;
        var renamed = recording with { Name = name };
        var replacement = profile with { Name = name, Recording = renamed };
        var selectedProfile = ReferenceEquals(ProfilesList.SelectedItem, profile);
        _profiles[index] = replacement;
        if (selectedProfile) ProfilesList.SelectedItem = replacement;

        var row = FindAncestor<Grid>(button);
        var nameText = row is null ? null : FindVisualChild<TextBlock>(row, "NameText");
        var smoke = row is null ? null : FindVisualChild<Canvas>(row, "NameSmoke");
        if (row is not null) row.IsEnabled = false;

        try
        {
            var animation = nameText is not null && smoke is not null
                ? RevealRecordingNameAsync(nameText, smoke, name)
                : Task.CompletedTask;
            var save = SaveStateAsync();
            await Task.WhenAll(save, animation);
            if (!save.Result) ShowError("Não foi possível salvar a alteração no computador. Verifique a aba Perfis para mais detalhes.");
        }
        catch (Exception ex) { Log(ex); ShowError("Não foi possível concluir a alteração da gravação."); }
        finally
        {
            var selected = RecordingsList.SelectedItem;
            RefreshRecordingList();
            RecordingsList.SelectedItem = ReferenceEquals(selected, recording) ? renamed : selected;
        }
    }

    private async void DeleteRecording_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button button || button.DataContext is not MacroRecording recording) return;
        var profile = _profiles.FirstOrDefault(p => ReferenceEquals(p.Recording, recording));
        if (profile is null) return;
        if (!DeleteRecordingDialog.Confirm(this, recording.Name)) return;
        var selected = RecordingsList.SelectedItem;
        var row = ItemsControl.ContainerFromElement(RecordingsList, button) as ListBoxItem;
        if (row is not null) row.IsEnabled = false;
        if (ReferenceEquals(selected, recording)) RecordingsList.SelectedItem = null;
        _profiles.Remove(profile);
        try
        {
            var save = SaveStateAsync();
            await Task.WhenAll(save, row is null ? Task.CompletedTask : AnimateRecordingRemovalAsync(row));
            if (!save.Result) ShowError("Não foi possível salvar a exclusão no computador. Verifique a aba Perfis para mais detalhes.");
        }
        catch (Exception ex) { Log(ex); ShowError("Não foi possível concluir a exclusão da gravação."); }
        finally
        {
            var currentSelection = RecordingsList.SelectedItem;
            RefreshRecordingList();
            RecordingsList.SelectedItem = currentSelection;
        }
    }

    private static async Task AnimateRecordingRemovalAsync(ListBoxItem row)
    {
        // The row fades, drifts away and closes the gap while the deletion is saved.
        var duration = TimeSpan.FromMilliseconds(520);
        var easing = new CubicEase { EasingMode = EasingMode.EaseIn };
        var translation = new TranslateTransform();
        row.RenderTransform = translation;
        row.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(1, 0, duration) { EasingFunction = easing });
        translation.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(0, 22, duration) { EasingFunction = easing });
        row.BeginAnimation(FrameworkElement.HeightProperty, new DoubleAnimation(row.ActualHeight, 0, duration)
        {
            BeginTime = TimeSpan.FromMilliseconds(130), EasingFunction = easing
        });
        await Task.Delay(670);
    }

    private static T? FindAncestor<T>(DependencyObject child) where T : DependencyObject
    {
        for (var current = VisualTreeHelper.GetParent(child); current is not null; current = VisualTreeHelper.GetParent(current))
            if (current is T ancestor) return ancestor;
        return null;
    }

    private static T? FindVisualChild<T>(DependencyObject parent, string name) where T : FrameworkElement
    {
        for (var i = 0; i < VisualTreeHelper.GetChildrenCount(parent); i++)
        {
            var child = VisualTreeHelper.GetChild(parent, i);
            if (child is T element && element.Name == name) return element;
            if (FindVisualChild<T>(child, name) is { } found) return found;
        }
        return null;
    }

    private static async Task RevealRecordingNameAsync(TextBlock label, Canvas smoke, string newName)
    {
        const double pixel = 7;
        var width = smoke.ActualWidth;
        var height = smoke.ActualHeight;
        if (width <= 0 || height <= 0) { label.Text = newName; return; }

        // A temporary mosaic covers the old label, then drifts away over the new one.
        for (var y = 0; y < (int)Math.Ceiling(height / pixel); y++)
        for (var x = 0; x < (int)Math.Ceiling(width / pixel); x++)
        {
            var tile = new Rectangle { Width = pixel + 0.5, Height = pixel + 0.5, Opacity = 0, SnapsToDevicePixels = true, RenderTransform = new TranslateTransform() };
            tile.SetResourceReference(Shape.FillProperty, $"Theme.Smoke{1 + (x * 3 + y * 7) % 4}");
            Canvas.SetLeft(tile, x * pixel);
            Canvas.SetTop(tile, y * pixel);
            smoke.Children.Add(tile);
            var delay = (x * 17 + y * 31) % 100;
            var fade = new DoubleAnimationUsingKeyFrames();
            fade.KeyFrames.Add(new DiscreteDoubleKeyFrame(0, KeyTime.FromTimeSpan(TimeSpan.FromMilliseconds(delay))));
            fade.KeyFrames.Add(new LinearDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.FromMilliseconds(220 + delay))));
            fade.KeyFrames.Add(new DiscreteDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.FromMilliseconds(470 + delay))));
            fade.KeyFrames.Add(new LinearDoubleKeyFrame(0, KeyTime.FromTimeSpan(TimeSpan.FromMilliseconds(800 + delay))));
            tile.BeginAnimation(UIElement.OpacityProperty, fade);
            ((TranslateTransform)tile.RenderTransform).BeginAnimation(TranslateTransform.YProperty,
                new DoubleAnimation(0, -8 - (x % 3) * 3, TimeSpan.FromMilliseconds(430)) { BeginTime = TimeSpan.FromMilliseconds(470 + delay) });
        }

        await Task.Delay(340);
        label.Text = newName;
        await Task.Delay(580);
        smoke.Children.Clear();
    }
}
