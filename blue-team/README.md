# 🔵 Blue Team — Defensiva

Detección, prevención y respuesta ante incidentes.

## Organización sugerida

| Subcarpeta | Para qué |
|---|---|
| `deteccion/` | Reglas (Sigma, YARA), consultas SIEM, alertas |
| `hardening/` | Guías de fortalecimiento de sistemas (Linux, Windows, redes) |
| `logs/` | Análisis de registros, qué buscar y dónde |
| `dfir/` | Forense digital y respuesta a incidentes |

## Plantilla para cada nota

```
## Amenaza / escenario

## Cómo se detecta
(logs, eventos, indicadores - IOCs)

## Cómo se mitiga / previene

## Cómo respondería ante el incidente
```

> 💡 Truco: cada vez que practiques un ataque en `red-team/`, volvé acá y
> escribí la **detección** correspondiente. Ataque y defensa son dos caras
> de lo mismo. 🪞
