<#
  Centinela - centinela-24-7.ps1
  VIGIA UNIFICADO: corre en loop y avisa cuando algo cambia.
  Escribe alertas a %USERPROFILE%\centinela\alertas.log y CSVs por tema.
  Uso defensivo, solo en equipos propios o autorizados (Ley 26.388).

  Como correrlo:
    1) PowerShell COMO ADMINISTRADOR
    2) Set-ExecutionPolicy -Scope Process RemoteSigned
    3) .\centinela-24-7.ps1
    (dejalo en una ventana aparte; Ctrl+C para frenar)

  Para que arranque solo al iniciar Windows, al final hay una linea comentada
  que lo registra como Tarea Programada.
#>

$dir = "$env:USERPROFILE\centinela"
New-Item $dir -ItemType Directory -Force | Out-Null
$log = Join-Path $dir 'alertas.log'
function Alerta($msg) {
  $linea = "{0}  {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), $msg
  $linea | Tee-Object $log -Append
  Write-Host $linea -ForegroundColor Yellow
}

# --- Lineas base (lo que es "normal" al arrancar) ---
function B-Teclados { (Get-PnpDevice -Class Keyboard -PresentOnly -EA SilentlyContinue).InstanceId }
function B-Defender { (Get-MpPreference -EA SilentlyContinue).ExclusionPath -join '|' }
function B-Firewall { Get-NetFirewallRule -Direction Inbound -Action Allow -Enabled True -EA SilentlyContinue |
  Get-NetFirewallApplicationFilter -EA SilentlyContinue | Where-Object Program -like "*\Users\*" | Select -Expand Program }
function B-Tareas { (Get-ScheduledTask | Where-Object TaskPath -notlike "\Microsoft\*").TaskName }

$baseTec = B-Teclados
$baseDef = B-Defender
$baseFw  = B-Firewall
$baseTar = B-Tareas

Alerta "Centinela 24/7 iniciado. Base registrada. Vigilando..."

$ciclo = 0
while ($true) {
  $ciclo++

  # 01 - Logins fallidos (4625) en los ultimos ~5 min -> CSV + alerta si hay rafaga
  $fallidos = Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625;StartTime=(Get-Date).AddMinutes(-5)} -EA SilentlyContinue
  if ($fallidos) {
    $fallidos | ForEach-Object { [pscustomobject]@{ Hora=$_.TimeCreated; Usuario=$_.Properties[5].Value; IP=$_.Properties[19].Value } } |
      Export-Csv "$dir\4625.csv" -Append -NoTypeInformation -Encoding UTF8
    $porIP = $fallidos | Group-Object { $_.Properties[19].Value } | Where-Object Count -ge 5
    foreach ($g in $porIP) { Alerta "FUERZA BRUTA: $($g.Count) intentos desde $($g.Name)" }
  }

  # 02 - Conexiones con proceso SIN FIRMA -> alerta
  Get-NetTCPConnection -State Established -EA SilentlyContinue | ForEach-Object {
    $p = Get-Process -Id $_.OwningProcess -EA SilentlyContinue
    if ($p.Path) {
      $st = (Get-AuthenticodeSignature $p.Path).Status
      if ($st -ne 'Valid') { Alerta "CONEXION SIN FIRMA: $($p.Name) -> $($_.RemoteAddress):$($_.RemotePort) [$st] $($p.Path)" }
    }
  }

  # 03 - Teclado nuevo (BadUSB)
  $tec = B-Teclados
  ($tec | Where-Object { $_ -notin $baseTec }) | ForEach-Object { Alerta "TECLADO NUEVO (BadUSB?): $_" }
  $baseTec = $tec

  # 05 - Cambio en exclusiones de Defender
  $def = B-Defender
  if ($def -ne $baseDef) { Alerta "DEFENDER: cambiaron las exclusiones -> $def"; $baseDef = $def }

  # 06 - Regla de firewall nueva hacia \Users\
  $fw = B-Firewall
  ($fw | Where-Object { $_ -notin $baseFw }) | ForEach-Object { Alerta "FIREWALL: regla allow nueva -> $_" }
  $baseFw = $fw

  # 08 - Tarea programada no-Microsoft nueva
  $tar = B-Tareas
  ($tar | Where-Object { $_ -notin $baseTar }) | ForEach-Object { Alerta "TAREA NUEVA (persistencia?): $_" }
  $baseTar = $tar

  # 09 - Logins RDP (tipo 10) y usuarios nuevos en los ultimos ~5 min
  Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624,4720,4732;StartTime=(Get-Date).AddMinutes(-5)} -EA SilentlyContinue |
    ForEach-Object {
      if ($_.Id -eq 4624 -and $_.Properties[8].Value -eq 10) { Alerta "ACCESO RDP: usuario $($_.Properties[5].Value)" }
      if ($_.Id -eq 4720) { Alerta "USUARIO NUEVO CREADO: $($_.Properties[0].Value)" }
      if ($_.Id -eq 4732) { Alerta "USUARIO AGREGADO A UN GRUPO (revisar si es admin)" }
    }

  Start-Sleep 300   # 5 minutos
}

# --- Opcional: registrar al inicio de sesion como Tarea Programada ---
# $acc = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-WindowStyle Hidden -ExecutionPolicy Bypass -File "%USERPROFILE%\centinela\centinela-24-7.ps1"'
# $trg = New-ScheduledTaskTrigger -AtLogOn
# Register-ScheduledTask -TaskName 'Centinela 24-7' -Action $acc -Trigger $trg -RunLevel Highest
