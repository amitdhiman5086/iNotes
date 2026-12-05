# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (TypeScript), Tailwind CSS, Supabase (Postgres + Auth), OpenRouter API, deployed on Vercel

## Users

Primary user is the solo owner: a daily learner capturing notes in their own words for fast revision and recall. Secondary audience is anyone reading published notes via the public library or shared links.

## Product Purpose

Personal visual revision notebook (inspired by `chetannada/Namaste-AI`), turning raw daily notes written in the owner's own voice into live web visual notes (handwritten-style typography and lightweight boxes-and-arrows diagrams — never static scanned images).

## Positioning

Anti-AI-slop visual revision notebook. Unlike AI summarizers that overwrite human notes with generic AI prose, `iNotes` preserves the owner's own language while using low-cost or free OpenRouter models strictly to fact-check, add concrete recall examples, and generate simple boxes-and-arrows visual diagrams.

## Operating Context

Daily learning capture happens in a private owner-only Admin Dashboard (create, edit, click "Format with AI", preview, toggle `draft`/`published`), paired with a Public Library for published notes. Built also as a real-world testbed for an Issue-to-PR plus semi-automated Release Factory (`amit/*` -> `develop` staging -> human-merged Release PR to `main` -> automated production smoke check).

## Capabilities and Constraints

- **v1 scope**: Public library of published notes, visual Extended Markdown renderer (handwritten-style layout plus live SVG/Mermaid boxes-and-arrows diagrams), owner-authenticated Admin Dashboard with draft/publish toggle, and OpenRouter-powered AI Assist (fact-check, concrete examples, and simple diagrams using cheap or free models).
- **v2 (deferred)**: Flashcard study/recall mode powered by the same Extended Markdown source format.
- **Constraints**: Online database directly in Supabase (no separate GitHub notes repository to sync); zero image-generation dependency for diagrams (diagrams render live in the browser from text); zero secrets committed to the repository.

## Evidence on Hand

Greenfield workspace; `chetannada/Namaste-AI` serves as conceptual inspiration for visual handwritten study notes (rendered live as web UI rather than static images).

## Product Principles

1. Author's voice first — AI assists, never replaces.
2. Recall speed over visual noise — simple arrows and concrete examples beat dense walls of text.
3. Live text over dead images — every visual note and diagram stays editable, searchable, and lightweight.
4. Thin verified slices — every feature is small, testable, and Release-Factory ready.
