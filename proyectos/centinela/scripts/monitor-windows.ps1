<#
===============================================================================
  monitor-windows.ps1  -  Monitoreo defensivo de tu propia PC Windows
  Parte del kit "Centinela" de Juan (AlbertiJ)
-------------------------------------------------------------------------------
  QUE HACE (todo sobre TU equipo, solo lectura salvo que uses -DeleteWifi):
    1. WiFi guardado   : lista las redes que tu PC recuerda (y opcional, la clave)
    2. Caza de intrusos: Event Log  -> 4625 (login fallido), 4624 (login OK,
                         tipo 3=red / 10=escritorio remoto), 4720/4732 (usuarios
                         creados o sumados a grupos), administradores locales.
    3. Conexiones      : cada conexion saliente activa -> proceso -> linea de
                         comando, marcando sospechosos (-enc, -w hidden, rutas
                         temporales, etc.)
  SALIDA: report-windows.json  (lo lee panel.html)

  USO:
    # PowerShell normal (sin admin) ya trae casi todo:
    powershell -ExecutionPolicy Bypass -File .\monitor-windows.ps1

    # Para ver claves wifi y leer TODO el Event Log, abri PowerShell COMO ADMIN:
    .\monitor-windows.ps1 -ShowWifiKeys

  ETICA: corre esto SOLO en equipos propios o con autorizacion. Ver claves wifi
         es para auditar TUS redes guardadas, no las de otros.
===============================================================================
#>
[CmdletBinding()]
param(
  [switch]$ShowWifiKeys,                 # muestra "Contenido de la clave" (solo tus redes)
  [int]$MaxEvents = 200,                 # cuantos eventos de seguridad leer
  [string]$Out = "report-windows.json"   # archivo de salida
)

$ErrorActionPreference = 'SilentlyContinue'
$now = Get-Date
function Section($t){ Write-Host "`n==== $t ====" -ForegroundColor Cyan }

# ---------------------------------------------------------------------------
# 1) WiFi guardado
# ---------------------------------------------------------------------------
Section "WiFi guardado"
$wifi = @()
$profiles = (netsh wlan show profiles) 2>$null | Select-String "Perfil de todos los usuarios|All User Profile" |
            ForEach-Object { ($_ -split ":",2)[1].Trim() }
foreach($p in $profiles){
  $o = [PSCustomObject]@{ red=$p; clave=$null }
  if($ShowWifiKeys){
    $k = (netsh wlan show profile name="$p" key=clear) 2>$null |
         Select-String "Contenido de la clave|Key Content" | ForEach-Object { ($_ -split ":",2)[1].Trim() }
    if($k){ $o.clave = $k }
  }
  $wifi += $o
}
Write-Host ("  {0} redes guardadas{1}" -f $wifi.Count, $(if($ShowWifiKeys){" (con clave)"}else{" (usa -ShowWifiKeys + admin para ver claves)"}))

# ---------------------------------------------------------------------------
# 2) Caza de intrusos (Security Event Log)
# ---------------------------------------------------------------------------
Section "Caza de intrusos (Event Log)"
$failed=@(); $logins=@(); $userchg=@(); $admins=@(); $logAccessible=$true

try {
  # 4625 = intentos de login fallidos, agrupados por IP de origen
  $failed = Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents $MaxEvents 2>$null |
    ForEach-Object { $_.Properties[19].Value } | Where-Object { $_ -and $_ -ne '-' } |
    Group-Object | Sort-Object Count -Descending |
    ForEach-Object { [PSCustomObject]@{ ip=$_.Name; intentos=$_.Count } }

  # 4624 = logins exitosos. Tipo 3 = por red (SMB etc), Tipo 10 = RDP / escritorio remoto
  $logins = Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624} -MaxEvents $MaxEvents 2>$null |
    ForEach-Object {
      [PSCustomObject]@{
        fecha   = $_.TimeCreated.ToString('s')
        usuario = $_.Properties[5].Value
        tipo    = [int]$_.Properties[8].Value
        ip      = $_.Properties[18].Value
      }
    } | Where-Object { $_.tipo -eq 3 -or $_.tipo -eq 10 } |
    Where-Object { $_.usuario -and $_.usuario -notmatch '^(SYSTEM|DWM-|UMFD-|ANONYMOUS)' }

  # 4720 = usuario creado ; 4732 = agregado a grupo (p.ej. Administradores)
  $userchg = Get-WinEvent -FilterHashtable @{LogName='Security';Id=4720,4732} -MaxEvents 50 2>$null |
    ForEach-Object {
      [PSCustomObject]@{
        fecha = $_.TimeCreated.ToString('s')
        id    = $_.Id
        tipo  = $(if($_.Id -eq 4720){'usuario creado'}else{'agregado a grupo'})
        texto = ($_.Message -split "`n")[0]
      }
    }
} catch { $logAccessible = $false }

if(-not $logAccessible){ Write-Host "  [!] No pude leer el log de Seguridad. Abri PowerShell COMO ADMINISTRADOR." -ForegroundColor Yellow }

# Administradores locales (nombre del grupo cambia por idioma)
foreach($g in @('Administradores','Administrators')){
  $m = (net localgroup $g) 2>$null
  if($LASTEXITCODE -eq 0 -and $m){
    $admins = $m | Select-Object -Skip 6 | Where-Object { $_ -and $_ -notmatch 'se ha completado|completed successfully' }
    break
  }
}

Write-Host ("  {0} IPs con intentos fallidos | {1} logins red/RDP | {2} cambios de usuario | {3} admins" -f `
  $failed.Count, $logins.Count, $userchg.Count, $admins.Count)

# ---------------------------------------------------------------------------
# 3) Conexiones salientes -> proceso -> linea de comando
# ---------------------------------------------------------------------------
Section "Conexiones activas"
$susRegex = '(-enc|-encodedcommand|-w hidden|-windowstyle hidden|\\Temp\\|\\AppData\\Local\\Temp|FromBase64|DownloadString|IEX )'
$conns = @()
$est = Get-NetTCPConnection -State Established 2>$null |
       Where-Object { $_.RemoteAddress -notmatch '^(127\.|::1|0\.0\.0\.0)' }
foreach($c in $est){
  $p  = Get-Process -Id $c.OwningProcess 2>$null
  $ci = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)" 2>$null
  $cmd = $ci.CommandLine
  $sus = $false
  if($cmd -and $cmd -match $susRegex){ $sus = $true }
  if($p.ProcessName -match '^(powershell|pwsh|cmd|wscript|cscript|mshta|rundll32|regsvr32)$' -and $c.RemotePort -ne 443){ $sus = $true }
  $conns += [PSCustomObject]@{
    proceso     = $p.ProcessName
    pid         = $c.OwningProcess
    remoto      = "$($c.RemoteAddress):$($c.RemotePort)"
    puerto      = $c.RemotePort
    ruta        = $ci.ExecutablePath
    comando     = $cmd
    sospechoso  = $sus
  }
}
$conns = $conns | Sort-Object -Property @{Expression='sospechoso';Descending=$true}, proceso
$susCount = ($conns | Where-Object { $_.sospechoso }).Count
Write-Host ("  {0} conexiones salientes | {1} marcadas sospechosas" -f $conns.Count, $susCount)

# Puertos a la escucha expuestos (0.0.0.0 / ::), para ver servicios abiertos
$listen = Get-NetTCPConnection -State Listen 2>$null |
  Where-Object { $_.LocalAddress -notmatch '^(127\.|::1)' } |
  ForEach-Object {
    $lp = Get-Process -Id $_.OwningProcess 2>$null
    [PSCustomObject]@{ puerto=$_.LocalPort; proceso=$lp.ProcessName; pid=$_.OwningProcess }
  } | Sort-Object puerto -Unique

# ---------------------------------------------------------------------------
# Armar y guardar el reporte JSON
# ---------------------------------------------------------------------------
$report = [ordered]@{
  meta = [ordered]@{
    origen    = "windows"
    equipo    = $env:COMPUTERNAME
    usuario   = $env:USERNAME
    generado  = $now.ToString('s')
    admin     = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  }
  wifi           = $wifi
  login_fallidos = $failed
  logins         = $logins
  cambios_usuario= $userchg
  administradores= $admins
  conexiones     = $conns
  escuchando     = $listen
}
$report | ConvertTo-Json -Depth 6 | Out-File -Encoding utf8 $Out
Write-Host "`n[OK] Reporte -> $Out" -ForegroundColor Green
Write-Host "Abri panel.html en el navegador y carga ese archivo." -ForegroundColor Green
