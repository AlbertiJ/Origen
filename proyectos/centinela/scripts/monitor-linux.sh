#!/usr/bin/env bash
# =============================================================================
#  monitor-linux.sh  -  Monitoreo defensivo de tu propio servidor/PC Linux
#  Parte del kit "Centinela" de Juan (AlbertiJ)
# -----------------------------------------------------------------------------
#  QUE HACE (todo sobre TU equipo, solo lectura):
#    1. SSH        : logins aceptados y fallidos (journalctl o /var/log/auth.log)
#                    "sshd anota de quien YA paso el firewall y llego a la 22"
#    2. lastb/last : intentos fallidos (btmp) y sesiones (wtmp)
#    3. Conexiones : establecidas + puertos a la escucha (ss) con su proceso
#    4. WiFi       : redes guardadas (nmcli) - auditar TUS propias redes
#    5. Honeypot   : si existe Cowrie, resume lo que el atacante tipeo (opcional)
#  SALIDA: report-linux.json  (lo lee panel.html)
#
#  USO:
#    chmod +x monitor-linux.sh
#    sudo ./monitor-linux.sh            # sudo para leer auth.log/btmp completos
#    ./monitor-linux.sh --cowrie /ruta/cowrie/var/log/cowrie   # con honeypot
#
#  ETICA: solo en equipos propios o con autorizacion (Ley 26.388).
# =============================================================================
set -u
OUT="report-linux.json"
COWRIE_DIR=""
N=200   # cuantas lineas mirar

while [ $# -gt 0 ]; do
  case "$1" in
    --out) OUT="$2"; shift 2;;
    --cowrie) COWRIE_DIR="$2"; shift 2;;
    -n) N="$2"; shift 2;;
    *) shift;;
  esac
done

have(){ command -v "$1" >/dev/null 2>&1; }
jesc(){ sed 's/\\/\\\\/g; s/"/\\"/g' ; }   # escapar para JSON

echo "==== SSH (logins) ===="
SSH_RAW=""
if have journalctl; then
  SSH_RAW=$(journalctl -u ssh -u sshd --no-pager 2>/dev/null | tail -n 4000)
fi
if [ -z "$SSH_RAW" ] && [ -r /var/log/auth.log ]; then
  SSH_RAW=$(tail -n 4000 /var/log/auth.log 2>/dev/null)
fi

# Aceptados: "Accepted password/publickey for USER from IP port PORT"
ACCEPTED=$(printf '%s\n' "$SSH_RAW" | grep -E "Accepted (password|publickey)" | tail -n "$N" \
  | sed -E 's/.*Accepted (password|publickey) for ([^ ]+) from ([0-9a-fterms.:]+) port ([0-9]+).*/\2|\3|\1/' )
# Fallidos: "Failed password for [invalid user] USER from IP"
FAILED=$(printf '%s\n' "$SSH_RAW" | grep -E "Failed password" \
  | sed -E 's/.*Failed password for (invalid user )?([^ ]+) from ([0-9a-f.:]+).*/\2|\3/' )

n_acc=$(printf '%s\n' "$ACCEPTED" | grep -c . )
n_fail=$(printf '%s\n' "$FAILED" | grep -c . )
echo "  $n_acc aceptados | $n_fail fallidos"

echo "==== Intentos fallidos (lastb) ===="
LASTB=""
if have lastb; then LASTB=$(lastb -n "$N" 2>/dev/null | grep -vE '^$|^btmp'); fi

echo "==== Conexiones (ss) ===="
EST=""; LIS=""
if have ss; then
  EST=$(ss -tunp state established 2>/dev/null | tail -n +2 \
        | grep -vE '127\.0\.0\.1|::1|\[::1\]')
  LIS=$(ss -tlnp 2>/dev/null | tail -n +2 | grep -vE '127\.0\.0\.1|\[::1\]')
fi

echo "==== WiFi guardado (nmcli) ===="
WIFI=""
if have nmcli; then
  WIFI=$(nmcli -t -f NAME,TYPE connection show 2>/dev/null | awk -F: '$2 ~ /wireless/ {print $1}')
fi

# ---- Honeypot Cowrie (opcional): que tipeo el atacante ----
echo "==== Honeypot (Cowrie) ===="
HP_SESS=0; HP_CMDS=""
if [ -n "$COWRIE_DIR" ] && [ -f "$COWRIE_DIR/cowrie.json" ]; then
  if have jq; then
    HP_SESS=$(grep -c '"eventid": "cowrie.session.connect"' "$COWRIE_DIR/cowrie.json" 2>/dev/null)
    HP_CMDS=$(grep '"eventid": "cowrie.command.input"' "$COWRIE_DIR/cowrie.json" 2>/dev/null \
              | tail -n "$N" | jq -r '[.timestamp, .src_ip, .input] | @tsv' 2>/dev/null)
  fi
  echo "  Cowrie: $HP_SESS sesiones, comandos capturados listados"
else
  echo "  (sin Cowrie; pasa --cowrie <dir> si lo desplegas)"
fi

# =============================================================================
#  Armar JSON (a mano, sin dependencias)
# =============================================================================
{
echo '{'
echo '  "meta": {'
echo '    "origen": "linux",'
echo "    \"equipo\": \"$(hostname | jesc)\","
echo "    \"usuario\": \"$(id -un | jesc)\","
echo "    \"generado\": \"$(date -Is 2>/dev/null || date)\","
echo "    \"root\": $([ "$(id -u)" = "0" ] && echo true || echo false)"
echo '  },'

# login_fallidos agrupados por IP (desde Failed password)
echo '  "login_fallidos": ['
printf '%s\n' "$FAILED" | grep . | awk -F'|' '{print $2}' | sort | uniq -c | sort -rn \
  | awk 'BEGIN{f=0} {ip=$2; c=$1; if(f)printf ",\n"; printf "    {\"ip\":\"%s\",\"intentos\":%d}", ip, c; f=1} END{if(f)printf "\n"}'
echo '  ],'

# logins aceptados
echo '  "logins": ['
printf '%s\n' "$ACCEPTED" | grep . | awk -F'|' 'BEGIN{f=0}{if(f)printf ",\n"; printf "    {\"usuario\":\"%s\",\"ip\":\"%s\",\"metodo\":\"%s\"}", $1,$2,$3; f=1}END{if(f)printf "\n"}'
echo '  ],'

# lastb crudo (lineas)
echo '  "lastb": ['
printf '%s\n' "$LASTB" | grep . | head -n "$N" | while IFS= read -r l; do printf '    "%s",\n' "$(printf '%s' "$l" | tr -s ' ' | jesc)"; done | sed '$ s/,$//'
echo '  ],'

# conexiones establecidas (lineas crudas de ss)
echo '  "conexiones": ['
printf '%s\n' "$EST" | grep . | while IFS= read -r l; do printf '    "%s",\n' "$(printf '%s' "$l" | tr -s ' ' | jesc)"; done | sed '$ s/,$//'
echo '  ],'

# puertos escuchando
echo '  "escuchando": ['
printf '%s\n' "$LIS" | grep . | while IFS= read -r l; do printf '    "%s",\n' "$(printf '%s' "$l" | tr -s ' ' | jesc)"; done | sed '$ s/,$//'
echo '  ],'

# wifi
echo '  "wifi": ['
printf '%s\n' "$WIFI" | grep . | while IFS= read -r l; do printf '    {"red":"%s"},\n' "$(printf '%s' "$l" | jesc)"; done | sed '$ s/,$//'
echo '  ],'

# honeypot comandos del atacante
echo '  "honeypot": {'
echo "    \"sesiones\": ${HP_SESS:-0},"
echo '    "comandos": ['
printf '%s\n' "$HP_CMDS" | grep . | while IFS=$'\t' read -r ts ip cmd; do printf '      {"ts":"%s","ip":"%s","cmd":"%s"},\n' "$(printf '%s' "$ts"|jesc)" "$(printf '%s' "$ip"|jesc)" "$(printf '%s' "$cmd"|jesc)"; done | sed '$ s/,$//'
echo '    ]'
echo '  }'
echo '}'
} > "$OUT"

echo ""
echo "[OK] Reporte -> $OUT"
echo "Abri panel.html en el navegador y carga ese archivo."
