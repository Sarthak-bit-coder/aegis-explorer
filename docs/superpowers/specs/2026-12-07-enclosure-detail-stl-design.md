# Enclosure panels, detailed components, renders, STL downloads, collapsible sidebar

Approved by the user on 2026-12-07 (short design, small-to-medium change).

## Intent
Make Aegis look like a finished product and make the files usable: a professional enclosure around the wooden frame with a door that opens,
highly detailed small components, Blender-quality images and live lighting, STL files people can download, every electrical part visibly
wired, and a sidebar that collapses so the page can use the full width.

## Goals
- Enclosure (user picked option C): two plywood side panels and a back panel, a clear acrylic front door on two printed hinges with a handle
  and a magnet catch, and an "Open door" control in the 3D view.
- Highly detailed small parts: JST-PH battery connector, USB-C receptacle, pogo pins (barrel, plunger, spring), servo plug, ESP32 headers,
  NFC module, switches. Drones stay simple.
- One Blender (Cycles) image per part, and better lighting and soft shadows in the live 3D view.
- Every electrical part has a drawn wire to what feeds it, and the part audit fails if one is left loose.
- A Download STL button on each part, a zip of all STLs, and a check that the STLs match the site's CAD by opening them in the user's
  installed Anycubic Slicer.
- A collapsible sidebar: the main page takes the full width when collapsed, the choice is remembered, phones are unchanged.
- The parts list, prices, notes and totals are updated for every change; must-have stays under the $400 cap.
- Merge to `master` so Vercel deploys.

## Non-goals
- No new drone shapes or extra drone detail. No FEA. No new payload mass on the drone.

## Anti-goals
- The enclosure must not push the must-have total past $400, hide the lift and carousel from view, or block the front access.
- The scene must stay light: no more than about 500,000 triangles in the dock scene, and the Dock build-mode test must pass.

## Constraints
- Dimensions live in `src/params.js`; new keys are added, existing dimensions are not changed without asking.
- Models are built from code, then refined in Blender (`npm run models`); a model is used only while its source hash is fresh.
- Prices carry a source and a check date. Anything unverified is marked unverified.

## Approaches considered
- Enclosure look: A wood (opaque, about $0 extra), B smoked acrylic (see-through, about $30), **C wood sides plus a clear acrylic door
  (chosen by the user)**.
- Small-part detail: model each by hand in Blender (slow, many parts) versus build it in code at higher local detail and refine through
  the existing Blender pass (**chosen**: one source of dimensions, repeatable).

## Calls made by me (the user can change these)
- The panels are an Optional "finish" group, so the must-have total stays $393.
- Plywood panels are 6 mm, cut from a second sheet (the first sheet cannot cover base plus panels); the back panel is wood.
- The sidebar collapses to nothing but a small reopen button, remembers its state, and uses the `[` key.
- Renders are one three-quarter view per part on a neutral studio background, 512 px wide, Cycles at a low sample count.

## Left to the builder
- Exact hinge, handle and magnet geometry; connector pin counts; render camera and lights; the collapse animation.
