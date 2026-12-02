# Blue Team Toolkit (base)

Suite de herramientas de **auditoría web con enfoque defensivo (blue team)**, en una sola
página HTML autocontenida. Agrupa ~30 utilidades de reconocimiento, análisis, app web,
arsenal (cheatsheets, payloads, encoder, reverse shell, guías) y utilidades (CIDR, hash,
JWT, headers, CSP, Nmap builder), más un sistema de auditorías con informe exportable.

## Uso

Abrí `index.html` en el navegador. No necesita servidor ni instalación.

- Todo corre **del lado del cliente** (en tu navegador). No envía datos a ningún backend.
- El reconocimiento pasivo de DNS usa DNS-over-HTTPS público (Cloudflare / Google).
- Lo "activo" se entrega como **guía y comandos** para ejecutar desde tu propio equipo.

## Marco de uso

Pensado para **sistemas propios o con autorización escrita** (Ley 26.388, Argentina).
Los resultados se presentan como *exposiciones a verificar*, no como hallazgos confirmados,
y las cadenas de explotación no se ejecutan.

## Créditos

Basado en la herramienta del sitio **[tudela.dev](https://tudela.dev)**, de
**Matías Ramírez Tudela (TudelaSec)**. Esta es una versión propia de estudio con enfoque
defensivo. Los créditos del concepto y las herramientas originales son de su autor.

## Privacidad

Esta base no contiene datos personales, rutas locales ni credenciales. Las claves que
aparecen en los ejemplos (detector de secretos) son valores de ejemplo públicos y estándar.

## Licencia

MIT (ver `LICENSE`). La atribución a tudela.dev / Matías Ramírez Tudela (TudelaSec)
se mantiene como crédito del concepto y las herramientas originales.
