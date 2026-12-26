// A small window that shows the offline version of the game. Everything it needs is inside the exe.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Scramble")]
[assembly: AssemblyProduct("Scramble")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program {
	// Progress is saved by the browser engine in this folder
	static readonly string Folder = Path.Combine(
		Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Scramble");

	[DllImport("user32.dll")]
	static extern bool SetProcessDPIAware();

	[STAThread]
	static void Main() {
		// The WebView2 libraries are stored in the exe, so load them from there
		AppDomain.CurrentDomain.AssemblyResolve += (sender, e) => {
			byte[] data = Resource(new AssemblyName(e.Name).Name + ".dll");
			return data == null ? null : Assembly.Load(data);
		};
		SetProcessDPIAware();
		Application.EnableVisualStyles();
		try {
			Extract("Scramble.html", Path.Combine(Folder, "game"));
			Extract("WebView2Loader.dll", Folder);
			Run();
		} catch (Exception e) {
			MessageBox.Show(e.Message, "Scramble could not start");
		}
	}

	static byte[] Resource(string name) {
		using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
			if (s == null) return null;
			using (MemoryStream m = new MemoryStream()) {
				s.CopyTo(m);
				return m.ToArray();
			}
		}
	}

	static void Extract(string name, string folder) {
		Directory.CreateDirectory(folder);
		try {
			File.WriteAllBytes(Path.Combine(folder, name), Resource(name));
		} catch (IOException) {
			// Already in use by another window of the game, so it is there
			if (!File.Exists(Path.Combine(folder, name))) throw;
		}
	}

	// Separate from Main so the WebView2 libraries aren't needed before they can be loaded
	[MethodImpl(MethodImplOptions.NoInlining)]
	static void Run() {
		CoreWebView2Environment.SetLoaderDllFolderPath(Folder);
		Application.Run(new GameWindow(Folder));
	}
}

class GameWindow : Form {
	// .example addresses never exist on the internet, this one points at the extracted game
	const string Host = "scramble.example";
	readonly string folder;
	readonly WebView2 view = new WebView2();
	readonly Label loading = new Label();

	public GameWindow(string folder) {
		this.folder = folder;
		Text = "Scramble";
		Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
		BackColor = view.DefaultBackgroundColor = Color.FromArgb(18, 18, 19);
		float scale;
		using (Graphics g = CreateGraphics()) scale = g.DpiX / 96f;
		Rectangle screen = Screen.PrimaryScreen.WorkingArea;
		ClientSize = new Size((int)(540 * scale), (int)Math.Min(800 * scale, screen.Height - 60 * scale));
		MinimumSize = new Size((int)(340 * scale), (int)(560 * scale));
		StartPosition = FormStartPosition.CenterScreen;
		view.Dock = DockStyle.Fill;
		Controls.Add(view);
		// Opening the game again right after closing it can take a few seconds, because the browser
		// engine is still saving
		loading.Text = "Loading...";
		loading.Font = new Font("Arial", 14);
		loading.ForeColor = Color.FromArgb(215, 218, 220);
		loading.TextAlign = ContentAlignment.MiddleCenter;
		loading.Dock = DockStyle.Fill;
		Controls.Add(loading);
		loading.BringToFront();
		Load += Start;
	}

	async void Start(object sender, EventArgs e) {
		try {
			var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(folder, "data"));
			await view.EnsureCoreWebView2Async(env);
			CoreWebView2Settings settings = view.CoreWebView2.Settings;
			settings.AreDevToolsEnabled = false;
			settings.AreDefaultContextMenusEnabled = false;
			settings.IsStatusBarEnabled = false;
			view.CoreWebView2.SetVirtualHostNameToFolderMapping(
				Host, Path.Combine(folder, "game"), CoreWebView2HostResourceAccessKind.Deny);
			view.CoreWebView2.NavigationCompleted += (s, a) => {
				loading.Hide();
				view.Focus();
			};
			view.CoreWebView2.Navigate("https://" + Host + "/Scramble.html");
		} catch (WebView2RuntimeNotFoundException) {
			// Very old Windows installs don't have WebView2, any browser can run the game too
			Process.Start(Path.Combine(folder, "game", "Scramble.html"));
			Close();
		} catch (Exception ex) {
			MessageBox.Show(ex.Message, "Scramble could not start");
			Close();
		}
	}
}
