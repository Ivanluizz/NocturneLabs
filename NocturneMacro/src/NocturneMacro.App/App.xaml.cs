using System.Windows;
using NocturneMacro.Infrastructure;

namespace NocturneMacro.App;

public partial class App : Application
{
    public App()
    {
        DispatcherUnhandledException += (_, args) =>
        {
            Log(args.Exception);
            const string message = "Ocorreu um erro inesperado. Os detalhes foram registrados na pasta local de dados do aplicativo.";
            try
            {
                if (MainWindow is { IsVisible: true } owner) MessageDialog.Notify(owner, "Nocturne Macro", message);
                else MessageBox.Show(message, "Nocturne Macro", MessageBoxButton.OK, MessageBoxImage.Error);
            }
            catch { MessageBox.Show(message, "Nocturne Macro", MessageBoxButton.OK, MessageBoxImage.Error); }
            args.Handled = true;
        };
        AppDomain.CurrentDomain.UnhandledException += (_, args) => { if (args.ExceptionObject is Exception ex) Log(ex); };
    }

    private static void Log(Exception exception)
    {
        try
        {
            var folder = AppDataPaths.LogsDirectory;
            System.IO.Directory.CreateDirectory(folder);
            System.IO.File.AppendAllText(System.IO.Path.Combine(folder, "app.log"), $"{DateTimeOffset.Now:O} {exception}\r\n\r\n");
        }
        catch { }
    }
}
