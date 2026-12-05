// Single source of truth for copy. Used by the 3D soundstage and /simple.
// Copy, links and order come from design/FilmSet.dc.html (artifact v5).

export type SetKind = "slate" | "wall" | "desk" | "island" | "rig" | "wrap";

export interface Scene {
  id: SetKind;
  short: string; // label for the scene dots
  kicker: string;
  title: string;
  desc: string;
  link?: { href: string; text: string };
  tags?: string[];
}

export const person = {
  name: "Praveen Weerabahu",
  role: "Full-stack dev",
  stack: "React · Next.js · Three.js · Unity · Sri Lanka",
  availability: "Available for freelance projects worldwide.",
};

/** The CV in public/, and the file name it downloads as. */
export const cv = { href: "/Praveen-Weerabahu-CV.pdf", filename: "Praveen Weerabahu — CV.pdf" };

export const contacts: { href: string; text: string; primary?: boolean; external?: boolean; download?: string }[] = [
  { href: "mailto:praveen.weerabahu@gmail.com", text: "praveen.weerabahu@gmail.com", primary: true },
  { href: "tel:+94710906602", text: "+94 71 090 6602" },
  { href: "https://www.linkedin.com/in/praveen-weerabahu/", text: "LinkedIn ↗", external: true },
  { href: "https://github.com/Shadeslayer234/", text: "GitHub ↗", external: true },
  { href: cv.href, text: "Download CV ↓", download: cv.filename },
];

export const scenes: Scene[] = [
  {
    id: "slate",
    short: "Open",
    kicker: "SCENE 01 · OPENING",
    title: "A portfolio, shot on location",
    desc: "Scroll or press → to dolly through the set. Each stage is a project.",
    tags: ["React", "Next.js", "Three.js", "Unity"],
  },
  {
    id: "wall",
    short: "Wall",
    kicker: "SCENE 02 · MONITOR WALL",
    title: "Scenewright Labs",
    desc: "Studio site for my Unity tools brand. I designed and built it in HTML, CSS and JavaScript.",
    link: { href: "https://scenewrightlabs.com/", text: "scenewrightlabs.com" },
    tags: ["HTML", "CSS", "JavaScript", "Design"],
  },
  {
    id: "desk",
    short: "Desk",
    kicker: "SCENE 03 · THE DESK",
    title: "X-Planner",
    desc: "A Windows habit app built in Rust and Slint: 49-day X cards, evening planning and a check before shutdown.",
    link: { href: "https://github.com/Shadeslayer234/X-Planner", text: "View on GitHub" },
    tags: ["Rust", "Slint", "Windows"],
  },
  {
    id: "island",
    short: "Island",
    kicker: "SCENE 04 · THE MINIATURE",
    title: "Ignitive Labs Island",
    desc: "In progress: an explorable 3D island site, modelled in Blender and built with React Three Fiber.",
    link: { href: "https://ignitivelabs.net/", text: "ignitivelabs.net" },
    tags: ["Blender", "React Three Fiber", "In progress"],
  },
  {
    id: "rig",
    short: "Rig",
    kicker: "SCENE 05 · CAMERA RIG",
    title: "Tools for storytellers",
    desc: "Published under Scenewright Labs on the Unity Asset Store.",
    tags: ["Cineshot", "CanvasUI", "Unity", "C#"],
  },
  {
    id: "wrap",
    short: "Wrap",
    kicker: "SCENE 06 · WRAP",
    title: "That's a wrap.",
    desc: person.availability,
  },
];

// Extra copy shown on the camera-rig set (from the prototype).
export const rigCopy = {
  heading: "CINESHOT · CANVASUI",
  body: "Unity tools I build for video creators: cinematic camera setups, and UI animation with presets, custom curves and staggered motion.",
};

export const SCENE_COUNT = scenes.length;

/** Sets that open a project close-up when clicked (not the opening slate or the wrap). */
export const isProject = (i: number) => i > 0 && i < SCENE_COUNT - 1;
