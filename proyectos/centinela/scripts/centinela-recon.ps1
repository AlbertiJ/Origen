<#
  Centinela - centinela-recon.ps1
  FOTO DEL MOMENTO: corre las 10 recolecciones y arma un informe en texto.
  Uso defensivo, solo en equipos propios o autorizados (Ley 26.388).

  Como correrlo:
    1) Abri PowerShell COMO ADMINISTRADOR (algunas secciones lo necesitan).
    2) Set-ExecutionPolicy -Scope Process RemoteSigned
    3) .\centinela-recon.ps1
  El informe queda en:  %USERPROFILE%\centinela\informe-AAAA-MM-DD_HHmm.txt
#>

$dir = "$env:USERPROFILE\centinela"
New-Item $dir -ItemType Directory -Force | Out-Null
$out = Join-Path $dir ("informe-{0}.txt" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))

function Seccion($t) { "`n=== $t ===" | Tee-Object $out -Append }

"CENTINELA - foto del momento - $(Get-Date)" | Tee-Object $out
"Equipo: $env:COMPUTERNAME   Usuario: $env:USERNAME" | Tee-Object $out -Append

# 01 - Logins fallidos (4625) top IPs
Seccion "01 Logins fallidos (ultimas 24h) - top IPs"
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625;StartTime=(Get-Date).AddDays(-1)} -EA SilentlyContinue |
  ForEach-Object { $_.Properties[19].Value } | Group-Object | Sort-Object Count -Descending |
  Select-Object Count,Name -First 10 | Format-Table -Auto | Out-String | Tee-Object $out -Append

# 02 - Conexiones establecidas + firma
Seccion "02 Conexiones establecidas (proceso + firma)"
Get-NetTCPConnection -State Established -EA SilentlyContinue | ForEach-Object {
  $p = Get-Process -Id $_.OwningProcess -EA SilentlyContinue
  [pscustomobject]@{ Remota="$($_.RemoteAddress):$($_.RemotePort)"; Proceso=$p.Name;
    Firma=$(if($p.Path){(Get-AuthenticodeSignature $p.Path).Status}else{'SinRuta'}) }
} | Sort-Object Firma | Format-Table -Auto | Out-String | Tee-Object $out -Append

# 03 - Teclados / HID (BadUSB)
Seccion "03 Teclados presentes (BadUSB) + USB nuevos (6416)"
Get-PnpDevice -Class Keyboard -PresentOnly | Select-Object FriendlyName,InstanceId |
  Format-Table -Auto | Out-String | Tee-Object $out -Append
Get-WinEvent -FilterHashtable @{LogName='Security';Id=6416} -MaxEvents 10 -EA SilentlyContinue |
  Select-Object TimeCreated | Out-String | Tee-Object $out -Append

# 04 - WiFi: dispositivos en la red (ajusta la red si hace falta)
Seccion "04 Dispositivos en la red local (ARP)"
$red = (Get-NetIPAddress -AddressFamily IPv4 -EA SilentlyContinue |
  Where-Object { $_.IPAddress -like '192.168.*' -or $_.IPAddress -like '10.*' } |
  Select-Object -First 1 -Expand IPAddress) -replace '\.\d+$',''
if ($red) {
  1..254 | ForEach-Object { Test-Connection "$red.$_" -Count 1 -Quiet -EA SilentlyContinue | Out-Null }
  arp -a | Select-String "$red\." | Out-String | Tee-Object $out -Append
} else { "No se detecto red 192.168.x / 10.x" | Tee-Object $out -Append }

# 05 - Defender: exclusiones y estado
Seccion "05 Windows Defender - exclusiones y estado"
Get-MpPreference -EA SilentlyContinue | Select-Object ExclusionPath,ExclusionProcess,ExclusionExtension |
  Format-List | Out-String | Tee-Object $out -Append
Get-MpComputerStatus -EA SilentlyContinue | Select AntivirusEnabled,RealTimeProtectionEnabled,AntivirusSignatureAge |
  Out-String | Tee-Object $out -Append

# 06 - Firewall: reglas allow hacia \Users\
Seccion "06 Firewall - reglas Allow entrantes hacia \Users\"
Get-NetFirewallRule -Direction Inbound -Action Allow -Enabled True -EA SilentlyContinue |
  Get-NetFirewallApplicationFilter -EA SilentlyContinue | Where-Object Program -like "*\Users\*" |
  Select-Object Program | Out-String | Tee-Object $out -Append

# 07 - Seguridad local (clave de sesion, BitLocker)
Seccion "07 Seguridad local (clave de cuenta + BitLocker)"
(net user $env:USERNAME) -join "`n" | Out-String | Tee-Object $out -Append
Get-BitLockerVolume -EA SilentlyContinue | Select MountPoint,VolumeStatus,ProtectionStatus |
  Out-String | Tee-Object $out -Append

# 08 - Tareas programadas no-Microsoft
Seccion "08 Tareas programadas no-Microsoft (persistencia)"
Get-ScheduledTask | Where-Object TaskPath -notlike "\Microsoft\*" | ForEach-Object {
  [pscustomobject]@{ Tarea=$_.TaskName; Ejecuta=($_.Actions.Execute -join ', ') }
} | Format-Table -Auto | Out-String | Tee-Object $out -Append

# 09 - Logins RDP (4624 tipo 10) + usuarios nuevos (4720)
Seccion "09 Accesos RDP y usuarios creados (ultimas 24h)"
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624;StartTime=(Get-Date).AddDays(-1)} -EA SilentlyContinue |
  Where-Object { $_.Properties[8].Value -eq 10 } |
  Select TimeCreated,@{N='Usuario';E={$_.Properties[5].Value}} | Out-String | Tee-Object $out -Append
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4720;StartTime=(Get-Date).AddDays(-1)} -EA SilentlyContinue |
  Select TimeCreated,@{N='UsuarioCreado';E={$_.Properties[0].Value}} | Out-String | Tee-Object $out -Append

# 10 - Honeypot: nota (corre en Linux, ver la historia 10)
Seccion "10 Honeypot"
"El honeypot (Cowrie/Heralding) corre en una VM/host Linux. Ver historia 10 en la landing." |
  Tee-Object $out -Append

"`nInforme guardado en: $out" | Tee-Object $out -Append
Write-Host "`nListo. Informe en: $out" -ForegroundColor Green
