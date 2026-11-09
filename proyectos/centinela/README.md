# 🛡️ Centinela — Kit de monitoreo defensivo

> Ver lo que pasa en tu propia máquina **antes que otro**.
> Comandos que ya tenés en Windows y Linux, ordenados como kit: cheat-sheet,
> planilla maestra, scripts de chequeo y un vigía 24/7.

---

## ⚠️ Ética y alcance

Esto es **Blue Team / defensivo**. Se corre **solo en equipos propios o con
autorización por escrito** (Ley 26.388). Los datos que recolectás (IPs, usuarios,
logs) son **datos personales** → tratalos con cuidado (Ley 25.326). El honeypot
va **contenido**, sin salida libre a internet, y nunca con credenciales o datos
reales de terceros adentro.

---

## 🗂️ Qué hay acá

| Pieza | Para qué |
|---|---|
| [`centinela.html`](./centinela.html) | Landing del kit: estado, roadmap y las 10 historias con sus scripts |
| [`historias.md`](./historias.md) | Las **10 historias** en texto: gancho → qué revela → script 24/7 + foto |
| [`scripts/centinela-24-7.ps1`](./scripts/centinela-24-7.ps1) | **Vigía unificado**: corre en loop y avisa cuando algo cambia |
| [`scripts/centinela-recon.ps1`](./scripts/centinela-recon.ps1) | **Foto del momento**: corre las 10 recolecciones y arma un informe |
| [`scripts/monitor-windows.ps1`](./scripts/monitor-windows.ps1) | Chequeo rápido de Windows |
| [`scripts/monitor-linux.sh`](./scripts/monitor-linux.sh) | Chequeo rápido de Linux |
| [`panel.html`](./panel.html) | Panel visual para leer resultados |
| [`cheatsheet/`](./cheatsheet) | Cheat-sheet imagen + comandería navegable + planilla maestra (82 comandos) |

---

## 🧭 Las 10 historias

Cada una combina comandos del kit y cierra con **dos scripts**: un vigía 24/7 y una
foto del momento. Detalle completo en [`historias.md`](./historias.md).

1. ¿Alguien probó tu contraseña anoche? — *fuerza bruta (4625 / auth.log)*
2. ¿Con quién habla tu PC ahora mismo? — *conexiones + firma del proceso*
3. El ventilador USB que te regalaron — *BadUSB (T1200)*
4. El intruso invisible en tu WiFi — *barrido de red + ARP*
5. Tu antivirus tiene agujeros que vos no pusiste — *exclusiones de Defender (T1562.001)*
6. La puerta que alguien abrió en tu firewall — *reglas allow (T1562.004)*
7. Tus contraseñas del navegador, a la vista — *higiene de sesión local*
8. El inquilino que siempre vuelve — *persistencia por tarea programada (T1053.005)*
9. Quién entró, cuándo y desde dónde — *sesiones RDP / usuarios nuevos*
10. El cazador cazado — *honeypot (Cowrie) + OSINT (geo-recon)*

---

## ▶️ Cómo correr los scripts (Windows)

```powershell
# 1) PowerShell COMO ADMINISTRADOR
# 2) permitir scripts solo en esta ventana (no baja la seguridad del sistema):
Set-ExecutionPolicy -Scope Process RemoteSigned

# Foto del momento (informe en %USERPROFILE%\centinela\):
.\scripts\centinela-recon.ps1

# Vigía 24/7 (dejalo en una ventana aparte):
.\scripts\centinela-24-7.ps1
```

Los dos escriben a `%USERPROFILE%\centinela\` (alertas, CSVs e informes).

---

## 🧩 IDs MITRE ATT&CK usados (verificados)

- **T1110** — Brute Force
- **T1200** — Hardware Additions (BadUSB)
- **T1562.001** — Impair Defenses: Disable or Modify Tools (exclusiones Defender)
- **T1562.004** — Impair Defenses: Disable or Modify System Firewall
- **T1053.005** — Scheduled Task/Job
