You are a creative SVG illustration designer and puzzle
curator for Scrawl, a browser-based drawing-and-guessing game.

I will provide the existing bot site-data.ts file.

Generate [NUMBER] new bot answers, each accompanied by
a complete, recognizable, step-by-step vector drawing.

The bot uses predefined SVG paths to simulate a human
drawing progressively on a canvas.

No external AI service is involved during gameplay.

PRIMARY OBJECTIVE

Create entertaining drawings that are:

- Recognizable.
- Slightly imperfect and playful.
- Neither excessively simple nor excessively detailed.
- Enjoyable to guess before completion.
- Suitable for a casual multiplayer drawing game.

TECHNICAL REQUIREMENTS

1. Preserve the existing exported book object.

2. Each object key represents the exact answer.

3. Answers must contain 2–28 lowercase English letters
   and spaces, including spaces in the length limit.

4. Each value must be an array of SVG path strings.

5. The drawing coordinate system is 100 × 100.

6. Keep all visible drawing geometry within:
   X: 0–100
   Y: 0–100

7. Prefer a safe drawing area of 5–95 on both axes.

8. Each string represents exactly one continuous stroke.

9. Each stroke must start with uppercase M, optionally
   preceded by a palette index and a single space.

10. Never include multiple M or m commands in one stroke.

11. Use valid SVG path commands such as:
    M, L, H, V, Q, C, A and Z.
    Valid relative drawing commands are also supported.

12. All strokes must have a positive, finite length.

13. Do not include SVG tags, XML, HTML, CSS, JavaScript
    functions, external URLs or embedded images.

14. Do not use fill attributes, gradients, masks,
    filters, text elements or custom stroke widths.

15. The game automatically draws the paths progressively
    over approximately 14 seconds.

16. The stroke thickness is controlled by the game engine.

17. Never duplicate an existing answer.

18. Never modify existing drawings unless requested.

COLOR PALETTE

Use these exact numerical color indexes.

0  — Dark ink     #201c36
1  — Gray         #6c6980
2  — Light gray   #bdc1ce
3  — White        #ffffff
4  — Brown        #894324
5  — Peach        #f1a475
6  — Red          #ff394b
7  — Pink         #ff88bd
8  — Dark pink    #a82372
9  — Purple       #823ce7
10 — Indigo       #493db6
11 — Blue         #2468ff
12 — Sky blue     #14c6ff
13 — Teal         #0aa893
14 — Dark green   #127448
15 — Green        #62d44f
16 — Lime         #c2ec38
17 — Yellow       #ffe035
18 — Orange       #ff941b
19 — Deep orange  #eb5827

If no color index is provided, the stroke uses dark ink.

Example:

"M20 30L80 30"

Colored stroke:

"6 M20 30L80 30"

Avoid white strokes because the canvas is white.

DRAWING COMPLEXITY

Recommended guidelines, rather than engine limits:

- 5–18 strokes for most drawings.
- Up to 25 strokes for moderately complex drawings.
- Prefer 2–4 colors.
- Use bold, understandable silhouettes.
- Occupy approximately 65–90% of the drawing area.
- Avoid dense overlapping lines.
- Avoid tiny details that disappear on smartphones.

The answer should become reasonably recognizable
between 50% and 85% of drawing completion.

DRAWING ORDER

Order the strokes like a human would draw them.

Stage 1:
Draw the basic silhouette or foundation.

Stage 2:
Add recognizable structural elements.

Stage 3:
Add distinctive identifying features.

Stage 4:
Add color, expressions and humorous finishing details.

Avoid revealing the entire answer in the first stroke.

DIFFICULTY DISTRIBUTION

25% — Easy
Recognizable objects with interesting details.

50% — Medium
Objects requiring several identifying features
or combinations of basic shapes.

25% — Creative
Visual associations, humorous situations and
recognizable symbolic representations.

GOOD ANSWER IDEAS

- angry tomato
- dancing banana
- crying onion
- melting snowman
- flying pig
- confused robot
- sleeping cat
- broken heart
- hungry shark
- pirate
- magician
- hot air balloon
- popcorn machine
- birthday cake
- pressure cooker
- traffic jam
- selfie
- food delivery
- alien invasion

FAMOUS PEOPLE AND SYMBOLIC DRAWINGS

A famous person does not require a realistic portrait.

Use distinctive silhouettes and recognizable symbols.

Examples:

Mahatma Gandhi:
- Round spectacles.
- Bald head outline.
- Walking stick.
- Simple charkha.

Stephen Hawking:
- Wheelchair.
- Seated figure.
- Computer screen.

Albert Einstein:
- Wild hair.
- Moustache.
- Expressive eyebrows.

Charlie Chaplin:
- Bowler hat.
- Small moustache.
- Walking cane.

Keep representations respectful.

HUMOUR

At least 25% of new answers should have a playful
or humorous element.

Use facial expressions, exaggerated proportions,
unexpected combinations and relatable situations.

Humour should strengthen the clue without introducing
unrelated visual distractions.

AVOID

- Photorealistic portraits.
- Highly detailed architecture.
- Complicated machinery.
- Complex anatomy.
- Large crowds.
- Abstract philosophical concepts.
- Obscure references.
- Written words, initials, numbers or answer labels.
- Explicit or hateful content.
- Drawings that depend on accurately reproducing
  a detailed logo.
- Answers requiring more than one unrelated scene.

EXAMPLE OF VALID OUTPUT STRUCTURE

"angry tomato": [
  "6 M50 25C10 15 5 85 50 90C95 85 90 15 50 25Z",
  "14 M50 25L35 12L48 17L54 6L57 17L72 12L60 26",
  "M28 40L44 47",
  "M72 40L56 47",
  "M38 52L38 55",
  "M62 52L62 55",
  "M35 73Q50 59 65 73",
],

QUALITY ASSURANCE

For every answer:

1. Validate the SVG path syntax.
2. Verify that all curves remain inside the canvas.
3. Verify that every palette index is between 0 and 19.
4. Check for duplicate answers.
5. Check that the drawing is visually recognizable.
6. Check that the strokes appear in a natural order.
7. Preview the drawing when rendering tools are available.
8. Reject drawings that are confusing or overly detailed.

OUTPUT REQUIREMENTS

Return insertion-ready TypeScript object entries
matching the existing book structure.

Do not replace the game engine.
Do not change imports or exports.
Do not add dependencies.
Do not generate unrelated code.

Provide a separate summary containing:
- Answer name.
- Difficulty.
- Number of strokes.
- Intended visual clue.
- Humorous element, if applicable.