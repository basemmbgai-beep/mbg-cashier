using System;
using System.Collections.Generic;
using System.Drawing.Printing;
using System.IO;
using System.IO.Ports;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

class HwCheck
{
    static StringBuilder rep = new StringBuilder();
    static void P(string s) { Console.WriteLine(s); rep.AppendLine(s); }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public class DOCINFOA { [MarshalAs(UnmanagedType.LPStr)] public string pDocName; [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile; [MarshalAs(UnmanagedType.LPStr)] public string pDataType; }
    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)] static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true)] static extern bool ClosePrinter(IntPtr h);
    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)] static extern bool StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);
    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true)] static extern bool EndDocPrinter(IntPtr h);
    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true)] static extern bool StartPagePrinter(IntPtr h);
    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true)] static extern bool EndPagePrinter(IntPtr h);
    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true)] static extern bool WritePrinter(IntPtr h, IntPtr b, int c, out int w);

    static bool SendRaw(string printer, byte[] data)
    {
        IntPtr h;
        if (!OpenPrinter(printer, out h, IntPtr.Zero)) return false;
        DOCINFOA di = new DOCINFOA(); di.pDocName = "HwCheck"; di.pDataType = "RAW";
        bool ok = false;
        if (StartDocPrinter(h, 1, di))
        {
            if (StartPagePrinter(h))
            {
                IntPtr p = Marshal.AllocCoTaskMem(data.Length);
                Marshal.Copy(data, 0, p, data.Length);
                int w; ok = WritePrinter(h, p, data.Length, out w);
                Marshal.FreeCoTaskMem(p);
                EndPagePrinter(h);
            }
            EndDocPrinter(h);
        }
        ClosePrinter(h);
        return ok;
    }

    static string Hex(string s)
    {
        StringBuilder b = new StringBuilder();
        foreach (char c in s) b.Append(((int)c).ToString("X2")).Append(' ');
        return b.ToString().Trim();
    }
    static string Vis(string s)
    {
        StringBuilder b = new StringBuilder();
        foreach (char c in s) { if (c == '\r') b.Append("\\r"); else if (c == '\n') b.Append("\\n"); else if (c < 32 || c > 126) b.Append("."); else b.Append(c); }
        return b.ToString();
    }

    static void Query(string title, string wql, string[] props)
    {
        P(title);
        try
        {
            ManagementObjectSearcher s = new ManagementObjectSearcher(wql);
            int n = 0;
            foreach (ManagementObject o in s.Get())
            {
                StringBuilder b = new StringBuilder("   - ");
                foreach (string p in props) { object v = o[p]; b.Append(p + "=" + (v == null ? "" : v.ToString()) + "; "); }
                P(b.ToString()); n++;
            }
            if (n == 0) P("   (none)");
        }
        catch (Exception e) { P("   error: " + e.Message); }
    }

    static string TryPort(string port, int baud, Parity par, int bits, string probe, int ms)
    {
        SerialPort sp = null;
        try
        {
            sp = new SerialPort(port, baud, par, bits, StopBits.One);
            sp.ReadTimeout = 200; sp.WriteTimeout = 500; sp.DtrEnable = true; sp.RtsEnable = true;
            sp.Open();
            sp.DiscardInBuffer();
            if (probe != null) sp.Write(probe);
            Thread.Sleep(ms);
            return sp.ReadExisting();
        }
        catch (UnauthorizedAccessException) { return "#BUSY"; }
        catch (Exception e) { return "#ERR " + e.Message; }
        finally { try { if (sp != null && sp.IsOpen) sp.Close(); } catch { } }
    }

    static void Main()
    {
        Console.OutputEncoding = Encoding.UTF8;
        P("=== MBG Hardware Check ===  " + DateTime.Now);
        P("IMPORTANT: close every cashier program first (the other POS program too).");
        P("");

        P("[1] Printers seen by Windows:");
        string def = "";
        try { def = new PrinterSettings().PrinterName; } catch { }
        List<string> printers = new List<string>();
        foreach (string n in PrinterSettings.InstalledPrinters) { printers.Add(n); P("   " + printers.Count + ") " + n + (n == def ? "   <-- default" : "")); }
        if (printers.Count == 0) P("   (NO printers installed in Windows -> install the Epson TM-T20III driver)");
        Query("[1b] Printer ports/drivers:", "SELECT Name, PortName, DriverName FROM Win32_Printer", new string[] { "Name", "PortName", "DriverName" });
        P("");

        Query("[2] COM ports (Device Manager):", "SELECT Name, DeviceID FROM Win32_PnPEntity WHERE Name LIKE '%(COM%'", new string[] { "Name", "DeviceID" });
        string[] ports = SerialPort.GetPortNames();
        Array.Sort(ports);
        P("   Ports found: " + (ports.Length == 0 ? "(none)" : string.Join(", ", ports)));
        Query("[2b] Related USB devices:", "SELECT Name, DeviceID FROM Win32_PnPEntity WHERE Name LIKE '%EPSON%' OR Name LIKE '%Mettler%' OR Name LIKE '%Toledo%' OR Name LIKE '%USB Serial%' OR Name LIKE '%USB Printing%' OR Name LIKE '%Prolific%' OR Name LIKE '%FTDI%' OR Name LIKE '%Scale%'", new string[] { "Name", "DeviceID" });
        P("");

        P("[3] Scale scan (each COM port; baud x format; listening + sending request commands).");
        P("    Put some weight on the scale first. This can take a few minutes...");
        string[] probeNames = new string[] { "(listen only)", "W", "S", "SI", "ENQ", "P" };
        string[] probes = new string[] { null, "W\r\n", "S\r\n", "SI\r\n", "\u0005", "P\r\n" };
        int[] bauds = new int[] { 9600, 4800, 2400, 1200, 19200, 38400, 115200 };
        Parity[] pars = new Parity[] { Parity.None, Parity.Even };
        int[] bits = new int[] { 8, 7 };
        List<string> found = new List<string>();
        foreach (string port in ports)
        {
            P("  -- " + port);
            bool stop = false;
            foreach (int baud in bauds)
            {
                if (stop) break;
                for (int f = 0; f < 2 && !stop; f++)
                {
                    string fmt = bits[f] + (pars[f] == Parity.None ? "N" : "E") + "1";
                    for (int k = 0; k < probes.Length; k++)
                    {
                        string d = TryPort(port, baud, pars[f], bits[f], probes[k], k == 0 ? 1200 : 500);
                        if (d == "#BUSY") { P("     BUSY: another program is using " + port + " (close it!)"); stop = true; break; }
                        if (d.StartsWith("#ERR")) { P("     " + d); stop = true; break; }
                        if (d.Length > 0)
                        {
                            P("     DATA  baud=" + baud + " format=" + fmt + " probe=" + probeNames[k] + "  -> \"" + Vis(d) + "\"   hex: " + Hex(d.Length > 40 ? d.Substring(0, 40) : d));
                            found.Add(port + " " + baud + " " + fmt + " " + probeNames[k]);
                        }
                    }
                }
            }
        }
        P("");
        P("Scale summary: " + (found.Count == 0 ? "NO data from any COM port (check cable/port, weight on scale, other program closed)" : "data received on:"));
        foreach (string s in found) P("   * " + s);
        P("");

        P("[4] Cash drawer test (through the receipt printer).");
        if (printers.Count == 0) P("   skipped: no printers.");
        else
        {
            Console.Write("Enter printer number to test the drawer (or press Enter to skip): ");
            string a = Console.ReadLine();
            int idx;
            if (int.TryParse(a, out idx) && idx >= 1 && idx <= printers.Count)
            {
                string pr = printers[idx - 1];
                bool ok0 = SendRaw(pr, new byte[] { 0x1B, 0x70, 0x00, 0x32, 0xFA });
                P("   Pin2 kick sent to '" + pr + "': " + (ok0 ? "OK (did the drawer open?)" : "FAILED"));
                Thread.Sleep(1500);
                bool ok1 = SendRaw(pr, new byte[] { 0x1B, 0x70, 0x01, 0x32, 0xFA });
                P("   Pin5 kick sent to '" + pr + "': " + (ok1 ? "OK (did the drawer open?)" : "FAILED"));
                Console.Write("Did the drawer open? (2 = with first, 5 = with second, n = no): ");
                P("   User answer: " + Console.ReadLine());
            }
        }
        P("");
        P("=== Done. Report saved on the Desktop: hwcheck-report.txt ===");
        try { File.WriteAllText(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "hwcheck-report.txt"), rep.ToString(), Encoding.UTF8); } catch (Exception e) { Console.WriteLine("could not save report: " + e.Message); }
        Console.WriteLine("Press Enter to close.");
        Console.ReadLine();
    }
}
