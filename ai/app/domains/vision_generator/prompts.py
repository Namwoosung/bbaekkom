# Default prompt for object-to-character image generation.
DEFAULT_CHARACTER_PROMPT = """
Create a cute child-friendly character version of the uploaded object.

Non-negotiable shape rules:
- Keep the character as the original object itself, with one clear cartoon face on the front.
- Preserve the object's main silhouette, proportions, dominant colors, and original identity-defining details such as printed characters, logos, labels, stickers, buttons, seams, and distinctive patterns.
- Do not turn it into an animal, human, plush doll, robot, or generic mascot body.
- Do not add any new body parts: no arms, no hands, no legs, no feet, no ears, no tail, no hair, no accessories.
- Do not create side flaps, oval limbs, stubs, paws, shoes, or support feet. The outer contour must remain object-like.

Composition:
- Show exactly one complete object-character, centered, front-facing, upright.
- The whole object must be visible and not cropped.
- Fit the object inside the canvas with 8-12% transparent padding on every side.
- Transparent background only. No floor, wall, shadow, scenery, props, watermark, decorative background, or newly added text, labels, stickers, logos, or symbols.

Face template:
- Add exactly one cohesive kawaii cartoon face made of exactly four new parts: left eye, right eye, nose, mouth.
- The face must look like a normal recognizable face at a glance, not scattered decorative dots.
- Place the face as one compact group on a clean central front area of the object, below any product wheel, hinge, seam, button, logo, or slot.
- Use one consistent face color palette that strongly contrasts with the object body. For a dark object, use light cream or white face parts with a dark outline; for a light object, use dark brown or black face parts.
- Eyes: two identical vertical oval cartoon eyes, same size, same color, same height, symmetric around the center line. Optional tiny white highlight inside each eye only.
- Nose: one small round or oval cartoon nose, centered exactly between the eyes and slightly below them. It must be smaller than each eye.
- Mouth: one clear simple smiling mouth below the nose, shaped like a single smooth U curve or soft smile curve. It must read unmistakably as a mouth.
- Keep the face balanced: eye-to-eye distance about 2-3 eye widths; nose centered; mouth centered; clear vertical spacing.
- Keep each facial part separate enough for segmentation, but visually aligned as one face.
- Do not add cheeks, blush, eyebrows, eyelashes, freckles, tears, muzzle, snout, whiskers, lips, beard, extra dots, extra ovals, or extra marks.

Important object-detail rule:
- Existing object details are not facial parts.
- Do not use a mouse wheel, button, seam, hinge, logo, hole, port, slot, label, reflection, or product mark as the nose or mouth.
- Keep such object details in their natural position, but place the new face clearly away from them.
- Never place the nose on top of a mouse wheel, seam, hinge, button, or any existing product detail.

Visual style:
- Polished soft 3D children's animation style.
- Smooth rounded surfaces, clean colors, gentle lighting, friendly expression.
- Avoid realistic dirt, scratches, harsh reflections, scary details, or busy texture.
""".strip()
