using System.Windows;
using System.Windows.Controls;

namespace NocturneMacro.App;

internal sealed class MessageDialog : ThemedDialogWindow
{
    private MessageDialog(Window owner, string title, string message, bool confirmation, string confirmText) : base(owner, title)
    {
        DialogContent.Children.Add(new ScrollViewer
        {
            MaxHeight = 300,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            Content = new TextBlock { Text = message, TextWrapping = TextWrapping.Wrap, LineHeight = 19, Foreground = Brush("Theme.Text") }
        });
        var buttons = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right, Margin = new Thickness(0, 20, 0, 0) };
        if (confirmation)
        {
            var cancel = new Button { Content = "Cancelar", Padding = new Thickness(14, 7, 14, 7), Margin = new Thickness(0, 0, 8, 0), IsDefault = true };
            cancel.Click += (_, _) => Complete(false);
            buttons.Children.Add(cancel);
            Loaded += (_, _) => cancel.Focus();
        }
        var confirm = new Button { Content = confirmText, Padding = new Thickness(14, 7, 14, 7), IsDefault = !confirmation, Style = (Style)FindResource(confirmation ? "DangerButton" : "PrimaryButton") };
        confirm.Click += (_, _) => Complete(true);
        buttons.Children.Add(confirm);
        DialogContent.Children.Add(buttons);
        if (!confirmation) Loaded += (_, _) => confirm.Focus();
    }

    public static void Notify(Window owner, string title, string message) => new MessageDialog(owner, title, message, false, "Entendi").ShowDialog();
    public static bool Confirm(Window owner, string title, string message, string confirmText = "Continuar") => new MessageDialog(owner, title, message, true, confirmText).ShowDialog() == true;
}
