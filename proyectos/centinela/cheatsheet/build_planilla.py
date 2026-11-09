#!/usr/bin/env python3
# -*- coding: utf-8 -*-
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = Workbook()

INK   = "3A322A"
WINH  = "2F5D86"
WING  = "E8EEF4"
LINH  = "9A6A1E"
LING  = "F6ECD7"
NETH  = "2E7D6B"   # NetScanner (teal)
REDG  = "F3DDD9"
BLUEG = "E8F0F6"
NETG  = "DCEFEA"
thin  = Side(style="thin", color="D9CFC0")
BORDER= Border(left=thin,right=thin,top=thin,bottom=thin)
F = "Arial"

def hdr(cell, fill):
    cell.font = Font(name=F, bold=True, color="FFFFFF", size=11)
    cell.fill = PatternFill("solid", fgColor=fill)
    cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    cell.border = BORDER

def cel(cell, wrap=True, bold=False, color=INK, fill=None, mono=False, valign="top"):
    cell.font = Font(name=("Consolas" if mono else F), bold=bold, color=color, size=10)
    cell.alignment = Alignment(horizontal="left", vertical=valign, wrap_text=wrap)
    cell.border = BORDER
    if fill:
        cell.fill = PatternFill("solid", fgColor=fill)

def section_row(ws, r, text, span, fill):
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=span)
    c = ws.cell(r, 1, text)
    c.font = Font(name=F, bold=True, color="FFFFFF", size=11)
    c.fill = PatternFill("solid", fgColor=fill)
    c.alignment = Alignment(horizontal="left", vertical="center")
    for col in range(1, span+1):
        ws.cell(r, col).border = BORDER

# ========================= LEYENDA =========================
ws = wb.active
ws.title = "Leyenda"
ws.sheet_view.showGridLines = False
ws.column_dimensions["A"].width = 3
ws.column_dimensions["B"].width = 100
rows = [
 ("Planilla maestra de comandos — Auditoría de SO (Windows / Linux)", True, 14, INK),
 ("Catálogo central de comandos de monitoreo y relevamiento. Es la versión «documento maestro»; la comandería (comanderia.html) es la versión visual.", False, 10, "7B6F5F"),
 ("", False, 10, INK),
 ("Cómo está organizada", True, 12, WINH),
 ("• Hoja «Windows» y hoja «Linux»: un comando por fila, agrupado por FASE del trabajo.", False, 10, INK),
 ("• Fases: Detección → Caza de intrusos → Respuesta/Erradicación → WiFi → Mantenimiento → Relevamiento de red.", False, 10, INK),
 ("• En Linux se suman: captura de tráfico, OSINT, honeypot y anonimato.", False, 10, INK),
 ("• Columna «Rol»: Blue = defensa/monitoreo.  Red = recon/anonimato (solo pentest autorizado o equipo propio).", False, 10, INK),
 ("• Hoja «Transcripciones»: el texto de los videos de referencia.", False, 10, INK),
 ("", False, 10, INK),
 ("NetScanner (herramienta propia de Juan)", True, 12, NETH),
 ("Las filas de «Relevamiento de red» son los comandos que NetScanner centraliza en su pestaña Comandos (tecla C).", False, 10, INK),
 ("NetScanner es la herramienta de análisis PUNTUAL y profundo de la red (TUI Python, Windows/Linux). Esta planilla + los scripts Centinela son la vigilancia CONTINUA. Se complementan.", False, 10, "7B6F5F"),
 ("Se abre: cd a la carpeta y  .\\iniciar.bat  (Windows)  /  ./iniciar.sh  (Linux).", False, 10, INK),
 ("", False, 10, INK),
 ("Convención y ética", True, 12, "B5635F"),
 ("• Lo que está entre < > lo reemplazás vos (ej. <IP>, <PID>, <host>, <nombre>).", False, 10, INK),
 ("• Comandos verificados en sintaxis y propósito. Solo en TUS equipos o con autorización (Ley 26.388, Argentina).", False, 10, INK),
 ("• Herramientas de OSINT/anonimato (Geo-Recon, proxychains, AnonGT) son de terceros y de doble uso.", False, 10, "7B6F5F"),
]
r = 2
for text, bold, size, color in rows:
    c = ws.cell(r, 2, text)
    c.font = Font(name=F, bold=bold, size=size, color=color)
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    r += 1

# ========================= HOJAS DE COMANDOS =========================
HEADERS = ["#", "Fase / lógica", "Comando", "Qué hace", "Rol", "Fuente", "Notas / ética"]
WIDTHS  = [4, 24, 50, 46, 9, 26, 40]

def build_os_sheet(name, header_fill, data):
    ws = wb.create_sheet(name)
    ws.sheet_view.showGridLines = False
    for i, w in enumerate(WIDTHS, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len(HEADERS))
    t = ws.cell(1, 1, f"{name} — comandos por lógica de monitoreo")
    t.font = Font(name=F, bold=True, size=13, color="FFFFFF")
    t.fill = PatternFill("solid", fgColor=header_fill)
    t.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[1].height = 24
    for ci, h in enumerate(HEADERS, start=1):
        hdr(ws.cell(2, ci, h), header_fill)
    ws.row_dimensions[2].height = 28
    ws.freeze_panes = "A3"
    r = 3
    n = 0
    for item in data:
        if item[0] == "SEC":
            fill = NETH if "RELEVAMIENTO" in item[1] else header_fill
            section_row(ws, r, item[1], len(HEADERS), fill)
            ws.row_dimensions[r].height = 20
            r += 1
            continue
        n += 1
        fase, cmd, que, rol, fue, nota = item
        if rol.lower().startswith("red"):
            rolfill = REDG
        elif rol.lower().startswith("net"):
            rolfill = NETG
        else:
            rolfill = BLUEG
        cel(ws.cell(r, 1, n))
        cel(ws.cell(r, 2, fase), bold=True)
        cel(ws.cell(r, 3, cmd), mono=True)
        cel(ws.cell(r, 4, que))
        cel(ws.cell(r, 5, rol), fill=rolfill, bold=True)
        cel(ws.cell(r, 6, fue))
        cel(ws.cell(r, 7, nota), color="7B6F5F")
        r += 1
    return ws

# ------------------------- WINDOWS -------------------------
win = [
 ("SEC","DETECCIÓN · CONEXIONES OCULTAS"),
 ("Conexión a puerto sospechoso",
  "Get-NetTCPConnection -RemotePort 4444",
  "¿Hay algún proceso conectado a un puerto típico de malware (4444)? Muestra la conexión y su PID.",
  "Blue","Video «Lo maté y volvió» (kriblytech)",
  "Cambiá 4444 por el puerto a vigilar."),
 ("Ver conexión + su proceso (01)",
  "Get-NetTCPConnection -State Established | Select-Object LocalPort,RemoteAddress,RemotePort,OwningProcess",
  "Lista todo lo conectado hacia afuera con el PID del proceso dueño.",
  "Blue","Video «cazar conexiones ocultas»",
  "Un puerto raro o una IP desconocida = a investigar."),
 ("¿Qué programa es? (02)",
  "Get-Process -Id <PID>",
  "Traduce el PID a un nombre de programa.",
  "Blue","Video «cazar conexiones ocultas»",
  ""),
 ("¿Cómo arrancó? (03)",
  'Get-CimInstance Win32_Process -Filter "ProcessId=<PID>" | Select-Object Name,CommandLine,ExecutablePath',
  "Muestra la línea con que se lanzó: delata -w hidden (ventana oculta), rutas en \\Temp\\, o un puerto raro.",
  "Blue","Video «cazar conexiones ocultas»",
  "Funciona sin admin."),
 ("¿El proceso está firmado? (04)",
  "(Get-Process NOMBRE).Path  ;  Get-AuthenticodeSignature (Get-Process NOMBRE).Path",
  "De dónde se ejecuta + si tiene firma digital válida. Bandera roja: desconocido, desde AppData/Temp, SIN firma, que llama a la misma IP una y otra vez.",
  "Blue","Aportado por Juan",
  "Conexiones+programa: Get-NetTCPConnection -State Established | Select RemoteAddress,RemotePort,@{n='Prog';e={(Get-Process -Id $_.OwningProcess).Name}}. Linux: sudo ss -tunap · Mac: lsof -i -P -n | grep ESTABLISHED."),
 ("SEC","CAZA DE INTRUSOS · EVENT LOG"),
 ("Logins fallidos (fuerza bruta)",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625}",
  "Evento 4625: intentos fallidos. Agrupados por IP delatan fuerza bruta. Nadie se equivoca 28 veces.",
  "Blue","Video «28 intentos»",
  "Agrupá por IP de origen."),
 ("Contar logins fallidos",
  "(Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625}).Count",
  "Cuántos intentos fallidos guarda Windows (evento 4625), en un número.",
  "Blue","Aportado por Juan",
  "Corré PowerShell como admin: sin admin dice 'No se encontraron eventos' aunque los haya. Si como admin también lo dice, tenés 0."),
 ("Fallidos: usuario, tipo e IP",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} | Select TimeCreated,@{n='Usuario';e={$_.Properties[5].Value}},@{n='Tipo';e={$_.Properties[10].Value}},@{n='IP';e={$_.Properties[19].Value}}",
  "Detalle de cada intento fallido: cuándo, qué usuario, tipo de login y desde qué IP.",
  "Blue","Aportado por Juan",
  "Agregá -MaxEvents 30 si son muchos. Normal: pocos, tipo 2 (teclado) desde 127.0.0.1 o '-' = eras vos. IP externa repetida = fuerza bruta."),
 ("Login exitoso (ojo al tipo)",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624}",
  "Evento 4624: inicios de sesión OK. Tipo 10 = escritorio remoto (RDP). Un tipo 10 desconocido es lo más serio.",
  "Blue","Video «28 intentos»",
  ""),
 ("Usuario creado",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=4720}",
  "Evento 4720: se creó una cuenta nueva. Un atacante se crea su propia puerta trasera (ej. «soporte temp»).",
  "Blue","Video «28 intentos»",
  ""),
 ("Usuario agregado a un grupo",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=4732}",
  "Evento 4732: a alguien lo metieron en un grupo (ej. Administradores). Así se dan privilegios.",
  "Blue","Video «28 intentos»",
  ""),
 ("¿Quién es administrador?",
  "net localgroup Administradores",
  "Lista las cuentas con poder total. Deberían estar solo las que conocés. (inglés: Administrators).",
  "Blue","Video «28 intentos»",
  ""),
 ("Apps permitidas en el firewall",
  'Get-NetFirewallRule -Direction Inbound -Action Allow -Enabled True | Get-NetFirewallApplicationFilter | Where-Object Program -like "*\\Users\\*" | Select-Object Program -Unique',
  "Programas de tu carpeta de usuario autorizados a recibir conexiones. Malware como njRAT se autoagrega.",
  "Blue","Video «firewall permitidas»",
  "MITRE ATT&CK T1562.004. Bandera roja: nombre raro en AppData/Temp/Descargas, sobre todo marcado «Pública». Sin admin."),
 ("Exclusiones de Defender",
  "Get-MpPreference | Select-Object ExclusionPath,ExclusionProcess,ExclusionExtension",
  "Carpetas, procesos y extensiones que Microsoft Defender NO escanea. Malware se autoexcluye con Add-MpPreference -ExclusionPath.",
  "Blue","Aportado por Juan",
  "MITRE ATT&CK T1562.001 (QakBot, XLoader, ransomware BlackByte). Como admin: sin admin dice 'N/A: Must be an administrator'. Bandera roja: ruta en Temp/AppData/Descargas que no pusiste vos."),
 ("SEC","RESPUESTA / ERRADICACIÓN"),
 ("Matar un proceso",
  "Stop-Process -Id <PID>",
  "Termina el proceso por su PID.",
  "Blue","Video «Lo maté y volvió»",
  "Si hay persistencia, vuelve. Mirá las tareas programadas."),
 ("Caza de persistencia",
  'Get-ScheduledTask | Where TaskPath -notlike "\\Microsoft\\*"',
  "Lista las tareas programadas que NO son de Microsoft: ahí se esconde lo que revive al proceso.",
  "Blue","Video «Lo maté y volvió»",
  "La maliciosa del video: «ActualizadorSistema»."),
 ("Quitar la persistencia",
  "Unregister-ScheduledTask -TaskName <nombre> -Confirm:$false",
  "Borra la tarea que relanza el proceso.",
  "Blue","Video «Lo maté y volvió»",
  "ORDEN: primero Unregister-ScheduledTask, DESPUÉS Stop-Process."),
 ("SEC","WIFI"),
 ("Redes WiFi guardadas",
  "netsh wlan show profiles",
  "Lista todas las redes que tu PC recuerda.",
  "Blue","Video «contraseñas WiFi»",
  ""),
 ("Ver la clave de una red tuya",
  'netsh wlan show profile name="RED" key=clear',
  "Muestra la contraseña guardada de esa red (solo tuyas; consola como admin).",
  "Blue","Video «contraseñas WiFi»",
  'Mac: security find-generic-password -wa "RED"  ·  Linux: nmcli.'),
 ("Borrar una red guardada",
  'netsh wlan delete profile name="RED"',
  "Olvida esa red. Útil para sacar WiFi de bares/aeropuertos a las que te reconectás solo.",
  "Blue","Video «contraseñas WiFi»",
  "Higiene: bloquear con Win+L al levantarte."),
 ("SEC","HIGIENE · EXPOSICIÓN"),
 ("Ver/testear contraseñas del navegador",
  "chrome://password-manager/passwords (Chrome) · edge://settings/passwords (Edge) · about:logins (Firefox)",
  "Pegá en la barra de direcciones y tocá el ojo. Si salen SIN pedir PIN/clave, tu Windows no tiene contraseña = cualquiera entra a tu correo con la PC abierta.",
  "Blue","Aportado por Juan",
  "Chrome además autocompleta solo."),
 ("Proteger contraseñas del navegador",
  'chrome://password-manager/settings → "Usar Windows Hello"  ·  chrome://password-manager/checkup',
  "Exige Windows Hello antes de rellenar/ver; el checkup marca contraseñas filtradas o repetidas.",
  "Blue","Aportado por Juan",
  "Firefox: Ajustes → Privacidad y seguridad → Contraseñas → 'Requerir inicio de sesión del dispositivo'."),
 ("BadUSB · teclados conectados",
  "Get-PnpDevice -Class Keyboard -PresentOnly",
  "Un USB malicioso se hace pasar por teclado (HID) y tipea comandos solo. Si aparece un teclado que no es tuyo: desenchufá, no lo pruebes en otra PC y avisá.",
  "Blue","Aportado por Juan",
  "FBI avisó en 2022 (paquetes con USB). MITRE T1200. Linux: lsusb · Mac: system_profiler SPUSBDataType."),
 ("BadUSB · qué se tipeó en Win+R",
  "Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RunMRU'",
  "Historial de lo escrito en Ejecutar (Win+R): si un BadUSB lo abrió y tipeó un comando, queda registrado acá.",
  "Blue","Aportado por Juan",
  ""),
 ("BadUSB · dispositivos nuevos",
  "Get-WinEvent -FilterHashtable @{LogName='Security';Id=6416}",
  "Evento 6416: Windows registró un dispositivo externo nuevo (p.ej. el 'teclado' que apareció de la nada).",
  "Blue","Aportado por Juan",
  ""),
 ("SEC","MANTENIMIENTO / DIAGNÓSTICO"),
 ("¿Qué te come la CPU?",
  "Get-Process | Sort-Object CPU -Descending",
  "Ordena los procesos por uso de CPU; el de arriba es el que devora el procesador.",
  "Blue","Aportado por Juan",
  ""),
 ("Errores del sistema",
  "Get-EventLog -LogName System -Newest 20",
  "Últimos 20 eventos del sistema: qué falló antes de un cuelgue o reinicio.",
  "Blue","Aportado por Juan",
  ""),
 ("Arreglar red / DNS",
  "ipconfig /flushdns",
  "Limpia la caché DNS. Si una web no carga pero internet anda, suele arreglarlo.",
  "Blue","Aportado por Juan",
  ""),
 ("Reiniciar la barra de tareas",
  "Stop-Process -Name explorer",
  "Reinicia el Explorador (barra y escritorio) sin apagar la PC.",
  "Blue","Aportado por Juan",
  "No siempre vuelve sola en Win10/11; si no, abrí explorer de nuevo."),
 ("SEC","RELEVAMIENTO DE RED · NetScanner (pestaña Comandos, tecla C)"),
 ("Tabla ARP",
  "arp -a",
  "Vecinos de la red local (IP ↔ MAC). Quién está en tu segmento.",
  "NetScanner","NetScanner",
  "Centralizado en NetScanner. Linux: ip neigh."),
 ("¿Quién está en mi WiFi? (barrido)",
  '1..254 | % { (New-Object Net.NetworkInformation.Ping).SendPingAsync("192.168.1.$_",300) } | Out-Null; sleep 1; arp -a',
  "Hace ping a toda la red y lista cada aparato (IP+MAC). Contá los tuyos; si sobra uno, alguien puede tener tu clave WiFi.",
  "Blue","Aportado por Juan",
  "Si el router es 192.168.0.1, cambiá 192.168.1 por 192.168.0. MAC→maclookup.app = fabricante. 2º carácter 2/6/A/E = MAC aleatoria (celu)."),
 ("Rutas",
  "route print",
  "Tabla de ruteo: por dónde sale cada destino.",
  "NetScanner","NetScanner",
  "Linux: ip route."),
 ("Interfaces",
  "ipconfig /all",
  "Detalle de cada placa: IP, MAC, DNS, puerta de enlace.",
  "NetScanner","NetScanner",
  "Linux: ip addr."),
 ("Conexiones",
  "netstat -ano",
  "Conexiones y puertos con el PID dueño.",
  "NetScanner","NetScanner",
  "Linux: ss -tunp."),
 ("Ping / Traceroute / DNS",
  "ping <host>   ·   tracert <host>   ·   nslookup <host>",
  "Alcance, ruta salto a salto y resolución de nombres.",
  "NetScanner","NetScanner",
  "Linux: ping / traceroute / dig."),
]

# ------------------------- LINUX -------------------------
lin = [
 ("SEC","DETECCIÓN · SSH / LOGINS"),
 ("Historial de conexiones SSH",
  "journalctl -u ssh",
  "Diario del servicio SSH: aceptados y fallidos.",
  "Blue","Centinela / auth.log",
  '"sshd anota a quien ya llegó al puerto 22".'),
 ("Logins SSH exitosos",
  'grep "Accepted password" /var/log/auth.log',
  "Quién entró de verdad (usuario, IP, hora).",
  "Blue","Centinela / auth.log",
  "IP o usuario que no es tuyo = investigá."),
 ("Intentos SSH fallidos",
  'grep "Failed password" /var/log/auth.log',
  "Los que probaron y erraron. Muchos desde una IP = ataque de diccionario.",
  "Blue","Centinela / auth.log",
  ""),
 ("Filtrar el diario (reciente)",
  'journalctl -u ssh -g "Accepted publickey" -r',
  "-g busca un texto, -r ordena del más nuevo al más viejo.",
  "Blue","Centinela / journalctl",
  ""),
 ("Fallidos SSH por journald",
  'journalctl -u ssh --since "today" | grep "Failed password"',
  "En Ubuntu con systemd suele no existir /var/log/auth.log; el log vive en journald. Esta es la forma que funciona.",
  "Blue","Centinela / journalctl",
  'Cambiá "today" por "1 hour ago" o una fecha para acotar.'),
 ("Filtros de journalctl más usados",
  'journalctl -n 20 | -f | -p err -b | --since "1 hour ago" | _COMM=sudo',
  "-n limita, -f sigue en vivo, -p err -b errores del arranque, --since acota por tiempo, _COMM filtra por programa.",
  "Blue","Centinela / journalctl",
  'Se combinan: journalctl -u ssh -p err --since "1 hour ago".'),
 ("Tabla de intentos fallidos",
  "lastb",
  "«b de bad»: lee /var/log/btmp. Ojo: no registra absolutamente todos.",
  "Blue","Centinela / btmp",
  ""),
 ("Sesiones que sí entraron",
  "last",
  "El reverso de lastb: quién abrió sesión y cuándo (/var/log/wtmp).",
  "Blue","Centinela / wtmp",
  ""),
 ("SEC","DETECCIÓN · CONEXIONES"),
 ("Conexiones y puertos",
  "ss -tunp",
  "Conexiones establecidas + qué proceso las tiene. El netstat moderno.",
  "Blue","Centinela",
  ""),
 ("Solo lo que está a la escucha",
  "ss -tlnp",
  "Puertos esperando conexión (servicios abiertos).",
  "Blue","Centinela",
  "Un puerto que no reconocés = algo lo abrió."),
 ("SEC","DETECCIÓN · CAPTURA Y ANÁLISIS DE TRÁFICO"),
 ("Instalar sniffer",
  "sudo apt install -y wireshark tshark",
  "Wireshark (GUI) y tshark (terminal) en Kali/Debian.",
  "Blue","V4 · ohmyh4ck «¿Hacker en tu red?»",
  "En Kali suele venir preinstalado."),
 ("Filtrar tráfico (Wireshark)",
  "http && ip.addr == <IP>",
  "Filtro de visualización: deja solo el HTTP de esa IP. También «http».",
  "Blue","V4 · ohmyh4ck",
  "Estadísticas → Conversaciones; clic derecho → «Seguir secuencia TCP»."),
 ("Analizar un .pcap (terminal)",
  "tshark -r <archivo.pcap> -Y 'http.request && ip.src == <IP>' -T fields -E header=y -e frame.number -e ip.src -e ip.dst -e http.request.method -e http.request.uri",
  "Extrae de un pcap las peticiones HTTP de una IP: frame, origen, destino, método, URL.",
  "Blue","V4 · ohmyh4ck",
  "44 POST a /login.php con 401 = fuerza bruta."),
 ("SEC","INVESTIGACIÓN · OSINT DE UNA IP"),
 ("Ping de prueba",
  "ping -c 1 <IP>",
  "Un paquete: confirma si la IP responde y su latencia.",
  "Blue","V2 · ohmyh4ck «¿Solo números?»",
  ""),
 ("Instalar Geo-Recon",
  "git clone https://github.com/radioactivetobi/geo-recon.git && cd geo-recon",
  "Herramienta OSINT para geolocalizar y reputar IPs.",
  "Blue","V2 · ohmyh4ck",
  "Terceros. Reputación vía API de AbuseIPDB (suele pedir API key)."),
 ("Geoloc + reputación de una IP",
  "python3 geo-recon.py <IP>",
  "País/ciudad/coordenadas + reputación en AbuseIPDB (abuso, SSH bruteforce).",
  "Blue","V2 · ohmyh4ck",
  "Ubicación APROXIMADA. Hostname «shadowserver» = scanner, no atacante."),
 ("SEC","WIFI"),
 ("Redes WiFi guardadas",
  "nmcli connection show",
  "NetworkManager lista tus conexiones guardadas (equivale a netsh wlan en Windows).",
  "Blue","Video «contraseñas WiFi»",
  ""),
 ("Dispositivos USB conectados (BadUSB)",
  "lsusb",
  "Lista los USB conectados. Un 'teclado' que no reconocés puede ser un BadUSB (HID malicioso que tipea solo).",
  "Blue","Aportado por Juan",
  "Windows: Get-PnpDevice -Class Keyboard. Mac: system_profiler SPUSBDataType."),
 ("SEC","HONEYPOT  (ver qué hace el atacante)"),
 ("Antes de montar: mover tu SSH real",
  "sudo nano /etc/ssh/sshd_config   # Port 2222\nsudo systemctl restart ssh",
  "Cambiá el puerto de TU acceso antes de activar el honeypot, para no quedarte afuera.",
  "Blue","Video honeypot (parte 1)",
  "El señuelo se queda con el puerto 22."),
 ("Cowrie — comandos del atacante",
  "grep 'cowrie.command.input' cowrie.json | jq -r '.input'",
  "Cowrie es una shell SSH falsa que graba cada comando que tipea el atacante; esto los extrae.",
  "Blue","Video honeypot (parte 1)",
  "Eventos: cowrie.session.connect (entró), cowrie.command.input (tipeó)."),
 ("Heralding — credenciales del atacante",
  "pip install heralding\nheralding",
  "Simula SSH/FTP/HTTP/MySQL y registra el usuario y la contraseña que prueban.",
  "Blue","Video honeypot (parte 1)",
  "Cowrie graba lo que tipean; Heralding, con qué credenciales atacan."),
 ("SEC","ANONIMATO / PRIVACIDAD  (red team — NO es monitoreo)"),
 ("proxychains (ayuda)",
  "proxychains4 --help",
  "Antepone proxychains a cualquier comando para enrutarlo por proxies.",
  "Red","V3 · ohmyh4ck «Tu IP te delata»",
  "Enruta TU tráfico. Solo pentest autorizado."),
 ("Configurar proxychains",
  "sudo gedit /etc/proxychains4.conf",
  "strict_chain (todos en orden) vs dynamic_chain (salta caídos); [ProxyList] = tipo IP puerto.",
  "Red","V3 · ohmyh4ck",
  "Ej.: socks5 199.116.112.6 4145 · Tor: socks4 127.0.0.1 9050."),
 ("Verificar IP de salida",
  "curl http://ipinfo.io   →   proxychains4 curl http://ipinfo.io",
  "Compara tu IP real vs la de salida por la cadena de proxies.",
  "Red","V3 · ohmyh4ck",
  "IP distinta ≠ anonimato total."),
 ("Todo el sistema por Tor (AnonGT)",
  "git clone https://github.com/gt0day/AnonGT   (+ deps)   →   sudo anongt",
  "Enruta TODO el sistema por Tor; cambia identidad y auto-cambia IP cada N minutos.",
  "Red","V5 · ohmyh4ck «IP de salida»",
  "Terceros, MUY intrusivo (iptables, DNS, mata apps). Solo equipo propio."),
 ("SEC","RELEVAMIENTO DE RED · NetScanner (pestaña Comandos, tecla C)"),
 ("Tabla ARP",
  "ip neigh",
  "Vecinos de la red local (IP ↔ MAC).",
  "NetScanner","NetScanner",
  "Centralizado en NetScanner. Windows: arp -a."),
 ("¿Quién está en mi WiFi? (barrido)",
  "for i in $(seq 1 254); do ping -c1 -W1 192.168.1.$i >/dev/null & done; wait; ip neigh",
  "Ping a toda la red y lista cada aparato (IP+MAC). Contá los tuyos; si sobra uno, alguien puede tener tu clave WiFi.",
  "Blue","Aportado por Juan",
  "Si el router es 192.168.0.1, cambiá 192.168.1 por 192.168.0. Mac: for i in {1..254}; do ping -c1 -t1 192.168.1.$i ...; arp -a."),
 ("Rutas",
  "ip route",
  "Tabla de ruteo: por dónde sale cada destino.",
  "NetScanner","NetScanner",
  "Windows: route print."),
 ("Interfaces",
  "ip addr",
  "Detalle de cada interfaz: IP, estado, MAC.",
  "NetScanner","NetScanner",
  "Windows: ipconfig /all."),
 ("Ping / Traceroute / DNS",
  "ping <host>   ·   traceroute <host>   ·   dig <host>",
  "Alcance, ruta salto a salto y resolución de nombres.",
  "NetScanner","NetScanner",
  "nslookup <host> también sirve. Windows: tracert / nslookup."),
]

build_os_sheet("Windows", WINH, win)
build_os_sheet("Linux", LINH, lin)

# ========================= TRANSCRIPCIONES =========================
ws = wb.create_sheet("Transcripciones")
ws.sheet_view.showGridLines = False
ws.column_dimensions["A"].width = 3
ws.column_dimensions["B"].width = 110
trans = [
 ("TRANSCRIPCIONES DE LOS VIDEOS DE REFERENCIA", "title"),
 ("", "sp"),
 ("V1 · kriblytech — «Lo maté y volvió ¿por qué?»  (Windows)", "h"),
 ("¡Lo maté y volvió! · se conectó de nuevo. · ¿No podemos negociar con el proceso antes de borrarlo? · "
  "¡Se me acabó el miedo! Matalo ya, sin pedir permiso. · Está bien, pero con Stop-Process por Id cerrarías todos. · "
  "[70 segundos después] ¡Volvió! y volvió con otro número. · Algo lo resucita. Get-ScheduledTask lista las tareas "
  "que no son de Microsoft. · Acá está: ActualizadorSistema, y lo revive cada minuto. · Borrala con "
  "Unregister-ScheduledTask y recién después Stop-Process. El orden importa: primero borrás lo que revive.", "p"),
 ("", "sp"),
 ("Video «cazar conexiones ocultas»  (Windows)", "h"),
 ("Con Get-NetTCPConnection ves cada conexión activa y el número de su proceso. Mirá ese puerto 4444: con Get-Process "
  "descubrís quién es. Get-CimInstance te muestra cómo arrancó: con ventana oculta y apuntando a ese puerto. Así "
  "encontrás qué programa se conecta a escondidas sin instalar nada.", "p"),
 ("", "sp"),
 ("Video «contraseñas WiFi»  (Windows / Mac / Linux)", "h"),
 ("Tu ordenador guarda la contraseña de cada WiFi a la que te conectaste. En Windows: netsh wlan show profiles; "
  "pedí una con key=clear y aparece la contraseña. En Mac: security find-generic-password. En Linux: nmcli. "
  "¿Qué haría yo? Bloquear el PC cada vez que me levanto (Windows + L) y borrar las redes que ya no uso.", "p"),
 ("", "sp"),
 ("Video «28 intentos»  (Windows · Event Log)", "h"),
 ("Alguien intentó entrar 28 veces de noche. Windows apunta cada intento. Primero los fallidos: evento 4625, "
  "agrupados por IP. 28 desde la misma IP = fuerza bruta. ¿Entró? Evento 4624, inicio correcto, misma IP, 3:14 AM, "
  "tipo 10 = escritorio remoto: entró. ¿Qué hizo dentro? Creó un usuario «soporte temp» y lo metió en "
  "administradores: una puerta trasera. Respuesta: 1) desconectar de la red; 2) borrar ese usuario y cambiar "
  "contraseñas; 3) cerrar el escritorio remoto o protegerlo con VPN y doble factor; 4) guardar los registros como "
  "evidencia. Una alerta no prueba por sí sola que te hackearon: lo importante es saber investigar.", "p"),
 ("", "sp"),
 ("Video «firewall permitidas»  (Windows)", "h"),
 ("La lista de «Aplicaciones permitidas» del firewall: programas que pueden recibir conexiones. Hay virus que se "
  "apuntan solos (MITRE ATT&CK T1562.004; njRAT lo hacía). Mirala por Seguridad de Windows → Firewall → Permitir una "
  "aplicación, o con Get-NetFirewallRule. Normal: juegos, Spotify, Discord, Teams (Spotify y Discord viven en "
  "AppData y es normal). Mala señal: un nombre que no reconocés en AppData/Temp/Descargas, marcado como «Pública». "
  "Qué hacer: desmarcá sus casillas o quitalo y revisá ese programa; si no sabés qué es, quitá el WiFi o el cable y "
  "no apagues el PC.", "p"),
 ("", "sp"),
 ("Video honeypot (parte 1)  (Linux · Cowrie + Heralding)", "h"),
 ("¿Cuánto tarda en caer un servidor expuesto a Internet sin firewall ni VPN? Se llama honeypot o servidor trampa. "
  "Un servidor Debian limpio, con IP pública, totalmente expuesto. Primero cambio el puerto de mi acceso real para "
  "no quedarme afuera al activar el honeypot. Instalo Cowrie, que finge un acceso SSH y graba cada comando que el "
  "atacante escribe, tecla por tecla, y Heralding, que finge varios servicios (SSH, FTP, base de datos) y registra "
  "el usuario y la contraseña que probaron. El servidor queda publicado sin ninguna protección. (La parte 2 muestra "
  "cuántos ataques recibió y qué hicieron.)", "p"),
 ("", "sp"),
 ("V2 · ohmyh4ck — «¿Solo números?»  (Geo-Recon / Linux-Kali)", "h"),
 ("¿Son solo números? Mira todo lo que revela una IP. En Kali: un ping. Clonamos Geo-Recon (OSINT) y la lanzamos: "
  "tan simple como pasarle la IP (python3 geo-recon.py). Devuelve país, región, ciudad y coordenadas (a Google "
  "Maps). Además consulta la reputación en AbuseIPDB: una IP con 63 reportes no es maliciosa; otra con más de 3.000 "
  "es conocida por fuerza bruta contra SSH. Ojo: las categorías no se miran y el hostname «shadowserver» es un "
  "scanner: no te dice quién, te dice por dónde.", "p"),
 ("", "sp"),
 ("V3 · ohmyh4ck — «Tu IP te delata»  (proxychains4 / Linux-Kali)", "h"),
 ("Tu IP te delata; la cambiamos enrutando por varios proxies. proxychains4 --help; se lanza delante del programa. "
  "Editamos /etc/proxychains4.conf: strict_chain o dynamic_chain (salta los caídos); en [ProxyList] cargamos tipo, "
  "IP y puerto. curl http://ipinfo.io da tu IP real; proxychains4 curl http://ipinfo.io sale por la cadena con otra "
  "IP. Pero IP distinta ≠ anonimato total.", "p"),
 ("", "sp"),
 ("V4 · ohmyh4ck — «¿Hacker en tu red?»  (Wireshark/tshark · Linux-Kali)", "h"),
 ("Para encontrar las huellas de un intruso: Wireshark, gratis, instala desde terminal en Kali. Capturamos en una "
  "interfaz; cada línea es un paquete. Importamos la captura de una empresa que sospecha un ciberataque; en "
  "Estadísticas una IP externa destaca por su tráfico con el servidor. Filtramos HTTP + esa IP: POST /login.php. "
  "Seguimos la secuencia TCP: 44 POST con 44 respuestas 401 = patrón sospechoso (fuerza bruta). Lo mismo con tshark "
  "en terminal.", "p"),
 ("", "sp"),
 ("V5 · ohmyh4ck — «IP de salida»  (AnonGT / Linux-Kali)", "h"),
 ("Cambiamos la IP con AnonGT (Anonymous Ghost), de Kali, para gestionar privacidad. Está en GitHub (gt0day/AnonGT). "
  "sudo anongt; entramos en Anonymous Mode → Start: configura Tor y redirige las conexiones. La IP de salida "
  "cambió. Change Tor Identity cambia la identidad, y Auto Change IP la rota cada N minutos.", "p"),
]
r = 2
for text, kind in trans:
    c = ws.cell(r, 2, text)
    if kind == "title":
        c.font = Font(name=F, bold=True, size=13, color=INK)
        c.alignment = Alignment(wrap_text=True, vertical="center")
    elif kind == "h":
        c.font = Font(name=F, bold=True, size=11, color=WINH)
        c.alignment = Alignment(wrap_text=True, vertical="center")
    elif kind == "p":
        c.font = Font(name=F, size=10, color=INK)
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.row_dimensions[r].height = 112
    r += 1

wb.save("/home/claude/monitoreo/comandos-auditoria-SO.xlsx")
print("OK. Hojas:", wb.sheetnames)
for s in ("Windows","Linux"):
    print(s, "->", wb[s].max_row, "filas")
