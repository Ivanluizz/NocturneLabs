namespace NocturneMacro.Infrastructure;

public static class AppDataPaths
{
    public static string RootDirectory => Resolve(
        Environment.GetEnvironmentVariable("NOCTURNE_MACRO_DATA_DIR"),
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData));

    public static string LogsDirectory => Path.Combine(RootDirectory, "logs");

    public static string Resolve(string? overrideDirectory, string localApplicationData)
    {
        if (!string.IsNullOrWhiteSpace(overrideDirectory)) return Path.GetFullPath(overrideDirectory);
        return Path.Combine(localApplicationData, "NocturneMacro");
    }
}
