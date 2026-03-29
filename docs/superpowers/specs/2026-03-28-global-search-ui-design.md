# Global Search UI Design

## Overview

This document defines the approved UI/UX direction for the Global Search Platform launcher and comparison experience.

The product position is a fast, intuitive global exploration service. It should feel lighter and more immediate than a research dashboard while still being trustworthy enough for multi-market comparison workflows.

## Product Goal

Users should be able to:

- Enter one query quickly
- Choose target sites or markets without friction
- Launch a comparison flow with minimal setup
- Compare multiple market-specific results at a glance

The interface should optimize for immediate comprehension and low interaction cost rather than dense analytical controls.

## Core UX Principles

- Search is the primary action on first load
- The service must explain itself in one glance
- Multi-market comparison should feel simple, not technical
- Partial results must remain useful even if one source fails
- Visual hierarchy should always prioritize speed to first search

## Information Architecture

The product uses a three-step structure:

1. Landing
2. Site selection modal
3. Results comparison grid

### Landing

The landing screen is intentionally simple. The hero search field is the dominant element on the page.

Content structure:

- Minimal top header
- Short product statement
- Large central search input
- Primary search CTA
- Lightweight supporting explanation
- Optional scenario or preset hints below the fold

The page should not feel like a workspace on entry. It should feel like a global search launcher.

### Site Selection Modal

After the user enters a query and proceeds, the interface opens a modal for site selection.

Modal structure:

- Title explaining the step clearly
- Recommended four sites shown first as large, fast-tap options
- Search field for finding additional sites
- Full site list below recommendations
- Persistent confirmation CTA showing selected count

This is a hybrid pattern:

- fast recommendation-based selection for common flows
- searchable full list for advanced control

### Results Comparison Grid

After confirmation, the user lands on a comparison screen with grid-based result cards.

Screen structure:

- Query summary bar at the top
- Edit or rerun actions near the summary
- 2x2 desktop comparison grid as the default layout
- Single-column stacked cards on mobile

This screen should prioritize side-by-side scanning over deep inspection.

## Screen-Level Design

### Landing Screen

The landing page should communicate:

- what the service does
- what the user should do next
- why the experience is global and comparative

Required content:

- Eyebrow or lightweight brand label
- Headline focused on one-query global comparison
- Short supporting sentence
- Large search field
- Primary CTA

Optional content:

- Brief examples or suggested use cases
- A short secondary line explaining that site selection happens next

Not allowed on the first screen:

- Dense tables
- Large result previews
- Too many configuration controls
- Heavy dashboard framing

### Site Selection Modal

The modal must feel quick and operational, not administrative.

Required behavior:

- Recommended choices appear first
- Full list is searchable
- Selections are easy to toggle
- Confirm button updates with selected count
- The current query context remains visible enough that the user knows what they are selecting for

The modal should not require the user to understand taxonomy or geography deeply before acting.

### Results Grid

Each result card is medium density.

Each card includes:

- Site name
- Language label
- Translated query
- Four to five core results
- Short meta information if available
- Actions for source or translation views

Each card should be independently useful while remaining compact enough for grid comparison.

## Visual Direction

The approved visual direction is `Signal Blue`.

This direction is:

- bright
- clean
- modern
- trustworthy
- fast-feeling

The experience should feel like a contemporary global SaaS product rather than a document tool or premium dark dashboard.

### Color System

Base palette:

- white and very light blue surfaces
- one clear, saturated blue for primary emphasis
- cool neutral text colors
- soft border and panel tones

Usage rules:

- one dominant primary blue
- subtle surface gradients allowed
- avoid muddy beige, newspaper tones, or heavy dark themes
- avoid decorative multicolor palettes

### Typography

Typography should move away from serif editorial language.

Guidelines:

- clean sans-serif system
- high clarity in headings
- restrained but confident scale
- body copy optimized for speed of reading

The hero headline should feel direct and product-oriented, not ceremonial.

### Surfaces and Depth

Panels should use:

- moderate corner radius
- soft borders
- shallow, broad shadows
- restrained glow or gradient accents

The UI should feel crisp and airy, not glassy or ornamental.

### Iconography

- Use a consistent line icon system
- Do not use emoji as UI icons
- Icons should support scanning, not dominate visuals

## Interaction Design

### Primary Flow

The approved flow is:

1. User lands on a simple search-first screen
2. User enters a query
3. User proceeds to site selection modal
4. User confirms selected sites
5. User views results in comparison grid

### Search Behavior

- CTA activates as soon as valid input exists
- Search action should feel immediate
- Users should understand that site selection is the next step

### Modal Behavior

- Recommendations should be tappable quickly
- Searchable list supports longer-tail selection
- Confirmation CTA remains obvious and actionable
- Selection state should be visible without ambiguity

### Results Behavior

Cards operate independently.

Supported states per card:

- translating
- searching
- complete
- failed
- no results

A failure in one card must not block successful cards from rendering.

This is a hard requirement. The overall experience must tolerate partial completion.

### Motion

Motion should be brief and meaningful.

Allowed motion patterns:

- subtle hero entrance on first load
- bottom-up modal reveal
- staggered card appearance on results load
- crisp state transitions for loading and completion

Avoid:

- decorative long animations
- slow transitions that delay perceived speed
- motion that competes with the main task

## Responsive Rules

### Desktop

- 2x2 comparison grid is the default layout
- Search hero remains broad and centered
- Query summary bar spans the content width

### Mobile

- Single-column card stack
- Search remains dominant and easy to tap
- Summary and rerun controls remain accessible
- Comparison still works through vertical scanning rather than dense compression

### General

- No horizontal scrolling for primary content
- Strong focus states must remain visible
- All core interactions must be touch-friendly

## Accessibility Requirements

- Visible focus styles for all interactive elements
- Clear button labels
- Sufficient text contrast
- Keyboard-usable modal navigation
- Card heading hierarchy must be clear
- State changes must be understandable without color alone

## Content Strategy

The copy tone should be:

- short
- clear
- product-like
- direct

Avoid:

- long explanatory paragraphs
- technical backend wording
- vague marketing slogans without functional meaning

Good examples of content intent:

- one search, multiple markets
- compare results instantly
- choose markets before launch

## Success Criteria

The design is successful if:

- a first-time user understands the service within 5 seconds
- a first search can begin within 10 seconds
- result cards allow first-pass comparison without deep reading
- the experience feels global and modern without feeling heavy

## Recommended Implementation Direction

The recommended UI approach is `service intro plus immediate action`.

That means:

- the landing screen still teaches the product
- the search action remains dominant
- supporting content clarifies value without turning the page into a dashboard

This is the preferred approach because it balances speed, clarity, and product identity better than either a bare funnel or a workspace-heavy entry screen.

## Scope Boundaries

This design spec covers:

- information architecture
- page hierarchy
- visual direction
- interaction rules
- state behavior
- responsive behavior

This design spec does not define:

- backend architecture
- translation logic implementation
- search provider integration details
- persistence model

