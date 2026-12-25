// Eclipse Saga launcher for Windows. The same file builds the launcher of each of the three books: only the number in "Book" differs.
// Serves the game folder to this computer only, opens it in an app window, and keeps saves as files in the "saves" folder.
// It reads (never writes) the saves of the other two books when they are installed beside this one, and it can start
// the launcher of another book for a voyage between the books (js/travel.js).
// Build: tools\launcher\build.ps1  (uses the C# compiler that ships with Windows; nothing to install)
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;

static class Launcher
{
    const int Book = 1;                                  // the number of this book: the only line that differs between the books
    // the books, by number: the name in api/ping, the folder (and the exe in it), and the first of its ten ports
    static readonly string[] Ids = { null, "eclipse-saga", "eclipse-saga-2", "eclipse-saga-3" };
    static readonly string[] Dirs = { null, "Eclipse Saga", "Eclipse Saga Book Two", "Eclipse Saga Book Three" };
    static readonly int[] FirstPorts = { 0, 47821, 47841, 47861 };
    const int Ports = 10, MaxSaveBytes = 262144, IdleSeconds = 150;
    static string root, saves, origin;
    static DateTime lastSeen = DateTime.UtcNow, byeAt = DateTime.MaxValue;
    static bool everSeen;

    [STAThread]
    static void Main(string[] args)
    {
        // --quiet: started by another book for a voyage. That book's window comes here by itself, so no window is opened.
        bool quiet = args.Length > 0 && args[0] == "--quiet";
        root = Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory).TrimEnd('\\') + "\\";
        saves = Path.Combine(root, "saves");
        Directory.CreateDirectory(saves);

        // if the game is already running, just show it again
        int running = FindBook(Book);
        if (running != 0) { if (!quiet) OpenWindow("http://localhost:" + running + "/"); return; }

        HttpListener listener = null;
        int port = 0;
        for (int p = FirstPorts[Book]; p < FirstPorts[Book] + Ports && listener == null; p++)
        {
            try
            {
                HttpListener l = new HttpListener();
                l.Prefixes.Add("http://localhost:" + p + "/");
                l.Start();
                listener = l; port = p;
            }
            catch (HttpListenerException) { }
        }
        if (listener == null) return;
        origin = "http://localhost:" + port;

        Thread worker = new Thread(delegate() { Serve(listener); });
        worker.IsBackground = true;
        worker.Start();
        if (!quiet) OpenWindow(origin + "/");

        // stay alive while the game page is open; the page says hello every few seconds
        while (true)
        {
            Thread.Sleep(1000);
            DateTime now = DateTime.UtcNow;
            if (now > byeAt) break;
            if ((now - lastSeen).TotalSeconds > (everSeen ? IdleSeconds : 90)) break;
        }
        try { listener.Stop(); } catch (Exception) { }
    }

    // is the launcher of book n answering on this port?
    static bool IsBook(int port, int n)
    {
        try
        {
            HttpWebRequest rq = (HttpWebRequest)WebRequest.Create("http://localhost:" + port + "/api/ping");
            rq.Timeout = 400; rq.Proxy = null;
            using (WebResponse rs = rq.GetResponse())
            using (StreamReader sr = new StreamReader(rs.GetResponseStream()))
                return sr.ReadToEnd().Contains("\"" + Ids[n] + "\"");
        }
        catch (Exception) { return false; }
    }

    // the port on which book n is running, or 0. Its ten ports are asked at the same time.
    static int FindBook(int n)
    {
        int found = 0;
        Thread[] ts = new Thread[Ports];
        for (int i = 0; i < Ports; i++)
        {
            int p = FirstPorts[n] + i;
            ts[i] = new Thread(delegate() { if (IsBook(p, n)) found = p; });
            ts[i].IsBackground = true;
            ts[i].Start();
        }
        foreach (Thread t in ts) t.Join(1500);
        return found;
    }

    static void OpenWindow(string url)
    {
        string[] places = {
            Environment.GetEnvironmentVariable("ProgramFiles(x86)"),
            Environment.GetEnvironmentVariable("ProgramFiles"),
            Environment.GetEnvironmentVariable("LocalAppData")
        };
        foreach (string place in places)
        {
            if (string.IsNullOrEmpty(place)) continue;
            string edge = Path.Combine(place, "Microsoft\\Edge\\Application\\msedge.exe");
            if (!File.Exists(edge)) continue;
            try { Process.Start(edge, "--app=" + url + " --window-size=1296,768"); return; } catch (Exception) { }
        }
        try { Process.Start(url); } catch (Exception) { }
    }

    static void Serve(HttpListener listener)
    {
        while (listener.IsListening)
        {
            HttpListenerContext ctx;
            try { ctx = listener.GetContext(); } catch (Exception) { return; }
            try { Handle(ctx); }
            catch (Exception) { try { ctx.Response.StatusCode = 500; } catch (Exception) { } }
            finally { try { ctx.Response.Close(); } catch (Exception) { } }
        }
    }

    static void Handle(HttpListenerContext ctx)
    {
        HttpListenerRequest rq = ctx.Request;
        HttpListenerResponse rs = ctx.Response;
        rs.Headers["Cache-Control"] = "no-store";
        rs.Headers["X-Content-Type-Options"] = "nosniff";

        // only this computer, and only this game's own page, may talk to the launcher
        if (!rq.IsLocal || !string.Equals(rq.Headers["Host"], origin.Substring(7), StringComparison.OrdinalIgnoreCase)) { rs.StatusCode = 403; return; }
        string from = rq.Headers["Origin"];
        bool write = rq.HttpMethod != "GET" && rq.HttpMethod != "HEAD";
        if (write && from != null && !string.Equals(from, origin, StringComparison.OrdinalIgnoreCase)) { rs.StatusCode = 403; return; }

        string path = Uri.UnescapeDataString(rq.Url.AbsolutePath);
        if (path.StartsWith("/api/", StringComparison.Ordinal)) { Api(rq, rs, path.Substring(5)); return; }
        if (write) { rs.StatusCode = 405; return; }

        if (path.EndsWith("/", StringComparison.Ordinal)) path += "index.html";
        // The request never becomes a file path. It is only looked up in the list of files the launcher found in the
        // game folder, so nothing outside that folder, and nothing in "saves", can be asked for.
        string full = Lookup(path);
        if (full == null) { rs.StatusCode = 404; return; }
        byte[] body = File.ReadAllBytes(full);
        rs.ContentType = TypeOf(full);
        rs.ContentLength64 = body.Length;
        if (rq.HttpMethod != "HEAD") rs.OutputStream.Write(body, 0, body.Length);
    }

    // "1", "2" or "3", and not this book: the number of another book. Anything else: 0.
    static int OtherBook(string s)
    {
        int n = s == "1" ? 1 : s == "2" ? 2 : s == "3" ? 3 : 0;
        return n == Book ? 0 : n;
    }

    // the folder of another book, beside this one (a fixed name: the request only chooses which of the two)
    static string Sibling(int n) { return Path.GetFullPath(Path.Combine(root, "..\\" + Dirs[n])); }

    static void Api(HttpListenerRequest rq, HttpListenerResponse rs, string what)
    {
        if (what == "ping" && rq.HttpMethod == "GET") { lastSeen = DateTime.UtcNow; Text(rs, "{\"app\":\"" + Ids[Book] + "\",\"travel\":1,\"folder\":" + Json(saves) + "}"); return; }
        if (what == "alive" && rq.HttpMethod == "POST") { lastSeen = DateTime.UtcNow; everSeen = true; byeAt = DateTime.MaxValue; rs.StatusCode = 204; return; }
        if (what == "bye" && rq.HttpMethod == "POST") { byeAt = DateTime.UtcNow.AddSeconds(6); rs.StatusCode = 204; return; }
        // api/book/<n>/<slot>: a save of another book is read (never written), to bring the party's pack here
        if (what.StartsWith("book/", StringComparison.Ordinal) && rq.HttpMethod == "GET")
        {
            string[] parts = what.Substring(5).Split('/');
            int n = parts.Length == 2 ? OtherBook(parts[0]) : 0;
            string name = n == 0 ? null : SaveName(parts[1]);
            string file = name == null ? null : Path.Combine(Path.Combine(Sibling(n), "saves"), name);
            if (file == null || !File.Exists(file) || new FileInfo(file).Length > MaxSaveBytes) { rs.StatusCode = 404; return; }
            Text(rs, File.ReadAllText(file, Encoding.UTF8)); return;
        }
        // api/there/<n>: is another book installed beside this one? Nothing is started and nothing is read.
        if (what.StartsWith("there/", StringComparison.Ordinal) && rq.HttpMethod == "GET")
        {
            int n = OtherBook(what.Substring(6));
            if (n == 0) { rs.StatusCode = 404; return; }
            string dir = Sibling(n);
            bool there = File.Exists(Path.Combine(dir, Dirs[n] + ".exe")) && File.Exists(Path.Combine(dir, "js\\travel.js"));
            Text(rs, there ? "{\"there\":true}" : "{\"there\":false}"); return;
        }
        // api/travel/<n>: a voyage to another book. Its launcher is found, or started, and its address is the answer.
        // Nothing is written there, and nothing but that book's own exe, by its fixed name, is ever started.
        if (what.StartsWith("travel/", StringComparison.Ordinal) && rq.HttpMethod == "POST")
        {
            int n = OtherBook(what.Substring(7));
            if (n == 0) { rs.StatusCode = 404; return; }
            string dir = Sibling(n), exe = Path.Combine(dir, Dirs[n] + ".exe");
            if (!File.Exists(exe) || !File.Exists(Path.Combine(dir, "js\\travel.js"))) { Text(rs, "{\"missing\":true}"); return; }
            int port = FindBook(n);
            if (port == 0)
            {
                try
                {
                    ProcessStartInfo si = new ProcessStartInfo(exe, "--quiet");
                    si.WorkingDirectory = dir; si.UseShellExecute = false;
                    Process.Start(si);
                }
                catch (Exception) { Text(rs, "{\"missing\":true}"); return; }
                DateTime until = DateTime.UtcNow.AddSeconds(12);
                while (port == 0 && DateTime.UtcNow < until) { Thread.Sleep(250); port = FindBook(n); }
            }
            if (port == 0) { rs.StatusCode = 503; return; }
            lastSeen = DateTime.UtcNow;
            Text(rs, "{\"url\":\"http://localhost:" + port + "/\"}"); return;
        }
        if (what.StartsWith("save/", StringComparison.Ordinal))
        {
            string file = SaveFile(what.Substring(5));
            if (file == null) { rs.StatusCode = 404; return; }
            if (rq.HttpMethod == "GET")
            {
                if (!File.Exists(file)) { rs.StatusCode = 404; return; }
                Text(rs, File.ReadAllText(file, Encoding.UTF8)); return;
            }
            if (rq.HttpMethod == "POST")
            {
                if (rq.ContentLength64 > MaxSaveBytes) { rs.StatusCode = 413; return; }
                byte[] buf = new byte[MaxSaveBytes + 1]; int n = 0, got;
                while (n < buf.Length && (got = rq.InputStream.Read(buf, n, buf.Length - n)) > 0) n += got;
                if (n == 0 || n > MaxSaveBytes || buf[0] != (byte)'{') { rs.StatusCode = 400; return; }
                string tmp = file + ".tmp";
                using (FileStream fs = new FileStream(tmp, FileMode.Create, FileAccess.Write)) fs.Write(buf, 0, n);
                if (File.Exists(file)) File.Delete(file);
                File.Move(tmp, file);
                lastSeen = DateTime.UtcNow; rs.StatusCode = 204; return;
            }
        }
        rs.StatusCode = 404;
    }

    // the save files, by fixed name: the request only chooses which one
    static string SaveFile(string slot)
    {
        string name = SaveName(slot);
        return name == null ? null : Path.Combine(saves, name);
    }

    static string SaveName(string slot)
    {
        switch (slot)
        {
            case "auto": return "save-auto.json";
            case "1": return "save-1.json";
            case "2": return "save-2.json";
            case "3": return "save-3.json";
            case "back": return "save-back.json";        // the autosave as it was before the last voyage or new game
            default: return null;
        }
    }

    // every file the launcher may serve, listed from the game folder itself: address on the page -> file on disk
    static Dictionary<string, string> files;
    static DateTime filesAt = DateTime.MinValue;

    static Dictionary<string, string> ListFiles()
    {
        Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.Ordinal);
        string savesDir = saves.TrimEnd('\\') + "\\";
        foreach (string f in Directory.EnumerateFiles(root, "*", SearchOption.AllDirectories))
        {
            if (f.StartsWith(savesDir, StringComparison.OrdinalIgnoreCase) || TypeOf(f) == null) continue;
            string rel = f.Substring(root.Length).Replace('\\', '/');
            if (rel.StartsWith(".", StringComparison.Ordinal) || rel.Contains("/.")) continue;     // hidden folders and files
            map[rel.ToLowerInvariant()] = f;
        }
        return map;
    }

    static string Lookup(string urlPath)
    {
        string key = urlPath.TrimStart('/').ToLowerInvariant();
        string found;
        if (files != null && files.TryGetValue(key, out found)) return found;
        if ((DateTime.UtcNow - filesAt).TotalSeconds < 2) return null;         // list again at most every two seconds (a new file may have been added)
        files = ListFiles(); filesAt = DateTime.UtcNow;
        return files.TryGetValue(key, out found) ? found : null;
    }

    static void Text(HttpListenerResponse rs, string s)
    {
        byte[] b = Encoding.UTF8.GetBytes(s);
        rs.ContentType = "application/json; charset=utf-8";
        rs.ContentLength64 = b.Length;
        rs.OutputStream.Write(b, 0, b.Length);
    }

    static string Json(string s) { return "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }

    static string TypeOf(string file)
    {
        switch (Path.GetExtension(file).ToLowerInvariant())
        {
            case ".html": return "text/html; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": return "application/json; charset=utf-8";
            case ".png": return "image/png";
            case ".gif": return "image/gif";
            case ".jpg": return "image/jpeg";
            case ".ico": return "image/x-icon";
            case ".ogg": return "audio/ogg";
            case ".webm": return "video/webm";
            case ".glb": return "model/gltf-binary";
            case ".mp4": return "video/mp4";
            case ".txt": return "text/plain; charset=utf-8";
            default: return null;
        }
    }
}
