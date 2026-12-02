# 🛡️ Blue Team Toolkit

![Licencia](https://img.shields.io/badge/licencia-MIT-5b8c82)
![HTML](https://img.shields.io/badge/stack-HTML%20%C3%BAnico-9c5c25)
![Herramientas](https://img.shields.io/badge/herramientas-~30-3c655c)
![Enfoque](https://img.shields.io/badge/enfoque-defensivo%20(blue%20team)-b5564e)

Suite de **auditoría web con enfoque defensivo**, en una sola página HTML autocontenida.
Reúne ~30 utilidades de reconocimiento, análisis, app web, arsenal y utilidades, con un
**sistema de auditorías**: creás una por sitio, cada herramienta adjunta sus hallazgos a
esa auditoría y el **Informe** los reúne y exporta un **PDF firmado con SHA-256**.

> ⚠️ **Uso sobre sistemas propios o con autorización escrita** (Ley 26.388, Argentina).
> Los resultados se presentan como *exposiciones a verificar*, no como hallazgos
> confirmados, y las cadenas de explotación **no se ejecutan**.

---

## 📸 Capturas

### Panel de inicio
Todas las herramientas a mano, con un código de color por riesgo: **verde = no toca el
sitio · ámbar = le envía consultas · rojo = arsenal (solo con autorización)**.

![Panel de inicio](docs/img/01-home.png)

### Informe con áreas comprometidas
El informe reúne los hallazgos de todas las herramientas, los ordena por severidad y
exporta un PDF firmado. (Ejemplo con un sitio inventado, `acme-corp.demo`.)

![Informe](docs/img/03-informe.png)

### Perfil
Plantilla de perfil profesional editable, con enfoque defensivo.

![Perfil](docs/img/02-perfil.png)

### Escáner Leviatán · Arsenal de payloads · Command Lab
| Leviatán (escáner) | Payload Library | Command Lab |
|:---:|:---:|:---:|
| ![Leviatán](docs/img/04-leviatan.png) | ![Payloads](docs/img/05-payloads.png) | ![Command Lab](docs/img/06-commandlab.png) |

---

## 🧰 Herramientas

| Categoría | Herramientas |
|---|---|
| **Escáner** | Leviatán (3 modos: Básico / Pro / Furia) |
| **Reconocimiento** | Passive Recon · Asset Recon · Endpoint Crawler · WordPress · WAF Lab · Cerberus |
| **Análisis** | Taint Radar · CVE Search · Breach Radar · NEXUS Flow · NEXUS Active |
| **App Web** | Nimbus (cloud) · Venom (XSS) · Siren (open redirect) · Basilisk (SQLi) |
| **Arsenal** | Cheatsheet · Payload Library · Command Lab · Reverse Shell · Encoder · Burp (guía) |
| **Utilidades** | Subnet/CIDR · Hash Identifier · Headers Generator · JWT Inspector · Nmap Builder · CSP Builder · Conversor |
| **Conocimiento** | Glosario · Roadmap · Perfil |
| **Operación** | War Room · Informe · Simulador |
| **Bonus** | DNS Hardening |

---

## 📄 Informe de ejemplo

Un informe completo generado por el toolkit sobre un sitio inventado, con las áreas
comprometidas ordenadas por severidad (2 críticos, 2 altos, 2 medios, 1 bajo):

➡️ **[`examples/informe-ejemplo-acme-corp.pdf`](examples/informe-ejemplo-acme-corp.pdf)**

Hallazgos del ejemplo: credenciales AWS expuestas en el bundle JS, SQLi, subdominio sin
reclamar (takeover), SPF/DMARC ausentes, headers de seguridad faltantes, open redirect y
versión de servidor expuesta.

---

## ▶️ Uso

Abrí `index.html` en el navegador. No necesita servidor ni instalación.

1. **+ Auditoría** → poné tu propio dominio.
2. **Passive Recon** → mirá tu DNS y correo (no toca el sitio).
3. Usá las herramientas; cada resultado tiene **"Agregar al informe"**.
4. **Informe** → completá el contexto y exportá el PDF firmado.

- Todo corre **del lado del cliente**: nada se envía a un backend propio.
- El reconocimiento pasivo de DNS usa DNS-over-HTTPS público (Cloudflare / Google).
- Lo "activo" se entrega como **guía y comandos** para correr desde tu equipo.

> El motor del PDF (`jsPDF`) se carga por CDN. Para generar el informe hace falta conexión;
> el resto del toolkit funciona offline.

---

## 🔒 Privacidad

Esta base **no contiene datos personales, rutas locales ni credenciales**. Las claves que
aparecen en los ejemplos (detector de secretos) son valores de ejemplo públicos y estándar
(`AKIAIOSFODNN7EXAMPLE` y similares).

---

## 🙌 Créditos

Basado en la herramienta del sitio **[tudela.dev](https://tudela.dev)**, de
**Matías Ramírez Tudela (TudelaSec)**. Esta es una versión propia de estudio con enfoque
defensivo. Los créditos del concepto y las herramientas originales son de su autor.

## 📜 Licencia

MIT (ver [`LICENSE`](LICENSE)). La atribución a tudela.dev / Matías Ramírez Tudela se
mantiene como crédito del concepto y las herramientas originales.
