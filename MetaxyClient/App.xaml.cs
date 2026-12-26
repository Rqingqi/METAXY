using Microsoft.Extensions.DependencyInjection;

namespace MetaxyClient;

public partial class App : Application
{
	public App()
	{
		InitializeComponent();
	}

	protected override Window CreateWindow(IActivationState? activationState)
	{
		var window = new Window(new MainPage()) { Title = "Metaxy" };
#if WINDOWS || MACCATALYST
        window.Width = 1280;
        window.Height = 760;
#endif
        return window;
	}
}