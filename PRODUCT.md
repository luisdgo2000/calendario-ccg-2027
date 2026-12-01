# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS, no framework (user's choice, 2026-12-01). Two outputs from one source: a deployable folder (`web/`) for any static host or a custom domain, and a single self-contained `.html` file that can be sent directly (for example over WhatsApp). The 3D scene uses three.js, bundled locally and loaded after the content.

## Users

Members and visitors of the CCG church community, of every age (youth to «Años Dorados»), opening a shared link mostly on their phone to answer «¿qué hay esta semana?», «¿cuándo es…?» or «¿qué toca este mes?». Ministry leaders use it to plan around the year.

## Product Purpose

Publish the church's 2027 program (the official PDF «PROGRAMACIÓN 2027 CCG») as a fast, readable, shareable page: every event by day, multi-day periods (semanas libres, semanas de oración, ayunos, retiros), the couple in charge of each month and the verse of the month. Success means anyone can find an event in seconds on a phone, and the page is pleasant enough that people share it.

## Positioning

It is the church's own program, not a generic calendar: the year has a rhythm (themed Sundays, prayer weeks, free weeks, 40-day fasts) and the page makes that rhythm visible at a glance.

## Operating Context

Shared massively by link; first opened on mid-range phones over mobile data, often from inside a messaging app's in-app browser. Also printed-program users who compare it with the PDF.

## Capabilities and Constraints

- Data source: `PROGRAMACION_CCG_2027.md` (single source of truth; 331 day events across 218 days + 22 multi-day events = 353). The page must be generated from it, never hand-copied.
- **Times are not defined yet.** Weekday activities happen at night; the page must say «Horario por confirmar» and must not show the placeholder 1-hour blocks used for Google Calendar. The only real time in the PDF is «Culto 6:00 p.m.».
- Include: month leaders («Mes a cargo de…»), verse of the month, vision and mission, «save to my phone's calendar» (.ics per event) and a subscription to the public Google Calendar (iPhone, Android, computer) so changes reach every phone without touching devices. The yearly .ics download was replaced by the subscription (user request, 2026-12-01). Confirmed by the user.
- Name shown: «CCG» only (as in the PDF). No logo asset provided.
- Ignore the vertical «Día para la familia» Friday text from the PDF (user instruction).
- Six interpretation doubts remain open (see §5 of the Markdown); the page reflects the current interpretation.

## Brand Commitments

Name «CCG». Vision: «Ser una iglesia que adora y sirve a Dios, y se proyecta a la sociedad de una manera integral.» Mission: «Llevar el mensaje de Jesucristo a todo ser humano, para que lleguen al conocimiento de Él, sean salvos e imitadores suyos.» Spanish (Costa Rica). The printed program uses a muted sage green band for «Mes a cargo de…» and feriados.

## Evidence on Hand

- `fuente/PROGRAMACIÓN 2027 CCG solo meses.pdf` (12 pages, one per month).
- No photos, no logo file, no testimonials. Do not fabricate any.

## Product Principles

1. Reading beats spectacle: the 3D layer is an enhancement and never blocks or obscures the program.
2. Phone first, then everything else.
3. Fast on a mid-range phone over mobile data; content renders before any 3D code loads.
4. Never present unconfirmed facts (times, inferred dates) as certain.
5. One source of truth: regenerate, don't hand-edit.

## Accessibility & Inclusion

Audience includes older adults: large, high-contrast type (WCAG AA minimum, AAA for body where possible), generous tap targets, works without motion (`prefers-reduced-motion`) and without WebGL.
