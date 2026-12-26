namespace MetaxyClient;
public partial class MainPage : ContentPage
{
    const string Origin="https://example.invalid";
    public MainPage(){
        InitializeComponent();
#if ANDROID || IOS
        SizeChanged+=(_,_)=>Rotate.IsVisible=Width>0&&Height>Width;
#endif
        Loaded+=FirstLoad;
    }
    void FirstLoad(object? sender,EventArgs e){Loaded-=FirstLoad;Connect(sender,e);}
    void Connect(object? sender,EventArgs e){
        Status.IsVisible=true;
        Game.IsVisible=Retry.IsVisible=false;
        Message.Text="正在连接小镇…";
        Game.Source=new UrlWebViewSource{Url=Origin+"/"};
    }
    static bool Allowed(string url)=>Uri.TryCreate(url,UriKind.Absolute,out var u)
        && u.GetLeftPart(UriPartial.Authority)==Origin && u.UserInfo.Length==0;
    void CheckNavigation(object? sender,WebNavigatingEventArgs e)=>e.Cancel=!Allowed(e.Url);
    void Finished(object? sender,WebNavigatedEventArgs e){
        if(e.Result==WebNavigationResult.Cancel)return;
        Game.IsVisible=e.Result==WebNavigationResult.Success&&Allowed(e.Url);
        Status.IsVisible=Retry.IsVisible=!Game.IsVisible;
        if(!Game.IsVisible)Message.Text="暂时连不上小镇，请稍后重试。";
    }
}
