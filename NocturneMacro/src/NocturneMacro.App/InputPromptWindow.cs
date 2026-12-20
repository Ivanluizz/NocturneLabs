using System.Windows;
using System.Windows.Controls;

namespace NocturneMacro.App;

internal sealed class InputPromptWindow : ThemedDialogWindow
{
    private readonly TextBox _input;

    private InputPromptWindow(Window owner, string title, string label, string initial) : base(owner, title)
    {
        DialogContent.Children.Add(new TextBlock { Text = label, Margin = new Thickness(0, 0, 0, 8) });
        _input = new TextBox { Text = initial, MaxLength = 80 };
        DialogContent.Children.Add(_input);
        var buttons = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right, Margin = new Thickness(0, 18, 0, 0) };
        var cancel = new Button { Content = "Cancelar", Padding = new Thickness(14, 7, 14, 7), Margin = new Thickness(0, 0, 8, 0) };
        var save = new Button { Content = "Salvar", Padding = new Thickness(14, 7, 14, 7), IsDefault = true, Style = (Style)FindResource("PrimaryButton") };
        cancel.Click += (_, _) => Complete(false);
        save.Click += (_, _) => Complete(true);
        buttons.Children.Add(cancel);
        buttons.Children.Add(save);
        DialogContent.Children.Add(buttons);
        Loaded += (_, _) => { _input.Focus(); _input.SelectAll(); };
    }

    public static string? Show(Window owner, string title, string label, string initial)
    {
        var dialog = new InputPromptWindow(owner, title, label, initial);
        return dialog.ShowDialog() == true ? dialog._input.Text : null;
    }
}
