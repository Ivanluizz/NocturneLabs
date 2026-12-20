using System.Windows;
using System.Windows.Controls;

namespace NocturneMacro.App;

internal sealed class DeleteRecordingDialog : ThemedDialogWindow
{
    private DeleteRecordingDialog(Window owner, string name) : base(owner, "Excluir gravação")
    {
        DialogContent.Children.Add(new TextBlock { Text = "DESEJA EXCLUIR ESTA GRAVAÇÃO?", FontWeight = FontWeights.Bold, Foreground = Brush("Theme.Highlight"), Margin = new Thickness(0, 0, 0, 10) });
        DialogContent.Children.Add(new TextBlock { Text = name, TextWrapping = TextWrapping.Wrap, FontSize = 14, FontWeight = FontWeights.SemiBold, Margin = new Thickness(0, 0, 0, 8) });
        DialogContent.Children.Add(new TextBlock { Text = "A gravação e seu perfil local serão removidos.", TextWrapping = TextWrapping.Wrap, Foreground = Brush("Theme.Secondary"), FontSize = 11 });
        var buttons = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right, Margin = new Thickness(0, 20, 0, 0) };
        var cancel = new Button { Content = "Cancelar", Padding = new Thickness(14, 7, 14, 7), Margin = new Thickness(0, 0, 8, 0), IsDefault = true };
        var delete = new Button { Content = "Excluir gravação", Padding = new Thickness(14, 7, 14, 7), Style = (Style)FindResource("DangerButton") };
        cancel.Click += (_, _) => Complete(false);
        delete.Click += (_, _) => Complete(true);
        buttons.Children.Add(cancel);
        buttons.Children.Add(delete);
        DialogContent.Children.Add(buttons);
        Loaded += (_, _) => cancel.Focus();
    }

    public static bool Confirm(Window owner, string name) => new DeleteRecordingDialog(owner, name).ShowDialog() == true;
}
