using Android.App;
using Android.Content.PM;
using Android.OS;

namespace MetaxyClient;

[Activity(ScreenOrientation = ScreenOrientation.SensorLandscape, Theme = "@style/Maui.SplashTheme", MainLauncher = true, LaunchMode = LaunchMode.SingleTop, ConfigurationChanges = ConfigChanges.ScreenSize | ConfigChanges.Orientation | ConfigChanges.UiMode | ConfigChanges.ScreenLayout | ConfigChanges.SmallestScreenSize | ConfigChanges.Density)]
public class MainActivity : MauiAppCompatActivity
{
    protected override void OnCreate(Bundle? savedInstanceState)
    {
        base.OnCreate(savedInstanceState);
        if (Window is not { } window) return;
        AndroidX.Core.View.WindowCompat.SetDecorFitsSystemWindows(window, false);
        if (OperatingSystem.IsAndroidVersionAtLeast(28) && window.Attributes is { } layout)
        {
            layout.LayoutInDisplayCutoutMode = Android.Views.LayoutInDisplayCutoutMode.ShortEdges;
            window.Attributes = layout;
        }
        Fullscreen();
    }

    public override void OnWindowFocusChanged(bool hasFocus)
    {
        base.OnWindowFocusChanged(hasFocus);
        if (hasFocus) Fullscreen();
    }

    void Fullscreen()
    {
        if (Window is not { } window) return;
        var bars = AndroidX.Core.View.WindowCompat.GetInsetsController(window, window.DecorView);
        if (bars is null) return;
        bars.SystemBarsBehavior = AndroidX.Core.View.WindowInsetsControllerCompat.BehaviorShowTransientBarsBySwipe;
        bars.Hide(AndroidX.Core.View.WindowInsetsCompat.Type.SystemBars());
    }
}
