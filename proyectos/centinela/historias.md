# 🛡️ Centinela — 10 historias de monitoreo defensivo

Cada historia: el **gancho**, **qué revela** y dos scripts — 🟢 **vigía 24/7** y
🟡 **foto del momento**. Reemplazá lo que está entre `<...>`.

> **Ética:** solo en equipos propios o autorizados (Ley 26.388). Datos personales → Ley 25.326.

---

## 01 · ¿Alguien probó tu contraseña anoche? — `Windows + Linux`

Cada login fallido deja un **evento 4625**. Diez por minuto desde la misma IP =
alguien adivina tu clave a lo bruto. Si después hay **uno exitoso (4624)** desde
esa IP: entraron. — *MITRE T1110 · Brute Force*

🟢 **Vigía 24/7 — cuenta fallidos por IP**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
while ($true) {
  Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents 100 -EA SilentlyContinue |
    ForEach-Object { [pscustomobject]@{ Hora=$_.TimeCreated; Usuario=$_.Properties[5].Value; IP=$_.Properties[19].Value } } |
    Export-Csv "$dir\4625.csv" -Append -NoTypeInformation -Encoding UTF8
  Start-Sleep 300
}
```

🟡 **Foto — top IPs atacantes de hoy**
```powershell
# Windows
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625;StartTime=(Get-Date).AddDays(-1)} -EA SilentlyContinue |
  ForEach-Object { $_.Properties[19].Value } | Group-Object | Sort-Object Count -Descending |
  Select-Object Count,Name -First 10
```
```bash
# Linux
grep "Failed password" /var/log/auth.log | grep -oE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' | sort | uniq -c | sort -rn | head
```

---

## 02 · ¿Con quién habla tu PC ahora mismo? — `Windows + Linux`

Tu máquina abre conexiones todo el tiempo. La pregunta real: **¿el programa que
conecta está firmado?** Un proceso sin firma, desde `Temp` o `AppData`, hablando
a un puerto raro (4444) = bandera roja.

🟢 **Vigía 24/7 — conexiones cada 10 min, marca sin firma**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
while ($true) {
  Get-NetTCPConnection -State Established -EA SilentlyContinue | ForEach-Object {
    $p = Get-Process -Id $_.OwningProcess -EA SilentlyContinue
    $f = if ($p.Path) { (Get-AuthenticodeSignature $p.Path).Status } else { 'SinRuta' }
    [pscustomobject]@{ Hora=(Get-Date); Remota="$($_.RemoteAddress):$($_.RemotePort)"; Proceso=$p.Name; Firma=$f }
  } | Export-Csv "$dir\conexiones.csv" -Append -NoTypeInformation -Encoding UTF8
  Start-Sleep 600
}
```

🟡 **Foto — conexiones actuales con programa y firma**
```powershell
# Windows
Get-NetTCPConnection -State Established | ForEach-Object {
  $p = Get-Process -Id $_.OwningProcess -EA SilentlyContinue
  [pscustomobject]@{ Remota="$($_.RemoteAddress):$($_.RemotePort)"; Proceso=$p.Name;
    Firma=$(if($p.Path){(Get-AuthenticodeSignature $p.Path).Status}else{'?'}) }
} | Sort-Object Firma | Format-Table -Auto
```
```bash
# Linux
ss -tunp
```

---

## 03 · El ventilador USB que te regalaron — `Windows + Linux`

Un USB barato puede hacerse pasar por **teclado** y tipear solo un comando que te
roba todo: **BadUSB**. Tu PC lo ve como un teclado más. — *MITRE T1200 · Hardware Additions*

🟢 **Vigía 24/7 — avisa si aparece un teclado nuevo**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
$base = (Get-PnpDevice -Class Keyboard -PresentOnly).InstanceId
while ($true) {
  $ahora = (Get-PnpDevice -Class Keyboard -PresentOnly).InstanceId
  $nuevos = $ahora | Where-Object { $_ -notin $base }
  if ($nuevos) { "$(Get-Date)  TECLADO NUEVO: $nuevos" | Tee-Object "$dir\badusb.log" -Append }
  $base = $ahora; Start-Sleep 60
}
```

🟡 **Foto — inventario de teclados / HID + USB nuevos**
```powershell
# Windows
Get-PnpDevice -Class Keyboard -PresentOnly | Select-Object FriendlyName, InstanceId
Get-WinEvent -FilterHashtable @{LogName='Security';Id=6416} -MaxEvents 20 -EA SilentlyContinue | Select TimeCreated,Message
```
```bash
# Linux
lsusb; dmesg | grep -i usb | tail
```

---

## 04 · El intruso invisible en tu WiFi — `Windows + Linux`

¿Cuántos aparatos hay en tu red **ahora mismo**? Un barrido rápido devuelve cada
IP viva y su MAC. Una MAC que no reconocés = alguien se colgó. Los 3 primeros
pares de la MAC dicen el fabricante → `maclookup.app`.

🟢 **Vigía 24/7 — barrido periódico, avisa MAC nueva**
```powershell
# Windows · ajustá 192.168.1 a tu red
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
$red = "192.168.1"; $conocidas = @()
while ($true) {
  1..254 | ForEach-Object { Test-Connection "$red.$_" -Count 1 -Quiet -EA SilentlyContinue | Out-Null }
  $macs = (arp -a | Select-String "$red\.") -replace '\s+',' '
  $macs | Where-Object { $_ -notin $conocidas } | ForEach-Object { "$(Get-Date) NUEVO: $_" | Tee-Object "$dir\wifi.log" -Append }
  $conocidas = $macs; Start-Sleep 900
}
```

🟡 **Foto — quién está en la red**
```powershell
# Windows
$red="192.168.1"; 1..254 | ForEach-Object { Start-Job { Test-Connection "$using:red.$using:_" -Count 1 -Quiet } } | Out-Null
Start-Sleep 3; arp -a | Select-String "$red\."
```
```bash
# Linux
for i in $(seq 1 254); do ping -c1 -W1 192.168.1.$i &>/dev/null & done; wait; ip neigh
```

---

## 05 · Tu antivirus tiene agujeros que vos no pusiste — `Windows`

Windows Defender deja marcar carpetas "de confianza" que **no revisa nunca**. El
malware moderno (njRAT, QakBot) se agrega solo a esa lista. — *MITRE T1562.001 · Disable or Modify Tools*

🟢 **Vigía 24/7 — avisa si cambian las exclusiones**
```powershell
# Windows · corré PowerShell como administrador
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
$base = (Get-MpPreference).ExclusionPath -join '|'
while ($true) {
  $ahora = (Get-MpPreference).ExclusionPath -join '|'
  if ($ahora -ne $base) { "$(Get-Date) CAMBIO EN EXCLUSIONES: $ahora" | Tee-Object "$dir\defender.log" -Append; $base=$ahora }
  Start-Sleep 300
}
```

🟡 **Foto — exclusiones y estado**
```powershell
# Windows (admin)
Get-MpPreference | Select-Object ExclusionPath, ExclusionProcess, ExclusionExtension | Format-List
Get-MpComputerStatus | Select AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureAge
```

---

## 06 · La puerta que alguien abrió en tu firewall — `Windows`

El firewall puede dejar **entrar** a un programa guardado en tu carpeta de usuario.
Los troyanos se auto-agregan una regla así. — *MITRE T1562.004 · Disable or Modify System Firewall*

🟢 **Vigía 24/7 — avisa regla allow nueva hacia `\Users\`**
```powershell
# Windows (admin)
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
function Sosp { Get-NetFirewallRule -Direction Inbound -Action Allow -Enabled True |
  Get-NetFirewallApplicationFilter | Where-Object Program -like "*\Users\*" | Select -Expand Program }
$base = Sosp
while ($true) {
  $nuevas = Sosp | Where-Object { $_ -notin $base }
  if ($nuevas) { "$(Get-Date) REGLA NUEVA: $nuevas" | Tee-Object "$dir\firewall.log" -Append }
  $base = Sosp; Start-Sleep 300
}
```

🟡 **Foto — reglas allow sospechosas**
```powershell
# Windows (admin)
Get-NetFirewallRule -Direction Inbound -Action Allow -Enabled True |
  Get-NetFirewallApplicationFilter | Where-Object Program -like "*\Users\*" | Select-Object Program
```

---

## 07 · Tus contraseñas del navegador, a la vista en 10 segundos — `Windows`

Si tu usuario de Windows **no tiene clave**, cualquiera abre
`chrome://password-manager/passwords` y las ve todas. El candado del navegador
vale lo que valga tu clave de sesión. La defensa: clave de Windows, bloqueo
automático y BitLocker.

🟢 **Vigía 24/7 — registra bloqueos/desbloqueos (4800/4801)**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
while ($true) {
  Get-WinEvent -FilterHashtable @{LogName='Security';Id=4800,4801;StartTime=(Get-Date).AddMinutes(-6)} -EA SilentlyContinue |
    Select TimeCreated,Id | Export-Csv "$dir\bloqueo.csv" -Append -NoTypeInformation -Encoding UTF8
  Start-Sleep 300
}
```

🟡 **Foto — estado de seguridad local**
```powershell
# Windows
net user $env:USERNAME | Select-String "contrase|Password"
Get-BitLockerVolume -EA SilentlyContinue | Select MountPoint, VolumeStatus, ProtectionStatus
```

---

## 08 · El inquilino que siempre vuelve — `Windows + Linux`

Matás el proceso malo y al reiniciar vuelve: dejó una **tarea programada** que lo
relanza. Una tarea no-Microsoft que arranca un `.exe` raro es la soga de la que
tirar. **Primero borrás la tarea, después matás el proceso.** — *MITRE T1053.005 · Scheduled Task*

🟢 **Vigía 24/7 — avisa tarea no-Microsoft nueva**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
function Tareas { (Get-ScheduledTask | Where-Object TaskPath -notlike "\Microsoft\*").TaskName }
$base = Tareas
while ($true) {
  $nuevas = Tareas | Where-Object { $_ -notin $base }
  if ($nuevas) { "$(Get-Date) TAREA NUEVA: $nuevas" | Tee-Object "$dir\tareas.log" -Append }
  $base = Tareas; Start-Sleep 300
}
```

🟡 **Foto — tareas no-Microsoft y qué ejecutan**
```powershell
# Windows
Get-ScheduledTask | Where-Object TaskPath -notlike "\Microsoft\*" | ForEach-Object {
  [pscustomobject]@{ Tarea=$_.TaskName; Ejecuta=($_.Actions.Execute -join ', ') }
} | Format-Table -Auto
```
```bash
# Linux
crontab -l 2>/dev/null; systemctl list-timers --all
```

---

## 09 · Quién entró, cuándo y desde dónde — `Windows + Linux`

Cada login deja rastro. El **4624 tipo 10** es acceso remoto por RDP; el **4720**
es un usuario recién creado. Usuario nuevo (4720) + "agregado a administradores"
(4732) a las 3 AM = cuenta trucha con llave maestra.

🟢 **Vigía 24/7 — logins RDP y usuarios nuevos**
```powershell
$dir = "$env:USERPROFILE\centinela"; New-Item $dir -ItemType Directory -Force | Out-Null
while ($true) {
  Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624,4720,4732;StartTime=(Get-Date).AddMinutes(-11)} -EA SilentlyContinue |
    Where-Object { $_.Id -ne 4624 -or $_.Properties[8].Value -eq 10 } |
    Select TimeCreated,Id,@{N='Detalle';E={$_.Properties[5].Value}} |
    Export-Csv "$dir\logins.csv" -Append -NoTypeInformation -Encoding UTF8
  Start-Sleep 600
}
```

🟡 **Foto — sesiones recientes y usuarios creados**
```powershell
# Windows · logins por RDP del último día
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624;StartTime=(Get-Date).AddDays(-1)} -EA SilentlyContinue |
  Where-Object { $_.Properties[8].Value -eq 10 } | Select TimeCreated,@{N='Usuario';E={$_.Properties[5].Value}}
```
```bash
# Linux
last -a | head; echo "--- fallidos ---"; lastb -a | head
```

---

## 10 · El cazador cazado — honeypot + OSINT — `Linux`

En vez de solo defender, ponés un **señuelo**: un SSH falso (Cowrie) que no lleva a
ningún lado. Cada atacante te deja **qué usuario y clave probó** y **de qué IP
viene** — y esa IP la geolocalizás.

> Antes de montarlo: mové tu SSH real a otro puerto. El señuelo va **contenido**,
> sin salida libre (data control). Nunca credenciales/datos reales de terceros adentro.

🟢 **Vigía 24/7 — honeypot corriendo + parse de log**
```bash
dir=~/centinela; mkdir -p $dir
while true; do
  grep 'login attempt' ~/cowrie/var/log/cowrie/cowrie.json 2>/dev/null \
    | jq -r '"\(.timestamp) \(.src_ip) \(.username)/\(.password)"' >> $dir/honeypot.log
  sort -u $dir/honeypot.log -o $dir/honeypot.log
  sleep 600
done
```

🟡 **Foto — top credenciales probadas + geoloc de IPs**
```bash
# qué claves intentan más
grep 'login attempt' ~/cowrie/var/log/cowrie/cowrie.json | jq -r '.password' | sort | uniq -c | sort -rn | head
# de dónde vienen (geo-recon)
git clone https://github.com/radioactivetobi/geo-recon.git && cd geo-recon
grep 'login attempt' ~/cowrie/var/log/cowrie/cowrie.json | jq -r '.src_ip' | sort -u | while read ip; do python3 geo-recon.py $ip; done
```
