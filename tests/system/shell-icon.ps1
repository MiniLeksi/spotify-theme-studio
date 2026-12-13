# What picture does Windows actually show for a file (here: a shortcut)? Prints the average colour of its icon as
# "r,g,b", over the pixels that are not see-through. Asks the Windows shell, as the Desktop does, so an icon Windows
# still remembers from before is what gets reported.
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class ShellIcon {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct SHFILEINFO {
    public IntPtr hIcon; public int iIcon; public uint dwAttributes;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string szDisplayName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)] public string szTypeName;
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
  public static extern IntPtr SHGetFileInfo(string path, uint attributes, ref SHFILEINFO info, uint size, uint flags);
}
'@
$info = New-Object ShellIcon+SHFILEINFO
$size = [System.Runtime.InteropServices.Marshal]::SizeOf($info)
[void][ShellIcon]::SHGetFileInfo($Path, 0, [ref]$info, $size, 0x100) # SHGFI_ICON, the large one
if ($info.hIcon -eq [IntPtr]::Zero) { throw "Windows gave no icon for $Path" }
$bitmap = [System.Drawing.Icon]::FromHandle($info.hIcon).ToBitmap()
$r = 0; $g = 0; $b = 0; $n = 0
for ($x = 0; $x -lt $bitmap.Width; $x++) {
  for ($y = 0; $y -lt $bitmap.Height; $y++) {
    $p = $bitmap.GetPixel($x, $y)
    if ($p.A -gt 200) { $r += $p.R; $g += $p.G; $b += $p.B; $n++ }
  }
}
if ($n -eq 0) { throw "the icon of $Path is empty" }
'{0},{1},{2}' -f [int]($r / $n), [int]($g / $n), [int]($b / $n)
